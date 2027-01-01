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
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import MapPlaceholder from '../../components/MapPlaceholder';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import { enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { cn, formatCurrency } from '../../utils/formatters';

export default function AppShopDetailPage() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const isOnline = useOnlineStatus();
  const { selectedProduct } = useLocalLens();
  const { showToast } = useToast();
  const formRef = useRef(null);

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [productName, setProductName] = useState(selectedProduct?.name || '');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        const { data, error } = await supabase
          .from('shops')
          .select(
            'id, owner_id, shop_name, seller_type, category, description, address, city, latitude, longitude, phone, email, open_hours, min_order_qty, verified, status, rating, review_count'
          )
          .eq('id', shopId)
          .maybeSingle();

        if (error || !data) {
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
      setSubmitting(true);
      await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: shop.id,
        productName: productName.trim(),
        category: shop.category,
        quantity: Math.max(1, Number(quantity) || 1),
        customerMessage: message.trim(),
        locationText: shop.city || '',
      });
      setProductName('');
      setMessage('');
      setQuantity(1);
      showToast({
        title: `Asked ${shop.name}`,
        description: 'Track reply live in Enquiries.',
        tone: 'success',
      });
    } catch (err) {
      showToast({ title: 'Failed', description: err?.message || 'Try again.', tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const directionsUrl =
    shop?.latitude != null && shop?.longitude != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.latitude},${shop.longitude}`)}`
      : '';

  return (
    <AppShell
      role={role || 'customer'}
      title={shop?.name || 'Shop Details'}
      subtitle={shop?.category || 'Local storefront'}
      hideNav
      headerRight={
        <Link
          to="/customer/home"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
          aria-label="Back to home"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
      }
    >
      {!isOnline && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          You’re offline — live shop info requires internet.
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="app-shimmer h-48 w-full rounded-3xl" />
          <div className="app-shimmer h-36 w-full rounded-3xl" />
          <div className="grid grid-cols-2 gap-3">
            <div className="app-shimmer aspect-square rounded-2xl" />
            <div className="app-shimmer aspect-square rounded-2xl" />
          </div>
        </div>
      ) : notFound || !shop ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#14141D] p-8 text-center">
          <Store className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 font-display text-base font-bold text-white">Shop unavailable</p>
          <Link
            to="/customer/home"
            className="mt-4 inline-flex rounded-2xl bg-violet-500 px-5 py-2.5 text-xs font-bold text-white"
          >
            Back to Home
          </Link>
        </div>
      ) : (
        <div className="space-y-4 pb-16">
          {/* Rich Cover Banner + Identity Card */}
          <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#14141D]">
            <div className="relative h-24 bg-gradient-to-br from-violet-700/80 via-purple-900/80 to-[#14141D]">
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                {shop.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-[#0B0B10]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                )}
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase',
                    shop.status === 'active'
                      ? 'bg-white/15 text-white backdrop-blur-sm'
                      : 'bg-amber-500/25 text-amber-200'
                  )}
                >
                  {shop.status === 'active' ? 'Open' : 'Review'}
                </span>
              </div>
            </div>

            <div className="px-5 pb-5">
              <div className="-mt-8 flex items-end gap-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-4 border-[#14141D] bg-violet-500 text-white shadow-lg">
                  <Store className="h-7 w-7" />
                </div>
                <div className="min-w-0 pb-1">
                  <h2 className="truncate font-display text-lg font-extrabold text-white">
                    {shop.name}
                  </h2>
                  <p className="text-xs capitalize text-violet-300">
                    {shop.type} · {shop.category}
                  </p>
                </div>
              </div>

              {shop.description && (
                <p className="mt-3 text-xs leading-relaxed text-slate-300">{shop.description}</p>
              )}

              {/* Quick Stats Row */}
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#0B0B10]/70 p-2.5 text-center">
                <div>
                  <p className="font-display text-sm font-extrabold text-white">
                    {products.length}
                  </p>
                  <p className="text-[10px] text-slate-400">Listed Items</p>
                </div>
                <div className="border-x border-white/[0.08]">
                  <p className="font-display text-sm font-extrabold capitalize text-violet-300">
                    {shop.type}
                  </p>
                  <p className="text-[10px] text-slate-400">Seller Type</p>
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-emerald-300">
                    {shop.minOrder ? `${shop.minOrder} min` : 'No Min'}
                  </p>
                  <p className="text-[10px] text-slate-400">Order Qty</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span>{shop.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span>{shop.openHours}</span>
                </p>
              </div>
            </div>
          </div>

          {/* 2-Column Catalog Grid */}
          {products.length > 0 && (
            <section>
              <div className="mb-2.5 flex items-center justify-between px-1">
                <h3 className="font-display text-sm font-extrabold text-white">
                  Store Catalog ({products.length})
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {products.map((p) => (
                  <article
                    key={p.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14141D]"
                  >
                    <div className="relative aspect-square w-full bg-[#1B1B27]">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-600">
                          <Package className="h-8 w-8" />
                        </div>
                      )}
                      <span
                        className={cn(
                          'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase',
                          p.stockStatus === 'out_of_stock'
                            ? 'bg-rose-500/90 text-white'
                            : 'bg-emerald-500/90 text-[#0B0B10]'
                        )}
                      >
                        {p.stockStatus === 'out_of_stock' ? 'Out' : 'In Stock'}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <p className="line-clamp-2 text-xs font-bold leading-snug text-white">
                        {p.name}
                      </p>
                      <div className="mt-auto pt-2">
                        {p.price != null ? (
                          <p className="font-display text-sm font-extrabold text-violet-300">
                            {formatCurrency(p.price, p.currency || 'INR')}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400">Ask quote</p>
                        )}
                        <button
                          type="button"
                          onClick={() => scrollToEnquiry(p.name)}
                          className="mt-2 w-full rounded-xl bg-violet-500/20 py-1.5 text-[11px] font-extrabold text-violet-200 ring-1 ring-inset ring-violet-400/30 hover:bg-violet-500 hover:text-white"
                        >
                          Ask Stock
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Dark Map Pin */}
          <div className="h-48 overflow-hidden rounded-3xl border border-white/[0.08]">
            <MapPlaceholder variant="fullbleed" theme="dark" sellers={[shop]} selectedId={shop.id} />
          </div>

          {/* Ask Availability Form */}
          <form
            ref={formRef}
            onSubmit={handleEnquire}
            className="space-y-3 rounded-3xl border border-violet-400/30 bg-[#14141D] p-5"
          >
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-white">
              <MessageSquarePlus className="h-4 w-4 text-violet-400" />
              Ask Availability &amp; Quote
            </h3>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Product name *"
              className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                placeholder="Qty"
                className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Color, size, pickup time..."
                className="col-span-2 rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || shop.status !== 'active' || !isOnline}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500 py-3 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {!isOnline ? "You're offline" : submitting ? 'Sending...' : 'Send Stock Request'}
            </button>
          </form>

          {/* Flipkart-style Sticky Bottom Action Bar (native full-width flush) */}
          <div
            className="fixed bottom-0 left-1/2 z-40 w-full max-w-5xl -translate-x-1/2 border-t border-white/10 bg-[#12121A]/96 px-4 pt-2.5 shadow-[0_-10px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl"
            style={{ paddingBottom: 'calc(0.65rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center gap-2">
              {shop.phone && (
                <a
                  href={`tel:${shop.phone}`}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-xs font-bold text-white"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-400" />
                  Call
                </a>
              )}
              {directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-xs font-bold text-white"
                >
                  <Navigation className="h-3.5 w-3.5 text-violet-300" />
                  Directions
                </a>
              )}
              <button
                type="button"
                onClick={() => scrollToEnquiry()}
                className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-violet-500 py-2.5 text-xs font-extrabold text-white shadow-[0_4px_16px_rgba(139,92,246,0.45)]"
              >
                <Send className="h-3.5 w-3.5" />
                Ask Stock
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
