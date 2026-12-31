import { NavLink, Link } from 'react-router-dom';
import { ScanLine, Search, User, Inbox, Package, ShieldCheck, ArrowLeft } from 'lucide-react';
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
 * Dark, violet-accent, 390px-first mobile AppShell.
 * Visually distinct from the cream & deep-green Website.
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

  return (
    <div className="theme-app flex min-h-screen justify-center bg-[#060609] text-slate-50">
      {/* 390px mobile-first app canvas (sleek framed column on wide screens) */}
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-[#0B0B10] shadow-[0_0_80px_rgba(0,0,0,0.7)] sm:border-x sm:border-white/[0.07]">
        {/* Optional dark top header */}
        {!hideHeader && (
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0B10]/90 px-4 py-3 backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                to="/"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-slate-300 transition-colors hover:bg-violet-500/20 hover:text-violet-300"
                title="Back to website"
                aria-label="Back to website"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate font-display text-sm font-extrabold tracking-tight text-white">
                  {title || 'LocalLens'}
                </h1>
                {subtitle && (
                  <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
                )}
              </div>
            </div>
            {headerRight || (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-300 ring-1 ring-inset ring-violet-400/25">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                App
              </span>
            )}
          </header>
        )}

        {/* Main Screen Content */}
        <main className={cn('flex-1', fullBleed ? 'relative pb-20' : 'px-4 pb-24 pt-4')}>
          {children}
        </main>

        {/* Exact 3-tab Bottom Navigation: Scan, Searches, Profile */}
        <nav
          aria-label="App navigation"
          className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-white/[0.09] bg-[#0E0E15]/95 px-3 pb-2 pt-1.5 backdrop-blur-xl"
        >
          <div className="grid grid-cols-3 gap-1">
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
