import { config } from '../config.js';
import { createKafkaConsumer, publishToDlq } from '../lib/kafka.js';

const GROUP_ID = 'locallens-enquiries-processor';

/**
 * Listens to `locallens.enquiries` for async matching, push/email notifications,
 * and analytics pipelines. Intentionally handles NO customer phone/email PII.
 */
export async function startEnquiryConsumer() {
  const consumer = createKafkaConsumer(GROUP_ID);
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.topics.enquiries, fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const raw = message.value?.toString('utf8') || '';
      try {
        const envelope = JSON.parse(raw);
        const eventType = envelope?.eventType;
        const data = envelope?.data || {};

        switch (eventType) {
          case 'enquiry.created':
            // Plug in FCM / Web Push / Resend / WhatsApp seller alert adapter here
            console.log(
              `[consumer:enquiries] New enquiry ${data.enquiry_id} queued for shop ${data.shop_id}`
            );
            break;
          case 'seller.responded':
            // Plug in customer real-time push alert (YES/NO + quote ready)
            console.log(
              `[consumer:enquiries] Seller responded (${data.availability ? 'YES' : 'NO'}) on ${data.enquiry_id}`
            );
            break;
          case 'enquiry.status_changed':
            console.log(
              `[consumer:enquiries] Status ${data.old_status} -> ${data.new_status} on ${data.enquiry_id}`
            );
            break;
          default:
            break;
        }
      } catch (err) {
        console.error('[consumer:enquiries] Message failed, routing to DLQ:', err?.message || err);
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

  console.log(`[consumer:enquiries] Subscribed to ${config.kafka.topics.enquiries}`);
  return consumer;
}
