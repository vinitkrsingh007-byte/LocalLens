import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Camera,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Search,
  Store,
  Zap,
  ShieldCheck,
  Clock,
  CheckCheck,
  Building2,
  Sparkles,
  ScanLine,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import StatusBadge from '../../components/StatusBadge';
import { SAMPLE_PRODUCTS } from '../../data/mockData';
import { useLocalLens } from '../../hooks/useLocalLensState';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Snap or upload a product',
    description:
      'Take a photo with your phone camera or upload any product image you spotted online or offline.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'Match local retailers & wholesalers',
    description:
      'LocalLens identifies the item and maps nearby verified shops that carry the same product or category.',
    icon: MapPin,
  },
  {
    step: '03',
    title: 'Confirm availability instantly',
    description:
      'Send a one-tap enquiry. Nearby sellers respond YES or NO in minutes before you make the trip.',
    icon: CheckCircle2,
  },
];

const FEATURES = [
  {
    icon: ScanLine,
    title: 'Visual product search',
    description:
      'Upload screenshots, shelf photos, or street finds to discover exact local matches without typing complex model numbers.',
  },
  {
    icon: Building2,
    title: 'Retailer & wholesaler labels',
    description:
      'Instantly see whether a shop sells single retail units or bulk wholesale quantities with transparent MOQ tags.',
  },
  {
    icon: Clock,
    title: 'Real-time stock confirmation',
    description:
      'Eliminate wasted visits. Sellers reply with a simple YES / NO confirmation and optional pickup notes.',
  },
  {
    icon: MapPin,
    title: 'Hyperlocal radius discovery',
    description:
      'Filter nearby results by distance, availability status, and store type right inside your neighborhood.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified local storefronts',
    description:
      'Admin-reviewed local shops keep listings accurate, trustworthy, and responsive to customer enquiries.',
  },
  {
    icon: Zap,
    title: 'Zero inventory setup for sellers',
    description:
      'Local shops do not need to upload thousands of SKUs—just reply YES or NO when a matching buyer asks.',
  },
];

const CUSTOMER_BENEFITS = [
  'Find exact items nearby instead of waiting days for shipping',
  'Compare nearby retailers and wholesalers in one clean view',
  'Confirm real stock before traveling across town',
  'Save searches and revisit shops you trust',
];

const SELLER_BENEFITS = [
  'Receive high-intent enquiries from shoppers within walking or driving distance',
  'One-tap YES / NO stock reply interface built for busy counters',
  'No complex e-commerce catalog management required to get started',
  'Build local trust with fast response badges and verified profiles',
];

export default function LandingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setSelectedProduct } = useLocalLens();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    }
  }, [location.hash]);

  const handlePreviewProduct = (product) => {
    setSelectedProduct(product);
    navigate('/customer/results');
  };

  return (
    <PublicLayout>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="bg-dot-subtle pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_center,black_30%,transparent_75%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-brand-50/90 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                AI-Powered Local Product Discovery
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl lg:text-[58px] lg:leading-[1.04]">
                Snap any product.
                <br />
                Find it <span className="text-brand-600">nearby</span> today.
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 sm:text-[17px]">
                LocalLens connects you directly with verified retailers and wholesalers in your city.
                Upload a photo, view real stores on the map, and get instant <strong>YES / NO</strong>{' '}
                stock confirmation before you step out.
              </p>

              {/* Crisp Airbnb-style action pill */}
              <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Link to="/customer/scan" className="btn-primary px-6 py-3.5 text-sm">
                  <Camera className="h-4 w-4" />
                  Scan a Product
                </Link>
                <Link to="/signup?role=seller" className="btn-dark px-6 py-3.5 text-sm">
                  <Store className="h-4 w-4" />
                  List Your Shop
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-slate-100 pt-6 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Live map &amp; GPS distance
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Privacy-first enquiries
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Android PWA ready
                </span>
              </div>
            </div>

            {/* Clean Product Discovery Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-3 shadow-elevated backdrop-blur-sm sm:p-4">
                <div className="rounded-2xl border border-slate-200/70 bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      Visual Match Preview
                    </div>
                    <StatusBadge status="active" label="Gemini Vision" />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="overflow-hidden rounded-xl bg-[#F4F5F7] sm:col-span-5">
                      <img
                        src={SAMPLE_PRODUCTS[0].image}
                        alt={SAMPLE_PRODUCTS[0].name}
                        className="h-40 w-full object-contain p-3 sm:h-full"
                      />
                    </div>
                    <div className="flex flex-col justify-between sm:col-span-7">
                      <div>
                        <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                          97% visual match
                        </span>
                        <h3 className="mt-2 text-base font-bold text-slate-900">
                          {SAMPLE_PRODUCTS[0].name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          6 nearby shops matched within 5 km
                        </p>
                      </div>

                      <div className="mt-4 space-y-2">
                        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              Verma Electronics Hub
                            </p>
                            <p className="text-[11px] text-slate-500">Retailer · 0.8 km</p>
                          </div>
                          <StatusBadge status="in_stock" label="In Stock" />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              Metro Tech Wholesale
                            </p>
                            <p className="text-[11px] text-slate-500">Wholesaler · 3.4 km</p>
                          </div>
                          <StatusBadge status="confirmed" label="YES" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">
                      Click any sample item below to preview nearby results
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePreviewProduct(SAMPLE_PRODUCTS[0])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Open results view
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick sample strip */}
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {SAMPLE_PRODUCTS.slice(1, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePreviewProduct(item)}
                      className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-2 text-left transition-all hover:border-brand-300 hover:shadow-card"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-9 w-9 shrink-0 rounded-lg bg-[#F4F5F7] object-contain p-1"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold text-slate-800">
                          {item.category}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {item.nearbyCount} shops
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT DISCOVERY EXPLANATION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200/80 bg-white p-7 shadow-soft sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Why LocalLens
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Local shopping shouldn’t start with guesswork.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Most nearby shops carry great stock that never appears online. LocalLens bridges the
              gap between a quick photo on your phone and the actual store counter two streets
              away—saving shoppers time while bringing high-intent buyers back to local businesses.
            </p>
            <Link
              to="/customer/dashboard"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Explore customer dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-2xl bg-[#F8F9FB] p-5 ring-1 ring-slate-200/60">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <Search className="h-5 w-5" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">10s</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                From snapping a product photo to matching nearby shops
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F9FB] p-5 ring-1 ring-slate-200/60">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <Store className="h-5 w-5" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">2x</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Discovery across both single-unit retailers and bulk wholesalers
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F9FB] p-5 ring-1 ring-slate-200/60">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <CheckCheck className="h-5 w-5" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">YES / NO</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Direct human confirmation straight from the seller’s counter
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            How it works
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Three simple steps to buy local
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Designed to feel effortless for everyday shoppers and busy local shop owners alike.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="card relative p-6">
                <span className="absolute right-5 top-5 text-xs font-bold text-slate-300">
                  {item.step}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon className="h-6 w-6" strokeWidth={2} />
                </div>
                <h3 className="mt-5 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURES */}
      <section
        id="features"
        className="border-y border-slate-200/70 bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Platform features
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Built for real-world local commerce
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Clean, dependable tools that connect visual discovery with verified neighborhood
              inventory.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200/80 bg-[#F8F9FB]/70 p-6 transition-all duration-150 hover:border-brand-200 hover:bg-white hover:shadow-card"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200/70">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CUSTOMER & SELLER BENEFITS */}
      <section id="benefits" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Two-sided value
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Benefits for shoppers and local sellers
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Customer */}
          <div className="card p-7 sm:p-8">
            <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              For Customers
            </span>
            <h3 className="mt-4 text-2xl font-bold text-slate-900">
              Shop smarter in your neighborhood
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Stop driving store to store guessing who has what you need.
            </p>
            <ul className="mt-6 space-y-3">
              {CUSTOMER_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/customer/dashboard" className="btn-primary">
                Open Customer Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/signup?role=customer" className="btn-secondary">
                Sign up free
              </Link>
            </div>
          </div>

          {/* Seller */}
          <div className="card p-7 sm:p-8">
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
              For Retailers &amp; Wholesalers
            </span>
            <h3 className="mt-4 text-2xl font-bold text-slate-900">
              Turn nearby searches into walk-ins
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Receive verified customer enquiries and reply from any phone in seconds.
            </p>
            <ul className="mt-6 space-y-3">
              {SELLER_BENEFITS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-900" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/seller/dashboard" className="btn-secondary border-slate-300 bg-slate-900 text-white hover:bg-slate-800 hover:text-white">
                Open Seller Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/signup?role=seller" className="btn-secondary">
                Register your shop
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-8 rounded-3xl border border-brand-200/80 bg-brand-50/70 px-6 py-12 text-center sm:px-12 lg:flex-row lg:text-left">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore the complete LocalLens experience
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Explore the customer scan flow, live nearby seller matching, seller YES/NO inbox,
              and admin operations console.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/customer/scan" className="btn-primary px-6 py-3">
              <Camera className="h-4 w-4" />
              Scan a Product
            </Link>
            <Link to="/admin/dashboard" className="btn-secondary px-6 py-3">
              Admin Console
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
