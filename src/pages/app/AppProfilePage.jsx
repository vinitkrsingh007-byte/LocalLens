import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Home,
  LayoutGrid,
  ClipboardList,
  ScanLine,
  Search,
  Store,
  Package,
  ShieldCheck,
  ChevronRight,
  Clock,
  WifiOff,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { useAuth } from '../../hooks/useAuth';
import { useLocalLens } from '../../hooks/useLocalLensState';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useToast } from '../../hooks/useToast';
import { getInitials } from '../../utils/formatters';

/**
 * Pure dark/violet App Profile screen (`build:app` / native Android).
 * Shows saved offline profile & search history with ZERO website links.
 */
export default function AppProfilePage() {
  const navigate = useNavigate();
  const { user, profile, role, signOut } = useAuth();
  const { recentSearches } = useLocalLens();
  const isOnline = useOnlineStatus();
  const { showToast } = useToast();

  const effectiveRole = role || 'customer';
  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'LocalLens User';
  const displayEmail = profile?.email || user?.email || '';

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast({
        title: 'Signed out',
        description: 'Returned to LocalLens sign-in.',
        tone: 'info',
      });
      navigate('/app', { replace: true });
    } catch (err) {
      showToast({
        title: 'Sign out failed',
        description: err?.message || 'Try again.',
        tone: 'error',
      });
    }
  };

  const links =
    effectiveRole === 'seller'
      ? [
          { label: 'Customer Enquiries (YES / NO)', to: '/seller/enquiries', icon: Clock },
          { label: 'Product Catalog', to: '/seller/catalog', icon: Package },
        ]
      : effectiveRole === 'admin'
        ? [
            { label: 'Admin Console', to: '/admin/dashboard', icon: ShieldCheck },
            { label: 'Explore Map', to: '/customer/results', icon: Search },
          ]
        : [
            { label: 'Home Feed', to: '/customer/home', icon: Home },
            { label: 'Categories & Catalog', to: '/customer/categories', icon: LayoutGrid },
            { label: 'My Enquiries & Replies', to: '/customer/enquiries', icon: ClipboardList },
            { label: 'Scan a Product', to: '/customer/scan', icon: ScanLine },
            { label: 'Nearby Sellers & Map', to: '/customer/results', icon: Search },
          ];

  return (
    <AppShell role={effectiveRole} title="Profile" subtitle={isOnline ? 'Synced' : 'Offline · Saved profile'}>
      {!isOnline && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          You’re offline — showing saved profile &amp; search history.
        </div>
      )}

      {/* Identity Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#15151E] p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-lg font-extrabold text-white shadow-[0_0_24px_rgba(139,92,246,0.4)]">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-lg font-extrabold text-white">
              {displayName}
            </h2>
            <p className="truncate text-xs text-slate-400">{displayEmail}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300 ring-1 ring-inset ring-violet-400/30">
              {effectiveRole === 'seller' && <Store className="h-3 w-3" />}
              {effectiveRole}
            </span>
          </div>
        </div>
      </div>

      {/* App-only Shortcuts (ZERO website links) */}
      <div className="mt-5 space-y-2">
        <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          App Navigation
        </p>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#15151E] px-4 py-3.5 text-sm font-semibold text-slate-100 hover:border-violet-400/40"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <Icon className="h-4 w-4" />
                </span>
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-500" />
            </Link>
          );
        })}
      </div>

      {/* Saved Search History (works offline!) */}
      {recentSearches.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Saved Search History
          </p>
          <div className="space-y-2">
            {recentSearches.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#15151E] p-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-violet-300">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">{item.query}</p>
                  <p className="text-[11px] text-slate-400">
                    {item.type} · {item.timeAgo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleSignOut}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-300 hover:bg-rose-500/20"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    </AppShell>
  );
}
