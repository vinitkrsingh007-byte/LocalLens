import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Package,
  Phone,
  Send,
  Store,
  WifiOff,
  MessageSquarePlus,
  AlertCircle,
  Heart,
} from 'lucide-react';
import { motion } from 'motion/react';
import AppShell from '../../layouts/AppShell';
import MapPlaceholder from '../../components/MapPlaceholder';
import SwipePhotoGallery from '../../components/app/SwipePhotoGallery';
import SendActionButton from '../../components/app/SendActionButton';
import { TRANSITION_BASE, triggerHaptic } from '../../lib/motion';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import { enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useSavedShops } from '../../hooks/useSavedShops';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { cn, formatCurrency } from '../../utils/formatters';

export default function AppShopDetailPage() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const isOnline = useOnlineStatus();
  const { isSaved, toggleSaved } = useSavedShops();
  const { selectedProduct } = useLocalLens();
  const { showToast } = useToast();
  const formRef = useRef(null);

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [productName, setProductName] = useState(selectedProduct?.name || '');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [sendState, setSendState] = useState('idle'); // 'idle' | 'loading' | 'success'
  const submitting = sendState === 'loading';

  useEffect(() => {
    let active = true;
    async function load() {
      if (!shopId || !isSupabaseConfigured || !supabase) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErrorMsg('');
        const { data, error } = await supabase
          .from('shops')
          .select(
            'id, owner_id, shop_name, seller_type, category, description, address, city, latitude, longitude, phone, email, open_hours, min_order_qty, verified, status, rating, review_count'
          )
          .eq('id', shopId)
          .maybeSingle();

        if (error) {
          if (active) setErrorMsg(error.message || 'Could not load shop details.');
          return;
        }
        if (!data) {
          if (active) setNotFound(true);
          return;
        }
        const mapped = {
          id: data.id,
          name: data.shop_name,
          type: data.seller_type || 'retailer',
          category: data.category || 'General Store',
          description: data.description || '',
          address: data.address || data.city || 'Address pending',
          city: data.city || '',
          latitude: data.latitude,
          longitude: data.longitude,
          phone: data.phone || '',
          openHours: data.open_hours || 'Hours not set',
          minOrder: data.min_order_qty || null,
          verified: Boolean(data.verified),
          status: data.status || 'review',
        };
        if (active) setShop(mapped);

        try {
          const catalog = await catalogService.listShopProducts(mapped.id);
          if (active) setProducts(catalog.filter((p) => p.isActive !== false));
        } catch {
          if (active) setProducts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [shopId]);

  const scrollToEnquiry = (prefillName) => {
    if (prefillName) setProductName(prefillName);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleEnquire = async (e) => {
    e.preventDefault();
    if (!isOnline) {
      showToast({
        title: "You're offline",
        description: 'Connect to the internet to send an availability request.',
        tone: 'info',
      });
      return;
    }
    if (!user?.id) {
      navigate('/app');
      return;
    }
    if (!productName.trim()) {
      showToast({ title: 'Enter product name', description: 'What are you looking for?', tone: 'info' });
      return;
    }
    try {
      setSendState('loading');
      await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: shop.id,
        productName: productName.trim(),
        category: shop.category,
        quantity: Math.max(1, Number(quantity) || 1),
        customerMessage: message.trim(),
        locationText: shop.city || '',
      });
      setSendState('success');
      triggerHaptic('success');
      setProductName('');
      setMessage('');
      setQuantity(1);
      showToast({
        title: `Asked ${shop.name}`,
        description: 'Track reply live in Enquiries.',
        tone: 'success',
      });
      window.setTimeout(() => setSendState('idle'), 2000);
    } catch (err) {
      setSendState('idle');
      triggerHaptic('warning');
      showToast({ title: 'Failed', description: err?.message || 'Try again.', tone: 'error' });
    }
  };

  const directionsUrl =
    shop?.latitude != null && shop?.longitude != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.latitude},${shop.longitude}`)}`
      : '';

  return (
    <AppShell
      role={role || 'customer'}
      title={shop?.name || 'Shop details'}
      subtitle={shop?.category || 'Local storefront'}
      hideNav
      headerRight={
        <div className="flex items-center gap-1.5">
          {shop && (
            <button
              type="button"
              onClick={() => {
                const added = toggleSaved(shop.id);
                showToast({
                  title: added ? 'Saved shop' : 'Removed from saved',
                  description: shop.name,
                  tone: 'info',
                });
              }}
              aria-label={isSaved(shop.id) ? 'Remove saved shop' : 'Save shop'}
              className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
            >
              <Heart
                size={20}
                className={isSaved(shop.id) ? 'fill-limeaccent-300 text-limeaccent-300' : 'text-white'}
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
          >
            <ArrowLeft size={20} />
          </button>
        </div>
      }
    >
      <div className="px-4 py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {!isOnline && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <WifiOff size={16} className="shrink-0 text-amber-700" />
            <span>You’re offline — live shop info requires internet.</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-4" aria-busy="true">
            <div className="app-shimmer h-44 w-full rounded-2xl" />
            <div className="app-shimmer h-36 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-3">
              <div className="app-shimmer aspect-square rounded-2xl" />
              <div className="app-shimmer aspect-square rounded-2xl" />
            </div>
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl bg-rose-50 p-6 text-center">
            <AlertCircle size={32} className="mx-auto text-rose-600" />
            <p className="mt-2 font-semibold text-charcoal">Could not load shop</p>
            <p className="mt-1 text-sm text-muted">{errorMsg}</p>
            <Link
              to="/customer/home"
              className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white"
            >
              Back to Home
            </Link>
          </div>
        ) : notFound || !shop ? (
          <div className="rounded-2xl bg-ivory p-8 text-center">
            <Store size={40} className="mx-auto text-muted" />
            <p className="mt-2 font-display text-base font-bold text-charcoal">Shop unavailable</p>
            <Link
              to="/customer/home"
              className="mt-4 inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION_BASE}
            className="space-y-4"
          >
            {/* Identity Card + Swipeable Seller-Uploaded Photo Gallery */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="relative">
                <SwipePhotoGallery
                  images={[
                    ...(Array.isArray(shop.images) ? shop.images : []),
                    ...products.map((p) => p.imageUrl).filter(Boolean),
                  ]}
                  alt={shop.name}
                  placeholderLabel="No photos uploaded by this shop yet"
                  placeholderIcon="shop"
                  aspectClass="h-44"
                />
                <div className="absolute right-3 top-3 flex items-center gap-1.5">
                  {shop.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-limeaccent-300 px-2.5 py-0.5 text-[11px] font-bold text-brand-600 shadow-sm">
                      <CheckCircle2 size={12} />
                      Verified
                    </span>
                  )}
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shadow-sm',
                      shop.status === 'active'
                        ? 'bg-brand-600 text-white'
                        : 'bg-amber-200 text-amber-900'
                    )}
                  >
                    {shop.status === 'active' ? 'Open' : 'Review'}
                  </span>
                </div>
              </div>

              <div className="px-4 pb-4">
                <div className="-mt-7 flex items-end gap-3">
                  <div className="relative z-10 grid size-16 shrink-0 place-items-center rounded-2xl border-4 border-white bg-brand-50 text-brand-600 shadow-sm">
                    <Store size={28} />
                  </div>
                  <div className="min-w-0 pb-1">
                    <h2 className="truncate font-display text-lg font-extrabold text-charcoal">
                      {shop.name}
                    </h2>
                    <p className="text-xs font-medium capitalize text-muted">
                      {shop.type} · {shop.category}
                    </p>
                  </div>
                </div>

                {shop.description && (
                  <p className="mt-3 text-sm leading-relaxed text-charcoal/85">{shop.description}</p>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ivory p-2.5 text-center">
                  <div>
                    <p className="font-display text-sm font-extrabold text-charcoal">
                      {products.length}
                    </p>
                    <p className="text-[11px] text-muted">Items</p>
                  </div>
                  <div className="border-x border-gray-200">
                    <p className="font-display text-sm font-extrabold capitalize text-brand-600">
                      {shop.type}
                    </p>
                    <p className="text-[11px] text-muted">Type</p>
                  </div>
                  <div>
                    <p className="font-display text-sm font-extrabold text-charcoal">
                      {shop.minOrder ? `${shop.minOrder} min` : 'No min'}
                    </p>
                    <p className="text-[11px] text-muted">Order qty</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-charcoal">
                  <p className="flex items-start gap-2">
                    <MapPin size={14} className="mt-0.5 shrink-0 text-brand-600" />
                    <span>{shop.address}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={14} className="shrink-0 text-muted" />
                    <span>{shop.openHours}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Catalog */}
            {products.length > 0 && (
              <section>
                <h3 className="mb-2.5 font-display text-base font-bold text-charcoal">
                  Store catalog ({products.length})
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {products.map((p) => (
                    <article
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white"
                    >
                      <div className="relative aspect-square w-full bg-ivory">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-muted/60">
                            <Package size={32} />
                          </div>
                        )}
                        <span
                          className={cn(
                            'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold',
                            p.stockStatus === 'out_of_stock'
                              ? 'bg-rose-600 text-white'
                              : 'bg-brand-600 text-limeaccent-300'
                          )}
                        >
                          {p.stockStatus === 'out_of_stock' ? 'Out' : 'In stock'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-3">
                        <p className="line-clamp-2 text-xs font-semibold leading-snug text-charcoal">
                          {p.name}
                        </p>
                        <div className="mt-auto pt-2">
                          {p.price != null ? (
                            <p className="font-display text-sm font-extrabold text-charcoal">
                              {formatCurrency(p.price, p.currency || 'INR')}
                            </p>
                          ) : (
                            <p className="text-xs text-muted">Ask quote</p>
                          )}
                          <button
                            type="button"
                            onClick={() => scrollToEnquiry(p.name)}
                            className="mt-2 h-11 w-full rounded-xl bg-brand-600 text-xs font-semibold text-white active:bg-brand-700"
                          >
                            Ask stock
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Map Pin */}
            <div className="h-48 overflow-hidden rounded-2xl border border-gray-200">
              <MapPlaceholder variant="fullbleed" theme="light" sellers={[shop]} selectedId={shop.id} />
            </div>

            {/* Ask Availability Form */}
            <form
              ref={formRef}
              onSubmit={handleEnquire}
              className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4"
            >
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
                <MessageSquarePlus size={18} className="text-brand-600" />
                Ask availability &amp; quote
              </h3>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Product name *"
                aria-label="Product name"
                className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none focus:border-brand-600 focus:bg-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  placeholder="Qty"
                  aria-label="Quantity"
                  className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-base text-charcoal outline-none focus:border-brand-600 focus:bg-white"
                />
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Color, size, note..."
                  aria-label="Optional note"
                  className="col-span-2 h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-base text-charcoal outline-none focus:border-brand-600 focus:bg-white"
                />
              </div>
              <SendActionButton
                type="submit"
                state={sendState}
                disabled={submitting || shop.status !== 'active' || !isOnline}
                idleLabel={!isOnline ? "You're offline" : 'Send stock request'}
                loadingLabel="Sending..."
                successLabel="Request sent"
              />
            </form>
          </motion.div>
        )}
      </div>

      {/* Sticky Bottom Action Bar */}
      {!loading && !notFound && shop && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-gray-200 bg-white px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-8px_24px_rgba(18,61,50,0.08)]">
          <div className="flex items-center gap-2">
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-charcoal active:bg-ivory"
              >
                <Phone size={16} className="text-brand-600" />
                Call
              </a>
            )}
            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-charcoal active:bg-ivory"
              >
                <Navigation size={16} className="text-brand-600" />
                Directions
              </a>
            )}
            <button
              type="button"
              onClick={() => scrollToEnquiry()}
              className="flex h-12 flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-xs font-semibold text-white active:bg-brand-700"
            >
              <Send size={16} />
              Ask stock
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
