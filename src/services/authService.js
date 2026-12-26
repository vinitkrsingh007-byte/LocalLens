/**
 * Authentication service powered by Supabase Auth.
 * Gracefully guards calls when local environment credentials are not set yet.
 */
import { supabase, isSupabaseConfigured, supabaseConfigError } from './supabaseClient';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    const err = new Error(supabaseConfigError);
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }
  return supabase;
}

export const authService = {
  isConfigured: isSupabaseConfigured,

  async signIn({ email, password }) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return data;
  },

  async signUp({ email, password, metadata = {}, emailRedirectTo }) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: metadata,
        emailRedirectTo: emailRedirectTo || `${window.location.origin}/login`,
      },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!isSupabaseConfigured || !supabase) {
      return { error: null };
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { error: null };
  },

  async getCurrentSession() {
    if (!isSupabaseConfigured || !supabase) {
      return null;
    }
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async getCurrentUser() {
    if (!isSupabaseConfigured || !supabase) {
      return null;
    }
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  },

  async fetchProfile(userId) {
    if (!userId) return null;
    const client = requireSupabase();
    const { data, error } = await client
      .from('profiles')
      .select('id, role, full_name, email, phone, avatar_url, is_active')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async resetPassword(email, redirectTo) {
    const client = requireSupabase();
    const { data, error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectTo || `${window.location.origin}/login`,
    });
    if (error) throw error;
    return data;
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) {
      return { unsubscribe: () => {} };
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return subscription;
  },
};
