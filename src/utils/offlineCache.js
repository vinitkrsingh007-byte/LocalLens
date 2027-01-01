/**
 * Safe localStorage offline cache for LocalLens App.
 * Stores non-sensitive UI state only: last profile summary, search history,
 * and last nearby shop results. Never stores passwords or secret keys.
 */
const KEYS = {
  PROFILE: 'locallens_offline_profile_v1',
  LAST_RESULTS: 'locallens_offline_results_v1',
  SEARCH_HISTORY: 'locallens_offline_searches_v1',
  LOCATION: 'locallens_offline_location_v1',
  PRODUCTS: 'locallens_offline_products_v1',
  ENQUIRIES: 'locallens_offline_enquiries_v1',
  SAVED_SHOPS: 'locallens_saved_shops_v1',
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

export function saveOfflineLocation(location) {
  if (!location) return;
  writeJson(KEYS.LOCATION, {
    label: location.label || '',
    coords: location.coords || null,
    savedAt: Date.now(),
  });
}

export function loadOfflineLocation() {
  const entry = readJson(KEYS.LOCATION, null);
  if (!entry) return { label: '', coords: null };
  return {
    label: typeof entry.label === 'string' ? entry.label : '',
    coords:
      entry.coords && typeof entry.coords.lat === 'number' && typeof entry.coords.lng === 'number'
        ? entry.coords
        : null,
  };
}

export function saveOfflineProducts(products) {
  if (!Array.isArray(products)) return;
  writeJson(KEYS.PRODUCTS, { products: products.slice(0, 60), savedAt: Date.now() });
}

export function loadOfflineProducts() {
  const entry = readJson(KEYS.PRODUCTS, null);
  return Array.isArray(entry?.products) ? entry.products : [];
}

export function saveOfflineEnquiries(enquiries) {
  if (!Array.isArray(enquiries)) return;
  writeJson(KEYS.ENQUIRIES, { enquiries: enquiries.slice(0, 40), savedAt: Date.now() });
}

export function loadOfflineEnquiries() {
  const entry = readJson(KEYS.ENQUIRIES, null);
  return Array.isArray(entry?.enquiries) ? entry.enquiries : [];
}

export function loadSavedShopIds() {
  const ids = readJson(KEYS.SAVED_SHOPS, []);
  return Array.isArray(ids) ? ids : [];
}

export function saveSavedShopIds(ids) {
  if (!Array.isArray(ids)) return;
  writeJson(KEYS.SAVED_SHOPS, Array.from(new Set(ids)).slice(0, 100));
}
