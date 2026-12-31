import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import MapPlaceholder from '../../components/MapPlaceholder';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import { enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

export default function AppShopDetailPage() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const isOnline = useOnlineStatus();
  const { showToast } = useToast();

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [productName, setProductName] = useState('');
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
        description: 'Status: Awaiting reply.',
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
      headerRight={
        <Link
          to="/customer/results"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300"
          aria-label="Back to results"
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
        <div className="py-14 text-center text-xs text-slate-400">Loading shop...</div>
      ) : notFound || !shop ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-8 text-center">
          <Store className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 font-display text-base font-bold text-white">Shop unavailable</p>
          <Link
            to="/customer/results"
            className="mt-4 inline-flex rounded-2xl bg-violet-500 px-5 py-2.5 text-xs font-bold text-white"
          >
            Back to Map
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Shop Identity */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
                  <Store className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-white">{shop.name}</h2>
                  <p className="text-xs text-slate-400">
                    {shop.type} · {shop.category}
                  </p>
                </div>
              </div>
              {shop.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified
                </span>
              )}
            </div>

            {shop.description && (
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{shop.description}</p>
            )}

            <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3.5 text-xs text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                <span>{shop.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span>{shop.openHours}</span>
              </p>
              {shop.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span>{shop.phone}</span>
                </p>
              )}
            </div>

            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] py-2.5 text-xs font-bold text-white"
              >
                <Navigation className="h-3.5 w-3.5 text-violet-400" />
                Open Directions
              </a>
            )}
          </div>

          {/* Dark Map Pin */}
          <div className="h-52 overflow-hidden rounded-3xl border border-white/[0.08]">
            <MapPlaceholder variant="fullbleed" theme="dark" sellers={[shop]} selectedId={shop.id} />
          </div>

          {/* Ask Availability Form */}
          <form
            onSubmit={handleEnquire}
            className="space-y-3 rounded-3xl border border-violet-400/25 bg-[#15151E] p-5"
          >
            <h3 className="font-display text-sm font-extrabold text-white">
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
                placeholder="Optional note"
                className="col-span-2 rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || shop.status !== 'active' || !isOnline}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500 py-3 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {!isOnline ? "You're offline" : submitting ? 'Sending...' : 'Ask Availability'}
            </button>
          </form>

          {/* Optional Catalog */}
          {products.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="px-1 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Listed Products ({products.length})
              </h3>
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#15151E] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#0B0B10]">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-600">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{p.name}</p>
                      {p.price != null && (
                        <p className="text-[11px] font-bold text-violet-300">
                          {formatCurrency(p.price, p.currency || 'INR')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProductName(p.name)}
                    className="shrink-0 rounded-xl bg-violet-500/20 px-3 py-1.5 text-[11px] font-bold text-violet-200"
                  >
                    Ask
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
