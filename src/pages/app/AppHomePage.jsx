import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  ChevronDown,
  Bell,
  Search,
  Camera,
  Smartphone,
  Footprints,
  UtensilsCrossed,
  Lamp,
  Headphones,
  ShoppingBasket,
  Package,
  Wrench,
  Store,
  ChevronRight,
  WifiOff,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import AppLocationSheet from '../../components/app/AppLocationSheet';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import {
  loadLastResults,
  saveLastResults,
  loadOfflineLocation,
  loadOfflineEnquiries,
  saveOfflineEnquiries,
} from '../../utils/offlineCache';

// Mapped to the real routes in src/routes/AppRoutes.jsx
const ROUTES = {
  home: '/customer/home',
  categories: '/customer/categories',
  scan: '/customer/scan',
  enquiries: '/customer/enquiries',
  profile: '/profile',
  search: '/customer/categories',
  alerts: '/customer/enquiries',
  shop: (id) => `/shop/${id}`,
};

const CATEGORIES = [
  ['Electronics', Smartphone, 'bg-sky-100'],
  ['Footwear', Footprints, 'bg-orange-100'],
  ['Kitchen', UtensilsCrossed, 'bg-amber-100'],
  ['Home decor', Lamp, 'bg-emerald-100'],
  ['Audio', Headphones, 'bg-violet-100'],
  ['Grocery', ShoppingBasket, 'bg-lime-100'],
  ['Lifestyle', Package, 'bg-rose-100'],
  ['Tools & hardware', Wrench, 'bg-cyan-100'],
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export default function AppHomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState(() => loadOfflineLocation());
  const [locationOpen, setLocationOpen] = useState(false);

  const [shops, setShops] = useState(() => loadLastResults());
  const [enquiries, setEnquiries] = useState(() => loadOfflineEnquiries());
  const [loading, setLoading] = useState(() => loadLastResults().length === 0);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setErrorMsg('');
    if (!isOnline) {
      setShops(loadLastResults());
      setEnquiries(loadOfflineEnquiries());
      setLoading(false);
      return;
    }

    try {
      setLoading((prev) => prev || shops.length === 0);
      const [activeShops, myEnquiries] = await Promise.all([
        shopsService.listActiveShops(),
        user?.id ? enquiryService.listCustomerEnquiries(user.id).catch(() => []) : Promise.resolve([]),
      ]);

      setShops(activeShops);
      saveLastResults(activeShops);
      setEnquiries(myEnquiries);
      saveOfflineEnquiries(myEnquiries);
    } catch (err) {
      const cached = loadLastResults();
      if (cached.length > 0) {
        setShops(cached);
      } else {
        setErrorMsg(err?.message || 'Could not load nearby shops right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [isOnline, user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id) && isOnline,
    onChange: loadData,
  });

  const visibleShops = useMemo(() => {
    const areaFilter =
      location.label && !location.coords ? location.label.trim().toLowerCase() : '';

    return shops
      .map((shop) => {
        const dist =
          location.coords && shop.latitude != null && shop.longitude != null
            ? haversineKm(location.coords.lat, location.coords.lng, shop.latitude, shop.longitude)
            : shop.distanceKm;
        return {
          ...shop,
          area: shop.city || shop.address || '',
          distanceKm: dist,
        };
      })
      .filter((shop) => {
        if (!areaFilter) return true;
        return `${shop.name} ${shop.area} ${shop.address || ''}`
          .toLowerCase()
          .includes(areaFilter);
      })
      .sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
        if (Boolean(a.verified) !== Boolean(b.verified)) return a.verified ? -1 : 1;
        return 0;
      });
  }, [shops, location]);

  const confirmedCount = useMemo(
    () => enquiries.filter((e) => e.status === 'confirmed').length,
    [enquiries]
  );

  const search = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`${ROUTES.search}?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate(ROUTES.categories);
    }
  };

  return (
    <AppShell role="customer" hideHeader>
      {/* Top Location Header (single instance) */}
      <header className="bg-brand-600 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="min-h-[44px] min-w-0 flex-1 text-left"
          >
            <span className="block font-display text-lg font-extrabold leading-tight">
              Shops near you
            </span>
            <span className="flex items-center gap-1 text-sm text-white/80">
              <MapPin size={14} className="shrink-0" />
              <span className="truncate">{location.label || 'Set your location'}</span>
              <ChevronDown size={14} className="shrink-0" />
            </span>
          </button>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => navigate(ROUTES.alerts)}
            className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white/10 active:bg-white/20"
          >
            <Bell size={20} />
            {confirmedCount > 0 && (
              <span className="absolute right-1.5 top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-limeaccent-300 px-1 text-[10px] font-extrabold text-brand-600">
                {confirmedCount > 9 ? '9+' : confirmedCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Sticky Search Bar with Camera Shortcut */}
      <div className="sticky top-0 z-20 bg-brand-600 px-4 pb-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <form onSubmit={search} className="flex h-12 items-center gap-2 rounded-xl bg-white pl-3 pr-1">
          <Search size={20} className="shrink-0 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for shoes, lamps..."
            aria-label="Search products"
            className="min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
          />
          <button
            type="button"
            aria-label="Search with camera"
            onClick={() => navigate(ROUTES.scan)}
            className="grid size-10 shrink-0 place-items-center rounded-lg bg-limeaccent-300 text-brand-600 active:bg-limeaccent-400"
          >
            <Camera size={20} />
          </button>
        </form>
      </div>

      {/* Offline notice */}
      {!isOnline && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
          <WifiOff size={16} className="shrink-0 text-amber-700" />
          <span>You’re offline — showing saved shops.</span>
        </div>
      )}

      {/* Hero Scan Banner */}
      <section className="mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-limeaccent-100 p-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-extrabold leading-tight text-brand-600">
            Snap it. Find it nearby.
          </h1>
          <p className="mt-1 text-sm text-brand-700">Local shops confirm if it is in stock.</p>
          <button
            type="button"
            onClick={() => navigate(ROUTES.scan)}
            className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700"
          >
            Scan a product
          </button>
        </div>
        <Camera size={56} strokeWidth={1.25} className="shrink-0 text-brand-600" />
      </section>

      {/* Shop by Category (4x2 grid) */}
      <section className="mt-6 px-4">
        <h2 className="font-display text-lg font-bold text-charcoal">Shop by category</h2>
        <div className="mt-3 grid grid-cols-4 gap-x-3 gap-y-4">
          {CATEGORIES.map(([name, Icon, tint]) => (
            <button
              key={name}
              type="button"
              onClick={() => navigate(`${ROUTES.search}?category=${encodeURIComponent(name)}`)}
              className="min-w-0 active:scale-95"
            >
              <span className={`grid aspect-square place-items-center rounded-2xl ${tint}`}>
                <Icon size={30} strokeWidth={1.5} className="text-brand-600" />
              </span>
              <span className="mt-1.5 block text-xs font-medium leading-tight text-charcoal">
                {name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Verified Shops Nearby */}
      <section className="mt-7 px-4 pb-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-charcoal">Verified shops nearby</h2>
          {isOnline && !loading && (
            <button
              type="button"
              onClick={loadData}
              aria-label="Refresh shops"
              className="grid size-11 place-items-center rounded-full text-brand-600 active:bg-brand-50"
            >
              <RefreshCw size={18} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="mt-3 space-y-3" aria-busy="true" aria-label="Loading nearby shops">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-gray-100" />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="mt-3 rounded-2xl bg-rose-50 p-6 text-center">
            <AlertCircle size={32} className="mx-auto text-rose-600" />
            <p className="mt-2 font-semibold text-charcoal">Could not load shops</p>
            <p className="mt-1 text-sm text-muted">{errorMsg}</p>
            <button
              type="button"
              onClick={loadData}
              className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700"
            >
              Try again
            </button>
          </div>
        ) : visibleShops.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-ivory p-6 text-center">
            <Store size={36} className="mx-auto text-muted" />
            <p className="mt-2 font-semibold text-charcoal">No shops here yet</p>
            <p className="text-sm text-muted">Try another location to see more shops.</p>
            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              className="mt-3 h-11 rounded-lg border border-brand-600 px-4 text-sm font-semibold text-brand-600 active:bg-brand-50"
            >
              Change location
            </button>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {visibleShops.map((shop) => (
              <li key={shop.id}>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.shop(shop.id))}
                  className="flex min-h-[76px] w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 text-left active:bg-ivory"
                >
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Store size={26} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-charcoal">{shop.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {[shop.category, shop.area].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  {shop.distanceKm != null && (
                    <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600">
                      {shop.distanceKm} km
                    </span>
                  )}
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AppLocationSheet
        open={locationOpen}
        value={location.label}
        coords={location.coords}
        onClose={() => setLocationOpen(false)}
        onSelect={setLocation}
      />
    </AppShell>
  );
}
