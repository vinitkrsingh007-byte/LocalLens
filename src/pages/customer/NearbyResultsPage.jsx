import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Search, SlidersHorizontal, RefreshCw, Store } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import SellerCard from '../../components/SellerCard';
import MapPlaceholder from '../../components/MapPlaceholder';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, cn } from '../../utils/formatters';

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

export default function NearbyResultsPage() {
  const { user } = useAuth();
  const { selectedProduct, setSelectedProduct } = useLocalLens();
  const { showToast } = useToast();

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sentShopIds, setSentShopIds] = useState([]);
  const [submittingShopId, setSubmittingShopId] = useState(null);

  const [sellerType, setSellerType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);

  const product = selectedProduct || SAMPLE_PRODUCTS[0];

  const fetchShops = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError('');
      const activeShops = await shopsService.listActiveShops();
      setShops(activeShops);
      if (activeShops.length > 0) {
        setSelectedSellerId((prev) => prev || activeShops[0].id);
      }
      if (user?.id) {
        const myEnquiries = await enquiryService.listCustomerEnquiries(user.id);
        const alreadySent = myEnquiries
          .filter((e) => e.productName === product.name && e.status !== 'cancelled')
          .map((e) => e.shopId);
        setSentShopIds(alreadySent);
      }
    } catch (err) {
      setLoadError(err?.message || 'Unable to load active shops.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, product.name]);

  useEffect(() => {
    fetchShops();
  }, [fetchShops]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast({
        title: 'GPS unavailable',
        description: 'Your browser does not support location access.',
        tone: 'info',
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        showToast({
          title: 'Location found',
          description: 'Shops are now ranked by real distance from you.',
          tone: 'success',
        });
      },
      () => {
        setLocating(false);
        showToast({
          title: 'Location denied',
          description: 'Allow location access to measure distance to local stores.',
          tone: 'info',
        });
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const filteredSellers = useMemo(() => {
    const withDistance = shops.map((seller) => {
      if (
        userCoords &&
        seller.latitude != null &&
        seller.longitude != null &&
        Number.isFinite(Number(seller.latitude)) &&
        Number.isFinite(Number(seller.longitude))
      ) {
        return {
          ...seller,
          distanceKm: haversineKm(
            userCoords.lat,
            userCoords.lng,
            Number(seller.latitude),
            Number(seller.longitude)
          ),
        };
      }
      return seller;
    });

    return withDistance
      .filter((seller) => {
        if (sellerType !== 'all' && seller.type !== sellerType) return false;
        if (
          searchTerm.trim() &&
          !`${seller.name} ${seller.address} ${seller.city} ${seller.category} ${seller.type}`
            .toLowerCase()
            .includes(searchTerm.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm != null) return -1;
        if (b.distanceKm != null) return 1;
        return 0;
      });
  }, [shops, sellerType, searchTerm, userCoords]);

  const handleEnquire = async (seller) => {
    if (!user?.id) {
      showToast({
        title: 'Sign in required',
        description: 'Please sign in as a customer to send an enquiry.',
        tone: 'info',
      });
      return;
    }
    try {
      setSubmittingShopId(seller.id);
      await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: seller.id,
        productName: product.name,
        description: product.description || '',
        category: product.category || '',
        sku: product.sku || '',
        quantity,
        customerMessage: note,
        locationText: seller.city || '',
      });
      setSentShopIds((prev) => (prev.includes(seller.id) ? prev : [...prev, seller.id]));
      showToast({
        title: `Enquiry sent to ${seller.name}`,
        description: 'Your contact info stays private until the seller replies YES.',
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

  const handleCall = (seller) => {
    showToast({
      title: seller.name,
      description: seller.phone ? `Phone: ${seller.phone}` : 'No public phone listed.',
      tone: 'info',
    });
  };

  const resetFilters = () => {
    setSellerType('all');
    setSearchTerm('');
  };

  return (
    <DashboardLayout
      role="customer"
      title="Nearby Sellers"
      subtitle="Live active retailers and wholesalers from Supabase"
      actions={
        <div className="ml-auto">
          <button
            type="button"
            onClick={fetchShops}
            disabled={loading}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh Shops
          </button>
        </div>
      }
    >
      {loadError && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      )}

      {/* Active Product & Enquiry Details Banner */}
      <section className="card mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F5F7]">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-contain p-1.5"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="sample" label="Selected Product" />
                <span className="text-xs text-slate-500">{product.category}</span>
              </div>
              <h2 className="mt-1 truncate text-lg font-bold text-slate-900">{product.name}</h2>
              {product.priceRange && (
                <p className="text-xs text-slate-500">
                  Est. local range {formatCurrency(product.priceRange.min)} –{' '}
                  {formatCurrency(product.priceRange.max)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={product.id}
              onChange={(e) => {
                const found = SAMPLE_PRODUCTS.find((p) => p.id === e.target.value);
                if (found) setSelectedProduct(found);
              }}
              aria-label="Switch product"
              className="input-field w-auto py-2 text-xs font-medium"
            >
              {SAMPLE_PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  Switch: {p.name}
                </option>
              ))}
            </select>
            <Link to="/customer/scan" className="btn-secondary py-2">
              <Camera className="h-4 w-4" />
              New Scan
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Quantity</label>
            <input
              type="number"
              min="1"
              max="10000"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="input-field py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Optional message sent with enquiry
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Looking for black color for pickup today evening"
              className="input-field py-2 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="card mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Type:
            </span>
            {[
              { id: 'all', label: 'All Sellers' },
              { id: 'retailer', label: 'Retailers' },
              { id: 'wholesaler', label: 'Wholesalers' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSellerType(tab.id)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  sellerType === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter shop or city..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Main Split: Seller List + Map Placeholder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <LoadingState
              title="Loading active sellers..."
              description="Fetching approved local shops from Supabase."
            />
          ) : filteredSellers.length === 0 ? (
            <EmptyState
              icon={Store}
              title={
                shops.length === 0 ? 'No active shops yet' : 'No matching sellers found'
              }
              description={
                shops.length === 0
                  ? 'Approve a seller shop from the Admin dashboard so customers can discover it and send enquiries.'
                  : 'Try clearing your search or switching seller type.'
              }
              actionLabel={shops.length === 0 ? 'Refresh' : 'Reset Filters'}
              onAction={shops.length === 0 ? fetchShops : resetFilters}
            />
          ) : (
            filteredSellers.map((seller) => (
              <SellerCard
                key={seller.id}
                seller={seller}
                selected={selectedSellerId === seller.id}
                enquirySent={sentShopIds.includes(seller.id)}
                submitting={submittingShopId === seller.id}
                onSelect={(s) => setSelectedSellerId(s.id)}
                onEnquire={handleEnquire}
                onCall={handleCall}
              />
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <MapPlaceholder
              sellers={filteredSellers}
              selectedId={selectedSellerId}
              userCoords={userCoords}
              onLocateMe={handleLocateMe}
              locating={locating}
              onSelectSeller={(s) => {
                setSelectedSellerId(s.id);
              }}
              radiusKm={5}
            />

            <div className="card mt-4 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Privacy Protection
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Your phone number and email are kept hidden when you send an enquiry. They are
                shared only after an active seller replies <strong>YES, Available</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
