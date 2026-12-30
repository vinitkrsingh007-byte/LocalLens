import { startCatalogConsumer } from './catalogConsumer.js';
import { startEnquiryConsumer } from './enquiryConsumer.js';
import { startShopConsumer } from './shopConsumer.js';
import { disconnectKafkaProducer } from '../lib/kafka.js';
import { disconnectRedis } from '../lib/redis.js';
import { assertConfigSummary } from '../config.js';

console.log('[consumers-entry] Config:', assertConfigSummary());

const consumers = await Promise.all([
  startCatalogConsumer(),
  startEnquiryConsumer(),
  startShopConsumer(),
]);

async function shutdown() {
  await Promise.allSettled(consumers.map((c) => c.disconnect()));
  await disconnectKafkaProducer();
  await disconnectRedis();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
