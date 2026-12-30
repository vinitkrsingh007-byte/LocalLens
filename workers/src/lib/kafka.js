import { Kafka, logLevel } from 'kafkajs';
import { config } from '../config.js';

let kafkaInstance = null;
let sharedProducer = null;

function buildKafka() {
  if (kafkaInstance) return kafkaInstance;

  const sasl =
    config.kafka.saslUsername && config.kafka.saslPassword
      ? {
          mechanism: config.kafka.saslMechanism,
          username: config.kafka.saslUsername,
          password: config.kafka.saslPassword,
        }
      : undefined;

  kafkaInstance = new Kafka({
    clientId: config.kafka.clientId,
    brokers: config.kafka.brokers,
    ssl: config.kafka.useSsl,
    sasl,
    logLevel: logLevel.WARN,
    retry: {
      initialRetryTime: 300,
      retries: 8,
    },
  });

  return kafkaInstance;
}

export async function getKafkaProducer() {
  if (sharedProducer) return sharedProducer;
  const kafka = buildKafka();
  const producer = kafka.producer({
    allowAutoTopicCreation: true,
    idempotent: true,
  });
  await producer.connect();
  sharedProducer = producer;
  return sharedProducer;
}

export function createKafkaConsumer(groupId) {
  const kafka = buildKafka();
  return kafka.consumer({
    groupId,
    sessionTimeout: 30000,
    heartbeatInterval: 3000,
  });
}

/**
 * Publishes a poison / unprocessable message to the Dead-Letter Queue topic
 * so consumers never block a partition indefinitely.
 */
export async function publishToDlq({ sourceTopic, groupId, key, originalValue, error }) {
  try {
    const producer = await getKafkaProducer();
    await producer.send({
      topic: config.kafka.topics.dlq,
      messages: [
        {
          key: key ? String(key) : undefined,
          value: JSON.stringify({
            sourceTopic,
            groupId,
            error: String(error?.message || error).slice(0, 500),
            failedAt: new Date().toISOString(),
            originalValue: String(originalValue || '').slice(0, 8000),
          }),
        },
      ],
    });
  } catch (dlqErr) {
    console.error('[kafka:dlq] Failed to publish DLQ message:', dlqErr?.message || dlqErr);
  }
}

export async function disconnectKafkaProducer() {
  if (!sharedProducer) return;
  try {
    await sharedProducer.disconnect();
  } finally {
    sharedProducer = null;
  }
}
