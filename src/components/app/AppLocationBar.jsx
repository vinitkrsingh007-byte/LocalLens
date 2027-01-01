import { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  ChevronDown,
  LocateFixed,
  Loader2,
  X,
  Bell,
  Search,
  Camera,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { saveOfflineLocation } from '../../utils/offlineCache';

/**
 * Blinkit / Flipkart-style sticky dark location + search header for the App.
 */
export default function AppLocationBar({
  locationLabel = '',
  coords = null,
  onLocationChange,
  searchValue = '',
  onSearchChange,
  onSearchSubmit,
  badgeCount = 0,
  showSearch = true,
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [manualInput, setManualInput] = useState(locationLabel);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    setManualInput(locationLabel);
  }, [locationLabel]);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const applyLocation = (nextLabel, nextCoords) => {
    saveOfflineLocation({ label: nextLabel, coords: nextCoords });
    onLocationChange?.({ label: nextLabel, coords: nextCoords });
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError('GPS not supported on this device.');
      return;
    }
    setGeoError('');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        applyLocation('Nearby GPS', nextCoords);
        setLocating(false);
        setOpen(false);
      },
      () => {
        setLocating(false);
        setGeoError('Permission denied. Type your area or PIN below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    applyLocation(cleaned, null);
    setGeoError('');
    setOpen(false);
  };

  const handleSearchForm = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchValue);
    } else {
      const q = searchValue.trim();
      navigate(q ? `/customer/categories?q=${encodeURIComponent(q)}` : '/customer/categories');
    }
  };

  const displayLabel = locationLabel || (coords ? 'Nearby GPS' : 'Set location');

  return (
    <div className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B10]/95 px-4 pb-3 pt-3 backdrop-blur-xl sm:px-6">
      {/* Row 1: Location selector + Notification Bell */}
      <div className="flex items-center justify-between gap-3">
        <div ref={wrapRef} className="relative min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="group flex max-w-full items-center gap-2 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 ring-1 ring-inset ring-violet-400/30">
              <MapPin className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Searching near
              </span>
              <span className="flex items-center gap-1 text-sm font-extrabold text-white">
                <span className="truncate">{displayLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:text-white" />
              </span>
            </span>
          </button>

          {open && (
            <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-white/10 bg-[#15151E] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Choose Area
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
                  aria-label="Close location menu"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleUseGps}
                disabled={locating}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-violet-400 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
                {locating ? 'Detecting GPS...' : 'Use Current GPS Location'}
              </button>

              {geoError && <p className="mt-2 text-[11px] text-amber-300">{geoError}</p>}

              <form onSubmit={handleManualSubmit} className="mt-3 border-t border-white/[0.08] pt-3">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  City, area, or PIN code
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g. Indiranagar / 560038"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-[#0B0B10]"
                  >
                    Set
                  </button>
                </div>
              </form>

              {(locationLabel || coords) && (
                <button
                  type="button"
                  onClick={() => {
                    applyLocation('', null);
                    setManualInput('');
                    setOpen(false);
                  }}
                  className="mt-2.5 w-full text-center text-[11px] font-semibold text-slate-400 hover:text-violet-300"
                >
                  Clear location filter
                </button>
              )}
            </div>
          )}
        </div>

        <Link
          to="/customer/enquiries"
          aria-label="My enquiries & seller replies"
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#15151E] text-slate-200 hover:border-violet-400/40"
        >
          <Bell className="h-4 w-4" />
          {badgeCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-extrabold text-[#0B0B10] ring-2 ring-[#0B0B10]">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </Link>
      </div>

      {/* Row 2: Flipkart/Blinkit-style full-width rounded Search Bar with built-in Camera */}
      {showSearch && (
        <form onSubmit={handleSearchForm} className="relative mt-3 flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search headphones, shoes, lamps, shops..."
            className="w-full rounded-2xl border border-white/10 bg-[#171722] py-2.5 pl-10 pr-12 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
          <button
            type="button"
            onClick={() => navigate('/customer/scan')}
            aria-label="Scan product with camera"
            className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.45)] hover:bg-violet-400"
          >
            <Camera className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
