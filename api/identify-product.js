/**
 * Vercel Serverless Function: POST /api/identify-product
 * --------------------------------------------------------------------------
 * Secure server-side Gemini Vision endpoint for LocalLens.
 *
 * Environment variables (set in Vercel Project Settings — NEVER use VITE_ prefix
 * for GEMINI_API_KEY so it is never bundled into frontend JavaScript):
 *   - GEMINI_API_KEY       (required)
 *   - SUPABASE_URL         (optional; falls back to VITE_SUPABASE_URL)
 *   - SUPABASE_ANON_KEY    (optional; falls back to VITE_SUPABASE_ANON_KEY)
 */

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 5_600_000; // ~4 MB decoded binary image
const GEMINI_MODEL = 'gemini-2.5-flash';

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function verifySupabaseBearer(req) {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  // In production, fail closed if Supabase auth verification vars are missing
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.VERCEL_ENV === 'production') {
      return {
        ok: false,
        status: 503,
        error: 'Server authentication configuration is incomplete.',
      };
    }
    return { ok: true, skipped: true };
  }

  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Please sign in before scanning a product.' };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Invalid authentication session.' };
  }

  try {
    const authRes = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!authRes.ok) {
      return { ok: false, status: 401, error: 'Your session expired. Please sign in again.' };
    }
    return { ok: true, skipped: false };
  } catch {
    return { ok: false, status: 502, error: 'Unable to verify authentication session.' };
  }
}

export default async function handler(req, res) {
  // Allow the installed Android app (Capacitor serves it from https://localhost).
  if (req.headers?.origin === 'https://localhost') {
    res.setHeader('Access-Control-Allow-Origin', 'https://localhost');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return sendJson(res, 503, {
      error:
        'Gemini Vision is not configured on the server yet. Add GEMINI_API_KEY in Vercel Environment Variables (never use a VITE_ prefix).',
      code: 'GEMINI_NOT_CONFIGURED',
    });
  }

  const authCheck = await verifySupabaseBearer(req);
  if (!authCheck.ok) {
    return sendJson(res, authCheck.status, { error: authCheck.error });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }
  }

  const mimeType = String(body?.mimeType || '').trim().toLowerCase();
  const imageBase64 = String(body?.imageBase64 || '').replace(/\s+/g, '');

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return sendJson(res, 400, {
      error: 'Unsupported image format. Please upload a JPG, PNG, or WebP image.',
    });
  }

  if (!imageBase64 || imageBase64.length > MAX_BASE64_LENGTH) {
    return sendJson(res, 400, {
      error: 'Image is empty or too large (maximum ~4 MB after optimization).',
    });
  }

  const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  try {
    const geminiRes = await fetch(geminiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Identify the main physical retail product shown in this photo so a local shopper can ask nearby shops if they stock it. Be concise and practical. Never invent exact SKUs unless clearly printed in the image.',
              },
              {
                inlineData: {
                  mimeType,
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              name: { type: 'STRING' },
              brand: { type: 'STRING' },
              category: { type: 'STRING' },
              description: { type: 'STRING' },
              suggestedKeywords: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
              confidence: { type: 'INTEGER' },
            },
            required: ['name', 'category', 'description', 'confidence'],
          },
        },
      }),
    });

    if (geminiRes.status === 429) {
      return sendJson(res, 429, {
        error: 'Gemini API rate limit reached. Please wait a moment and try again.',
      });
    }

    if (!geminiRes.ok) {
      return sendJson(res, 502, {
        error: 'Gemini Vision could not analyze this image right now. Please try again.',
      });
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) {
      return sendJson(res, 422, {
        error: 'No clear product was detected. Try a closer, well-lit photo.',
      });
    }

    const parsed = JSON.parse(rawText);
    const confidence = Math.max(0, Math.min(100, Number(parsed.confidence) || 75));

    return sendJson(res, 200, {
      product: {
        name: String(parsed.name || 'Unknown Product').slice(0, 160),
        brand: String(parsed.brand || 'Unbranded / Generic').slice(0, 80),
        category: String(parsed.category || 'General').slice(0, 80),
        description: String(parsed.description || '').slice(0, 500),
        suggestedKeywords: Array.isArray(parsed.suggestedKeywords)
          ? parsed.suggestedKeywords.slice(0, 5).map((k) => String(k).slice(0, 50))
          : [],
        matchScore: confidence,
      },
    });
  } catch {
    return sendJson(res, 500, {
      error: 'Unexpected error while analyzing the image.',
    });
  }
}
