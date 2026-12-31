import { useState, useRef, useEffect } from 'react';
import { MapPin, LocateFixed, ChevronDown, Loader2, X } from 'lucide-react';
import { cn } from '../utils/formatters';

export default function LocationSelector({
  value = '',
  coords = null,
  onChange,
  onCoordsChange,
  compact = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [manualInput, setManualInput] = useState(value);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    setManualInput(value);
  }, [value]);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError('GPS location is not supported in this browser.');
      return;
    }
    setGeoError('');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        onCoordsChange?.(nextCoords);
        onChange?.('Current GPS Location');
        setLocating(false);
        setOpen(false);
      },
      () => {
        setLocating(false);
        setGeoError('Location permission denied. Enter a city or PIN code below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleApplyManual = (e) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    onChange?.(cleaned);
    onCoordsChange?.(null);
    setGeoError('');
    setOpen(false);
  };

  const displayLabel = value || (coords ? 'Current GPS' : 'Set location');

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#252B29]/15 bg-white text-charcoal transition-all hover:border-brand-600/35 hover:bg-ivory',
          compact ? 'px-3 py-1.5 text-xs font-semibold' : 'px-3.5 py-2 text-xs font-semibold'
        )}
        aria-expanded={open}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
        <span className="max-w-[130px] truncate">{displayLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#252B29]/10 bg-white p-4 shadow-elevated">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">
              Discovery Location
            </h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-muted hover:bg-ivory hover:text-charcoal"
              aria-label="Close location selector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={locating}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-limeaccent-300" />
            )}
            {locating ? 'Detecting location...' : 'Use Current GPS Location'}
          </button>

          {geoError && <p className="mt-2 text-[11px] font-medium text-rose-600">{geoError}</p>}

          <form onSubmit={handleApplyManual} className="mt-3 border-t border-[#252B29]/10 pt-3">
            <label htmlFor="loc-manual" className="mb-1 block text-[11px] font-semibold text-muted">
              City, area, or 6-digit PIN code
            </label>
            <div className="flex gap-1.5">
              <input
                id="loc-manual"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. Bengaluru or 560038"
                className="input-field py-2 text-xs"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-charcoal px-3 py-2 text-xs font-semibold text-white hover:bg-brand-600"
              >
                Set
              </button>
            </div>
          </form>

          {(value || coords) && (
            <button
              type="button"
              onClick={() => {
                onChange?.('');
                onCoordsChange?.(null);
                setManualInput('');
                setOpen(false);
              }}
              className="mt-2.5 w-full text-center text-[11px] font-medium text-muted hover:text-brand-600"
            >
              Clear location filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
