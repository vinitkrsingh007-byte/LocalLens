import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  ChevronRight,
  CheckCircle2,
  Clock,
  XCircle,
  MapPin,
  Store,
  Sparkles,
  Smartphone,
  Footprints,
  Utensils,
  Lamp,
  Headphones,
  ShoppingBasket,
  Wrench,
  Package,
  RefreshCw,
  WifiOff,
  Search,
  Map,
  Send,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import AppLocationBar from '../../components/app/AppLocationBar';
import {
  ShopCarouselSkeleton,
  ProductGridSkeleton,
} from '../../components/app/AppSkeletons';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useAuth } from '../../hooks/useAuth';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import {
  loadLastResults,
  saveLastResults,
  loadOfflineLocation,
  loadOfflineProducts,
  saveOfflineProducts,
  loadOfflineEnquiries,
  saveOfflineEnquiries,
} from '../../utils/offlineCache';
import { cn, formatCurrency, formatDistance } from '../../utils/formatters';

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

const CATEGORIES = [
  { id: 'Electronics', label: 'Electronics', icon: Smartphone, tint: 'bg-violet-500/18 text-violet-300' },
  { id: 'Footwear', label: 'Footwear', icon: Footprints, tint: 'bg-sky-500/18 text-sky-300' },
  { id: 'Kitchen', label: 'Kitchen', icon: Utensils, tint: 'bg-amber-500/18 text-amber-300' },
  { id: 'Home Office', label: 'Home Office', icon: Lamp, tint: 'bg-emerald-500/18 text-emerald-300' },
  { id: 'Audio', label: 'Audio', icon: Headphones, tint: 'bg-fuchsia-500/18 text-fuchsia-300' },
  { id: 'Grocery', label: 'Grocery', icon: ShoppingBasket, tint: 'bg-lime-500/18 text-lime-300' },
  { id: 'Lifestyle', label: 'Lifestyle', icon: Package, tint: 'bg-rose-500/18 text-rose-300' },
  { id: 'General', label: 'Tools & More', icon: Wrench, tint: 'bg-cyan-500/18 text-cyan-300' },
];

const HERO_BANNERS = [
  {
    id: 'scan',
    badge: 'AI Visual Search',
    title: 'Snap any product. Find it nearby.',
    subtitle: 'Point your camera at a photo or item to locate stock in local shops.',
    cta: 'Scan Now',
    to: '/customer/scan',
    icon: Camera,
    gradient: 'from-violet-600/90 via-purple-700/85 to-indigo-900',
  },
  {
    id: 'map',
    badge: 'Live Local Map',
    title: 'Verified shops around your area.',
    subtitle: 'Compare distance, retailer vs wholesale pricing, and open hours.',
    cta: 'Open Map',
    to: '/customer/results',
    icon: Map,
    gradient: 'from-emerald-600/85 via-teal-700/85 to-slate-900',
  },
  {
    id: 'replies',
    badge: 'Instant YES / NO',
    title: 'Ask once. Get real shop quotes.',
    subtitle: 'No wasted trips — local sellers confirm stock and price before you visit.',
    cta: 'My Enquiries',
    to: '/customer/enquiries',
    icon: Send,
    gradient: 'from-fuchsia-600/85 via-violet-700/85 to-slate-900',
  },
];

function EnquiryMiniBadge({ status }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        YES
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
        <XCircle className="h-3 w-3" />
        NO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
      <Clock className="h-3 w-3" />
      Awaiting
    </span>
  );
}

export default function AppHomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { setSelectedProduct, recentSearches } = useLocalLens();
  const { showToast } = useToast();

  const [location, setLocation] = useState(() => loadOfflineLocation());
  const [searchText, setSearchText] = useState('');
  const [shops, setShops] = useState(() => loadLastResults());
  const [catalog, setCatalog] = useState(() => loadOfflineProducts());
  const [enquiries, setEnquiries] = useState(() => loadOfflineEnquiries());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFeed = useCallback(
    async ({ silent = false } = {}) => {
      if (!isOnline) {
        setShops(loadLastResults());
        setCatalog(loadOfflineProducts());
        setEnquiries(loadOfflineEnquiries());
        setLoading(false);
        setRefreshing(false);
        return;
      }
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        const [activeShops, publicProducts, myEnquiries] = await Promise.all([
          shopsService.listActiveShops().catch(() => []),
          catalogService.listPublicCatalog({ limit: 24 }).catch(() => []),
          user?.id ? enquiryService.listCustomerEnquiries(user.id).catch(() => []) : Promise.resolve([]),
        ]);

        setShops(activeShops);
        saveLastResults(activeShops);

        setCatalog(publicProducts);
        saveOfflineProducts(publicProducts);

        setEnquiries(myEnquiries);
        saveOfflineEnquiries(myEnquiries);
      } catch (err) {
        showToast({
          title: 'Could not refresh feed',
          description: err?.message || 'Showing saved data.',
          tone: 'info',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isOnline, user?.id, showToast]
  );

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Live updates for confirmed/unavailable seller replies
  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id) && isOnline,
    onChange: () => loadFeed({ silent: true }),
  });

  const enrichedShops = useMemo(() => {
    const query = location.label && !location.coords ? location.label.trim().toLowerCase() : '';
    return shops
      .map((s) => {
        const dist =
          location.coords && s.latitude != null && s.longitude != null
            ? haversineKm(location.coords.lat, location.coords.lng, s.latitude, s.longitude)
            : s.distanceKm;
        return { ...s, distanceKm: dist };
      })
      .filter((s) => {
        if (!query) return true;
        return `${s.name} ${s.city || ''} ${s.address || ''}`.toLowerCase().includes(query);
      })
      .sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
        if (a.verified !== b.verified) return a.verified ? -1 : 1;
        return 0;
      });
  }, [shops, location]);

  const confirmedCount = useMemo(
    () => enquiries.filter((e) => e.status === 'confirmed').length,
    [enquiries]
  );

  const activeEnquiries = useMemo(
    () => enquiries.filter((e) => e.status !== 'cancelled').slice(0, 5),
    [enquiries]
  );

  const handleSearchSubmit = (value) => {
    const q = (value || '').trim();
    if (!q) {
      navigate('/customer/categories');
      return;
    }
    navigate(`/customer/categories?q=${encodeURIComponent(q)}`);
  };

  const handleSampleTap = (product) => {
    setSelectedProduct(product);
    navigate('/customer/results');
  };

  const handleCatalogAsk = (product) => {
    setSelectedProduct({
      id: product.id,
      name: product.name,
      category: product.category,
      image: product.imageUrl || SAMPLE_PRODUCTS[0].image,
      priceRange:
        product.price != null ? { min: product.price, max: product.price } : null,
    });
    navigate(`/shop/${product.shopId}`);
  };

  return (
    <AppShell
      role="customer"
      customHeader={
        <AppLocationBar
          locationLabel={location.label}
          coords={location.coords}
          onLocationChange={setLocation}
          searchValue={searchText}
          onSearchChange={setSearchText}
          onSearchSubmit={handleSearchSubmit}
          badgeCount={confirmedCount}
        />
      }
    >
      {/* Offline Banner */}
      {!isOnline && (
        <div className="mb-3.5 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          You’re offline — showing saved shops, catalog &amp; enquiries.
        </div>
      )}

      {/* Hero Promo Banner Carousel (snap scrolling like Blinkit/Flipkart) */}
      <section aria-label="Featured actions" className="-mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
          {HERO_BANNERS.map((banner) => {
            const Icon = banner.icon;
            return (
              <Link
                key={banner.id}
                to={banner.to}
                className={cn(
                  'relative flex min-w-[86%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br p-5 shadow-lg sm:min-w-[360px]',
                  banner.gradient
                )}
              >
                <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                      <Sparkles className="h-3 w-3" />
                      {banner.badge}
                    </span>
                    <h2 className="mt-2.5 font-display text-lg font-extrabold leading-tight text-white">
                      {banner.title}
                    </h2>
                    <p className="mt-1 max-w-[230px] text-[11px] leading-relaxed text-white/80">
                      {banner.subtitle}
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20 backdrop-blur-sm">
                    <Icon className="h-6 w-6" />
                  </div>
                </div>
                <span className="mt-4 inline-flex w-fit items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#0B0B10]">
                  {banner.cta}
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2-Row Blinkit-style Category Tile Grid */}
      <section className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold text-white">Browse Categories</h2>
          <Link
            to="/customer/categories"
            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-300"
          >
            See all
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.id}
                to={`/customer/categories?cat=${encodeURIComponent(cat.id)}`}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/[0.06] bg-[#14141D] p-2.5 text-center transition-all hover:border-violet-400/40 active:scale-95"
              >
                <span
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-2xl',
                    cat.tint
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="line-clamp-1 text-[10px] font-semibold text-slate-200">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Live Active Enquiries Tracker Strip */}
      {activeEnquiries.length > 0 && (
        <section className="mt-6">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold text-white">
              Your Live Enquiries
            </h2>
            <Link
              to="/customer/enquiries"
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-300"
            >
              Track all ({activeEnquiries.length})
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {activeEnquiries.map((enq) => (
              <Link
                key={enq.id}
                to="/customer/enquiries"
                className="min-w-[225px] shrink-0 rounded-2xl border border-white/[0.08] bg-[#14141D] p-3.5 transition-colors hover:border-violet-400/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <EnquiryMiniBadge status={enq.status} />
                  {enq.quotedPrice != null && (
                    <span className="font-display text-xs font-extrabold text-emerald-300">
                      {formatCurrency(enq.quotedPrice, enq.currency || 'INR')}
                    </span>
                  )}
                </div>
                <p className="mt-2 truncate text-xs font-bold text-white">{enq.productName}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {enq.shopName || 'Local Shop'}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Nearby Verified Shops Horizontal Carousel (Real Supabase Data) */}
      <section className="mt-6">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-extrabold text-white">
              Nearby Verified Shops
            </h2>
            {isOnline && (
              <button
                type="button"
                onClick={() => loadFeed({ silent: true })}
                disabled={refreshing}
                aria-label="Refresh feed"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
              </button>
            )}
          </div>
          <Link
            to="/customer/results"
            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-300"
          >
            Map view
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading && shops.length === 0 ? (
          <ShopCarouselSkeleton />
        ) : enrichedShops.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#14141D] p-5 text-center">
            <Store className="mx-auto h-7 w-7 text-slate-500" />
            <p className="mt-2 text-xs font-bold text-white">No matching active shops yet</p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {location.label
                ? `Try clearing "${location.label}" or explore the full map.`
                : 'Approved local sellers will appear here automatically.'}
            </p>
            <Link
              to="/customer/results"
              className="mt-3 inline-flex rounded-xl bg-violet-500 px-4 py-2 text-[11px] font-extrabold text-white"
            >
              Open Map
            </Link>
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {enrichedShops.slice(0, 12).map((shop) => (
              <Link
                key={shop.id}
                to={`/shop/${shop.id}`}
                className="flex w-52 shrink-0 flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#14141D] p-3.5 transition-all hover:border-violet-400/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                      <Store className="h-5 w-5" />
                    </span>
                    {shop.distanceKm != null ? (
                      <span className="rounded-full bg-violet-500/18 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                        {formatDistance(shop.distanceKm)}
                      </span>
                    ) : shop.verified ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/18 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Verified
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-2.5 truncate font-display text-sm font-bold text-white">
                    {shop.name}
                  </h3>
                  <p className="truncate text-[11px] capitalize text-slate-400">
                    {shop.type} · {shop.category}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] text-slate-400">
                  <span className="flex min-w-0 items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0 text-violet-400" />
                    <span className="truncate">{shop.city || shop.address}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-violet-300" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Real Seller Catalog Grid (Flipkart-style 2-col product cards) */}
      <section className="mt-6">
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-extrabold text-white">
              {catalog.length > 0 ? 'Available at Local Shops' : 'Quick Scan Starters'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {catalog.length > 0
                ? 'Listed directly by approved sellers'
                : 'Sample items to test instant AI search'}
            </p>
          </div>
          <Link
            to="/customer/categories"
            className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-300"
          >
            All items
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading && catalog.length === 0 ? (
          <ProductGridSkeleton count={4} />
        ) : catalog.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {catalog.slice(0, 8).map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14141D]"
              >
                <Link
                  to={`/shop/${item.shopId}`}
                  className="relative aspect-square w-full overflow-hidden bg-[#1B1B27]"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-600">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                  <span
                    className={cn(
                      'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase',
                      item.stockStatus === 'out_of_stock'
                        ? 'bg-rose-500/90 text-white'
                        : 'bg-emerald-500/90 text-[#0B0B10]'
                    )}
                  >
                    {item.stockStatus === 'out_of_stock' ? 'Out' : 'In Stock'}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-[10px] font-semibold text-violet-300">
                    {item.shopName || item.category}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-white">
                    {item.name}
                  </h3>
                  <div className="mt-auto pt-2.5">
                    {item.price != null ? (
                      <p className="font-display text-sm font-extrabold text-white">
                        {formatCurrency(item.price, item.currency || 'INR')}
                      </p>
                    ) : (
                      <p className="text-[11px] font-semibold text-slate-400">Ask for quote</p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCatalogAsk(item)}
                      className="mt-2 w-full rounded-xl bg-violet-500/20 py-1.5 text-[11px] font-extrabold text-violet-200 ring-1 ring-inset ring-violet-400/30 hover:bg-violet-500 hover:text-white"
                    >
                      Ask Stock
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {SAMPLE_PRODUCTS.slice(0, 6).map((item) => (
              <article
                key={item.id}
                onClick={() => handleSampleTap(item)}
                className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14141D] transition-all hover:border-violet-400/40 active:scale-[0.98]"
              >
                <div className="relative flex aspect-square w-full items-center justify-center bg-[#1B1B27] p-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-contain"
                    loading="lazy"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-200 backdrop-blur-sm">
                    Sample
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-[10px] font-semibold text-violet-300">
                    {item.category}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-white">
                    {item.name}
                  </h3>
                  <button
                    type="button"
                    className="mt-auto pt-2.5 flex w-full items-center justify-center gap-1 rounded-xl bg-violet-500/20 py-1.5 text-[11px] font-extrabold text-violet-200 ring-1 ring-inset ring-violet-400/30"
                  >
                    <Search className="h-3 w-3" />
                    Find Nearby
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recent Searches Chips */}
      {recentSearches.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Searches
          </h2>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {recentSearches.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSearchSubmit(item.query)}
                className="shrink-0 rounded-full border border-white/10 bg-[#14141D] px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-violet-400/40"
              >
                {item.query}
              </button>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
