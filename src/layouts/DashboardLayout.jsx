import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Home,
  Camera,
  MapPin,
  Store,
  Inbox,
  Package,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { cn, getInitials } from '../utils/formatters';

const NAV_BY_ROLE = {
  customer: [
    { label: 'Dashboard', to: '/customer/dashboard', icon: Home, end: true },
    { label: 'Scan Product', to: '/customer/scan', icon: Camera },
    { label: 'Nearby Sellers', to: '/customer/results', icon: MapPin },
  ],
  seller: [
    { label: 'Overview', to: '/seller/dashboard', icon: Store, end: true },
    { label: 'Catalog', to: '/seller/catalog', icon: Package },
    { label: 'Enquiries', to: '/seller/enquiries', icon: Inbox },
  ],
  admin: [{ label: 'Platform Overview', to: '/admin/dashboard', icon: ShieldCheck, end: true }],
};

const USER_BY_ROLE = {
  customer: { name: 'Aarav Mehta', subtitle: 'Bengaluru · Sample Profile' },
  seller: { name: 'Verma Electronics', subtitle: 'Verified Retailer · Sample' },
  admin: { name: 'LocalLens Ops', subtitle: 'Administrator · Sample' },
};

export default function DashboardLayout({
  role = 'customer',
  title,
  subtitle,
  actions,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const { user: authUser, profile, isAuthenticated, isConfigured, signOut } = useAuth();
  const { showToast } = useToast();

  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.customer;
  const fallbackUser = USER_BY_ROLE[role] || USER_BY_ROLE.customer;
  const displayName =
    profile?.full_name?.trim() ||
    authUser?.email?.split('@')[0] ||
    fallbackUser.name;
  const displaySubtitle =
    profile?.email || authUser?.email || fallbackUser.subtitle;
  const user = isAuthenticated && authUser
    ? {
        name: displayName,
        subtitle: displaySubtitle,
      }
    : fallbackUser;

  const handleLogout = async () => {
    try {
      setSigningOut(true);
      await signOut();
      showToast({
        title: isAuthenticated ? 'Signed out' : 'Signed out of preview',
        description: isAuthenticated
          ? 'Your session has ended safely.'
          : isConfigured
            ? 'Returned to sign-in screen.'
            : 'Returned to sign-in screen (add .env.local to connect Supabase).',
        tone: 'info',
      });
      navigate('/login');
    } catch (err) {
      showToast({
        title: 'Sign out failed',
        description: err?.message || 'Could not end the session. Please try again.',
        tone: 'error',
      });
    } finally {
      setSigningOut(false);
    }
  };

  const sampleNotifications =
    role === 'seller'
      ? [
          { id: 1, title: 'New customer enquiry', text: 'Wireless ANC Headphones · 1 unit', time: '4m ago' },
          { id: 2, title: 'Reply reminder', text: '2 enquiries awaiting YES/NO confirmation', time: '18m ago' },
        ]
      : role === 'admin'
        ? [
            { id: 1, title: 'New seller verification request', text: 'Prime Sports Hub · Indiranagar', time: '12m ago' },
            { id: 2, title: 'Daily enquiry summary ready', text: '142 enquiries logged today (sample)', time: '1h ago' },
          ]
        : [
            { id: 1, title: 'Stock confirmed nearby', text: 'Verma Electronics replied YES (0.8 km)', time: '6m ago' },
            { id: 2, title: '3 new sellers in your radius', text: 'Within 3 km of Indiranagar', time: '2h ago' },
          ];

  return (
    <div className="flex min-h-screen bg-ivory">
      <Sidebar
        role={role}
        navItems={navItems}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#252B29]/10 bg-ivory/90 backdrop-blur-lg">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                    {title}
                  </h1>
                  <StatusBadge
                    status={isAuthenticated ? 'active' : 'sample'}
                    label={isAuthenticated ? 'Live' : 'UI Preview'}
                    className="hidden sm:inline-flex"
                  />
                </div>
                {subtitle && (
                  <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  onBlur={() => setTimeout(() => setNotifOpen(false), 180)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white p-2 shadow-card-hover">
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-xs font-semibold text-slate-900">Notifications</span>
                      <span className="text-[11px] text-slate-400">Sample alerts</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {sampleNotifications.map((n) => (
                        <div key={n.id} className="rounded-xl px-3 py-2.5 hover:bg-slate-50">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                            <span className="text-[11px] text-slate-400">{n.time}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{n.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile */}
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 py-1 pl-1 pr-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                  {getInitials(user.name)}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-slate-900">{user.name}</p>
                  <p className="text-[10px] leading-tight text-slate-500">{user.subtitle}</p>
                </div>
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-rose-50 hover:text-brand-600 disabled:opacity-60"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
          {actions && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">{actions}</div>
          )}
          {children}
        </main>

        {/* Native-feel Mobile Bottom Navigation Bar */}
        {navItems.length > 1 && (
          <nav
            aria-label="Mobile quick navigation"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-[#252B29]/10 bg-white/95 backdrop-blur-lg lg:hidden"
          >
            <div className="mx-auto grid max-w-md grid-flow-col auto-cols-fr items-center gap-1 px-2 py-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isScan = item.to === '/customer/scan';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition-all',
                        isScan
                          ? '-mt-5 h-14 w-14 justify-self-center rounded-full bg-limeaccent-300 text-brand-900 shadow-elevated ring-4 ring-white'
                          : isActive
                            ? 'bg-brand-50 text-brand-600'
                            : 'text-muted hover:text-charcoal'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {Icon && (
                          <Icon
                            className={cn(
                              isScan ? 'h-5 w-5 text-brand-900' : 'h-5 w-5',
                              !isScan && (isActive ? 'text-brand-600' : 'text-muted')
                            )}
                            strokeWidth={isActive || isScan ? 2.4 : 2}
                          />
                        )}
                        <span className={cn('truncate', isScan && 'text-[10px] font-bold')}>
                          {isScan ? 'Scan' : item.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
