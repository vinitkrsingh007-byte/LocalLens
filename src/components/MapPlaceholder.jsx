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

function createShopPinIcon({ type, selected, dark = false }) {
  if (dark) {
    const bg = selected ? '#A78BFA' : type === 'wholesaler' ? '#334155' : '#8B5CF6';
    const size = selected ? 38 : 30;
    return L.divIcon({
      className: 'locallens-shop-pin',
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size + 2],
      html: `<div style="
        width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;
        background:${bg};transform:rotate(-45deg);border:2.5px solid #0B0B10;
        box-shadow:0 0 18px ${selected ? 'rgba(167,139,250,0.75)' : 'rgba(139,92,246,0.55)'};
        display:flex;align-items:center;justify-content:center;
      "><div style="
        width:${Math.round(size * 0.34)}px;height:${Math.round(size * 0.34)}px;
        border-radius:9999px;background:#FFFFFF;transform:rotate(45deg);
      "></div></div>`,
    });
  }

  const bg = selected ? '#123D32' : type === 'wholesaler' ? '#252B29' : '#123D32';
  const dot = selected ? '#B7E36B' : '#FFFFFF';
  const ring = selected ? '#B7E36B' : '#FFFFFF';
  const size = selected ? 36 : 28;
  return L.divIcon({
    className: 'locallens-shop-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 2],
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;
      background:${bg};transform:rotate(-45deg);border:2.5px solid ${ring};
      box-shadow:0 4px 14px rgba(18,61,50,0.34);display:flex;align-items:center;justify-content:center;
    "><div style="
      width:${Math.round(size * 0.34)}px;height:${Math.round(size * 0.34)}px;
      border-radius:9999px;background:${dot};transform:rotate(45deg);
    "></div></div>`,
  });
}

function createUserDotIcon(dark = false) {
  if (dark) {
    return L.divIcon({
      className: 'locallens-user-dot',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      html: `<div style="
        width:18px;height:18px;border-radius:9999px;background:#A78BFA;
        border:3px solid #0B0B10;box-shadow:0 0 0 8px rgba(139,92,246,0.32);
      "></div>`,
    });
  }
  return L.divIcon({
    className: 'locallens-user-dot',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="
      width:18px;height:18px;border-radius:9999px;background:#B7E36B;
      border:3px solid #123D32;box-shadow:0 0 0 7px rgba(183,227,107,0.35);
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
  theme = 'light',
  className = '',
}) {
  const isDark = theme === 'dark';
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

    if (!isDark) {
      L.control.zoom({ position: 'bottomright' }).addTo(map);
    }

    const primaryTileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    const fallbackTileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
    const attribution = isDark
      ? '&copy; OpenStreetMap &copy; CARTO'
      : '&copy; OpenStreetMap &copy; CARTO';

    let usedFallback = false;
    let errorCount = 0;
    const primaryLayer = L.tileLayer(primaryTileUrl, {
      maxZoom: 19,
      subdomains: 'abcd',
      attribution,
    }).addTo(map);

    primaryLayer.on('tileerror', () => {
      errorCount += 1;
      if (!usedFallback && !isDark && errorCount >= 3) {
        usedFallback = true;
        L.tileLayer(fallbackTileUrl, {
          maxZoom: 19,
          attribution: '&copy; Esri',
        }).addTo(map);
      }
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [variant, isDark]);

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
        color: isDark ? '#A78BFA' : '#123D32',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: isDark ? '#8B5CF6' : '#B7E36B',
        fillOpacity: isDark ? 0.16 : 0.14,
      }).addTo(layer);

      L.marker([uLat, uLng], { icon: createUserDotIcon(isDark) })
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
        icon: createShopPinIcon({ type: seller.type, selected: isSelected, dark: isDark }),
        zIndexOffset: isSelected ? 1000 : 0,
      });

      const titleColor = isDark ? '#F8FAFC' : '#0f172a';
      const subColor = isDark ? '#94A3B8' : '#64748b';
      const bodyColor = isDark ? '#CBD5E1' : '#475569';
      const linkColor = isDark ? '#A78BFA' : '#123D32';

      marker.bindPopup(`
        <div style="min-width:170px;font-family:system-ui,-apple-system,sans-serif;">
          <div style="font-weight:700;font-size:13px;color:${titleColor};">${escapeHtml(seller.name)}</div>
          <div style="font-size:11px;color:${subColor};margin-top:2px;">
            ${escapeHtml(seller.type === 'wholesaler' ? 'Wholesaler' : 'Retailer')}${distText}
          </div>
          <div style="font-size:11px;color:${bodyColor};margin-top:4px;">${escapeHtml(seller.address || seller.city || '')}</div>
          <a href="/shop/${encodeURIComponent(seller.id)}"
             style="display:inline-block;margin-top:7px;margin-right:10px;font-size:11px;font-weight:700;color:${linkColor};text-decoration:none;">
            View Shop &rarr;
          </a>
          <a href="${dirUrl}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:7px;font-size:11px;font-weight:600;color:${subColor};text-decoration:none;">
            Directions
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
        paddingTopLeft: variant === 'fullbleed' ? [36, 48] : [38, 38],
        paddingBottomRight: variant === 'fullbleed' ? [36, 220] : [38, 38],
        maxZoom: 15,
      });
    } else {
      map.setView(variant === 'fullbleed' ? [22.5, 78.9] : DEFAULT_CENTER, DEFAULT_ZOOM);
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#252B29]/10 bg-[#F7F7F0] px-4 py-2.5 text-[11px] text-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
            Retailer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-charcoal" />
            Wholesaler
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-limeaccent-300 ring-2 ring-brand-600" />
            You
          </span>
        </div>
        <span>OpenStreetMap · Live pins</span>
      </div>
    </div>
  );
}
