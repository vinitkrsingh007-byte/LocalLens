import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  House,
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
          { label: 'Customer enquiries (YES / NO)', to: '/seller/enquiries', icon: Clock },
          { label: 'Product catalog', to: '/seller/catalog', icon: Package },
        ]
      : effectiveRole === 'admin'
        ? [
            { label: 'Admin console', to: '/admin/dashboard', icon: ShieldCheck },
            { label: 'Nearby map', to: '/customer/results', icon: Search },
          ]
        : [
            { label: 'Home', to: '/customer/home', icon: House },
            { label: 'Categories & catalog', to: '/customer/categories', icon: LayoutGrid },
            { label: 'My enquiries & replies', to: '/customer/enquiries', icon: ClipboardList },
            { label: 'Scan a product', to: '/customer/scan', icon: ScanLine },
            { label: 'Nearby shops map', to: '/customer/results', icon: Search },
          ];

  return (
    <AppShell
      role={effectiveRole}
      title="Profile"
      subtitle={isOnline ? 'Synced with your account' : 'Offline · Saved profile'}
    >
      <div className="px-4 py-4">
        {!isOnline && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
            <WifiOff size={16} className="shrink-0 text-amber-700" />
            <span>You’re offline — showing saved profile &amp; search history.</span>
          </div>
        )}

        {/* Identity Card */}
        <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-600 font-display text-lg font-extrabold text-limeaccent-300">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-lg font-extrabold text-charcoal">
              {displayName}
            </h2>
            <p className="truncate text-xs text-muted">{displayEmail}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-limeaccent-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-600">
              {effectiveRole === 'seller' && <Store size={12} />}
              {effectiveRole}
            </span>
          </div>
        </div>

        {/* App Navigation Shortcuts */}
        <div className="mt-5">
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
            Shortcuts
          </p>
          <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-charcoal active:bg-ivory"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon size={18} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Saved Search History */}
        {recentSearches.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
              Saved searches
            </p>
            <div className="space-y-2">
              {recentSearches.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ivory text-brand-600">
                    <Clock size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-charcoal">{item.query}</p>
                    <p className="text-xs text-muted">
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
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700 active:bg-rose-100"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </AppShell>
  );
}
