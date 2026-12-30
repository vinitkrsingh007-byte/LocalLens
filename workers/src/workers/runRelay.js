import { startOutboxRelay } from './outboxRelay.js';
import { disconnectKafkaProducer } from '../lib/kafka.js';
import { assertConfigSummary } from '../config.js';

console.log('[relay-entry] Config:', assertConfigSummary());
const relay = startOutboxRelay();

async function shutdown() {
  await relay.stop();
  await disconnectKafkaProducer();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
