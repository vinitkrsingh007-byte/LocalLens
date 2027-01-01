import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Camera,
  Package,
  Store,
  SlidersHorizontal,
  WifiOff,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { ProductGridSkeleton } from '../../components/app/AppSkeletons';
import { EMPTY_ILLUSTRATIONS } from '../../lib/appMedia';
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
  'Home decor',
  'Audio',
  'Grocery',
  'Lifestyle',
  'Tools & hardware',
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

export default function AppCategoriesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOnline = useOnlineStatus();
  const { setSelectedProduct } = useLocalLens();

  const initialCat = searchParams.get('category') || searchParams.get('cat') || 'All';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [searchText, setSearchText] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('newest');
  const [products, setProducts] = useState(() => loadOfflineProducts());
  const [loading, setLoading] = useState(() => loadOfflineProducts().length === 0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const paramCat = searchParams.get('category') || searchParams.get('cat');
    const paramQ = searchParams.get('q');
    if (paramCat) setSelectedCat(paramCat);
    if (paramQ !== null) setSearchText(paramQ);
  }, [searchParams]);

  const loadCatalog = useCallback(async () => {
    setErrorMsg('');
    if (!isOnline) {
      setProducts(loadOfflineProducts());
      setLoading(false);
      return;
    }
    try {
      setLoading((prev) => prev || products.length === 0);
      const data = await catalogService.listPublicCatalog({ limit: 60 });
      setProducts(data);
      saveOfflineProducts(data);
    } catch (err) {
      const cached = loadOfflineProducts();
      if (cached.length > 0) {
        setProducts(cached);
      } else {
        // Treat missing Phase 6 catalog table gracefully as empty rather than crashing
        const msg = String(err?.message || '');
        if (/relation .*products.* does not exist|42P01/i.test(msg)) {
          setProducts([]);
        } else {
          setErrorMsg(msg || 'Could not load catalog right now.');
        }
      }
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
      const itemCat = (item.category || '').toLowerCase();
      const selCat = selectedCat.toLowerCase();
      const catOk =
        selectedCat === 'All' ||
        itemCat === selCat ||
        itemCat.includes(selCat.split(' ')[0]);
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
    next.delete('cat');
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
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
        <div className="sticky top-0 z-20 bg-brand-600 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-lg font-extrabold tracking-tight">
              Categories
            </h1>
            <div className="flex items-center gap-2">
              {!isOnline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-limeaccent-200">
                  <WifiOff size={12} />
                  Offline
                </span>
              )}
              {isOnline && (
                <button
                  type="button"
                  onClick={loadCatalog}
                  aria-label="Refresh catalog"
                  className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
                >
                  <RefreshCw size={18} />
                </button>
              )}
            </div>
          </div>

          {/* Search Bar with Camera Shortcut */}
          <div className="mt-2 flex h-12 items-center gap-2 rounded-xl bg-white pl-3 pr-1">
            <Search size={20} className="shrink-0 text-muted" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search products, brands, shops..."
              aria-label="Filter catalog products"
              className="min-w-0 flex-1 bg-transparent text-base text-charcoal outline-none placeholder:text-muted"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                aria-label="Clear search"
                className="grid size-9 shrink-0 place-items-center rounded-lg text-muted active:bg-ivory"
              >
                <X size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/customer/scan')}
              aria-label="Scan with camera"
              className="grid size-10 shrink-0 place-items-center rounded-lg bg-limeaccent-300 text-brand-600 active:bg-limeaccent-400"
            >
              <Camera size={20} />
            </button>
          </div>
        </div>
      }
    >
      {/* Horizontal Category Filter Pills */}
      <div className="border-b border-gray-200 bg-white px-4 py-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {CATEGORY_LIST.map((cat) => {
            const active = selectedCat.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => selectCategory(cat)}
                className={cn(
                  'h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-brand-600 text-white'
                    : 'border border-gray-200 bg-ivory text-charcoal active:bg-brand-50'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
          <WifiOff size={16} className="shrink-0 text-amber-700" />
          <span>You’re offline — showing saved catalog items.</span>
        </div>
      )}

      <div className="px-4 py-4">
        {/* Count + Sort row */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-medium text-muted">
            {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            {selectedCat !== 'All' ? ` in ${selectedCat}` : ''}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <SlidersHorizontal size={16} className="text-muted" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="h-10 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-semibold text-charcoal outline-none focus:border-brand-600"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading / Error / Empty / Grid */}
        {loading ? (
          <ProductGridSkeleton count={6} />
        ) : errorMsg ? (
          <div className="rounded-2xl bg-rose-50 p-6 text-center">
            <AlertCircle size={32} className="mx-auto text-rose-600" />
            <p className="mt-2 font-semibold text-charcoal">Could not load products</p>
            <p className="mt-1 text-sm text-muted">{errorMsg}</p>
            <button
              type="button"
              onClick={loadCatalog}
              className="mt-3 h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-ivory p-6 text-center">
            <img
              src={EMPTY_ILLUSTRATIONS.shops}
              alt="No products listed yet"
              loading="lazy"
              className="mx-auto size-28 rounded-2xl object-contain"
            />
            <h2 className="mt-2 font-display text-base font-bold text-charcoal">
              No products listed here yet
            </h2>
            <p className="mt-1 text-sm text-muted">
              Scan a product photo or browse nearby shops to check availability directly.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/customer/scan"
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700"
              >
                <Camera size={18} />
                Scan a product
              </Link>
              <Link
                to="/customer/results"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-4 text-sm font-semibold text-brand-600 active:bg-brand-50"
              >
                <Store size={18} />
                Browse nearby shops
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white"
              >
                <Link
                  to={`/shop/${item.shopId}`}
                  className="relative aspect-square w-full overflow-hidden bg-ivory"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted/60">
                      <Package size={36} strokeWidth={1.4} />
                    </div>
                  )}
                  <span
                    className={cn(
                      'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold',
                      item.stockStatus === 'out_of_stock'
                        ? 'bg-rose-600 text-white'
                        : 'bg-brand-600 text-limeaccent-300'
                    )}
                  >
                    {item.stockStatus === 'out_of_stock' ? 'Out' : 'In stock'}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-[11px] font-semibold text-brand-600">
                    {item.shopName || item.category}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-charcoal">
                    {item.name}
                  </h3>
                  {item.brand && (
                    <p className="truncate text-xs text-muted">{item.brand}</p>
                  )}
                  <div className="mt-auto pt-2">
                    {item.price != null ? (
                      <p className="font-display text-base font-extrabold text-charcoal">
                        {formatCurrency(item.price, item.currency || 'INR')}
                      </p>
                    ) : (
                      <p className="text-xs font-medium text-muted">Ask for price</p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenProduct(item)}
                      className="mt-2 h-11 w-full rounded-xl bg-brand-600 text-xs font-semibold text-white active:bg-brand-700"
                    >
                      Ask stock
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
