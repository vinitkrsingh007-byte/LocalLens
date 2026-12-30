import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load worker env from `infra/.env.infra` when running locally, falling back to `workers/.env`
// and process.env (cloud deployments inject environment variables directly).
dotenv.config({ path: path.resolve(__dirname, '../../../infra/.env.infra') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true' || String(value) === '1';
}

function parseIntSafe(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseIntSafe(process.env.PORT || process.env.WORKER_PORT, 4100),

  // Role toggles so one container image can scale API, relay, and consumers independently
  runApi: parseBoolean(process.env.RUN_API, true),
  runRelay: parseBoolean(process.env.RUN_RELAY, true),
  runConsumers: parseBoolean(process.env.RUN_CONSUMERS, true),

  // Optional shared secret for internal endpoints (e.g., POST /rag/reindex/:productId)
  internalApiToken: process.env.INTERNAL_API_TOKEN || '',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
    generationModel: process.env.GEMINI_GENERATION_MODEL || 'gemini-2.5-flash',
    embeddingDimensions: parseIntSafe(process.env.EMBEDDING_DIMENSIONS, 768),
  },

  kafka: {
    clientId: process.env.KAFKA_CLIENT_ID || 'locallens-worker',
    brokers: (process.env.KAFKA_BROKERS || 'localhost:19092')
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean),
    useSsl: parseBoolean(process.env.KAFKA_USE_SSL, false),
    saslMechanism: process.env.KAFKA_SASL_MECHANISM || 'scram-sha-256',
    saslUsername: process.env.KAFKA_SASL_USERNAME || '',
    saslPassword: process.env.KAFKA_SASL_PASSWORD || '',
    topics: {
      enquiries: process.env.KAFKA_TOPIC_ENQUIRIES || 'locallens.enquiries',
      shops: process.env.KAFKA_TOPIC_SHOPS || 'locallens.shops',
      catalog: process.env.KAFKA_TOPIC_CATALOG || 'locallens.catalog',
      dlq: process.env.KAFKA_TOPIC_DLQ || 'locallens.dlq',
    },
  },

  redis: {
    url: process.env.REDIS_URL || '',
    searchCacheTtlSec: parseIntSafe(process.env.SEARCH_CACHE_TTL_SEC, 60),
    rateLimitWindowSec: parseIntSafe(process.env.RATE_LIMIT_WINDOW_SEC, 60),
    rateLimitMaxRequests: parseIntSafe(process.env.RATE_LIMIT_MAX_REQUESTS, 30),
  },

  outbox: {
    pollIntervalMs: parseIntSafe(process.env.OUTBOX_POLL_INTERVAL_MS, 2000),
    batchSize: Math.min(parseIntSafe(process.env.OUTBOX_BATCH_SIZE, 50), 200),
    maxAttempts: parseIntSafe(process.env.OUTBOX_MAX_ATTEMPTS, 10),
  },
};

export function assertConfigSummary() {
  return {
    supabaseConfigured: Boolean(config.supabase.url && config.supabase.serviceRoleKey),
    geminiConfigured: Boolean(config.gemini.apiKey),
    redisConfigured: Boolean(config.redis.url),
    kafkaBrokersCount: config.kafka.brokers.length,
    kafkaSsl: config.kafka.useSsl,
  };
}
