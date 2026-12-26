import { NavLink, Link } from 'react-router-dom';
import { X, ArrowUpRight, User, Store, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { cn } from '../utils/formatters';

const ROLE_META = {
  customer: {
    label: 'Customer Portal',
    badgeClass: 'bg-brand-50 text-brand-700 ring-brand-200/70',
    icon: User,
  },
  seller: {
    label: 'Seller Portal',
    badgeClass: 'bg-slate-100 text-slate-800 ring-slate-200',
    icon: Store,
  },
  admin: {
    label: 'Admin Console',
    badgeClass: 'bg-rose-50 text-rose-800 ring-rose-200/80',
    icon: ShieldCheck,
  },
};

const QUICK_SWITCH = [
  { role: 'customer', label: 'Customer', to: '/customer/dashboard' },
  { role: 'seller', label: 'Seller', to: '/seller/dashboard' },
  { role: 'admin', label: 'Admin', to: '/admin/dashboard' },
];

export default function Sidebar({
  role = 'customer',
  navItems = [],
  mobileOpen = false,
  onCloseMobile,
}) {
  const meta = ROLE_META[role] || ROLE_META.customer;
  const RoleIcon = meta.icon;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <BrandLogo to="/" size="sm" />
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-3">
        <div
          className={cn(
            'inline-flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ring-1 ring-inset',
            meta.badgeClass
          )}
        >
          <RoleIcon className="h-4 w-4 shrink-0" />
          <span>{meta.label}</span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label={`${role} navigation`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    {Icon && (
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'
                        )}
                      />
                    )}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                        isActive
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/80'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Switch Portal Helper for Phase 1 */}
      <div className="border-t border-slate-100 p-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Switch UI View
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {QUICK_SWITCH.map((item) => (
            <Link
              key={item.role}
              to={item.to}
              onClick={onCloseMobile}
              className={cn(
                'rounded-lg px-2 py-1.5 text-center text-xs font-medium transition-colors',
                role === item.role
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <Link
          to="/"
          className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <span>Back to Landing Page</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
