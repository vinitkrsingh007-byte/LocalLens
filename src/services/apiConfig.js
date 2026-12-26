/**
 * Central API configuration.
 * Supabase client activates automatically when VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are provided in .env.local (never committed).
 * Gemini / AI vision endpoints remain unconfigured until integrated.
 */
import { isSupabaseConfigured } from './supabaseClient';

export const API_CONFIG = {
  phase: 2,
  mode: isSupabaseConfigured ? 'supabase-connected' : 'ui-preview',
  supabaseEnabled: isSupabaseConfigured,
  aiVisionEnabled: false,
  baseUrl: '',
};

export function createNotConnectedError(serviceName) {
  const err = new Error(
    `${serviceName} is not configured yet. Add your local credentials to .env.local to enable it.`
  );
  err.code = 'SUPABASE_NOT_CONFIGURED';
  return err;
}
