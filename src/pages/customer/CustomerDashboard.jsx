import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Camera, MapPin, Clock, ArrowRight, Sparkles } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import UploadBox from '../../components/UploadBox';
import ProductCard from '../../components/ProductCard';
import SellerCard from '../../components/SellerCard';
import StatusBadge from '../../components/StatusBadge';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatRelativeTime } from '../../utils/formatters';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || '';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const { recentSearches, addRecentSearch, setSelectedProduct } = useLocalLens();

  const [activeShops, setActiveShops] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [sentShopIds, setSentShopIds] = useState([]);
  const [submittingShopId, setSubmittingShopId] = useState(null);

  const [query, setQuery] = useState('');
  const [uploadPreview, setUploadPreview] = useState('');
  const [uploadName, setUploadName] = useState('');

  const loadLiveData = useCallback(async () => {
    try {
      const [shopsList, enquiriesList] = await Promise.all([
        shopsService.listActiveShops(),
        user?.id ? enquiryService.listCustomerEnquiries(user.id) : Promise.resolve([]),
      ]);
      setActiveShops(shopsList);
      setMyEnquiries(enquiriesList);
    } catch {
      // Keep UI usable even if initial fetch fails
    }
  }, [user?.id]);

  useEffect(() => {
    loadLiveData();
  }, [loadLiveData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      showToast({
        title: 'Enter a product name',
        description: 'Type what you are looking for or upload a photo.',
        tone: 'info',
      });
      return;
    }

    const match =
      SAMPLE_PRODUCTS.find((p) =>
        `${p.name} ${p.category} ${p.brand}`.toLowerCase().includes(trimmed.toLowerCase())
      ) || SAMPLE_PRODUCTS[0];

    setSelectedProduct(match);
    addRecentSearch({
      id: `srch-${Date.now()}`,
      query: trimmed,
      type: 'Text Search',
      matches: match.nearbyCount,
      timeAgo: 'Just now',
      image: match.image,
    });
    navigate('/customer/results');
  };

  const handleFileSelect = (_file, url) => {
    setUploadPreview(url);
    setUploadName(_file.name);
    showToast({
      title: 'Photo ready to scan',
      description: 'Continue to the scanner to run visual product matching.',
      tone: 'success',
    });
  };

  const handleEnquire = async (seller) => {
    if (!user?.id) return;
    try {
      setSubmittingShopId(seller.id);
      await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: seller.id,
        productName: query.trim() || SAMPLE_PRODUCTS[0].name,
        category: seller.category || 'General',
        quantity: 1,
        locationText: seller.city || '',
      });
      setSentShopIds((prev) => (prev.includes(seller.id) ? prev : [...prev, seller.id]));
      loadLiveData();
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

  return (
    <DashboardLayout
      role="customer"
      title="Customer Dashboard"
      subtitle="Indiranagar, Bengaluru · Sample location"
    >
      {/* Welcome Banner + Search */}
      <section className="card p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              <MapPin className="h-3.5 w-3.5" />
              Discover nearby
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {greeting}{firstName ? `, ${firstName}` : ''}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Search by product name or upload a photo to check stock with verified retailers and
              wholesalers around you.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-5 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search headphones, running shoes, kettle..."
                  className="input-field py-3 pl-10"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-3">
                Search Nearby
              </button>
            </form>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Link to="/customer/scan" className="btn-primary justify-center px-5 py-3">
              <Camera className="h-4 w-4" />
              Open Product Scanner
            </Link>
            <Link to="/customer/results" className="btn-secondary justify-center px-5 py-3">
              Browse {activeShops.length} Active {activeShops.length === 1 ? 'Shop' : 'Shops'}
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Recent Scans"
          value={recentSearches.length}
          sublabel="Saved in current session"
          icon={Sparkles}
          accent="brand"
        />
        <StatCard
          label="Active Shops"
          value={activeShops.length}
          trend="Live from Supabase"
          trendTone="positive"
          icon={MapPin}
          accent="emerald"
        />
        <StatCard
          label="My Enquiries"
          value={myEnquiries.length}
          sublabel={`${myEnquiries.filter((e) => e.status === 'confirmed').length} confirmed YES`}
          icon={Clock}
          accent="slate"
        />
      </section>

      {/* Upload + Recent Searches */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Upload Product Image</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Drop a screenshot or photo to identify nearby stock
              </p>
            </div>
            <StatusBadge status="sample" label="Phase 2 AI" />
          </div>

          <UploadBox
            compact
            className="mt-4"
            previewUrl={uploadPreview}
            fileName={uploadName}
            onFileSelect={handleFileSelect}
            onClear={() => {
              setUploadPreview('');
              setUploadName('');
            }}
            title="Drop image to scan"
            description="JPG, PNG, or WebP up to 8 MB"
          />

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                navigate('/customer/scan', {
                  state: uploadPreview
                    ? { previewUrl: uploadPreview, fileName: uploadName }
                    : undefined,
                })
              }
              className="btn-primary flex-1 py-2.5"
            >
              <Camera className="h-4 w-4" />
              {uploadPreview ? 'Identify in Scanner' : 'Open Camera Scanner'}
            </button>
          </div>
        </div>

        <div className="card p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Searches</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Jump back to products you searched recently
              </p>
            </div>
            <Link
              to="/customer/results"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View matches
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {recentSearches.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F4F5F7]">
                    <img
                      src={item.image}
                      alt={item.query}
                      className="h-full w-full object-contain p-1.5"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.query}</p>
                    <p className="text-xs text-slate-500">
                      {item.type} · {item.matches} local matches · {item.timeAgo}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      SAMPLE_PRODUCTS.find((p) =>
                        item.query.toLowerCase().includes(p.category.toLowerCase()) ||
                        item.query.toLowerCase().includes(p.name.split(' ')[0].toLowerCase())
                      ) || SAMPLE_PRODUCTS[0];
                    setSelectedProduct(matched);
                    navigate('/customer/results');
                  }}
                  className="btn-soft shrink-0 px-3 py-1.5 text-xs"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* My Live Enquiries */}
      {myEnquiries.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">My Enquiries</h3>
              <p className="text-xs text-slate-500">Live status and quotes from local sellers</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {myEnquiries.slice(0, 4).map((enq) => (
              <div key={enq.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={enq.status} />
                      {enq.quotedPrice != null && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                          {formatCurrency(enq.quotedPrice, enq.currency || 'INR')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-sm font-bold text-slate-900">
                      {enq.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {enq.shopName || 'Local shop'} · Qty {enq.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {formatRelativeTime(enq.minutesAgo)}
                  </span>
                </div>
                {enq.sellerNote && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Seller reply: {enq.sellerNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Nearby Shops */}
      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Active Shops</h3>
            <p className="text-xs text-slate-500">
              Approved local retailers and wholesalers loaded live from Supabase
            </p>
          </div>
          <Link
            to="/customer/results"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            See all results
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {activeShops.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">No active shops yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Once an admin approves a registered seller shop, it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeShops.slice(0, 4).map((seller) => (
              <SellerCard
                key={seller.id}
                seller={seller}
                enquirySent={sentShopIds.includes(seller.id)}
                submitting={submittingShopId === seller.id}
                onEnquire={handleEnquire}
                onCall={handleCall}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Products */}
      <section className="mt-8 pb-4">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900">Popular Local Discoveries</h3>
          <p className="text-xs text-slate-500">
            Select any sample item to explore matching nearby sellers
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_PRODUCTS.slice(0, 4).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              compact
              actionLabel="View shops"
              onAction={(p) => {
                setSelectedProduct(p);
                navigate('/customer/results');
              }}
            />
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}
