import { useState, useEffect } from 'react';

/**
 * Persists UI-only preferences/state in localStorage (not a backend store).
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore storage quota or privacy-mode errors in UI preview mode.
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}
