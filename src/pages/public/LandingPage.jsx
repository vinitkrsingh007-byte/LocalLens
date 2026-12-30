import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Search,
  Store,
  ShieldCheck,
  Sparkles,
  LocateFixed,
  Loader2,
  CheckCheck,
  Radar,
  Lock,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import MapPlaceholder from '../../components/MapPlaceholder';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { shopsService } from '../../services/discoveryService';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { cn, formatDistance } from '../../utils/formatters';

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

const FILTER_CHIPS = [
  { id: 'all', label: 'All Stores' },
  { id: 'retailer', label: 'Retailers' },
  { id: 'wholesaler', label: 'Wholesalers' },
];

export default function LandingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setSelectedProduct } = useLocalLens();

  const [liveShops, setLiveShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState(null);
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    shopsService
      .listActiveShops()
      .then((rows) => {
        if (!active) return;
        setLiveShops(rows);
        if (rows.length > 0) setSelectedShopId(rows[0].id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredShops = useMemo(() => {
    return liveShops
      .map((shop) => {
        if (
          userCoords &&
          shop.latitude != null &&
          shop.longitude != null &&
          Number.isFinite(Number(shop.latitude)) &&
          Number.isFinite(Number(shop.longitude))
        ) {
          return {
            ...shop,
            distanceKm: haversineKm(
              userCoords.lat,
              userCoords.lng,
              Number(shop.latitude),
              Number(shop.longitude)
            ),
          };
        }
        return shop;
      })
      .filter((s) => (filterType === 'all' ? true : s.type === filterType))
      .filter((s) => {
        const q = searchInput.trim().toLowerCase();
        if (!q) return true;
        return `${s.name} ${s.city} ${s.category} ${s.address}`.toLowerCase().includes(q);
      });
  }, [liveShops, userCoords, filterType, searchInput]);

  const pinnedCount = filteredShops.filter(
    (s) => s.latitude != null && s.longitude != null
  ).length;

  const handleLocateMe = () => {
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

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim().toLowerCase();
    const match =
      SAMPLE_PRODUCTS.find((p) =>
        `${p.name} ${p.category} ${p.brand}`.toLowerCase().includes(q)
      ) || SAMPLE_PRODUCTS[0];
    setSelectedProduct(match);
    navigate('/customer/results');
  };

  const handlePreviewProduct = (product) => {
    setSelectedProduct(product);
    navigate('/customer/results');
  };

  return (
    <PublicLayout>
      {/* =================================================================
          1. FULL-BLEED MAP EXPLORER HERO (Airbnb / Zomato Hyperlocal style)
          ================================================================= */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#E8EEF5] lg:h-[calc(100vh-64px)] lg:min-h-[640px] lg:max-h-[860px]">
        {/* Full-screen background map on desktop */}
        <div className="hidden h-full w-full lg:block">
          <MapPlaceholder
            variant="fullbleed"
            sellers={filteredShops}
            selectedId={selectedShopId}
            userCoords={userCoords}
            onSelectSeller={(shop) => setSelectedShopId(shop.id)}
            radiusKm={5}
          />
        </div>

        {/* Floating top-right status pills on desktop */}
        <div className="pointer-events-none absolute right-6 top-5 z-[400] hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-slate-900 shadow-card-hover ring-1 ring-slate-200/80 backdrop-blur-md transition-all hover:bg-white"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-brand-600" />
            )}
            {userCoords ? 'GPS Active' : 'Use My Location'}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/90 px-4 py-2 text-xs font-bold text-white shadow-card-hover backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {pinnedCount} pinned live
          </span>
        </div>

        {/* Desktop floating glass discovery panel / Mobile top hero */}
        <div className="relative z-[400] flex flex-col lg:pointer-events-none lg:absolute lg:inset-y-5 lg:left-6 lg:w-[410px]">
          <div className="pointer-events-auto flex flex-col bg-white p-5 sm:p-6 lg:max-h-full lg:overflow-hidden lg:rounded-3xl lg:border lg:border-white/80 lg:bg-white/95 lg:shadow-elevated lg:backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-700">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                Hyperlocal Explorer
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                {filteredShops.length} active
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] text-slate-950 sm:text-[38px]">
              Find it <span className="text-brand-600">nearby</span>.
              <br />
              Buy it today.
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Snap any product or search below to check real stock at verified local retailers &amp;
              wholesalers.
            </p>

            {/* Command Search Pill */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-5 flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-1.5 shadow-inner transition-all focus-within:border-slate-900 focus-within:bg-white focus-within:ring-4 focus-within:ring-slate-900/5"
            >
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Headphones, shoes, shop..."
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <Link
                to="/customer/scan"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-brand-50 hover:text-brand-600"
                title="Scan product with camera"
                aria-label="Scan product with camera"
              >
                <Camera className="h-4 w-4" />
              </Link>
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 px-3.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-brand-700"
              >
                Go
              </button>
            </form>

            {/* Filter Chips */}
            <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {FILTER_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilterType(chip.id)}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all',
                    filterType === chip.id
                      ? 'bg-slate-950 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {chip.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 lg:hidden"
              >
                <LocateFixed className="h-3 w-3" />
                {userCoords ? 'GPS On' : 'Near Me'}
              </button>
            </div>

            {/* Mobile live map right inside first screen */}
            <div className="mt-4 h-[290px] overflow-hidden rounded-2xl border border-slate-200/90 shadow-card lg:hidden">
              <MapPlaceholder
                variant="fullbleed"
                sellers={filteredShops}
                selectedId={selectedShopId}
                userCoords={userCoords}
                onSelectSeller={(shop) => setSelectedShopId(shop.id)}
                radiusKm={5}
              />
            </div>

            {/* Scrollable Store / Quick Discovery Cards */}
            <div className="mt-4 hidden flex-1 space-y-2 overflow-y-auto pr-1 lg:block">
              {filteredShops.length > 0 ? (
                filteredShops.slice(0, 5).map((shop) => (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => setSelectedShopId(shop.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all',
                      selectedShopId === shop.id
                        ? 'border-brand-500 bg-brand-50/60 shadow-sm'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{shop.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {shop.type === 'wholesaler' ? 'Wholesaler' : 'Retailer'} ·{' '}
                        {shop.city || 'Local area'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                      {shop.distanceKm != null
                        ? formatDistance(shop.distanceKm)
                        : shop.latitude != null
                          ? 'Pinned'
                          : 'Live'}
                    </span>
                  </button>
                ))
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Popular Scans
                  </p>
                  {SAMPLE_PRODUCTS.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePreviewProduct(item)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 text-left transition-all hover:border-brand-300 hover:shadow-card"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-11 w-11 shrink-0 rounded-xl bg-slate-100 object-contain p-1.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.category} · {item.nearbyCount} matches
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom action buttons */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
              <Link to="/customer/scan" className="btn-primary py-2.5 text-xs">
                <Camera className="h-3.5 w-3.5" />
                Scan Photo
              </Link>
              <Link to="/signup?role=seller" className="btn-dark py-2.5 text-xs">
                <Store className="h-3.5 w-3.5" />
                List Your Shop
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          2. HIGH-CONTRAST DARK SECTION — HOW IT WORKS
          ================================================================= */}
      <section id="how-it-works" className="bg-slate-950 py-20 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-400">
                <Sparkles className="h-3.5 w-3.5" />
                How It Works
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Stop driving store to store guessing who has stock.
              </h2>
            </div>
            <Link
              to="/customer/results"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-brand-400"
            >
              Open full store map
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Snap or search any item',
                desc: 'Take a photo from your phone or type a natural query like "black wireless headphones nearby".',
                icon: Camera,
              },
              {
                step: '02',
                title: 'See real shops on the map',
                desc: 'LocalLens ranks nearby retailers and wholesalers by GPS distance and catalog match.',
                icon: Radar,
              },
              {
                step: '03',
                title: 'Get YES / NO confirmation',
                desc: 'Send one-tap enquiries. Your contact stays hidden until a seller replies YES with a quote.',
                icon: CheckCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 transition-colors hover:border-brand-500/50 hover:bg-white/[0.07]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400 ring-1 ring-brand-500/30">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="font-display text-3xl font-extrabold text-white/15">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================
          3. ASYMMETRIC BENTO GRID FEATURES
          ================================================================= */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
            Built For Scale
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Everything modern local commerce needs.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Big Brand Spotlight Card */}
          <div className="flex flex-col justify-between rounded-3xl bg-brand-600 p-8 text-white shadow-elevated lg:col-span-7">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <Sparkles className="h-6 w-6" />
              </span>
              <h3 className="mt-6 font-display text-2xl font-extrabold sm:text-3xl">
                AI Vision + Hybrid RAG Search
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-rose-100 sm:text-base">
                Powered by Gemini Vision, PostgreSQL pgvector embeddings, full-text search, and
                PostGIS geo-radius filtering — matched to real local store catalogs.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {['Photo Recognition', 'Vector Search', 'Real Distance'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Dark Privacy Card */}
          <div className="flex flex-col justify-between rounded-3xl bg-slate-950 p-8 text-white shadow-soft lg:col-span-5">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <Lock className="h-6 w-6" />
              </span>
              <h3 className="mt-6 font-display text-2xl font-extrabold">Privacy-first enquiries</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Your phone number and email are NEVER shared when you ask about a product — unlocked
                by database RLS strictly after a seller confirms <strong>YES</strong>.
              </p>
            </div>
            <p className="mt-8 text-xs font-semibold text-emerald-400">
              Protected by Row Level Security →
            </p>
          </div>

          {/* 3 Clean Crisp White Tiles */}
          {[
            {
              icon: MapPin,
              title: 'Live OpenStreetMap pins',
              desc: 'Sellers drop their GPS pin once and appear instantly with Google Maps directions.',
            },
            {
              icon: Store,
              title: 'Seller catalog & photos',
              desc: 'Manage inventory, pricing, SKUs, and compressed product images from any phone.',
            },
            {
              icon: ShieldCheck,
              title: 'Verified local storefronts',
              desc: 'Admin moderation ensures shoppers only deal with active, trusted shops.',
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <div
                key={tile.title}
                className="card-hover p-7 lg:col-span-4"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-900">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                  {tile.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{tile.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          4. HIGH-CONTRAST DUAL CTA (Shoppers vs Sellers)
          ================================================================= */}
      <section id="benefits" className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-[#F6F7F9] p-8 sm:p-10">
              <div>
                <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                  For Customers
                </span>
                <h3 className="mt-5 font-display text-3xl font-extrabold text-slate-950">
                  Shop locally with zero wasted trips.
                </h3>
                <ul className="mt-6 space-y-3 text-sm text-slate-600">
                  {[
                    'Find exact products nearby instead of waiting days for shipping',
                    'Compare retailers & wholesalers side-by-side on the live map',
                    'Confirm real stock & price quotes before traveling',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/signup" className="btn-primary px-6 py-3">
                  Create Free Account
                </Link>
                <Link to="/customer/scan" className="btn-secondary px-6 py-3">
                  Try Scanner
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl bg-slate-950 p-8 text-white shadow-elevated sm:p-10">
              <div>
                <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-rose-200">
                  For Retailers &amp; Wholesalers
                </span>
                <h3 className="mt-5 font-display text-3xl font-extrabold">
                  Turn nearby searches into walk-in sales.
                </h3>
                <ul className="mt-6 space-y-3 text-sm text-slate-300">
                  {[
                    'Pin your store directly on the LocalLens map in one tap',
                    'Reply YES or NO with your quote from any phone counter',
                    'Publish products for automatic AI search discovery',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/signup?role=seller" className="btn-primary px-6 py-3">
                  Register Your Shop
                </Link>
                <Link
                  to="/seller/dashboard"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Seller Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
