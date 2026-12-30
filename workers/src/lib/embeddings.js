import crypto from 'node:crypto';
import { config } from '../config.js';

export function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text || ''), 'utf8').digest('hex');
}

/**
 * Generates a normalized 768-dim embedding vector using Gemini Embeddings API.
 * Strictly server-side — never expose GEMINI_API_KEY in frontend bundles.
 */
export async function generateEmbedding(text, { taskType = 'RETRIEVAL_DOCUMENT' } = {}) {
  if (!config.gemini.apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured.');
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const trimmed = String(text || '').trim();
  if (!trimmed) {
    throw new Error('Cannot embed empty text.');
  }

  const model = encodeURIComponent(config.gemini.embeddingModel);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${encodeURIComponent(config.gemini.apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${config.gemini.embeddingModel}`,
      content: { parts: [{ text: trimmed.slice(0, 8000) }] },
      taskType,
      outputDimensionality: config.gemini.embeddingDimensions,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Gemini embedding failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || values.length !== config.gemini.embeddingDimensions) {
    throw new Error(
      `Unexpected embedding dimension: expected ${config.gemini.embeddingDimensions}, got ${values?.length}`
    );
  }

  return values;
}

/**
 * Formats a float vector array into pgvector text literal `[0.1,0.2,...]`.
 */
export function toPgVectorLiteral(values) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Embedding vector must be a non-empty array.');
  }
  return `[${values.map((v) => Number(v).toFixed(6)).join(',')}]`;
}

/**
 * Generates a grounded shopping answer strictly from retrieved local inventory.
 */
export async function generateGroundedAnswer({ queryText, matches }) {
  if (!config.gemini.apiKey || !matches.length) return null;

  const contextLines = matches.slice(0, 8).map((m, i) => {
    const price = m.price != null ? `${m.currency || 'INR'} ${m.price}` : 'Price on enquiry';
    const dist = m.distance_km != null ? `${m.distance_km} km away` : m.shop_city || 'Nearby';
    return `${i + 1}. ${m.product_name} (${m.brand || 'Generic'}) — ${m.shop_name} [${m.seller_type}], ${price}, ${m.stock_status}, ${dist}`;
  });

  const prompt = [
    'You are the LocalLens local shopping assistant.',
    'Answer strictly using ONLY the retrieved local shop inventory below.',
    'Do NOT invent shops, prices, stock, or contact numbers.',
    'Keep the answer concise (2-3 sentences max) and highlight the best nearby match.',
    '',
    `Customer query: ${queryText}`,
    '',
    'Retrieved inventory:',
    ...contextLines,
  ].join('\n');

  const model = encodeURIComponent(config.gemini.generationModel);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.gemini.apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 200,
      },
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text.trim() || null;
}
