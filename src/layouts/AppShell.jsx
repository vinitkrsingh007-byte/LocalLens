import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import AppBottomNav from '../components/app/AppBottomNav';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { TRANSITION_FAST } from '../lib/motion';

/**
 * Light-theme mobile AppShell (Forest green #123D32, Lime #B7E36B, White surfaces).
 * Applies a subtle transform/opacity slide transition on route changes.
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
  const isOnline = useOnlineStatus();
  const { pathname } = useLocation();

  return (
    <div className="theme-app min-h-dvh w-full overflow-x-clip bg-ivory text-charcoal">
      <div
        className={`relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip bg-white ${
          hideNav ? 'pb-[env(safe-area-inset-bottom)]' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
        }`}
      >
        {!hideHeader &&
          (customHeader ? (
            customHeader
          ) : (
            <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-brand-600 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white">
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-extrabold tracking-tight text-white">
                  {title || 'LocalLens'}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-white/80">{subtitle}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-limeaccent-200">
                    <WifiOff size={12} />
                    Offline
                  </span>
                )}
                {headerRight}
              </div>
            </header>
          ))}

        <motion.main
          key={pathname}
          initial={{ opacity: 0.4, y: fullBleed ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION_FAST}
          className={fullBleed ? 'relative flex-1' : 'flex-1'}
        >
          {children}
        </motion.main>

        {!hideNav && <AppBottomNav role={role} />}
      </div>
    </div>
  );
}
