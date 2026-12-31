# LocalLens — Spring AI Service (Java 21 + Spring Boot 3.4 + Spring AI 1.1.2)

Enterprise AI/RAG microservice sitting cleanly alongside the React PWA, Supabase (`pgvector` + PostGIS), Redis, and Kafka/Redpanda.

## Features
- **Spring AI `ChatClient` + `VectorStore` (`pgvector`)** — semantic retrieval + grounded answers strictly from local shop inventory
- **Gemini OpenAI-compatible OR OpenAI** — uses `GEMINI_API_KEY` out of the box (no extra key needed)
- **Spring Kafka Consumer** — listens to `locallens.catalog` & `locallens.enquiries` emitted by the Phase 6 transactional outbox
- **Security** — zero hardcoded secrets, strict CORS allowlist, timing-safe `INTERNAL_API_TOKEN` check (fails closed if unset), `initialize-schema=false` so Supabase migrations stay untouched

## Environment Variables
| Variable | Purpose |
| --- | --- |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL (Supabase pooler or local Docker) |
| `SPRING_DATASOURCE_USERNAME` | DB username |
| `SPRING_DATASOURCE_PASSWORD` | DB password |
| `GEMINI_API_KEY` | Gemini API key (or set `OPENAI_API_KEY` + `SPRING_AI_BASE_URL`) |
| `KAFKA_BROKERS` | Local `localhost:19092` or cloud Redpanda/Confluent broker |
| `REDIS_URL` | Local `redis://localhost:6379` or Upstash Redis |
| `INTERNAL_API_TOKEN` | Secret Bearer token required for `POST /api/v1/rag/index` |

## Run with Maven (requires Maven + Java 21)
```powershell
cd spring-ai-service
mvn spring-boot:run
```

## Run with Docker
```powershell
docker build -t locallens-spring-ai ./spring-ai-service
docker run -p 8090:8090 --env-file infra/.env.infra locallens-spring-ai
```

## Endpoints
- `GET /api/v1/health`
- `POST /api/v1/rag/search` (`{ "query": "...", "topK": 8, "includeAnswer": true }`)
- `POST /api/v1/rag/index` (Bearer `INTERNAL_API_TOKEN` required)
