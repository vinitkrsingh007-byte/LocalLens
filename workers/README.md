# LocalLens Large-Scale Workers (Phases 7–8)

Standalone Node.js service powering LocalLens's distributed backend:

- **RAG Service** ([ragService.js](src/services/ragService.js)) — Gemini 768-dim embeddings (`content_hash` idempotent), PostgreSQL `pgvector` + full-text + PostGIS hybrid search, grounded answers strictly from retrieved local stock.
- **Kafka / Redpanda Outbox Relay** ([outboxRelay.js](src/workers/outboxRelay.js)) — polls `public.claim_outbox_events` (`FOR UPDATE SKIP LOCKED`), publishes per-shop partitioned messages with exponential backoff.
- **Kafka Event Consumers:**
  - `catalogConsumer.js` (`locallens.catalog`) — auto-embeds new/updated products and removes deleted product vectors.
  - `enquiryConsumer.js` (`locallens.enquiries`) — async seller/customer notification hook (no PII in payloads).
  - `shopConsumer.js` (`locallens.shops`) — O(1) Redis versioned cache invalidation.
  - Dead-Letter Queue (`locallens.dlq`) on unrecoverable errors.
- **Redis Layer** ([redis.js](src/lib/redis.js)) — versioned search cache + rate limiting (degrades gracefully if Redis is unavailable).
- **Express API** ([server.js](src/server.js)) — `GET /health`, `POST /rag/search`, and internal token-protected `POST /rag/reindex/:productId`.

## Quick Start (Local)

1. Start Redpanda + Redis:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d
   ```
2. Copy `infra/.env.infra.example` to `infra/.env.infra` and fill in your credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `INTERNAL_API_TOKEN`).
3. Install dependencies and start:
   ```powershell
   cd workers
   npm.cmd install
   npm.cmd run dev
   ```

## Horizontal Scaling in Production

Deploy the same Docker image ([Dockerfile](Dockerfile)) on Railway / Render / Fly.io / Kubernetes with role toggles:

| Role | Env Flags |
| --- | --- |
| RAG Search API | `RUN_API=true RUN_RELAY=false RUN_CONSUMERS=false` |
| Outbox Relay | `RUN_API=false RUN_RELAY=true RUN_CONSUMERS=false` |
| Kafka Consumers | `RUN_API=false RUN_RELAY=false RUN_CONSUMERS=true` |
| All-in-one (small/dev) | `RUN_API=true RUN_RELAY=true RUN_CONSUMERS=true` |
