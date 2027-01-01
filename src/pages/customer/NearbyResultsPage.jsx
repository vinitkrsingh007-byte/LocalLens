import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  LocateFixed,
  Loader2,
  MapPin,
  ChevronUp,
  ChevronDown,
  Send,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  WifiOff,
  AlertCircle,
  Store,
  X,
  Heart,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import MapPlaceholder from '../../components/MapPlaceholder';
import AppLocationSheet from '../../components/app/AppLocationSheet';
import { POP_YES, PRESS_TAP, SHAKE_NO, SPRING_SOFT, WAIT_PULSE, triggerHaptic } from '../../lib/motion';
import { checkLocationPermission, requestAndGetLocation } from '../../lib/location';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { storageService, STORAGE_BUCKETS } from '../../services/storageService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSavedShops } from '../../hooks/useSavedShops';
import {
  loadLastResults,
  saveLastResults,
  loadOfflineLocation,
  saveOfflineLocation,
} from '../../utils/offlineCache';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn, formatDistance, formatCurrency } from '../../utils/formatters';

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

function StatusPill({ status }) {
  if (status === 'confirmed') {
    return (
      <motion.span
        animate={POP_YES}
        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
      >
        <CheckCircle2 size={12} />
        YES
      </motion.span>
    );
  }
  if (status === 'unavailable') {
    return (
      <motion.span
        animate={SHAKE_NO}
        className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200"
      >
        <XCircle size={12} />
        NO
      </motion.span>
    );
  }
  return (
    <motion.span
      animate={WAIT_PULSE}
      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200"
    >
      <Clock size={12} />
      Awaiting
    </motion.span>
  );
}

export default function NearbyResultsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isOnline = useOnlineStatus();
  const { selectedProduct } = useLocalLens();
  const { isSaved, toggleSaved } = useSavedShops();
  const { showToast } = useToast();

  const [shops, setShops] = useState(() => loadLastResults());
  const [enquiriesByShop, setEnquiriesByShop] = useState({});
  const [loading, setLoading] = useState(() => loadLastResults().length === 0);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingShopId, setSubmittingShopId] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [sellerType, setSellerType] = useState('all');
  const [savedOnly, setSavedOnly] = useState(() => searchParams.get('saved') === '1');
  const [openOnly, setOpenOnly] = useState(false);
  const [maxDistanceKm, setMaxDistanceKm] = useState(null);
  const savedLoc = loadOfflineLocation();
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [userCoords, setUserCoords] = useState(() => savedLoc.coords || null);
  const [locationLabel, setLocationLabel] = useState(() => savedLoc.label || '');
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [permError, setPermError] = useState('');
  const [mapUnlocked, setMapUnlocked] = useState(() => Boolean(savedLoc.coords));
  const [checkingPerm, setCheckingPerm] = useState(() => !savedLoc.coords);
  const [sheetExpanded, setSheetExpanded] = useState(true);

  useEffect(() => {
    setSavedOnly(searchParams.get('saved') === '1');
  }, [searchParams]);

  // Ask/check real Android location permission before opening live map
  useEffect(() => {
    let active = true;
    async function initPermission() {
      if (userCoords) {
        setMapUnlocked(true);
        setCheckingPerm(false);
        return;
      }
      const state = await checkLocationPermission();
      if (!active) return;
      if (state === 'granted') {
        try {
          const coords = await requestAndGetLocation();
          if (!active) return;
          setUserCoords(coords);
          saveOfflineLocation({ label: 'Current location', coords });
          setLocationLabel('Current location');
        } catch {
          // Even if GPS fix timed out, open map since permission is granted
        }
        setMapUnlocked(true);
      }
      setCheckingPerm(false);
    }
    initPermission();
    return () => {
      active = false;
    };
  }, []);

  const product = selectedProduct || SAMPLE_PRODUCTS[0];

  const fetchData = useCallback(async () => {
    setErrorMsg('');
    if (!isOnline) {
      const cached = loadLastResults();
      setShops(cached);
      if (cached.length > 0) setSelectedSellerId((p) => p || cached[0].id);
      setLoading(false);
      return;
    }
    try {
      setLoading((prev) => prev || shops.length === 0);
      const activeShops = await shopsService.listActiveShops();
      setShops(activeShops);
      saveLastResults(activeShops);
      if (activeShops.length > 0) setSelectedSellerId((p) => p || activeShops[0].id);

      if (user?.id) {
        const myEnquiries = await enquiryService.listCustomerEnquiries(user.id);
        const byShop = {};
        for (const e of myEnquiries) {
          if (!byShop[e.shopId] && e.status !== 'cancelled') {
            byShop[e.shopId] = e;
          }
        }
        setEnquiriesByShop(byShop);
      }
    } catch (err) {
      const cached = loadLastResults();
      if (cached.length > 0) {
        setShops(cached);
      } else {
        setErrorMsg(err?.message || 'Could not load nearby shops.');
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, isOnline]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Live updates: flip Awaiting -> Confirmed / Unavailable automatically
  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id) && isOnline,
    onChange: (payload) => {
      fetchData();
      if (payload?.eventType === 'UPDATE') {
        const nextStatus = payload?.new?.status;
        if (nextStatus === 'confirmed') {
          showToast({
            title: 'Shop replied YES!',
            description: 'A nearby seller confirmed availability.',
            tone: 'success',
          });
        } else if (nextStatus === 'unavailable') {
          showToast({
            title: 'Shop replied NO',
            description: 'That item is currently unavailable at that shop.',
            tone: 'info',
          });
        }
      }
    },
  });

  const handleLocateMe = async () => {
    setPermError('');
    setLocating(true);
    try {
      const coords = await requestAndGetLocation();
      setUserCoords(coords);
      setLocationLabel('Current location');
      saveOfflineLocation({ label: 'Current location', coords });
      setMapUnlocked(true);
      triggerHaptic('success');
    } catch (err) {
      setPermError(err?.message || 'Location access is off. You can enter a city or PIN instead.');
      triggerHaptic('warning');
    } finally {
      setLocating(false);
    }
  };

  const filteredSellers = useMemo(() => {
    return shops
      .map((s) => {
        if (userCoords && s.latitude != null && s.longitude != null) {
          return {
            ...s,
            distanceKm: haversineKm(
              userCoords.lat,
              userCoords.lng,
              Number(s.latitude),
              Number(s.longitude)
            ),
          };
        }
        return s;
      })
      .filter((s) => (sellerType === 'all' ? true : s.type === sellerType))
      .filter((s) => (savedOnly ? isSaved(s.id) : true))
      .filter((s) => (openOnly ? s.status === 'active' : true))
      .filter((s) =>
        maxDistanceKm != null && s.distanceKm != null ? s.distanceKm <= maxDistanceKm : true
      )
      .filter((s) => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return true;
        return `${s.name} ${s.city} ${s.category} ${s.address}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm != null) return -1;
        if (b.distanceKm != null) return 1;
        return 0;
      });
  }, [shops, sellerType, savedOnly, openOnly, maxDistanceKm, isSaved, searchTerm, userCoords]);

  const handleEnquire = async (seller) => {
    if (!isOnline) {
      showToast({
        title: "You're offline",
        description: 'Connect to the internet to ask shop availability.',
        tone: 'info',
      });
      return;
    }
    if (!user?.id) {
      showToast({
        title: 'Sign in required',
        description: 'Log in as a customer to ask availability.',
        tone: 'info',
      });
      return;
    }
    try {
      setSubmittingShopId(seller.id);

      let uploadedImageUrl = '';
      if (product.imageFile) {
        try {
          const uploaded = await storageService.uploadImage({
            bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
            userId: user.id,
            file: product.imageFile,
          });
          uploadedImageUrl = uploaded.publicUrl || '';
        } catch {
          uploadedImageUrl = '';
        }
      } else if (product.image && /^https?:\/\//i.test(product.image)) {
        uploadedImageUrl = product.image;
      }

      const created = await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: seller.id,
        productName: product.name,
        description: product.description || '',
        category: product.category || '',
        imageUrl: uploadedImageUrl,
        quantity: 1,
        locationText: seller.city || '',
      });
      setEnquiriesByShop((prev) => ({ ...prev, [seller.id]: created }));
      showToast({
        title: `Asked ${seller.name}`,
        description: 'Status: Awaiting reply. Contact unlocks after YES.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Enquiry failed',
        description: err?.message || 'Could not send enquiry.',
        tone: 'error',
      });
    } finally {
      setSubmittingShopId(null);
    }
  };

  return (
    <AppShell
      role="customer"
      fullBleed
      customHeader={
        <div className="sticky top-0 z-20 bg-brand-600 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
          <div className="flex items-center gap-2 rounded-xl bg-white pl-3 pr-1">
            <Search size={18} className="shrink-0 text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search nearby for ${product.name}...`}
              aria-label="Search nearby shops"
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="grid size-9 shrink-0 place-items-center rounded-lg text-muted active:bg-ivory"
              >
                <X size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              aria-label="Use GPS location"
              className="grid size-10 shrink-0 place-items-center rounded-lg bg-limeaccent-300 text-brand-600 active:bg-limeaccent-400"
            >
              {locating ? <Loader2 size={18} className="animate-spin" /> : <LocateFixed size={18} />}
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {[
                { id: 'all', label: 'All shops' },
                { id: 'retailer', label: 'Retailers' },
                { id: 'wholesaler', label: 'Wholesalers' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSellerType(tab.id)}
                  className={cn(
                    'h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors',
                    sellerType === tab.id
                      ? 'bg-limeaccent-300 text-brand-600'
                      : 'bg-white/15 text-white active:bg-white/25'
                  )}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSavedOnly((p) => !p)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  savedOnly ? 'bg-limeaccent-300 text-brand-600' : 'bg-white/15 text-white'
                )}
              >
                <Heart size={12} className={savedOnly ? 'fill-brand-600' : ''} />
                Saved
              </button>
              <button
                type="button"
                onClick={() => setOpenOnly((p) => !p)}
                className={cn(
                  'h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  openOnly ? 'bg-limeaccent-300 text-brand-600' : 'bg-white/15 text-white'
                )}
              >
                Open now
              </button>
              <button
                type="button"
                onClick={() => {
                  if (maxDistanceKm != null) {
                    setMaxDistanceKm(null);
                  } else {
                    setMaxDistanceKm(5);
                    if (!userCoords) handleLocateMe();
                  }
                }}
                className={cn(
                  'h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  maxDistanceKm != null
                    ? 'bg-limeaccent-300 text-brand-600'
                    : 'bg-white/15 text-white'
                )}
              >
                Within 5 km
              </button>
            </div>
            {isOnline && (
              <button
                type="button"
                onClick={fetchData}
                aria-label="Refresh shops"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white active:bg-white/25"
              >
                <RefreshCw size={16} className={cn(loading && 'animate-spin')} />
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* Map + Rounded White Bottom Sheet (opens after location permission prompt) */}
      <div className="relative h-[calc(100dvh-12.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[360px] w-full overflow-hidden bg-ivory">
        {!mapUnlocked ? (
          <div className="flex h-full flex-col items-center justify-center bg-ivory px-6 text-center">
            <div className="grid size-16 place-items-center rounded-2xl bg-brand-600 text-limeaccent-300 shadow-sm">
              <LocateFixed size={30} />
            </div>
            <h2 className="mt-4 font-display text-xl font-extrabold text-charcoal">
              Allow location to open the map
            </h2>
            <p className="mt-1.5 max-w-[280px] text-sm text-muted">
              We use your location to show nearby verified shops and accurate distances on the map.
            </p>
            {permError && (
              <p className="mt-3 max-w-[290px] rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                {permError}
              </p>
            )}
            <div className="mt-5 flex w-full max-w-[280px] flex-col gap-2.5">
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating || checkingPerm}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700 disabled:opacity-60"
              >
                {locating || checkingPerm ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <LocateFixed size={18} className="text-limeaccent-300" />
                )}
                {locating ? 'Requesting location...' : 'Allow location & open map'}
              </button>
              <button
                type="button"
                onClick={() => setLocationSheetOpen(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-600 active:bg-brand-50"
              >
                <MapPin size={16} />
                {locationLabel ? `Area: ${locationLabel}` : 'Enter city or PIN code'}
              </button>
              <button
                type="button"
                onClick={() => setMapUnlocked(true)}
                className="mt-1 min-h-[44px] text-xs font-semibold text-muted underline-offset-2 hover:underline"
              >
                Skip and browse all shops
              </button>
            </div>
          </div>
        ) : (
          <MapPlaceholder
            variant="fullbleed"
            theme="light"
            sellers={filteredSellers}
            selectedId={selectedSellerId}
            userCoords={userCoords}
            onSelectSeller={(s) => {
              setSelectedSellerId(s.id);
              setSheetExpanded(true);
            }}
            radiusKm={5}
          />
        )}

        {mapUnlocked && (
        <motion.section
          layout
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.08, bottom: 0.2 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 60 || info.velocity.y > 300) {
              setSheetExpanded(false);
              triggerHaptic('light');
            } else if (info.offset.y < -60 || info.velocity.y < -300) {
              setSheetExpanded(true);
              triggerHaptic('light');
            }
          }}
          transition={SPRING_SOFT}
          className={cn(
            'absolute inset-x-0 bottom-0 z-[450] flex flex-col rounded-t-3xl border-t border-gray-200 bg-white shadow-[0_-10px_30px_rgba(18,61,50,0.12)]',
            sheetExpanded ? 'h-[62%]' : 'h-[82px]'
          )}
        >
          {/* Toggle Handle */}
          <button
            type="button"
            onClick={() => setSheetExpanded((p) => !p)}
            className="flex min-h-[68px] w-full shrink-0 flex-col items-center justify-center gap-1 px-4 pb-2 pt-2.5 text-left"
          >
            <span className="h-1 w-10 rounded-full bg-gray-300" />
            <div className="flex w-full items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold text-charcoal">
                  {filteredSellers.length} nearby {filteredSellers.length === 1 ? 'shop' : 'shops'}
                </p>
                <p className="truncate text-xs text-muted">
                  {!isOnline ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                      <WifiOff size={12} />
                      Offline · Saved results
                    </span>
                  ) : (
                    <>
                      Matching: <span className="font-semibold text-brand-600">{product.name}</span>
                    </>
                  )}
                </p>
              </div>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ivory text-brand-600">
                {sheetExpanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </span>
            </div>
          </button>

          {/* Shop List */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
            {loading ? (
              <div className="space-y-3" aria-busy="true">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="app-shimmer h-28 rounded-2xl border border-gray-200" />
                ))}
              </div>
            ) : errorMsg ? (
              <div className="rounded-2xl bg-rose-50 p-5 text-center">
                <AlertCircle size={28} className="mx-auto text-rose-600" />
                <p className="mt-2 font-semibold text-charcoal">Could not load shops</p>
                <p className="mt-0.5 text-xs text-muted">{errorMsg}</p>
                <button
                  type="button"
                  onClick={fetchData}
                  className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            ) : filteredSellers.length === 0 ? (
              <div className="rounded-2xl bg-ivory p-5 text-center">
                <Store size={32} className="mx-auto text-muted" />
                <p className="mt-2 font-semibold text-charcoal">No matching shops yet</p>
                <p className="mt-0.5 text-xs text-muted">
                  Try another filter or clear your search term.
                </p>
              </div>
            ) : (
              filteredSellers.map((seller) => {
                const enquiry = enquiriesByShop[seller.id] || null;
                const isSelected = selectedSellerId === seller.id;
                return (
                  <article
                    key={seller.id}
                    onClick={() => setSelectedSellerId(seller.id)}
                    className={cn(
                      'rounded-2xl border bg-white p-3.5 transition-colors',
                      isSelected ? 'border-brand-600 ring-1 ring-brand-600/20' : 'border-gray-200'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-charcoal">
                            {seller.type}
                          </span>
                          {enquiry && <StatusPill status={enquiry.status} />}
                        </div>
                        <Link
                          to={`/shop/${seller.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1.5 block truncate font-display text-base font-bold text-charcoal"
                        >
                          {seller.name}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                          <MapPin size={12} className="shrink-0 text-brand-600" />
                          <span className="truncate">{seller.city || seller.address}</span>
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <button
                          type="button"
                          aria-label={isSaved(seller.id) ? 'Remove saved shop' : 'Save shop'}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaved(seller.id);
                          }}
                          className="grid size-9 place-items-center rounded-full active:bg-ivory"
                        >
                          <Heart
                            size={18}
                            className={
                              isSaved(seller.id) ? 'fill-rose-500 text-rose-500' : 'text-muted'
                            }
                          />
                        </button>
                        {seller.distanceKm != null && (
                          <span className="inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600">
                            {formatDistance(seller.distanceKm)}
                          </span>
                        )}
                        {enquiry?.quotedPrice != null && (
                          <p className="mt-1 font-display text-sm font-extrabold text-brand-600">
                            {formatCurrency(enquiry.quotedPrice, enquiry.currency || 'INR')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(enquiry) || submittingShopId === seller.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEnquire(seller);
                        }}
                        className={cn(
                          'flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors',
                          enquiry
                            ? 'bg-ivory text-muted'
                            : 'bg-brand-600 text-white active:bg-brand-700'
                        )}
                      >
                        <Send size={14} />
                        {enquiry
                          ? enquiry.status === 'confirmed'
                            ? 'Confirmed YES'
                            : enquiry.status === 'unavailable'
                              ? 'Unavailable'
                              : 'Awaiting reply'
                          : submittingShopId === seller.id
                            ? 'Asking...'
                            : 'Ask stock'}
                      </button>
                      <Link
                        to={`/shop/${seller.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-charcoal active:bg-ivory"
                      >
                        Shop
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </motion.section>
        )}
      </div>

      <AppLocationSheet
        open={locationSheetOpen}
        value={locationLabel}
        coords={userCoords}
        onClose={() => setLocationSheetOpen(false)}
        onSelect={(loc) => {
          setLocationLabel(loc.label || '');
          setUserCoords(loc.coords || null);
          if (loc.label) setSearchTerm(loc.label === 'Current location' ? '' : loc.label);
          setMapUnlocked(true);
        }}
      />
    </AppShell>
  );
}
