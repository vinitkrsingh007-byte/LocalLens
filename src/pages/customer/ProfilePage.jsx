import { Link, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Search,
  ScanLine,
  Store,
  Package,
  ShieldCheck,
  ChevronRight,
  Clock,
  Globe,
} from 'lucide-react';
import AppShell from '../../layouts/AppShell';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getInitials } from '../../utils/formatters';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, role, signOut } = useAuth();
  const { showToast } = useToast();

  const effectiveRole = role || 'customer';
  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'LocalLens User';
  const displayEmail = profile?.email || user?.email || '';

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast({
        title: 'Signed out',
        description: 'You have been logged out safely.',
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

  const quickLinks =
    effectiveRole === 'seller'
      ? [
          { label: 'Seller Dashboard & GPS Pin', to: '/seller/dashboard', icon: Store },
          { label: 'Customer Enquiries (YES / NO)', to: '/seller/enquiries', icon: Clock },
          { label: 'Product Catalog', to: '/seller/catalog', icon: Package },
        ]
      : effectiveRole === 'admin'
        ? [
            { label: 'Admin Console', to: '/admin/dashboard', icon: ShieldCheck },
            { label: 'Explore Live Map', to: '/customer/results', icon: Search },
          ]
        : [
            { label: 'Scan a Product', to: '/customer/scan', icon: ScanLine },
            { label: 'Map & Nearby Sellers', to: '/customer/results', icon: Search },
            { label: 'My Searches & Enquiries', to: '/customer/dashboard', icon: Clock },
          ];

  return (
    <AppShell role={effectiveRole} title="Profile" subtitle="Account & shortcuts">
      {/* User Identity Card */}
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
            <span className="mt-1.5 inline-flex items-center rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300 ring-1 ring-inset ring-violet-400/30">
              {effectiveRole}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-5 space-y-2">
        <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#15151E] px-4 py-3.5 text-sm font-semibold text-slate-100 transition-colors hover:border-violet-400/40 hover:bg-[#1B1B27]"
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

        <Link
          to="/"
          className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#15151E] px-4 py-3.5 text-sm font-semibold text-slate-100 transition-colors hover:border-violet-400/40 hover:bg-[#1B1B27]"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.07] text-slate-300">
              <Globe className="h-4 w-4" />
            </span>
            Open Public Website
          </span>
          <ChevronRight className="h-4 w-4 text-slate-500" />
        </Link>
      </div>

      {/* Sign Out */}
      <button
        type="button"
        onClick={handleSignOut}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-300 transition-colors hover:bg-rose-500/20"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    </AppShell>
  );
}
