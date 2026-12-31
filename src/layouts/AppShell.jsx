import { NavLink } from 'react-router-dom';
import { ScanLine, Search, User, Inbox, Package, ShieldCheck, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { cn } from '../utils/formatters';

const TABS_BY_ROLE = {
  customer: [
    { label: 'Scan', to: '/customer/scan', icon: ScanLine },
    { label: 'Searches', to: '/customer/results', icon: Search },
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
 * Dark, violet-accent mobile-first AppShell.
 * Contains zero website links so the installed app stays 100% separate.
 * Includes safe-area bottom padding so the fixed bottom nav never hides content.
 */
export default function AppShell({
  role = 'customer',
  title,
  subtitle,
  headerRight,
  fullBleed = false,
  hideHeader = false,
  children,
}) {
  const tabs = TABS_BY_ROLE[role] || TABS_BY_ROLE.customer;
  const isOnline = useOnlineStatus();

  return (
    <div className="theme-app flex min-h-screen flex-col bg-[#0B0B10] text-slate-50">
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-[#0B0B10]">
        {!hideHeader && (
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0B10]/90 px-4 py-3.5 backdrop-blur-xl sm:px-6">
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
        )}

        {/* Generous bottom clearance so the fixed bottom bar + Android gesture bar never hide content */}
        <main
          className={cn('flex-1', fullBleed ? 'relative' : 'px-4 pt-5 sm:px-6')}
          style={{
            paddingBottom: fullBleed
              ? 'calc(4.75rem + env(safe-area-inset-bottom, 0px))'
              : 'calc(7.25rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          {children}
        </main>

        {/* Clean 3-tab Bottom Navigation */}
        <nav
          aria-label="App navigation"
          className="fixed bottom-0 left-1/2 z-40 w-full max-w-5xl -translate-x-1/2 border-t border-white/[0.09] bg-[#0E0E15]/95 px-3 pt-1.5 backdrop-blur-xl"
          style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className={cn('grid gap-1', tabs.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-semibold transition-all',
                      isActive
                        ? 'bg-violet-500/15 text-violet-300 ring-1 ring-inset ring-violet-400/30'
                        : 'text-slate-500 hover:text-slate-200'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'h-5 w-5 transition-transform',
                          isActive ? 'scale-105 text-violet-400' : 'text-slate-500'
                        )}
                        strokeWidth={isActive ? 2.4 : 1.9}
                      />
                      <span>{tab.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
