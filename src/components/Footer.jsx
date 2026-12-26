import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandLogo to="/" showTagline />
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              AI-powered local product discovery connecting shoppers with nearby retailers and
              wholesalers in real time.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Phase 1 UI Foundation
            </span>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li>
                <Link to="/#how-it-works" className="transition-colors hover:text-slate-900">
                  How LocalLens Works
                </Link>
              </li>
              <li>
                <Link to="/#features" className="transition-colors hover:text-slate-900">
                  Core Features
                </Link>
              </li>
              <li>
                <Link to="/#benefits" className="transition-colors hover:text-slate-900">
                  Customer &amp; Seller Benefits
                </Link>
              </li>
              <li>
                <Link to="/customer/scan" className="transition-colors hover:text-slate-900">
                  Scan a Product
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">Dashboards</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li>
                <Link to="/customer/dashboard" className="transition-colors hover:text-slate-900">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/customer/results" className="transition-colors hover:text-slate-900">
                  Nearby Sellers
                </Link>
              </li>
              <li>
                <Link to="/seller/dashboard" className="transition-colors hover:text-slate-900">
                  Seller Dashboard
                </Link>
              </li>
              <li>
                <Link to="/seller/enquiries" className="transition-colors hover:text-slate-900">
                  Seller Enquiries
                </Link>
              </li>
              <li>
                <Link to="/admin/dashboard" className="transition-colors hover:text-slate-900">
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">Account</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
              <li>
                <Link to="/login" className="transition-colors hover:text-slate-900">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/signup" className="transition-colors hover:text-slate-900">
                  Create account
                </Link>
              </li>
              <li>
                <Link
                  to="/signup?role=seller"
                  className="transition-colors hover:text-slate-900"
                >
                  List your local shop
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} LocalLens. All rights reserved.</p>
          <p>Sample data shown for UI preview. Backend &amp; AI integration scheduled for Phase 2.</p>
        </div>
      </div>
    </footer>
  );
}
