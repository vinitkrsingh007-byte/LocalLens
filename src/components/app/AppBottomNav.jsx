import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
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
import { PRESS_TAP, SPRING_SOFT, triggerHaptic } from '../../lib/motion';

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
 * Single shared light-theme bottom nav with sliding tab highlight & haptic feedback.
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
          <motion.button
            key={to}
            type="button"
            whileTap={PRESS_TAP}
            onClick={() => {
              if (!isActive) triggerHaptic('light');
              navigate(to);
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-medium leading-tight transition-colors ${
              isActive ? 'text-brand-600' : 'text-muted'
            }`}
          >
            {isActive && !isScan && (
              <motion.span
                layoutId="app-bottom-tab-pill"
                transition={SPRING_SOFT}
                className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand-600"
              />
            )}
            <span
              className={
                isScan
                  ? 'grid size-9 place-items-center rounded-full bg-brand-600 text-limeaccent-300 shadow-sm'
                  : 'grid size-6 place-items-center'
              }
            >
              <Icon size={isScan ? 20 : 22} strokeWidth={isActive || isScan ? 2.2 : 1.8} />
            </span>
            <span className="max-w-full truncate">{label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
