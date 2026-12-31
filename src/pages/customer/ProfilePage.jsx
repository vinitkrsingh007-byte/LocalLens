import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Smartphone,
  Store,
  ShieldCheck,
  User,
  Package,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import { enquiryService, shopsService } from '../../services/discoveryService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn, formatCurrency, formatRelativeTime, getInitials } from '../../utils/formatters';

function HistoryStatusPill({ status }) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-limeaccent-100 px-2.5 py-1 text-xs font-bold text-[#103A2E] ring-1 ring-inset ring-limeaccent-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Confirmed (YES)
      </span>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
        <XCircle className="h-3.5 w-3.5" />
        Unavailable (NO)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
      <Clock className="h-3.5 w-3.5" />
      Awaiting Reply
    </span>
  );
}

/**
 * Full-width Cream & Deep Green Website Account Page.
 * Lets both Customers and Sellers manage their account, view enquiry/order history,
 * and download/install the LocalLens app on their phone.
 */
export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, role, signOut } = useAuth();
  const { showToast } = useToast();

  const effectiveRole = role || 'customer';
  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'LocalLens User';
  const displayEmail = profile?.email || user?.email || '';

  const [history, setHistory] = useState([]);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installMsg, setInstallMsg] = useState('');

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setInstallMsg('On Android Chrome: tap Menu (⋮) → Install app / Add to Home screen.');
    }
  };

  const loadAccountData = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      if (effectiveRole === 'seller') {
        const myShop = await shopsService.getMyShop(user.id);
        setShop(myShop);
        if (myShop?.id) {
          const rows = await enquiryService.listSellerEnquiries(myShop.id);
          setHistory(rows);
        } else {
          setHistory([]);
        }
      } else {
        const rows = await enquiryService.listCustomerEnquiries(user.id);
        setHistory(rows);
      }
    } catch {
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, effectiveRole]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast({
        title: 'Signed out',
        description: 'You have been signed out safely.',
        tone: 'info',
      });
      navigate('/login');
    } catch (err) {
      showToast({
        title: 'Sign out failed',
        description: err?.message || 'Could not end session.',
        tone: 'error',
      });
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] bg-[#FAF6EE] py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF2EC] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#103A2E]">
                {effectiveRole === 'seller' ? (
                  <Store className="h-3.5 w-3.5" />
                ) : effectiveRole === 'admin' ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <User className="h-3.5 w-3.5" />
                )}
                {effectiveRole} account
              </span>
              <h1 className="mt-3 font-display text-3xl font-extrabold text-[#103A2E] sm:text-4xl">
                Welcome, {displayName}
              </h1>
              <p className="mt-1 text-sm text-[#5C6660]">
                Manage your account, check your enquiry history, and download the LocalLens app.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={loadAccountData}
                className="btn-secondary py-2 text-xs"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Full-Width 2-Column Account Layout */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Sidebar: Profile + Download App Banner */}
            <aside className="space-y-6 lg:col-span-4">
              {/* Account Card */}
              <div className="rounded-3xl border border-[#103A2E]/10 bg-white p-6 shadow-card">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#103A2E] font-display text-lg font-extrabold text-[#C4E97A]">
                    {getInitials(displayName)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-extrabold text-[#103A2E]">
                      {displayName}
                    </h2>
                    <p className="truncate text-xs text-[#5C6660]">{displayEmail}</p>
                    {profile?.phone && (
                      <p className="mt-0.5 text-xs text-[#5C6660]">{profile.phone}</p>
                    )}
                  </div>
                </div>

                {effectiveRole === 'seller' && shop && (
                  <div className="mt-5 rounded-2xl bg-[#FAF6EE] p-4 text-xs">
                    <p className="font-bold uppercase tracking-wider text-[#103A2E]/65">
                      Registered Shop
                    </p>
                    <p className="mt-1 font-display text-sm font-extrabold text-[#103A2E]">
                      {shop.name}
                    </p>
                    <p className="text-[#5C6660]">
                      {shop.type} · {shop.city || 'Location pending'} · Status:{' '}
                      <strong className="text-[#103A2E]">{shop.status}</strong>
                    </p>
                  </div>
                )}

                {effectiveRole === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#103A2E] py-2.5 text-xs font-bold text-white"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#C4E97A]" />
                    Open Admin Console
                  </Link>
                )}

                {effectiveRole === 'seller' && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      to="/seller/dashboard"
                      className="inline-flex items-center justify-center gap-1 rounded-full bg-[#EBF2EC] py-2 text-xs font-bold text-[#103A2E]"
                    >
                      Shop Info
                    </Link>
                    <Link
                      to="/seller/catalog"
                      className="inline-flex items-center justify-center gap-1 rounded-full bg-[#EBF2EC] py-2 text-xs font-bold text-[#103A2E]"
                    >
                      <Package className="h-3.5 w-3.5" />
                      Catalog
                    </Link>
                  </div>
                )}
              </div>

              {/* Download App CTA (for both Customers & Sellers!) */}
              <div className="rounded-3xl bg-[#103A2E] p-6 text-white shadow-soft">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C4E97A]">
                  <Smartphone className="h-3.5 w-3.5" />
                  Get the Mobile App
                </span>
                <h3 className="mt-4 font-display text-xl font-extrabold leading-snug">
                  {effectiveRole === 'seller'
                    ? 'Reply YES / NO faster in the LocalLens App.'
                    : 'Scan products & find shops in the LocalLens App.'}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  On this website you can manage your account and view your history. Download the
                  app on your phone to use the AI camera scanner, live map, and instant replies.
                </p>

                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#C4E97A] py-3 text-sm font-extrabold text-[#103A2E] transition-transform hover:-translate-y-0.5"
                >
                  <Download className="h-4 w-4" />
                  Install App on Android
                </button>

                <Link
                  to={effectiveRole === 'seller' ? '/seller/enquiries' : '/customer/scan'}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  {effectiveRole === 'seller' ? 'Open Seller Enquiries' : 'Open Web Scanner'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                {installMsg && (
                  <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[11px] text-[#C4E97A]">
                    {installMsg}
                  </p>
                )}
              </div>
            </aside>

            {/* Right Main Column: Full Enquiry / Order History */}
            <section className="lg:col-span-8">
              <div className="rounded-3xl border border-[#103A2E]/10 bg-white p-6 shadow-card sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#103A2E]/10 pb-5">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#103A2E]">
                      {effectiveRole === 'seller' ? 'Shop Enquiry History' : 'My Enquiry History'}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5C6660]">
                      Track every request, seller reply, and price quote in one place.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#FAF6EE] px-3 py-1 text-xs font-bold text-[#103A2E]">
                    {history.length} {history.length === 1 ? 'record' : 'records'}
                  </span>
                </div>

                {loading ? (
                  <div className="py-12 text-center text-sm text-[#5C6660]">
                    Loading your history...
                  </div>
                ) : history.length === 0 ? (
                  <div className="py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF2EC] text-[#103A2E]">
                      <Clock className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#103A2E]">
                      No history yet
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#5C6660]">
                      {effectiveRole === 'seller'
                        ? 'Customer enquiries sent to your shop will appear here automatically.'
                        : 'Download the LocalLens app on your phone to scan products and send enquiries to nearby shops.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleInstallApp}
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#103A2E] px-6 py-2.5 text-sm font-bold text-white"
                    >
                      <Download className="h-4 w-4 text-[#C4E97A]" />
                      Download App
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 divide-y divide-[#103A2E]/10">
                    {history.map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col justify-between gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6EE]">
                            {item.productImage ? (
                              <img
                                src={item.productImage}
                                alt={item.productName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#103A2E]/40">
                                <Package className="h-6 w-6" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <HistoryStatusPill status={item.status} />
                              {item.quotedPrice != null && (
                                <span className="rounded-full bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-extrabold text-[#103A2E]">
                                  {formatCurrency(item.quotedPrice, item.currency || 'INR')}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 truncate font-display text-base font-bold text-[#103A2E]">
                              {item.productName}
                            </h3>
                            <p className="text-xs text-[#5C6660]">
                              {item.shopName ? `${item.shopName} · ` : ''}
                              Qty {item.quantity} · {formatRelativeTime(item.minutesAgo)}
                            </p>
                            {item.sellerNote && (
                              <p className="mt-1.5 rounded-xl bg-[#FAF6EE] px-3 py-1.5 text-xs text-[#1E2623]">
                                Note: {item.sellerNote}
                              </p>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
