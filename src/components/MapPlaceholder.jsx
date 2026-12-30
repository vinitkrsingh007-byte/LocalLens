import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, LocateFixed, Loader2 } from 'lucide-react';
import { formatDistance, cn } from '../utils/formatters';

// Default center (India overview) used only when no shop or user GPS coordinates exist
const DEFAULT_CENTER = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidCoord(lat, lng) {
  return (
    lat !== null &&
    lat !== undefined &&
    lng !== null &&
    lng !== undefined &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Number(lat) >= -90 &&
    Number(lat) <= 90 &&
    Number(lng) >= -180 &&
    Number(lng) <= 180
  );
}

function createShopPinIcon({ type, selected }) {
  const bg = selected ? '#be123c' : type === 'wholesaler' ? '#0f172a' : '#e11d48';
  const size = selected ? 34 : 28;
  return L.divIcon({
    className: 'locallens-shop-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 2],
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;
      background:${bg};transform:rotate(-45deg);border:2.5px solid #ffffff;
      box-shadow:0 4px 12px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;
    "><div style="
      width:${Math.round(size * 0.34)}px;height:${Math.round(size * 0.34)}px;
      border-radius:9999px;background:#ffffff;transform:rotate(45deg);
    "></div></div>`,
  });
}

function createUserDotIcon() {
  return L.divIcon({
    className: 'locallens-user-dot',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="
      width:18px;height:18px;border-radius:9999px;background:#2563eb;
      border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.22);
    "></div>`,
  });
}

export default function MapPlaceholder({
  sellers = [],
  selectedId,
  onSelectSeller,
  userCoords = null,
  onLocateMe,
  locating = false,
  radiusKm = 5,
  variant = 'card',
  className = '',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  const mappedSellers = sellers.filter((s) => isValidCoord(s.latitude, s.longitude));

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: variant !== 'fullbleed',
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [variant]);

  // Update markers, user GPS dot, radius circle, and bounds
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = [];

    if (userCoords && isValidCoord(userCoords.lat, userCoords.lng)) {
      const uLat = Number(userCoords.lat);
      const uLng = Number(userCoords.lng);
      bounds.push([uLat, uLng]);

      L.circle([uLat, uLng], {
        radius: Math.max(0.5, Number(radiusKm) || 5) * 1000,
        color: '#e11d48',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#e11d48',
        fillOpacity: 0.06,
      }).addTo(layer);

      L.marker([uLat, uLng], { icon: createUserDotIcon() })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(layer);
    }

    for (const seller of mappedSellers) {
      const lat = Number(seller.latitude);
      const lng = Number(seller.longitude);
      bounds.push([lat, lng]);

      const isSelected = selectedId === seller.id;
      const distText =
        seller.distanceKm != null ? ` · ${escapeHtml(formatDistance(seller.distanceKm))}` : '';
      const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;

      const marker = L.marker([lat, lng], {
        icon: createShopPinIcon({ type: seller.type, selected: isSelected }),
        zIndexOffset: isSelected ? 1000 : 0,
      });

      marker.bindPopup(`
        <div style="min-width:170px;font-family:system-ui,-apple-system,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:#0f172a;">${escapeHtml(seller.name)}</div>
          <div style="font-size:11px;color:#64748b;margin-top:2px;">
            ${escapeHtml(seller.type === 'wholesaler' ? 'Wholesaler' : 'Retailer')}${distText}
          </div>
          <div style="font-size:11px;color:#475569;margin-top:4px;">${escapeHtml(seller.address || seller.city || '')}</div>
          <a href="${dirUrl}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:7px;font-size:11px;font-weight:600;color:#e11d48;text-decoration:none;">
            Open Directions &rarr;
          </a>
        </div>
      `);

      marker.on('click', () => {
        onSelectSeller?.(seller);
      });

      marker.addTo(layer);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 14, { animate: true });
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, {
        paddingTopLeft: variant === 'fullbleed' ? [430, 60] : [38, 38],
        paddingBottomRight: [38, 38],
        maxZoom: 15,
      });
    } else {
      map.setView(variant === 'fullbleed' ? [22.5, 72] : DEFAULT_CENTER, DEFAULT_ZOOM);
    }
  }, [sellers, selectedId, userCoords, radiusKm, variant]);

  if (variant === 'fullbleed') {
    return (
      <div className={cn('relative h-full w-full bg-[#E8EEF5]', className)}>
        <div ref={containerRef} className="z-0 h-full w-full" />
      </div>
    );
  }

  return (
    <div className={cn('card overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">Live Local Store Map</h3>
          <p className="truncate text-[11px] text-slate-500">
            {mappedSellers.length} pinned of {sellers.length} active{' '}
            {sellers.length === 1 ? 'shop' : 'shops'}
            {userCoords ? ` · ${radiusKm} km radius` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onLocateMe && (
            <button
              type="button"
              onClick={onLocateMe}
              disabled={locating}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              title="Find my location"
            >
              {locating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <LocateFixed className="h-3 w-3 text-brand-600" />
              )}
              {userCoords ? 'GPS On' : 'Locate'}
            </button>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
            <Navigation className="h-3 w-3" />
            {mappedSellers.length}
          </span>
        </div>
      </div>

      {/* Real Interactive Leaflet Map */}
      <div className="relative h-80 w-full bg-[#F1F5F9]">
        <div ref={containerRef} className="z-0 h-full w-full" />
      </div>

      {mappedSellers.length === 0 && !userCoords && (
        <div className="border-t border-slate-100 bg-brand-50/50 px-4 py-2 text-center text-[11px] text-slate-600">
          No store pins yet — sellers can tap <strong>Use Current GPS</strong> in Shop Info to
          appear on this map.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
            Retailer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
            Wholesaler
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            You
          </span>
        </div>
        <span>OpenStreetMap · Live pins</span>
      </div>
    </div>
  );
}
