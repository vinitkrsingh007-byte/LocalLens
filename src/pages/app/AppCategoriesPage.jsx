import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Camera,
  Package,
  Store,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { ProductGridSkeleton } from '../../components/app/AppSkeletons';
import { catalogService } from '../../services/catalogService';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { loadOfflineProducts, saveOfflineProducts } from '../../utils/offlineCache';
import { cn, formatCurrency } from '../../utils/formatters';

const CATEGORY_LIST = [
  'All',
  'Electronics',
  'Footwear',
  'Kitchen',
  'Home Office',
  'Audio',
  'Grocery',
  'Lifestyle',
  'General',
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price: Low → High' },
  { id: 'price_desc', label: 'Price: High → Low' },
];

export default function AppCategoriesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();
  const { setSelectedProduct } = useLocalLens();

  const initialCat = searchParams.get('cat') || 'All';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [searchText, setSearchText] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('newest');
  const [products, setProducts] = useState(() => loadOfflineProducts());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramCat = searchParams.get('cat');
    const paramQ = searchParams.get('q');
    if (paramCat) setSelectedCat(paramCat);
    if (paramQ !== null) setSearchText(paramQ);
  }, [searchParams]);

  const loadCatalog = useCallback(async () => {
    if (!isOnline) {
      setProducts(loadOfflineProducts());
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await catalogService.listPublicCatalog({ limit: 60 });
      setProducts(data);
      saveOfflineProducts(data);
    } catch {
      setProducts(loadOfflineProducts());
    } finally {
      setLoading(false);
    }
  }, [isOnline]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = products.filter((item) => {
      const catOk =
        selectedCat === 'All' ||
        (item.category || '').toLowerCase() === selectedCat.toLowerCase();
      const queryOk =
        !q ||
        `${item.name} ${item.brand || ''} ${item.category || ''} ${item.shopName || ''} ${(item.tags || []).join(' ')}`
          .toLowerCase()
          .includes(q);
      return catOk && queryOk;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.price ?? 9e12) - (b.price ?? 9e12));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [products, selectedCat, searchText, sortBy]);

  const selectCategory = (cat) => {
    setSelectedCat(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('cat');
    else next.set('cat', cat);
    setSearchParams(next, { replace: true });
  };

  const handleOpenProduct = (item) => {
    setSelectedProduct({
      id: item.id,
      name: item.name,
      category: item.category,
      image: item.imageUrl || '',
      priceRange: item.price != null ? { min: item.price, max: item.price } : null,
    });
    navigate(`/shop/${item.shopId}`);
  };

  return (
    <AppShell
      role="customer"
      customHeader={
        <div className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B10]/95 px-4 pb-3 pt-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-base font-extrabold text-white">
              Categories &amp; Catalog
            </h1>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            )}
          </div>

          {/* Search input with Scan shortcut */}
          <div className="relative mt-2.5 flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter products, brands, or shops..."
              className="w-full rounded-2xl border border-white/10 bg-[#171722] py-2.5 pl-10 pr-20 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label="Clear search"
                className="absolute right-11 p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/customer/scan')}
              aria-label="Scan product"
              className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500 text-white"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>

          {/* Horizontal Category Filter Pills */}
          <div className="no-scrollbar -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {CATEGORY_LIST.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => selectCategory(cat)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors',
                  selectedCat === cat
                    ? 'bg-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.4)]'
                    : 'border border-white/10 bg-[#15151E] text-slate-300 hover:border-violet-400/30'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      }
    >
      {/* Sort + Count row */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-slate-400">
          {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
          {selectedCat !== 'All' ? ` in ${selectedCat}` : ''}
        </p>
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="rounded-xl border border-white/10 bg-[#15151E] px-2.5 py-1 text-[11px] font-semibold text-slate-200 focus:border-violet-400 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && products.length === 0 ? (
        <ProductGridSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/[0.08] bg-[#14141D] p-8 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 font-display text-base font-extrabold text-white">
            No catalog products matched
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Scan a product photo or browse nearby shops on the map to ask sellers directly.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              to="/customer/scan"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-violet-500 px-4 py-2.5 text-xs font-extrabold text-white"
            >
              <Camera className="h-3.5 w-3.5" />
              Scan Product
            </Link>
            <Link
              to="/customer/results"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-slate-200"
            >
              <Store className="h-3.5 w-3.5" />
              Nearby Map
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#14141D] transition-all hover:border-violet-400/35"
            >
              <Link
                to={`/shop/${item.shopId}`}
                className="relative aspect-square w-full overflow-hidden bg-[#1B1B27]"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-600">
                    <Package className="h-10 w-10" />
                  </div>
                )}
                <span
                  className={cn(
                    'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase',
                    item.stockStatus === 'out_of_stock'
                      ? 'bg-rose-500/90 text-white'
                      : 'bg-emerald-500/90 text-[#0B0B10]'
                  )}
                >
                  {item.stockStatus === 'out_of_stock' ? 'Out' : 'In Stock'}
                </span>
              </Link>
              <div className="flex flex-1 flex-col p-3">
                <p className="truncate text-[10px] font-semibold text-violet-300">
                  {item.shopName || item.category}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-white">
                  {item.name}
                </h3>
                {item.brand && (
                  <p className="truncate text-[10px] text-slate-500">{item.brand}</p>
                )}
                <div className="mt-auto pt-2.5">
                  {item.price != null ? (
                    <p className="font-display text-sm font-extrabold text-white">
                      {formatCurrency(item.price, item.currency || 'INR')}
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold text-slate-400">Ask for price</p>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenProduct(item)}
                    className="mt-2 w-full rounded-xl bg-violet-500 py-1.5 text-[11px] font-extrabold text-white hover:bg-violet-400"
                  >
                    Ask Stock
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
