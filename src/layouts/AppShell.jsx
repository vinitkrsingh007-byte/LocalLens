import { NavLink } from 'react-router-dom';
import {
  Home,
  LayoutGrid,
  ScanLine,
  ClipboardList,
  User,
  Inbox,
  Package,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { cn } from '../utils/formatters';

const TABS_BY_ROLE = {
  customer: [
    { label: 'Home', to: '/customer/home', icon: Home },
    { label: 'Categories', to: '/customer/categories', icon: LayoutGrid },
    { label: 'Scan', to: '/customer/scan', icon: ScanLine, primary: true },
    { label: 'Enquiries', to: '/customer/enquiries', icon: ClipboardList },
    { label: 'Profile', to: '/profile', icon: User },
  ],
  seller: [
    { label: 'Enquiries', to: '/seller/enquiries', icon: Inbox },
    { label: 'Catalog', to: '/seller/catalog', icon: Package },
    { label: 'Profile', to: '/profile', icon: User },
  ],
  admin: [
    { label: 'Overview', to: '/admin/dashboard', icon: ShieldCheck },
    { label: 'Profile', to: '/profile', icon: User },
  ],
};

/**
 * Dark Obsidian + Electric Violet commerce AppShell.
 * Features a 5-tab Blinkit/Flipkart-style bottom bar with a raised central Scan button
 * for customers. Contains ZERO website links so the app stays 100% separate.
 */
export default function AppShell({
  role = 'customer',
  title,
  subtitle,
  headerRight,
  customHeader = null,
  fullBleed = false,
  hideHeader = false,
  hideNav = false,
  children,
}) {
  const tabs = TABS_BY_ROLE[role] || TABS_BY_ROLE.customer;
  const isOnline = useOnlineStatus();

  const gridClass =
    tabs.length === 5 ? 'grid-cols-5' : tabs.length === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className="theme-app flex min-h-screen flex-col bg-[#0B0B10] text-slate-50">
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-[#0B0B10]">
        {!hideHeader &&
          (customHeader ? (
            customHeader
          ) : (
            <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0B10]/92 px-4 py-3.5 backdrop-blur-xl sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="min-w-0">
                  <h1 className="truncate font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
                    {title || 'LocalLens'}
                  </h1>
                  {subtitle && (
                    <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-300 ring-1 ring-inset ring-amber-400/30">
                    <WifiOff className="h-3 w-3" />
                    Offline
                  </span>
                )}
                {headerRight}
              </div>
            </header>
          ))}

        {/* Generous bottom clearance so the raised Scan button + Android nav bar never hide content */}
        <main
          className={cn('flex-1', fullBleed ? 'relative' : 'px-4 pt-4 sm:px-6')}
          style={{
            paddingBottom: hideNav
              ? 'calc(1.5rem + env(safe-area-inset-bottom, 0px))'
              : fullBleed
                ? 'calc(5rem + env(safe-area-inset-bottom, 0px))'
                : 'calc(7.5rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          {children}
        </main>

        {/* Bottom Navigation Bar (5-tab raised Scan for customers) */}
        {!hideNav && (
        <nav
          aria-label="App navigation"
          className="fixed bottom-0 left-1/2 z-40 w-full max-w-5xl -translate-x-1/2 border-t border-white/[0.09] bg-[#0E0E15]/96 px-1.5 pt-1.5 shadow-[0_-10px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          style={{ paddingBottom: 'calc(0.45rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className={cn('grid items-end gap-0.5', gridClass)}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              if (tab.primary) {
                return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    aria-label={tab.label}
                    className="group relative flex flex-col items-center justify-end pb-1"
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            'absolute -top-6 flex h-13 w-13 items-center justify-center rounded-2xl border-4 border-[#0E0E15] transition-all duration-200',
                            isActive
                              ? 'scale-105 bg-violet-500 text-white shadow-[0_6px_24px_rgba(139,92,246,0.65)]'
                              : 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-[0_6px_20px_rgba(139,92,246,0.45)] group-hover:scale-105'
                          )}
                          style={{ height: '3.25rem', width: '3.25rem' }}
                        >
                          <Icon className="h-6 w-6" strokeWidth={2.3} />
                        </span>
                        <span
                          className={cn(
                            'mt-7 text-[10px] font-bold tracking-tight',
                            isActive ? 'text-violet-300' : 'text-slate-300'
                          )}
                        >
                          {tab.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                );
              }
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition-all',
                      isActive ? 'text-violet-300' : 'text-slate-500 hover:text-slate-200'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex h-7 w-10 items-center justify-center rounded-full transition-colors',
                          isActive ? 'bg-violet-500/20' : 'bg-transparent'
                        )}
                      >
                        <Icon
                          className={cn('h-4 w-4', isActive ? 'text-violet-300' : 'text-slate-500')}
                          strokeWidth={isActive ? 2.4 : 1.9}
                        />
                      </span>
                      <span className="truncate">{tab.label}</span>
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
