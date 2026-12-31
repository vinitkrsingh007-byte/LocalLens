import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Navigation,
  Package,
  Phone,
  Send,
  Star,
  Store,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import StatusBadge from '../../components/StatusBadge';
import MapPlaceholder from '../../components/MapPlaceholder';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import { enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency } from '../../utils/formatters';

export default function SellerProfilePage() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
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
            'id, owner_id, shop_name, seller_type, category, description, address, city, latitude, longitude, phone, email, open_hours, min_order_qty, verified, status, rating, review_count, created_at'
          )
          .eq('id', shopId)
          .maybeSingle();

        if (error || !data) {
          if (active) setNotFound(true);
          return;
        }

        const mapped = {
          id: data.id,
          ownerId: data.owner_id,
          name: data.shop_name,
          type: data.seller_type || 'retailer',
          category: data.category || 'General Store',
          description: data.description || '',
          address: data.address || data.city || 'Address not provided',
          city: data.city || '',
          latitude: data.latitude,
          longitude: data.longitude,
          phone: data.phone || '',
          email: data.email || '',
          openHours: data.open_hours || 'Hours not set',
          minOrder: data.min_order_qty || null,
          verified: Boolean(data.verified),
          status: data.status || 'review',
          availability: data.status === 'active' ? 'active' : 'suspended',
          rating: Number(data.rating || 0),
          reviewCount: Number(data.review_count || 0),
        };
        if (active) setShop(mapped);

        // Gracefully load catalog products if Phase 6 migration is applied
        try {
          const catalog = await catalogService.listShopProducts(mapped.id);
          if (active) {
            setProducts(catalog.filter((p) => p.isActive !== false));
          }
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

  const handleRequestQuote = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      showToast({
        title: 'Sign in required',
        description: 'Log in as a customer to send a quotation enquiry.',
        tone: 'info',
      });
      navigate('/login');
      return;
    }
    if (!productName.trim()) {
      showToast({
        title: 'Enter product name',
        description: 'Tell the seller which item you are looking for.',
        tone: 'info',
      });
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
        title: `Enquiry sent to ${shop.name}`,
        description: 'Your contact info remains private until they reply YES.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Could not send enquiry',
        description: err?.message || 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const directionsUrl =
    shop?.latitude != null && shop?.longitude != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.latitude},${shop.longitude}`)}`
      : '';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/customer/results"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to nearby sellers
        </Link>

        {loading ? (
          <div className="mt-8">
            <LoadingState title="Loading shop profile..." description="Fetching live store details." />
          </div>
        ) : notFound || !shop ? (
          <div className="mt-8">
            <EmptyState
              icon={Store}
              title="Shop not found"
              description="This storefront may be pending review, paused, or removed."
              actionLabel="Browse Active Shops"
              onAction={() => navigate('/customer/results')}
            />
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Storefront Header */}
            <section className="overflow-hidden rounded-3xl border border-[#252B29]/10 bg-white shadow-soft">
              <div className="h-32 bg-brand-600 px-6 py-5 sm:h-40 sm:px-8">
                <div className="flex h-full items-start justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-limeaccent-300 backdrop-blur-sm">
                    {shop.type === 'wholesaler' ? 'Local Wholesaler' : 'Local Retailer'}
                  </span>
                  {shop.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-limeaccent-300 px-3 py-1 text-xs font-bold text-brand-900">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified Shop
                    </span>
                  )}
                </div>
              </div>

              <div className="px-6 pb-7 sm:px-8">
                <div className="-mt-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div className="flex items-end gap-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-ivory text-brand-600 shadow-card">
                      <Store className="h-9 w-9" />
                    </div>
                    <div className="pb-1">
                      <h1 className="font-display text-2xl font-extrabold text-charcoal sm:text-3xl">
                        {shop.name}
                      </h1>
                      <p className="mt-0.5 text-sm text-muted">{shop.category}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={shop.status} />
                    {directionsUrl && (
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary py-2 text-xs"
                      >
                        <Navigation className="h-3.5 w-3.5 text-brand-600" />
                        Directions
                      </a>
                    )}
                  </div>
                </div>

                {shop.description && (
                  <p className="mt-5 max-w-3xl text-sm leading-relaxed text-charcoal/85">
                    {shop.description}
                  </p>
                )}

                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#252B29]/10 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Address
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-charcoal">
                        {shop.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Business Hours
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-charcoal">{shop.openHours}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Phone
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-charcoal">
                        {shop.phone || 'Shared after confirmation'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Star className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Rating
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-charcoal">
                        {shop.rating > 0
                          ? `${shop.rating.toFixed(1)} (${shop.reviewCount} reviews)`
                          : 'No verified reviews yet'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Split Content: Catalog + Request Quote & Map */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <section className="card p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-charcoal">
                      Listed Products
                    </h2>
                    <span className="text-xs font-medium text-muted">
                      {products.length} {products.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {products.length === 0 ? (
                    <div className="mt-4 rounded-2xl bg-ivory p-6 text-center">
                      <Package className="mx-auto h-8 w-8 text-muted/60" />
                      <p className="mt-2 text-sm font-semibold text-charcoal">
                        No catalog items listed yet
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Send a quick enquiry on the right to ask this shop if they have your item
                        in stock.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {products.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-col rounded-2xl border border-[#252B29]/10 bg-ivory/40 p-3.5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted/40">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-charcoal">{p.name}</p>
                              <p className="text-xs text-muted">{p.brand || p.category}</p>
                              {p.price != null && (
                                <p className="mt-1 font-display text-sm font-extrabold text-brand-600">
                                  {formatCurrency(p.price, p.currency || 'INR')}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setProductName(p.name)}
                            className="btn-soft mt-3 w-full py-1.5 text-xs"
                          >
                            Ask availability
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <MapPlaceholder sellers={[shop]} selectedId={shop.id} />
              </div>

              <aside className="lg:col-span-5">
                <form onSubmit={handleRequestQuote} className="card sticky top-24 p-6">
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Request Availability &amp; Quote
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Ask {shop.name} for stock status and price. Your phone &amp; email stay hidden
                    until they reply <strong>YES</strong>.
                  </p>

                  <div className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="quote-product" className="label-text">
                        Product Name *
                      </label>
                      <input
                        id="quote-product"
                        type="text"
                        required
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="e.g. Sony WH-1000XM5 Headphones"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label htmlFor="quote-qty" className="label-text">
                        Quantity
                      </label>
                      <input
                        id="quote-qty"
                        type="number"
                        min="1"
                        max="10000"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label htmlFor="quote-msg" className="label-text">
                        Optional Note
                      </label>
                      <textarea
                        id="quote-msg"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Color, size, pickup window, or bulk quote request..."
                        className="input-field"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || shop.status !== 'active'}
                      className="btn-primary w-full py-3"
                    >
                      <Send className="h-4 w-4" />
                      {submitting
                        ? 'Sending...'
                        : shop.status !== 'active'
                          ? 'Shop Unavailable'
                          : 'Send Availability Enquiry'}
                    </button>
                  </div>

                  {shop.email && (
                    <div className="mt-5 flex items-center gap-2 border-t border-[#252B29]/10 pt-4 text-xs text-muted">
                      <Mail className="h-3.5 w-3.5" />
                      <span className="truncate">{shop.email}</span>
                    </div>
                  )}
                </form>
              </aside>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
