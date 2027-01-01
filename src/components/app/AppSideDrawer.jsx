import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  User,
  ClipboardList,
  Heart,
  Clock,
  Bell,
  MapPin,
  Store,
  CircleHelp,
  Info,
  LogOut,
  ChevronRight,
  Camera,
  CheckCircle2,
  Map,
} from 'lucide-react';
import AppLogo, { AppLogoMark } from './AppLogo';
import AppLocationSheet from './AppLocationSheet';
import { useAuth } from '../../hooks/useAuth';
import { useSavedShops } from '../../hooks/useSavedShops';
import { useToast } from '../../hooks/useToast';
import { loadOfflineLocation } from '../../utils/offlineCache';
import { getInitials } from '../../utils/formatters';

/**
 * Light-theme App Side Drawer with all 10 working items (zero dead buttons).
 */
export default function AppSideDrawer({ open, onClose, onLocationSelect }) {
  const navigate = useNavigate();
  const { user, profile, role, signOut } = useAuth();
  const { savedIds } = useSavedShops();
  const { showToast } = useToast();

  const [locationOpen, setLocationOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState(null); // null | 'help' | 'about'

  if (!open && !locationOpen && !infoSheet) return null;

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'LocalLens User';
  const displayEmail = profile?.email || user?.email || '';
  const currentLocation = loadOfflineLocation();

  const go = (to) => {
    onClose?.();
    navigate(to);
  };

  const handleLogout = async () => {
    try {
      await signOut();
      onClose?.();
      showToast({ title: 'Signed out', tone: 'info' });
      navigate('/app', { replace: true });
    } catch (err) {
      showToast({ title: 'Sign out failed', description: err?.message, tone: 'error' });
    }
  };

  const items = [
    { label: 'My profile', icon: User, onClick: () => go('/profile') },
    { label: 'My enquiries', icon: ClipboardList, onClick: () => go('/customer/enquiries') },
    {
      label: 'Saved shops',
      icon: Heart,
      badge: savedIds.length > 0 ? savedIds.length : null,
      onClick: () => go('/customer/results?saved=1'),
    },
    { label: 'Search history', icon: Clock, onClick: () => go('/profile') },
    { label: 'Notifications', icon: Bell, onClick: () => go('/customer/enquiries') },
    {
      label: 'Change location',
      icon: MapPin,
      sub: currentLocation.label || 'Not set',
      onClick: () => {
        onClose?.();
        setLocationOpen(true);
      },
    },
    ...(role !== 'seller' && role !== 'admin'
      ? [{ label: 'Become a seller', icon: Store, onClick: () => go('/signup?role=seller') }]
      : []),
    {
      label: 'Help and support',
      icon: CircleHelp,
      onClick: () => {
        onClose?.();
        setInfoSheet('help');
      },
    },
    {
      label: 'About',
      icon: Info,
      onClick: () => {
        onClose?.();
        setInfoSheet('about');
      },
    },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-50 flex bg-charcoal/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="App menu"
          onClick={onClose}
        >
          <aside
            className="flex h-full w-[82%] max-w-[300px] flex-col bg-white shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-brand-600 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] text-white">
              <div className="flex items-center justify-between gap-2">
                <AppLogo size={26} variant="green" />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="grid size-11 place-items-center rounded-full bg-white/10 active:bg-white/20"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-limeaccent-300 font-display text-sm font-extrabold text-brand-600">
                  {getInitials(displayName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{displayName}</p>
                  <p className="truncate text-xs text-white/75">{displayEmail}</p>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <nav className="flex-1 overflow-y-auto px-2 py-2">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-charcoal active:bg-ivory"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{item.label}</span>
                      {item.sub && (
                        <span className="block truncate text-[11px] text-muted">{item.sub}</span>
                      )}
                    </span>
                    {item.badge != null && (
                      <span className="rounded-full bg-limeaccent-200 px-2 py-0.5 text-[11px] font-bold text-brand-600">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight size={16} className="shrink-0 text-muted" />
                  </button>
                );
              })}
            </nav>

            {/* Footer Logout */}
            <div className="border-t border-gray-200 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700 active:bg-rose-100"
              >
                <LogOut size={18} />
                Log out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Change Location Sheet */}
      <AppLocationSheet
        open={locationOpen}
        value={currentLocation.label}
        coords={currentLocation.coords}
        onClose={() => setLocationOpen(false)}
        onSelect={(loc) => {
          onLocationSelect?.(loc);
          showToast({
            title: 'Location updated',
            description: loc.label || 'Showing all areas.',
            tone: 'success',
          });
        }}
      />

      {/* Help & Support / About Sheet */}
      {infoSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setInfoSheet(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4 shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-charcoal">
                {infoSheet === 'help' ? 'Help & support' : 'About LocalLens'}
              </h2>
              <button
                type="button"
                onClick={() => setInfoSheet(null)}
                aria-label="Close dialog"
                className="grid size-11 place-items-center rounded-full text-muted hover:bg-ivory"
              >
                <X size={20} />
              </button>
            </div>

            {infoSheet === 'help' ? (
              <div className="mt-3 space-y-3 text-sm text-charcoal">
                <div className="flex items-start gap-3 rounded-xl bg-ivory p-3">
                  <Camera size={18} className="mt-0.5 shrink-0 text-brand-600" />
                  <p>
                    <strong>1. Snap or search:</strong> Upload a product photo or type its name to
                    find matching local shops.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-ivory p-3">
                  <Map size={18} className="mt-0.5 shrink-0 text-brand-600" />
                  <p>
                    <strong>2. Ask nearby shops:</strong> Send an availability request to approved
                    retailers and wholesalers around you.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-ivory p-3">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand-600" />
                  <p>
                    <strong>3. Get YES / NO replies:</strong> Contact details unlock only after a
                    seller confirms YES, keeping your phone private.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-center">
                <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-ivory">
                  <AppLogoMark size={44} variant="light" />
                </div>
                <p className="font-display text-lg font-extrabold text-brand-600">
                  Local<span className="text-[#FF8A3D]">Lens</span>
                </p>
                <p className="text-sm text-muted">
                  Find anything right around you. AI-powered hyperlocal discovery connecting
                  shoppers with verified local stores.
                </p>
                <p className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600">
                  App version v0.3.0
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInfoSheet(null)}
              className="mt-5 h-12 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
