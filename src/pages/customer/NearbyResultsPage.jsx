import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Search, SlidersHorizontal, MapPin } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import SellerCard from '../../components/SellerCard';
import MapPlaceholder from '../../components/MapPlaceholder';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { SAMPLE_SELLERS, SAMPLE_PRODUCTS } from '../../data/mockData';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, cn } from '../../utils/formatters';

export default function NearbyResultsPage() {
  const { selectedProduct, setSelectedProduct, sentEnquirySellerIds, markEnquirySent } =
    useLocalLens();
  const { showToast } = useToast();

  const [sellerType, setSellerType] = useState('all'); // 'all' | 'retailer' | 'wholesaler'
  const [availabilityFilter, setAvailabilityFilter] = useState('all'); // 'all' | 'in_stock' | 'low_stock'
  const [maxDistance, setMaxDistance] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSellerId, setSelectedSellerId] = useState(SAMPLE_SELLERS[0].id);

  const product = selectedProduct || SAMPLE_PRODUCTS[0];

  const filteredSellers = useMemo(() => {
    return SAMPLE_SELLERS.filter((seller) => {
      if (sellerType !== 'all' && seller.type !== sellerType) return false;
      if (availabilityFilter === 'in_stock' && seller.availability !== 'in_stock') return false;
      if (availabilityFilter === 'available' && seller.availability === 'out_of_stock') return false;
      if (seller.distanceKm > maxDistance) return false;
      if (
        searchTerm.trim() &&
        !`${seller.name} ${seller.address} ${seller.type}`
          .toLowerCase()
          .includes(searchTerm.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    }).sort((a, b) => a.distanceKm - b.distanceKm);
  }, [sellerType, availabilityFilter, maxDistance, searchTerm]);

  const handleEnquire = (seller) => {
    markEnquirySent(seller.id);
    showToast({
      title: `Enquiry sent to ${seller.name}`,
      description: `Asking availability for ${product.name}. Live replies connect in Phase 2.`,
      tone: 'success',
    });
  };

  const handleCall = (seller) => {
    showToast({
      title: `Contact ${seller.name}`,
      description: `Phone: ${seller.phone} (sample number)`,
      tone: 'info',
    });
  };

  const resetFilters = () => {
    setSellerType('all');
    setAvailabilityFilter('all');
    setMaxDistance(5);
    setSearchTerm('');
  };

  return (
    <DashboardLayout
      role="customer"
      title="Nearby Sellers"
      subtitle="Retailers and wholesalers matched around Indiranagar"
    >
      {/* Active Matched Product Banner */}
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
                <StatusBadge status="sample" label="Matched Product" />
                <span className="text-xs text-slate-500">{product.category}</span>
              </div>
              <h2 className="mt-1 truncate text-lg font-bold text-slate-900">{product.name}</h2>
              <p className="text-xs text-slate-500">
                Est. local range {formatCurrency(product.priceRange.min)} –{' '}
                {formatCurrency(product.priceRange.max)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={product.id}
              onChange={(e) => {
                const found = SAMPLE_PRODUCTS.find((p) => p.id === e.target.value);
                if (found) setSelectedProduct(found);
              }}
              aria-label="Switch sample product"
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

            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              aria-label="Filter by availability"
              className="input-field ml-0 w-auto py-1.5 text-xs sm:ml-2"
            >
              <option value="all">All availability</option>
              <option value="in_stock">In stock only</option>
              <option value="available">In &amp; low stock</option>
            </select>

            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              aria-label="Maximum distance"
              className="input-field w-auto py-1.5 text-xs"
            >
              <option value={2}>Within 2 km</option>
              <option value={5}>Within 5 km</option>
              <option value={10}>Within 10 km</option>
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter shop or street..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Main Split: Seller List + Map Placeholder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between px-0.5 text-xs text-slate-500">
            <span>
              Showing <strong className="font-semibold text-slate-900">{filteredSellers.length}</strong>{' '}
              nearby {filteredSellers.length === 1 ? 'seller' : 'sellers'}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-brand-500" />
              Sorted by distance
            </span>
          </div>

          {filteredSellers.length === 0 ? (
            <EmptyState
              title="No matching sellers found"
              description="Try widening your distance radius or clearing the active filters."
              actionLabel="Reset Filters"
              onAction={resetFilters}
            />
          ) : (
            filteredSellers.map((seller) => (
              <SellerCard
                key={seller.id}
                seller={seller}
                selected={selectedSellerId === seller.id}
                enquirySent={sentEnquirySellerIds.includes(seller.id)}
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
              onSelectSeller={(s) => {
                setSelectedSellerId(s.id);
                showToast({
                  title: s.name,
                  description: `${s.type === 'wholesaler' ? 'Wholesaler' : 'Retailer'} · ${s.distanceKm.toFixed(1)} km away`,
                  tone: 'info',
                });
              }}
              radiusKm={maxDistance}
            />

            <div className="card mt-4 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Retailer vs Wholesaler
              </h4>
              <div className="mt-3 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-start gap-2.5">
                  <StatusBadge status="retailer" showDot={false} />
                  <span>Best for single-unit walk-in purchases and immediate pickup.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <StatusBadge status="wholesaler" showDot={false} />
                  <span>Best for multi-unit bulk orders; MOQ tags show minimum quantity.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
