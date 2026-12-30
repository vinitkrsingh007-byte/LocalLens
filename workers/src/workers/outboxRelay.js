import { config } from '../config.js';
import { getSupabaseAdmin } from '../lib/supabaseAdmin.js';
import { getKafkaProducer } from '../lib/kafka.js';

/**
 * Transactional Outbox Relay Worker
 * --------------------------------------------------------------------------
 * Atomically claims pending/failed rows from `public.outbox_events` using
 * `FOR UPDATE SKIP LOCKED`, publishes them to Kafka/Redpanda topics with
 * `partition_key` preserving per-shop ordering, and updates delivery status.
 */
export function startOutboxRelay() {
  let stopped = false;
  let timer = null;
  let runningTick = false;

  async function tick() {
    if (stopped || runningTick) return;
    runningTick = true;

    try {
      const supabase = getSupabaseAdmin();
      const { data: events, error } = await supabase.rpc('claim_outbox_events', {
        p_batch_size: config.outbox.batchSize,
      });

      if (error) {
        console.error('[relay] Error claiming outbox events:', error.message);
        return;
      }

      if (!events || events.length === 0) return;

      const producer = await getKafkaProducer();

      for (const evt of events) {
        try {
          await producer.send({
            topic: evt.topic,
            messages: [
              {
                key: evt.partition_key || evt.aggregate_id,
                value: JSON.stringify({
                  id: evt.id,
                  eventType: evt.event_type,
                  aggregateType: evt.aggregate_type,
                  aggregateId: evt.aggregate_id,
                  occurredAt: evt.created_at,
                  data: evt.payload,
                }),
                headers: {
                  'x-event-type': String(evt.event_type),
                  'x-event-id': String(evt.id),
                },
              },
            ],
          });

          await supabase
            .from('outbox_events')
            .update({
              status: 'published',
              published_at: new Date().toISOString(),
              last_error: null,
            })
            .eq('id', evt.id);
        } catch (pubErr) {
          const backoffSeconds = Math.min(300, Math.pow(2, evt.attempts || 1) * 2);
          const nextAvailable = new Date(Date.now() + backoffSeconds * 1000).toISOString();
          await supabase
            .from('outbox_events')
            .update({
              status: 'failed',
              available_at: nextAvailable,
              last_error: String(pubErr?.message || pubErr).slice(0, 900),
            })
            .eq('id', evt.id);

          console.warn(
            `[relay] Failed event ${evt.id} (${evt.topic}), retry in ${backoffSeconds}s`
          );
        }
      }
    } catch (err) {
      console.error('[relay] Unexpected tick error:', err?.message || err);
    } finally {
      runningTick = false;
      if (!stopped) {
        timer = setTimeout(tick, config.outbox.pollIntervalMs);
      }
    }
  }

  console.log(
    `[relay] Started (poll every ${config.outbox.pollIntervalMs}ms, batch=${config.outbox.batchSize})`
  );
  timer = setTimeout(tick, 250);

  return {
    stop: async () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      console.log('[relay] Stopped');
    },
  };
}
