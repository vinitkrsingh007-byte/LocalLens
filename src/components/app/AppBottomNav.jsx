import { useNavigate, useLocation } from 'react-router-dom';
import {
  House,
  LayoutGrid,
  ScanLine,
  ClipboardList,
  User,
  Inbox,
  Package,
  ShieldCheck,
} from 'lucide-react';

const NAV_BY_ROLE = {
  customer: [
    ['Home', House, '/customer/home'],
    ['Categories', LayoutGrid, '/customer/categories'],
    ['Scan', ScanLine, '/customer/scan'],
    ['Enquiries', ClipboardList, '/customer/enquiries'],
    ['Profile', User, '/profile'],
  ],
  seller: [
    ['Enquiries', Inbox, '/seller/enquiries'],
    ['Catalog', Package, '/seller/catalog'],
    ['Profile', User, '/profile'],
  ],
  admin: [
    ['Overview', ShieldCheck, '/admin/dashboard'],
    ['Profile', User, '/profile'],
  ],
};

/**
 * Single shared light-theme bottom navigation bar matching the HomePage reference.
 * Tap targets are >= 44px with safe-area bottom inset clearance.
 */
export default function AppBottomNav({ role = 'customer' }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = NAV_BY_ROLE[role] || NAV_BY_ROLE.customer;
  const colsClass =
    items.length === 5 ? 'grid-cols-5' : items.length === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <nav
      aria-label="App navigation"
      className={`fixed inset-x-0 bottom-0 z-30 mx-auto grid w-full max-w-md border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] ${colsClass}`}
    >
      {items.map(([label, Icon, to]) => {
        const isActive = pathname === to || (to === '/customer/home' && pathname === '/app');
        const isScan = label === 'Scan';
        return (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:opacity-75 ${
              isActive ? 'text-brand-600' : 'text-muted'
            }`}
          >
            <span
              className={
                isScan
                  ? 'grid size-9 place-items-center rounded-full bg-brand-600 text-limeaccent-300 shadow-sm'
                  : 'grid size-6 place-items-center'
              }
            >
              <Icon size={isScan ? 20 : 22} strokeWidth={isActive || isScan ? 2.2 : 1.8} />
            </span>
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
