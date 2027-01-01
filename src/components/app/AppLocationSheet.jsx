import { useState, useEffect } from 'react';
import { MapPin, LocateFixed, Loader2, X } from 'lucide-react';
import { saveOfflineLocation } from '../../utils/offlineCache';

/**
 * Light-theme bottom sheet modal for choosing discovery area (GPS or city/PIN).
 * Persists selection to offlineCache.
 */
export default function AppLocationSheet({ open, value = '', coords = null, onClose, onSelect }) {
  const [manualInput, setManualInput] = useState(value);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    if (open) {
      setManualInput(value);
      setGeoError('');
    }
  }, [open, value]);

  if (!open) return null;

  const commit = (label, nextCoords) => {
    saveOfflineLocation({ label, coords: nextCoords });
    onSelect?.({ label, coords: nextCoords });
    onClose?.();
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError('GPS is not supported on this device. Enter your area below.');
      return;
    }
    setGeoError('');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        commit('Current location', {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        setLocating(false);
        setGeoError('Location permission denied. Type your city, area, or PIN code below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    commit(cleaned, null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your location"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">Choose location</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location picker"
            className="grid size-11 place-items-center rounded-full text-muted hover:bg-ivory active:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <LocateFixed size={18} className="text-limeaccent-300" />
          )}
          {locating ? 'Detecting location...' : 'Use current GPS location'}
        </button>

        {geoError && (
          <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {geoError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 border-t border-gray-200 pt-4">
          <label htmlFor="app-loc-input" className="mb-1.5 block text-xs font-semibold text-muted">
            City, area, or 6-digit PIN code
          </label>
          <div className="flex gap-2">
            <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-ivory px-3 focus-within:border-brand-600">
              <MapPin size={18} className="shrink-0 text-brand-600" />
              <input
                id="app-loc-input"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. Indiranagar or 560038"
                className="min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
              />
            </div>
            <button
              type="submit"
              className="h-12 shrink-0 rounded-xl bg-charcoal px-4 text-sm font-semibold text-white active:bg-brand-600"
            >
              Set
            </button>
          </div>
        </form>

        {(value || coords) && (
          <button
            type="button"
            onClick={() => commit('', null)}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold text-muted hover:bg-ivory hover:text-brand-600"
          >
            Show shops from all areas
          </button>
        )}
      </div>
    </div>
  );
}
