import { Link } from 'react-router-dom';
import { MapPin, ArrowLeft } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] px-4 text-center">
      <BrandLogo to="/" size="lg" />
      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <MapPin className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        We couldn’t locate that route on LocalLens. Head back home or open one of the Phase 1
        dashboards.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link to="/customer/dashboard" className="btn-secondary">
          Customer Dashboard
        </Link>
      </div>
    </div>
  );
}
