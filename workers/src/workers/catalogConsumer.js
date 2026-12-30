import { config } from '../config.js';
import { createKafkaConsumer, publishToDlq } from '../lib/kafka.js';
import { deleteProductEmbedding, indexProductEmbedding } from '../services/ragService.js';

const GROUP_ID = 'locallens-catalog-rag';

/**
 * Listens to `locallens.catalog` and keeps `public.product_embeddings` in sync
 * for real-time RAG retrieval.
 */
export async function startCatalogConsumer() {
  const consumer = createKafkaConsumer(GROUP_ID);
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.topics.catalog, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const raw = message.value?.toString('utf8') || '';
      try {
        const envelope = JSON.parse(raw);
        const productId = envelope?.data?.product_id || envelope?.aggregateId;
        if (!productId) return;

        if (envelope.eventType === 'product.deleted') {
          await deleteProductEmbedding(productId);
          console.log(`[consumer:catalog] Deleted embedding for ${productId}`);
        } else if (envelope.eventType === 'product.upserted') {
          if (!config.gemini.apiKey) {
            console.warn('[consumer:catalog] GEMINI_API_KEY missing; skipping embed');
            return;
          }
          const result = await indexProductEmbedding(productId);
          console.log(`[consumer:catalog] ${result.status} embedding for ${productId}`);
        }
      } catch (err) {
        console.error('[consumer:catalog] Message failed, routing to DLQ:', err?.message || err);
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

  console.log(`[consumer:catalog] Subscribed to ${config.kafka.topics.catalog}`);
  return consumer;
}
