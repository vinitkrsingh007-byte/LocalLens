# LocalLens Large-Scale Infrastructure (Phases 6–8)

This folder supports **both** local development (Docker) and cloud deployment (managed free tiers) for Kafka, Redis, PostGIS, and `pgvector` RAG workers.

> **Important:** Vercel Serverless Functions stay responsible for the PWA frontend and short HTTP endpoints (`/api/*`). Always-on Kafka consumers and RAG indexing workers run separately via Node.js (locally in Docker, or hosted on Railway / Render / Fly.io).

## Option A — Local Docker Setup

1. Install **Docker Desktop** for Windows.
2. Start Redpanda (Kafka-compatible), Redpanda Console, and Redis:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d
   ```
3. Open **Redpanda Console** at `http://localhost:8080` to inspect Kafka topics (`locallens.enquiries`, `locallens.shops`, `locallens.catalog`, `locallens.dlq`).
4. Stop services:
   ```powershell
   docker compose -f infra/docker-compose.yml down
   ```

## Option B — Managed Cloud Free Tiers

| Service | Cloud Option | Env Vars |
| --- | --- | --- |
| **PostgreSQL + PostGIS + `pgvector`** | Supabase (already configured!) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Kafka Event Bus** | Redpanda Serverless or Confluent Cloud | `KAFKA_BROKERS`, `KAFKA_USE_SSL=true`, `KAFKA_SASL_*` |
| **Redis Cache / Rate Limiter** | Upstash Redis | `REDIS_URL` |
| **AI & Embeddings (RAG)** | Google Gemini API | `GEMINI_API_KEY`, `GEMINI_EMBEDDING_MODEL` |

Copy [infra/.env.infra.example](.env.infra.example) to `infra/.env.infra` (Git-ignored) when running workers in Phases 7–8. **Never** add `VITE_` prefixes to worker secrets.

## Phase 6 Database Rollout Checklist

1. Apply [20261230000002_phase6_catalog_geo_rag_outbox.sql](../supabase/migrations/20261230000002_phase6_catalog_geo_rag_outbox.sql) to **`LocalLens-Test` (`cwmttgfhwjoqulctzgfx`)** first.
2. Confirm:
   - `postgis` and `vector` extensions enabled in schema `extensions`
   - `public.products`, `public.product_embeddings`, `public.outbox_events` exist with RLS enabled
   - `storage.buckets` contains `product-images` (public, 5 MB) and `enquiry-scans` (private, 5 MB)
   - `public.find_nearby_shops` and `public.search_products_hybrid` exist
   - `public.claim_outbox_events` is revoked from `PUBLIC`, `anon`, and `authenticated`
3. Only after verification, apply to the main Supabase project.
