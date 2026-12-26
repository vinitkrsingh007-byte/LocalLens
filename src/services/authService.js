/**
 * Auth service contract — Phase 2 Supabase integration target.
 * Phase 1 keeps all navigation client-side with no fake backend auth.
 */
import { createNotConnectedError } from './apiConfig';

export const authService = {
  async signIn() {
    throw createNotConnectedError('Supabase Authentication');
  },
  async signUp() {
    throw createNotConnectedError('Supabase Authentication');
  },
  async signOut() {
    throw createNotConnectedError('Supabase Authentication');
  },
  async getCurrentSession() {
    return null;
  },
};
