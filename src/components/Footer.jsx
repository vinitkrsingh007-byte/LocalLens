import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#103A2E] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <BrandLogo to="/" showTagline inverted />
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              Connecting nearby shoppers with trusted local retailers and wholesalers through the
              LocalLens mobile app.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4E97A]">
              Website
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/#about" className="transition-colors hover:text-white">
                  About LocalLens
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="transition-colors hover:text-white">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/#download" className="transition-colors hover:text-white">
                  Download the App
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4E97A]">
              For Businesses
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/#for-businesses" className="transition-colors hover:text-white">
                  Partner Info
                </Link>
              </li>
              <li>
                <Link to="/signup?role=seller" className="transition-colors hover:text-white">
                  Register Your Shop
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-white">
                  Partner Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4E97A]">
              App
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/#download" className="transition-colors hover:text-white">
                  Install on Android
                </Link>
              </li>
              <li>
                <Link to="/signup" className="transition-colors hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-white">
                  Log in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/55 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} LocalLens. All rights reserved.</p>
          <p>Find Anything. Right Around You.</p>
        </div>
      </div>
    </footer>
  );
}
