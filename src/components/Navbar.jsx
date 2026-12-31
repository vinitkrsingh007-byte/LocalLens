import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Download } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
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
    <header className="sticky top-0 z-40 border-b border-[#103A2E]/10 bg-[#FAF6EE]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo to="/" />

        {/* Pure Info Navigation (no task/scan buttons on website) */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleAnchor('about')}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#1E2623]/80 transition-colors hover:bg-white hover:text-[#103A2E]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleAnchor('how-it-works')}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#1E2623]/80 transition-colors hover:bg-white hover:text-[#103A2E]"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleAnchor('for-businesses')}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#1E2623]/80 transition-colors hover:bg-white hover:text-[#103A2E]"
          >
            For Businesses
          </button>
          <button
            type="button"
            onClick={() => handleAnchor('download')}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#1E2623]/80 transition-colors hover:bg-white hover:text-[#103A2E]"
          >
            Get the App
          </button>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/login"
            className="text-sm font-semibold text-[#103A2E] transition-opacity hover:opacity-75"
          >
            Log in
          </Link>
          <button
            type="button"
            onClick={() => handleAnchor('download')}
            className="inline-flex items-center gap-2 rounded-full bg-[#103A2E] px-5 py-2.5 text-sm font-bold text-[#FAF6EE] shadow-sm transition-all hover:bg-[#0B2A21]"
          >
            <Download className="h-4 w-4 text-[#C4E97A]" />
            Download App
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#103A2E]/15 bg-white text-[#103A2E] md:hidden"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#103A2E]/10 bg-white px-4 pb-5 pt-3 md:hidden">
          <div className="space-y-1">
            {[
              { id: 'about', label: 'About LocalLens' },
              { id: 'how-it-works', label: 'How It Works' },
              { id: 'for-businesses', label: 'For Businesses' },
              { id: 'download', label: 'Download App' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAnchor(item.id)}
                className="block w-full rounded-2xl px-4 py-2.5 text-left text-sm font-semibold text-[#1E2623] hover:bg-[#FAF6EE]"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#103A2E]/10 pt-4">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="btn-secondary w-full"
            >
              Log in
            </Link>
            <button
              type="button"
              onClick={() => handleAnchor('download')}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#103A2E] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Download className="h-4 w-4 text-[#C4E97A]" />
              Get App
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
