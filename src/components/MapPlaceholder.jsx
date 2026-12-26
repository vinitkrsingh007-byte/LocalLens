import { MapPin, Navigation } from 'lucide-react';
import { formatDistance, cn } from '../utils/formatters';

const PIN_POSITIONS = [
  { top: '28%', left: '32%' },
  { top: '22%', left: '66%' },
  { top: '52%', left: '24%' },
  { top: '62%', left: '58%' },
  { top: '38%', left: '76%' },
  { top: '74%', left: '38%' },
];

export default function MapPlaceholder({
  sellers = [],
  selectedId,
  onSelectSeller,
  radiusKm = 5,
  className = '',
}) {
  return (
    <div className={cn('card overflow-hidden', className)}>
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Nearby Radius Map</h3>
          <p className="text-[11px] text-slate-500">
            Within {radiusKm} km · Interactive radius preview
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
          <Navigation className="h-3 w-3" />
          {sellers.length} shops
        </span>
      </div>

      {/* Stylized clean map canvas */}
      <div className="relative h-80 w-full overflow-hidden bg-[#F1F5F9]">
        {/* Subtle street grid */}
        <svg
          className="absolute inset-0 h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <path d="M0 120 Q 180 90 420 140" stroke="#FFFFFF" strokeWidth="8" fill="none" />
          <path d="M90 0 L 140 340" stroke="#FFFFFF" strokeWidth="7" fill="none" />
          <path d="M270 0 L 240 340" stroke="#FFFFFF" strokeWidth="6" fill="none" />
          <path d="M0 240 Q 220 200 440 250" stroke="#FFFFFF" strokeWidth="6" fill="none" />
        </svg>

        {/* Search radius circle */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-brand-400/70 bg-brand-500/5"
          aria-hidden="true"
        />

        {/* User center marker */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          title="Your approximate location"
        >
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 ring-4 ring-white shadow-md" />
        </div>

        {/* Shop pins */}
        {sellers.slice(0, PIN_POSITIONS.length).map((seller, idx) => {
          const pos = PIN_POSITIONS[idx];
          const isSelected = selectedId === seller.id;
          return (
            <button
              key={seller.id}
              type="button"
              onClick={() => onSelectSeller?.(seller)}
              style={{ top: pos.top, left: pos.left }}
              className={cn(
                'group absolute -translate-x-1/2 -translate-y-full transition-transform duration-150',
                isSelected ? 'z-20 scale-110' : 'z-10 hover:z-20 hover:scale-105'
              )}
              title={`${seller.name} (${formatDistance(seller.distanceKm)})`}
            >
              <span
                className={cn(
                  'mb-1 block whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-semibold shadow-sm transition-opacity',
                  isSelected
                    ? 'bg-slate-900 text-white opacity-100'
                    : 'bg-white text-slate-700 opacity-90 ring-1 ring-slate-200 group-hover:opacity-100'
                )}
              >
                {seller.name.split(' ')[0]} · {formatDistance(seller.distanceKm)}
              </span>
              <span
                className={cn(
                  'mx-auto flex h-8 w-8 items-center justify-center rounded-full text-white shadow-md ring-2 ring-white',
                  isSelected
                    ? 'bg-brand-600'
                    : seller.type === 'wholesaler'
                      ? 'bg-slate-800'
                      : 'bg-brand-500'
                )}
              >
                <MapPin className="h-4 w-4" strokeWidth={2.4} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
            Retailer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
            Wholesaler
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-900 ring-2 ring-slate-300" />
            You
          </span>
        </div>
        <span>Interactive pins (sample coords)</span>
      </div>
    </div>
  );
}
