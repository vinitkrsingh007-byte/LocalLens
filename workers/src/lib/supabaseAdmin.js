import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

let client = null;

export function getSupabaseAdmin() {
  if (client) return client;
  if (!config.supabase.url || !config.supabase.serviceRoleKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in worker environment.'
    );
  }
  client = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return client;
}

export function isSupabaseAdminConfigured() {
  return Boolean(config.supabase.url && config.supabase.serviceRoleKey);
}
