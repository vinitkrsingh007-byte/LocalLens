/**
 * Safe localStorage offline cache for LocalLens App.
 * Stores non-sensitive UI state only: last profile summary, search history,
 * and last nearby shop results. Never stores passwords or secret keys.
 */
const KEYS = {
  PROFILE: 'locallens_offline_profile_v1',
  LAST_RESULTS: 'locallens_offline_results_v1',
  SEARCH_HISTORY: 'locallens_offline_searches_v1',
};

function readJson(key, fallback = null) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function saveOfflineProfile(userId, profile) {
  if (!userId || !profile) return;
  writeJson(KEYS.PROFILE, { userId, profile, savedAt: Date.now() });
}

export function loadOfflineProfile(userId) {
  const entry = readJson(KEYS.PROFILE, null);
  if (!entry || !entry.profile) return null;
  if (userId && entry.userId !== userId) return null;
  return entry.profile;
}

export function clearOfflineProfile() {
  try {
    window.localStorage?.removeItem(KEYS.PROFILE);
  } catch {
    // ignore
  }
}

export function saveLastResults(shops) {
  if (!Array.isArray(shops)) return;
  writeJson(KEYS.LAST_RESULTS, { shops: shops.slice(0, 50), savedAt: Date.now() });
}

export function loadLastResults() {
  const entry = readJson(KEYS.LAST_RESULTS, null);
  return Array.isArray(entry?.shops) ? entry.shops : [];
}

export function saveSearchHistory(entries) {
  if (!Array.isArray(entries)) return;
  writeJson(KEYS.SEARCH_HISTORY, entries.slice(0, 15));
}

export function loadSearchHistory(fallback = []) {
  const saved = readJson(KEYS.SEARCH_HISTORY, null);
  return Array.isArray(saved) ? saved : fallback;
}
