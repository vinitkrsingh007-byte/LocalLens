import { config, assertConfigSummary } from './config.js';
import { createApiApp } from './server.js';
import { disconnectKafkaProducer } from './lib/kafka.js';
import { disconnectRedis, getRedisClient } from './lib/redis.js';
import { startOutboxRelay } from './workers/outboxRelay.js';
import { startCatalogConsumer } from './workers/catalogConsumer.js';
import { startEnquiryConsumer } from './workers/enquiryConsumer.js';
import { startShopConsumer } from './workers/shopConsumer.js';

console.log('[locallens-workers] Starting with config:', assertConfigSummary());

if (config.redis.url) {
  getRedisClient();
}

let server = null;
let relay = null;
const consumers = [];

if (config.runApi) {
  const app = createApiApp();
  server = app.listen(config.port, () => {
    console.log(`[api] Listening on http://localhost:${config.port}`);
  });
}

if (config.runRelay) {
  relay = startOutboxRelay();
}

if (config.runConsumers) {
  try {
    const started = await Promise.all([
      startCatalogConsumer(),
      startEnquiryConsumer(),
      startShopConsumer(),
    ]);
    consumers.push(...started);
  } catch (err) {
    console.error('[consumers] Failed to connect to Kafka broker:', err?.message || err);
    if (!config.runApi) {
      process.exit(1);
    }
    console.warn('[consumers] API remains online; restart workers once Kafka is reachable.');
  }
}

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[locallens-workers] Received ${signal}, shutting down...`);

  if (relay) await relay.stop();
  await Promise.allSettled(consumers.map((c) => c.disconnect()));
  await disconnectKafkaProducer();
  await disconnectRedis();

  if (server) {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  } else {
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
