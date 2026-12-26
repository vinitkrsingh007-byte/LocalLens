import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Camera, ChevronDown, Store, User, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';

const PORTAL_LINKS = [
  { label: 'Customer Dashboard', to: '/customer/dashboard', icon: User, desc: 'Search, scan & browse nearby' },
  { label: 'Seller Dashboard', to: '/seller/dashboard', icon: Store, desc: 'Reply YES/NO to live enquiries' },
  { label: 'Admin Dashboard', to: '/admin/dashboard', icon: ShieldCheck, desc: 'Monitor shops & platform activity' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';

  const handleAnchor = (sectionId) => {
    setMobileOpen(false);
    if (isLanding) {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo to="/" />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleAnchor('how-it-works')}
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => handleAnchor('features')}
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleAnchor('benefits')}
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Benefits
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPortalOpen((prev) => !prev)}
              onBlur={() => setTimeout(() => setPortalOpen(false), 160)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-expanded={portalOpen}
            >
              Dashboards
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>

            {portalOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-card-hover">
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Phase 1 UI Views
                </p>
                {PORTAL_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setPortalOpen(false)}
                      className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-brand-50/70"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-900">
                          {item.label}
                        </span>
                        <span className="block text-xs text-slate-500">{item.desc}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            to="/customer/scan"
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-50"
          >
            <Camera className="h-4 w-4" />
            Scan Product
          </Link>
          <Link to="/login" className="btn-secondary px-4 py-2">
            Log in
          </Link>
          <Link to="/signup" className="btn-primary px-4 py-2">
            Get started
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleAnchor('how-it-works')}
              className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => handleAnchor('features')}
              className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => handleAnchor('benefits')}
              className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Benefits
            </button>
          </div>

          <div className="my-3 border-t border-slate-100 pt-3">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Preview Dashboards
            </p>
            {PORTAL_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="btn-secondary w-full"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="btn-primary w-full"
            >
              Get started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
