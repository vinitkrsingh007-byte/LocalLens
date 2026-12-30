import { config } from '../config.js';
import { createKafkaConsumer, publishToDlq } from '../lib/kafka.js';
import { bumpCacheVersion } from '../lib/redis.js';

const GROUP_ID = 'locallens-shops-cache';

/**
 * Listens to `locallens.shops` and invalidates Redis search/discovery cache
 * whenever a shop is created, approved, suspended, or updated.
 */
export async function startShopConsumer() {
  const consumer = createKafkaConsumer(GROUP_ID);
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.topics.shops, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const raw = message.value?.toString('utf8') || '';
      try {
        const envelope = JSON.parse(raw);
        const shopId = envelope?.data?.shop_id || envelope?.aggregateId;
        const version = await bumpCacheVersion('catalog');
        console.log(
          `[consumer:shops] ${envelope?.eventType} for ${shopId} -> cache version ${version ?? 'n/a'}`
        );
      } catch (err) {
        console.error('[consumer:shops] Message failed, routing to DLQ:', err?.message || err);
        await publishToDlq({
          sourceTopic: topic,
          groupId: GROUP_ID,
          key: message.key?.toString('utf8'),
          originalValue: raw,
          error: err,
        });
      }
    },
  });

  console.log(`[consumer:shops] Subscribed to ${config.kafka.topics.shops}`);
  return consumer;
}
