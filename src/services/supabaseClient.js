import { createClient } from '@supabase/supabase-js';

/**
 * Safe Supabase client setup for Vite frontend.
 *
 * Reads ONLY public browser environment variables:
 *   - VITE_SUPABASE_URL
 *   - VITE_SUPABASE_ANON_KEY
 *
 * In isolated test mode (`npm run dev:test` / `vite --mode test`), Vite injects
 * VITE_EXPECTED_SUPABASE_REF and VITE_APP_ENV='test' strictly from .env.test.local.
 * We double-check the URL at runtime so test mode can never point to the main project.
 *
 * Never place a service_role or private secret key in frontend code.
 */
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const expectedRef = (import.meta.env.VITE_EXPECTED_SUPABASE_REF || '').trim();
const isTestMode = import.meta.env.VITE_APP_ENV === 'test';

const hasPlaceholder =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('your-project') ||
  supabaseAnonKey.includes('your-anon-key');

const testRefMismatch =
  Boolean(expectedRef) &&
  supabaseUrl.replace(/\/+$/, '') !== `https://${expectedRef}.supabase.co`;

export const isSupabaseConfigured = !hasPlaceholder && !testRefMismatch;

export const supabaseConfigError = testRefMismatch
  ? `Test mode safety check failed: configured URL does not match expected project ref (${expectedRef}).`
  : hasPlaceholder
    ? isTestMode
      ? 'Supabase test mode is not configured. Copy .env.test.example to .env.test.local and add your LocalLens-Test credentials.'
      : 'Supabase is not configured yet. Copy .env.example to .env.local and add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    : '';

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: isTestMode ? 'locallens-auth-test' : 'locallens-auth',
      },
    })
  : null;
