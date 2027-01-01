import { useState, useEffect, useCallback } from 'react';
import { loadSavedShopIds, saveSavedShopIds } from '../utils/offlineCache';

const EVENT_NAME = 'locallens:saved-shops-changed';

/**
 * Local device saved-shops list (zero database schema changes required).
 * Syncs across screens inside the same session via a lightweight window event.
 */
export function useSavedShops() {
  const [savedIds, setSavedIds] = useState(() => loadSavedShopIds());

  useEffect(() => {
    const sync = () => setSavedIds(loadSavedShopIds());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleSaved = useCallback((shopId) => {
    if (!shopId) return false;
    const current = loadSavedShopIds();
    const exists = current.includes(shopId);
    const next = exists ? current.filter((id) => id !== shopId) : [shopId, ...current];
    saveSavedShopIds(next);
    setSavedIds(next);
    window.dispatchEvent(new Event(EVENT_NAME));
    return !exists;
  }, []);

  const isSaved = useCallback((shopId) => savedIds.includes(shopId), [savedIds]);

  return { savedIds, isSaved, toggleSaved };
}
