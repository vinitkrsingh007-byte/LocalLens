import crypto from 'node:crypto';
import express from 'express';
import { config, assertConfigSummary } from './config.js';
import { checkRateLimit, isRedisReady } from './lib/redis.js';
import { hybridRagSearch, indexProductEmbedding } from './services/ragService.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeTokenEquals(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  // Strict CORS allowlist
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'locallens-workers',
      redisConnected: isRedisReady(),
      config: assertConfigSummary(),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/rag/search', async (req, res) => {
    const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();

    const rl = await checkRateLimit({
      bucket: 'rag_search',
      identifier: clientIp,
    });
    res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
    if (!rl.allowed) {
      res.status(429).json({ error: 'Too many search requests. Please wait a moment.' });
      return;
    }

    const body = req.body || {};
    const queryText = typeof body.queryText === 'string' ? body.queryText.trim() : '';
    if (queryText.length > 500) {
      res.status(400).json({ error: 'Query text must be 500 characters or fewer.' });
      return;
    }

    const lat = body.lat != null && body.lat !== '' ? Number(body.lat) : null;
    const lng = body.lng != null && body.lng !== '' ? Number(body.lng) : null;
    if (lat != null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
      res.status(400).json({ error: 'Invalid latitude.' });
      return;
    }
    if (lng != null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) {
      res.status(400).json({ error: 'Invalid longitude.' });
      return;
    }

    const radiusKm =
      body.radiusKm != null && body.radiusKm !== ''
        ? Math.max(0.1, Math.min(100, Number(body.radiusKm) || 15))
        : 15;
    const maxPrice =
      body.maxPrice != null && body.maxPrice !== '' ? Math.max(0, Number(body.maxPrice)) : null;
    const limit = Math.max(1, Math.min(50, Number(body.limit) || 15));
    const category =
      typeof body.category === 'string' && body.category.trim() ? body.category.trim() : null;

    try {
      const result = await hybridRagSearch({
        queryText,
        lat,
        lng,
        radiusKm,
        category,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : null,
        limit,
        includeAnswer: body.includeAnswer !== false,
      });
      res.json(result);
    } catch (err) {
      console.error('[api:rag/search] Error:', err?.message || err);
      res.status(500).json({ error: 'RAG search failed. Please try again.' });
    }
  });

  // Internal service-token-protected manual re-index endpoint (fails closed)
  app.post('/rag/reindex/:productId', async (req, res) => {
    if (!config.internalApiToken) {
      res.status(503).json({ error: 'INTERNAL_API_TOKEN is not configured.' });
      return;
    }

    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!safeTokenEquals(token, config.internalApiToken)) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { productId } = req.params;
    if (!UUID_RE.test(productId)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    try {
      const result = await indexProductEmbedding(productId);
      res.json(result);
    } catch (err) {
      console.error('[api:rag/reindex] Error:', err?.message || err);
      res.status(500).json({ error: 'Re-indexing failed.' });
    }
  });

  return app;
}
