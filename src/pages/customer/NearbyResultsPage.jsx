import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import MapPlaceholder from '../../components/MapPlaceholder';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { storageService, STORAGE_BUCKETS } from '../../services/storageService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { loadLastResults, saveLastResults } from '../../utils/offlineCache';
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
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function StatusPill({ status }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
        <CheckCircle2 className="h-3 w-3" />
        Confirmed
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300 ring-1 ring-inset ring-rose-400/30">
        <XCircle className="h-3 w-3" />
        Unavailable
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-inset ring-amber-400/30">
      <Clock className="h-3 w-3" />
      Awaiting
    </span>
  );
}

export default function NearbyResultsPage() {
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { selectedProduct } = useLocalLens();
  const { showToast } = useToast();

  const [shops, setShops] = useState(() => loadLastResults());
  const [enquiriesByShop, setEnquiriesByShop] = useState({});
  const [loading, setLoading] = useState(true);
  const [submittingShopId, setSubmittingShopId] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [sellerType, setSellerType] = useState('all');
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(true);

  const product = selectedProduct || SAMPLE_PRODUCTS[0];

  const fetchData = useCallback(async () => {
    if (!isOnline) {
      const cached = loadLastResults();
      setShops(cached);
      if (cached.length > 0) setSelectedSellerId((p) => p || cached[0].id);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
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
        showToast({
          title: 'Load failed',
          description: err?.message || 'Could not load nearby shops.',
          tone: 'error',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, isOnline, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Live updates: flip Awaiting -> Confirmed / Unavailable automatically
  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id),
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

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 8000 }
    );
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
  }, [shops, sellerType, searchTerm, userCoords]);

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

      // Upload real scanned/picked photo to Supabase Storage if available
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
          // Graceful fallback if Phase 6 Storage bucket is not applied yet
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
    <AppShell role="customer" hideHeader fullBleed>
      {/* Full-height Dark Map behind Bottom Sheet */}
      <div className="relative h-[calc(100dvh-84px-env(safe-area-inset-bottom,0px))] w-full overflow-hidden">
        <MapPlaceholder
          variant="fullbleed"
          theme="dark"
          sellers={filteredSellers}
          selectedId={selectedSellerId}
          userCoords={userCoords}
          onSelectSeller={(s) => {
            setSelectedSellerId(s.id);
            setSheetExpanded(true);
          }}
          radiusKm={5}
        />

        {/* Floating Top Search Bar over Dark Map */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[400] space-y-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0E0E15]/90 p-2 shadow-2xl backdrop-blur-xl">
            <Search className="ml-2 h-4 w-4 shrink-0 text-violet-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search nearby for ${product.name}...`}
              className="min-w-0 flex-1 bg-transparent py-1 text-xs text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300"
              title="Use GPS location"
              aria-label="Use GPS location"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={fetchData}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
              title="Refresh shops"
              aria-label="Refresh shops"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            </button>
          </div>

          {/* Filter Pills */}
          <div className="pointer-events-auto flex gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'retailer', label: 'Retailers' },
              { id: 'wholesaler', label: 'Wholesalers' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSellerType(tab.id)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md transition-colors',
                  sellerType === tab.id
                    ? 'bg-violet-500 text-white shadow-[0_0_16px_rgba(139,92,246,0.45)]'
                    : 'border border-white/10 bg-[#0E0E15]/85 text-slate-300'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Airbnb / Wolt-style Rounded Dark Bottom Sheet over Map */}
        <section
          className={cn(
            'absolute inset-x-0 bottom-0 z-[450] flex flex-col rounded-t-[2rem] border-t border-white/10 bg-[#12121A]/98 shadow-[0_-16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-300',
            sheetExpanded ? 'h-[58%]' : 'h-[118px]'
          )}
        >
          {/* Handle / Toggle */}
          <button
            type="button"
            onClick={() => setSheetExpanded((p) => !p)}
            className="flex w-full flex-col items-center gap-1.5 px-5 pb-2.5 pt-3 text-left"
          >
            <span className="h-1 w-10 rounded-full bg-white/20" />
            <div className="flex w-full items-center justify-between">
              <div>
                <p className="font-display text-sm font-extrabold text-white">
                  {filteredSellers.length} nearby{' '}
                  {filteredSellers.length === 1 ? 'shop' : 'shops'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {!isOnline ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <WifiOff className="h-3 w-3" />
                      Offline · Saved results
                    </span>
                  ) : (
                    <>
                      Matching: <span className="text-violet-300">{product.name}</span>
                    </>
                  )}
                </p>
              </div>
              {sheetExpanded ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              )}
            </div>
          </button>

          {/* Shop Listing Cards inside Bottom Sheet */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-4 pb-8">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading shops...</div>
            ) : filteredSellers.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-[#1A1A26] p-5 text-center">
                <p className="text-sm font-bold text-white">No active shops yet</p>
                <p className="mt-1 text-xs text-slate-400">
                  Approved local retailers &amp; wholesalers will appear here and on the map.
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
                      'rounded-2xl border p-3.5 transition-all',
                      isSelected
                        ? 'border-violet-400/50 bg-[#1B1B29]'
                        : 'border-white/[0.07] bg-[#171722]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                            {seller.type}
                          </span>
                          {enquiry && <StatusPill status={enquiry.status} />}
                        </div>
                        <Link
                          to={`/shop/${seller.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1.5 block truncate font-display text-sm font-bold text-white hover:text-violet-300"
                        >
                          {seller.name}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0 text-violet-400" />
                          <span className="truncate">{seller.city || seller.address}</span>
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        {seller.distanceKm != null && (
                          <span className="inline-block rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                            {formatDistance(seller.distanceKm)}
                          </span>
                        )}
                        {enquiry?.quotedPrice != null && (
                          <p className="mt-1 font-display text-xs font-extrabold text-emerald-300">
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
                          'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors',
                          enquiry
                            ? 'bg-white/[0.06] text-slate-400'
                            : 'bg-violet-500 text-white hover:bg-violet-400'
                        )}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {enquiry
                          ? enquiry.status === 'confirmed'
                            ? 'Confirmed YES'
                            : enquiry.status === 'unavailable'
                              ? 'Unavailable'
                              : 'Awaiting Reply'
                          : submittingShopId === seller.id
                            ? 'Asking...'
                            : 'Ask Availability'}
                      </button>
                      <Link
                        to={`/shop/${seller.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/[0.09]"
                      >
                        Shop
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
