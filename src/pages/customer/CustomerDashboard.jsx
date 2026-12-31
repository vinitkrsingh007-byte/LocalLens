import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  LocateFixed,
  Loader2,
  Sparkles,
  Camera,
  CheckCircle2,
  Clock,
  XCircle,
  MapPin,
  Send,
  X,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService, enquiryService } from '../../services/discoveryService';
import { catalogService } from '../../services/catalogService';
import { useRealtimeTable } from '../../hooks/useRealtimeTable';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatCurrency, formatRelativeTime } from '../../utils/formatters';

function DarkStatusPill({ status }) {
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

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const { recentSearches, addRecentSearch, setSelectedProduct } = useLocalLens();

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || 'there';

  const [activeShops, setActiveShops] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [query, setQuery] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [ragLoading, setRagLoading] = useState(false);
  const [ragResult, setRagResult] = useState(null);
  const [sentIds, setSentIds] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const [shopsList, enquiriesList] = await Promise.all([
        shopsService.listActiveShops(),
        user?.id ? enquiryService.listCustomerEnquiries(user.id) : Promise.resolve([]),
      ]);
      setActiveShops(shopsList);
      setMyEnquiries(enquiriesList);
    } catch {
      // Keep screen responsive
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Live updates for customer enquiry responses
  useRealtimeTable({
    table: 'enquiries',
    filter: user?.id ? `customer_id=eq.${user.id}` : undefined,
    enabled: Boolean(user?.id),
    onChange: () => {
      loadData();
    },
  });

  const handleLocate = () => {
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

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    const fallbackMatch =
      SAMPLE_PRODUCTS.find((p) =>
        `${p.name} ${p.category} ${p.brand}`.toLowerCase().includes(trimmed.toLowerCase())
      ) || SAMPLE_PRODUCTS[0];

    try {
      setRagLoading(true);
      const res = await catalogService.smartRagSearch({
        queryText: trimmed,
        lat: userCoords?.lat ?? null,
        lng: userCoords?.lng ?? null,
        radiusKm: 15,
        limit: 8,
      });
      setRagResult(res);
      addRecentSearch({
        id: `srch-${Date.now()}`,
        query: trimmed,
        type: res.mode === 'hybrid_vector_keyword' ? 'RAG AI' : 'Search',
        matches: res.matches.length,
        timeAgo: 'Just now',
        image: fallbackMatch.image,
      });
    } catch {
      setSelectedProduct({ ...fallbackMatch, name: trimmed });
      navigate('/customer/results');
    } finally {
      setRagLoading(false);
    }
  };

  const handleQuickEnquire = async (item) => {
    if (!user?.id) return;
    try {
      await enquiryService.createEnquiry({
        customerId: user.id,
        shopId: item.shopId,
        productName: item.name,
        category: item.category || 'General',
        quantity: 1,
        locationText: item.shopCity || '',
      });
      setSentIds((p) => [...p, item.id]);
      loadData();
      showToast({
        title: `Asked ${item.shopName || 'shop'}`,
        description: 'Status: Awaiting reply.',
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Error',
        description: err?.message || 'Could not send enquiry.',
        tone: 'error',
      });
    }
  };

  return (
    <AppShell role="customer" title={`Hi, ${firstName}`} subtitle="Searches & stock status">
      {/* Search Pill */}
      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#15151E] p-2 focus-within:border-violet-400/60"
      >
        <Search className="ml-2 h-4 w-4 shrink-0 text-violet-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search product or nearby shop..."
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleLocate}
          disabled={locating}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-violet-300"
          aria-label="Use GPS"
        >
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
        </button>
        <button
          type="submit"
          disabled={ragLoading}
          className="rounded-xl bg-violet-500 px-3.5 py-2 text-xs font-bold text-white"
        >
          {ragLoading ? '...' : 'Go'}
        </button>
      </form>

      {/* Camera-first shortcut */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Link
          to="/customer/scan"
          className="flex items-center justify-center gap-2 rounded-2xl bg-violet-500/15 py-3 text-xs font-bold text-violet-200 ring-1 ring-inset ring-violet-400/30"
        >
          <Camera className="h-4 w-4 text-violet-400" />
          Scan Photo
        </Link>
        <Link
          to="/customer/results"
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#15151E] py-3 text-xs font-bold text-slate-200"
        >
          <MapPin className="h-4 w-4 text-violet-400" />
          Map ({activeShops.length})
        </Link>
      </div>

      {/* RAG Smart Search Results */}
      {ragResult && (
        <section className="mt-5 rounded-3xl border border-violet-400/30 bg-[#15151E] p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              {ragResult.mode === 'hybrid_vector_keyword' ? 'AI RAG Matches' : 'Matches'}
            </span>
            <button
              type="button"
              onClick={() => setRagResult(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {ragResult.answer && (
            <p className="mt-2 rounded-xl bg-violet-500/10 p-3 text-xs leading-relaxed text-violet-100">
              {ragResult.answer}
            </p>
          )}
          <div className="mt-3 space-y-2">
            {ragResult.matches.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#0B0B10] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{item.name}</p>
                  <p className="truncate text-[11px] text-slate-400">
                    {item.shopName}
                    {item.price != null ? ` · ${formatCurrency(item.price, item.currency || 'INR')}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sentIds.includes(item.id)}
                  onClick={() => handleQuickEnquire(item)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-500 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                >
                  <Send className="h-3 w-3" />
                  {sentIds.includes(item.id) ? 'Sent' : 'Ask'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Enquiries Tracker */}
      <section className="mt-6">
        <h2 className="mb-2.5 text-[11px] font-bold uppercase tracking-widest text-slate-500">
          My Enquiries ({myEnquiries.length})
        </h2>
        {myEnquiries.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#15151E] p-5 text-center text-xs text-slate-400">
            No enquiries yet. Scan a product or ask a shop from the map.
          </div>
        ) : (
          <div className="space-y-2.5">
            {myEnquiries.map((enq) => (
              <div
                key={enq.id}
                className="rounded-2xl border border-white/[0.07] bg-[#15151E] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DarkStatusPill status={enq.status} />
                      {enq.quotedPrice != null && (
                        <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          {formatCurrency(enq.quotedPrice, enq.currency || 'INR')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate font-display text-sm font-bold text-white">
                      {enq.productName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {enq.shopName || 'Local shop'} · Qty {enq.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {formatRelativeTime(enq.minutesAgo)}
                  </span>
                </div>
                {enq.sellerNote && (
                  <p className="mt-2 rounded-xl bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-slate-300">
                    {enq.sellerNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Scans */}
      {recentSearches.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2.5 text-[11px] font-bold uppercase tracking-widest text-slate-500">
            Recent Scans
          </h2>
          <div className="space-y-2">
            {recentSearches.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const found =
                    SAMPLE_PRODUCTS.find((p) =>
                      item.query.toLowerCase().includes(p.category.toLowerCase())
                    ) || SAMPLE_PRODUCTS[0];
                  setSelectedProduct({ ...found, name: item.query });
                  navigate('/customer/results');
                }}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#15151E] p-2.5 text-left hover:border-violet-400/40"
              >
                <img
                  src={item.image}
                  alt={item.query}
                  className="h-10 w-10 shrink-0 rounded-xl bg-white/90 object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{item.query}</p>
                  <p className="text-[11px] text-slate-400">
                    {item.type} · {item.timeAgo}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
