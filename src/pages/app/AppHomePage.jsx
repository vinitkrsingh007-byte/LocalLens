import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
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
  Clock,
  Map,
  CheckCircle2,
  Sparkles,
  Menu,
  Heart,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import AppLocationSheet from '../../components/app/AppLocationSheet';
import AppSideDrawer from '../../components/app/AppSideDrawer';
import PullToRefresh from '../../components/app/PullToRefresh';
import { AppLogoMark } from '../../components/app/AppLogo';
import { BANNER_MEDIA, CATEGORY_MEDIA, EMPTY_ILLUSTRATIONS } from '../../lib/appMedia';
import {
  PRESS_TAP,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
  TRANSITION_FAST,
  triggerHaptic,
} from '../../lib/motion';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useSavedShops } from '../../hooks/useSavedShops';
import { useToast } from '../../hooks/useToast';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import {
  loadLastResults,
  saveLastResults,
  loadOfflineLocation,
  loadOfflineEnquiries,
  saveOfflineEnquiries,
} from '../../utils/offlineCache';

const ROUTES = {
  home: '/customer/home',
  categories: '/customer/categories',
  scan: '/customer/scan',
  results: '/customer/results',
  enquiries: '/customer/enquiries',
  profile: '/profile',
  search: '/customer/categories',
  alerts: '/customer/enquiries',
  shop: (id) => `/shop/${id}`,
};

const BANNERS = [
  {
    id: 'scan',
    eyebrow: 'Visual search',
    title: 'Snap it. Find it nearby.',
    subtitle: 'Local shops confirm if it is in stock.',
    cta: 'Scan a product',
    to: ROUTES.scan,
    bg: 'bg-limeaccent-100',
    titleColor: 'text-brand-600',
    subColor: 'text-brand-700',
    btnClass: 'bg-brand-600 text-white',
    icon: Camera,
    iconColor: 'text-brand-600',
  },
  {
    id: 'map',
    eyebrow: 'Around you',
    title: 'Explore verified local shops.',
    subtitle: 'See retailers & wholesalers right on your map.',
    cta: 'Open map',
    to: ROUTES.results,
    bg: 'bg-sky-50',
    titleColor: 'text-brand-600',
    subColor: 'text-charcoal/80',
    btnClass: 'bg-brand-600 text-limeaccent-300',
    icon: Map,
    iconColor: 'text-sky-600',
  },
  {
    id: 'replies',
    eyebrow: 'Live replies',
    title: 'Simple YES / NO confirmation.',
    subtitle: 'No wasted trips — get stock replies before you go.',
    cta: 'View enquiries',
    to: ROUTES.enquiries,
    bg: 'bg-orange-50',
    titleColor: 'text-charcoal',
    subColor: 'text-charcoal/80',
    btnClass: 'bg-[#FF8A3D] text-white',
    icon: CheckCircle2,
    iconColor: 'text-[#FF8A3D]',
  },
  {
    id: 'browse',
    eyebrow: 'Browse stock',
    title: 'Shop local by category.',
    subtitle: 'Electronics, footwear, kitchen, decor & more.',
    cta: 'See categories',
    to: ROUTES.categories,
    bg: 'bg-emerald-50',
    titleColor: 'text-brand-600',
    subColor: 'text-brand-700',
    btnClass: 'bg-brand-600 text-white',
    icon: Sparkles,
    iconColor: 'text-emerald-600',
  },
];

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

const POPULAR_CATEGORIES = [
  { name: 'Electronics', subtitle: 'Chargers, bulbs & gadgets', Icon: Smartphone, tint: 'bg-sky-100' },
  { name: 'Footwear', subtitle: 'Sneakers, sandals & sports', Icon: Footprints, tint: 'bg-orange-100' },
  { name: 'Kitchen', subtitle: 'Kettles, cookware & tools', Icon: UtensilsCrossed, tint: 'bg-amber-100' },
  { name: 'Audio', subtitle: 'Headphones & speakers', Icon: Headphones, tint: 'bg-violet-100' },
  { name: 'Home decor', subtitle: 'Lamps, frames & essentials', Icon: Lamp, tint: 'bg-emerald-100' },
];

const SEARCH_PLACEHOLDERS = [
  'Search for running shoes...',
  'Search for headphones...',
  'Search for desk lamps...',
  'Search for electric kettles...',
  'Search nearby shops...',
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
  const { recentSearches } = useLocalLens();
  const { isSaved, toggleSaved } = useSavedShops();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState(() => loadOfflineLocation());
  const [locationOpen, setLocationOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeBanner, setActiveBanner] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const bannerRef = useRef(null);

  // Rotating search placeholder
  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % SEARCH_PLACEHOLDERS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  // Collapsing header on scroll
  useEffect(() => {
    const onScroll = () => setHeaderCollapsed(window.scrollY > 44);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-advancing banner carousel (pauses while touching)
  useEffect(() => {
    if (bannerPaused) return undefined;
    const id = window.setInterval(() => {
      const el = bannerRef.current;
      if (!el || !el.firstElementChild) return;
      setActiveBanner((prev) => {
        const next = (prev + 1) % BANNERS.length;
        const cardWidth = el.firstElementChild.getBoundingClientRect().width + 12;
        el.scrollTo({ left: next * cardWidth, behavior: 'smooth' });
        return next;
      });
    }, 4200);
    return () => window.clearInterval(id);
  }, [bannerPaused]);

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

  const handleBannerScroll = () => {
    const el = bannerRef.current;
    if (!el || !el.firstElementChild) return;
    const cardWidth = el.firstElementChild.getBoundingClientRect().width + 12;
    const index = Math.round(el.scrollLeft / cardWidth);
    setActiveBanner(Math.max(0, Math.min(BANNERS.length - 1, index)));
  };

  return (
    <AppShell role="customer" hideHeader>
      <PullToRefresh onRefresh={loadData} disabled={!isOnline}>
      {/* 1. Collapsing Location Header */}
      <motion.header
        animate={{ opacity: headerCollapsed ? 0.85 : 1 }}
        transition={TRANSITION_FAST}
        className="bg-brand-600 px-4 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 active:bg-white/20"
          >
            <Menu size={20} />
          </button>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white shadow-sm">
            <AppLogoMark size={24} variant="light" />
          </span>
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="min-h-[44px] min-w-0 flex-1 text-left"
          >
            <span className="block font-display text-base font-extrabold leading-tight">
              Local<span className="text-limeaccent-300">Lens</span>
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
      </motion.header>

      {/* 2. Sticky Search with Camera + Rotating Placeholder */}
      <div className="sticky top-0 z-20 bg-brand-600 px-4 pb-3 pt-2">
        <form onSubmit={search} className="relative flex h-12 items-center gap-2 rounded-xl bg-white pl-3 pr-1">
          <Search size={20} className="shrink-0 text-muted" />
          <div className="relative flex min-w-0 flex-1 items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search products"
              className="relative z-10 min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none"
            />
            {!query && (
              <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={placeholderIdx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={TRANSITION_FAST}
                    className="truncate text-base text-muted"
                  >
                    {SEARCH_PLACEHOLDERS[placeholderIdx]}
                  </motion.span>
                </AnimatePresence>
              </div>
            )}
          </div>
          <motion.button
            type="button"
            whileTap={PRESS_TAP}
            aria-label="Search with camera"
            onClick={() => {
              triggerHaptic('light');
              navigate(ROUTES.scan);
            }}
            className="grid size-10 shrink-0 place-items-center rounded-lg bg-limeaccent-300 text-brand-600 active:bg-limeaccent-400"
          >
            <Camera size={20} />
          </motion.button>
        </form>
      </div>

      {/* Offline notice */}
      {!isOnline && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
          <WifiOff size={16} className="shrink-0 text-amber-700" />
          <span>You’re offline — showing saved shops.</span>
        </div>
      )}

      {/* 3. 4 Photo Banners Carousel */}
      <section className="mt-4" aria-label="Featured highlights">
        <div
          ref={bannerRef}
          onScroll={handleBannerScroll}
          onTouchStart={() => setBannerPaused(true)}
          onTouchEnd={() => setBannerPaused(false)}
          onPointerDown={() => setBannerPaused(true)}
          onPointerUp={() => setBannerPaused(false)}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4"
        >
          {BANNERS.map((banner) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => navigate(banner.to)}
              className="relative h-40 min-w-[calc(100%-1.5rem)] shrink-0 snap-center overflow-hidden rounded-2xl bg-brand-600 text-left shadow-sm active:scale-[0.99]"
            >
              <img
                src={BANNER_MEDIA[banner.id]}
                alt={banner.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B2720]/85 via-[#123D32]/60 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-center p-4">
                <span className="w-fit rounded-full bg-limeaccent-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-600">
                  {banner.eyebrow}
                </span>
                <h2 className="mt-1.5 max-w-[210px] font-display text-lg font-extrabold leading-tight text-white">
                  {banner.title}
                </h2>
                <p className="mt-1 max-w-[210px] text-xs leading-snug text-white/85">
                  {banner.subtitle}
                </p>
                <span className="mt-2.5 inline-flex w-fit items-center rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-600">
                  {banner.cta}
                </span>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex justify-center gap-1.5">
          {BANNERS.map((b, i) => (
            <span
              key={b.id}
              className={`h-1.5 rounded-full transition-all ${
                i === activeBanner ? 'w-5 bg-brand-600' : 'w-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 4. Categories (4x2 real WebP photo grid) */}
      <section className="mt-5 px-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-charcoal">Categories</h2>
          <button
            type="button"
            onClick={() => navigate(ROUTES.categories)}
            className="min-h-[44px] px-1 text-xs font-semibold text-brand-600"
          >
            See all
          </button>
        </div>
        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          animate="show"
          className="mt-2 grid grid-cols-4 gap-x-3 gap-y-4"
        >
          {CATEGORIES.map(([name, , tint]) => (
            <motion.button
              key={name}
              type="button"
              variants={STAGGER_ITEM}
              whileTap={PRESS_TAP}
              onClick={() => {
                triggerHaptic('light');
                navigate(`${ROUTES.search}?category=${encodeURIComponent(name)}`);
              }}
              className="min-w-0"
            >
              <span className={`block aspect-square overflow-hidden rounded-2xl ${tint}`}>
                <img
                  src={CATEGORY_MEDIA[name]}
                  alt={name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="mt-1.5 block break-words text-xs font-medium leading-tight text-charcoal">
                {name}
              </span>
            </motion.button>
          ))}
        </motion.div>
      </section>

      {/* 5. Popular Categories */}
      <section className="mt-7">
        <h2 className="px-4 font-display text-lg font-bold text-charcoal">Popular categories</h2>
        <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
          {POPULAR_CATEGORIES.map(({ name, subtitle, tint }) => (
            <button
              key={name}
              type="button"
              onClick={() => navigate(`${ROUTES.search}?category=${encodeURIComponent(name)}`)}
              className="flex w-48 shrink-0 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-2.5 text-left active:bg-ivory"
            >
              <span className={`block size-12 shrink-0 overflow-hidden rounded-xl ${tint}`}>
                <img
                  src={CATEGORY_MEDIA[name]}
                  alt={name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-charcoal">{name}</span>
                <span className="line-clamp-1 block text-[11px] text-muted">{subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Shops Near You */}
      <section className="mt-7 px-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-charcoal">Shops near you</h2>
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
              <div key={i} className="app-shimmer h-20 rounded-2xl border border-gray-200" />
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
            <img
              src={EMPTY_ILLUSTRATIONS.shops}
              alt="No shops here yet"
              loading="lazy"
              className="mx-auto size-28 rounded-2xl object-contain"
            />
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
            {visibleShops.map((shop) => {
              const saved = isSaved(shop.id);
              return (
                <li key={shop.id}>
                  <div className="flex min-h-[76px] w-full items-center gap-2 rounded-2xl border border-gray-200 bg-white p-3">
                    <button
                      type="button"
                      onClick={() => navigate(ROUTES.shop(shop.id))}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-80"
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
                    </button>
                    <button
                      type="button"
                      aria-label={saved ? 'Remove saved shop' : 'Save shop'}
                      onClick={() => {
                        const added = toggleSaved(shop.id);
                        showToast({
                          title: added ? 'Saved shop' : 'Removed from saved',
                          description: shop.name,
                          tone: 'info',
                        });
                      }}
                      className="grid size-11 shrink-0 place-items-center rounded-full active:bg-ivory"
                    >
                      <Heart
                        size={18}
                        className={saved ? 'fill-rose-500 text-rose-500' : 'text-muted'}
                      />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 7. Recently Searched */}
      {recentSearches.length > 0 && (
        <section className="mt-7 px-4 pb-4">
          <h2 className="font-display text-lg font-bold text-charcoal">Recently searched</h2>
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
            {recentSearches.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`${ROUTES.search}?q=${encodeURIComponent(item.query)}`)}
                className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-semibold text-charcoal active:bg-ivory"
              >
                <Clock size={14} className="shrink-0 text-brand-600" />
                <span className="max-w-[160px] truncate">{item.query}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <AppLocationSheet
        open={locationOpen}
        value={location.label}
        coords={location.coords}
        onClose={() => setLocationOpen(false)}
        onSelect={setLocation}
      />

      <AppSideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onLocationSelect={setLocation}
      />
      </PullToRefresh>
    </AppShell>
  );
}
