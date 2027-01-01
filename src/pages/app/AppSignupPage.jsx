import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Store,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  WifiOff,
} from 'lucide-react';
import { AppLogoMark } from '../../components/app/AppLogo';
import { useAuth } from '../../hooks/useAuth';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useToast } from '../../hooks/useToast';
import {
  validateEmail,
  validatePassword,
  validatePhone,
  validateRequired,
} from '../../utils/validators';
import { cn } from '../../utils/formatters';

export default function AppSignupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const isOnline = useOnlineStatus();
  const { showToast } = useToast();

  const [role, setRole] = useState(searchParams.get('role') === 'seller' ? 'seller' : 'customer');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    shopName: '',
    sellerType: 'retailer',
    city: '',
    terms: true,
  });

  const update = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isOnline) {
      setErrorMsg("You're offline — connect to the internet to create an account.");
      return;
    }

    const firstError =
      validateRequired(form.fullName, 'Full name') ||
      validateEmail(form.email) ||
      validatePhone(form.phone) ||
      validatePassword(form.password, { minLength: 8 }) ||
      (form.confirmPassword !== form.password ? 'Passwords do not match.' : '') ||
      (role === 'seller' ? validateRequired(form.shopName, 'Shop name') : '') ||
      (role === 'seller' ? validateRequired(form.city, 'City / area') : '') ||
      (!form.terms ? 'Please accept the terms to continue.' : '');

    if (firstError) {
      setErrorMsg(firstError);
      return;
    }

    try {
      setSubmitting(true);
      const data = await signUp({
        email: form.email,
        password: form.password,
        metadata: {
          role,
          full_name: form.fullName.trim(),
          phone: form.phone.trim(),
          ...(role === 'seller'
            ? {
                shop_name: form.shopName.trim(),
                seller_type: form.sellerType,
                city: form.city.trim(),
              }
            : {}),
        },
      });

      if (data?.session) {
        const dbRole = data?.profile?.role;
        showToast({
          title: 'Account created',
          description: `Welcome to LocalLens${data?.profile?.full_name ? `, ${data.profile.full_name}` : ''}!`,
          tone: 'success',
        });
        navigate(dbRole === 'seller' ? '/seller/enquiries' : '/customer/home', { replace: true });
      } else {
        showToast({
          title: 'Check your email',
          description: 'Confirm your email link, then sign in inside the app.',
          tone: 'success',
        });
        navigate('/app', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="theme-app min-h-dvh w-full overflow-x-clip bg-ivory text-charcoal">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white">
        <div className="bg-brand-600 px-6 pb-8 pt-[calc(1.75rem+env(safe-area-inset-top))] text-center text-white">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-white shadow-sm">
            <AppLogoMark size={38} variant="light" />
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight">
            Create account
          </h1>
          <p className="mt-1 text-xs text-white/80">
            Find products nearby or list your local shop
          </p>
        </div>

        <div className="px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {!isOnline && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
              <WifiOff size={16} className="shrink-0 text-amber-700" />
              <span>You’re offline — connect to sign up.</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="-mt-4 space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-card"
            noValidate
          >
            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-ivory p-1">
              {[
                { id: 'customer', label: 'Customer', icon: User },
                { id: 'seller', label: 'Seller', icon: Store },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = role === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRole(opt.id)}
                    className={cn(
                      'flex h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors',
                      active ? 'bg-brand-600 text-white shadow-sm' : 'text-muted'
                    )}
                  >
                    <Icon size={16} />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={form.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              placeholder="Full name *"
              aria-label="Full name"
              className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
            />
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="Email address *"
              aria-label="Email address"
              className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
            />
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="Phone number *"
              aria-label="Phone number"
              className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
            />

            {role === 'seller' && (
              <>
                <input
                  type="text"
                  value={form.shopName}
                  onChange={(e) => update('shopName', e.target.value)}
                  placeholder="Shop / Business name *"
                  aria-label="Shop name"
                  className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={form.sellerType}
                    onChange={(e) => update('sellerType', e.target.value)}
                    aria-label="Seller type"
                    className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-sm text-charcoal outline-none focus:border-brand-600 focus:bg-white"
                  >
                    <option value="retailer">Retailer</option>
                    <option value="wholesaler">Wholesaler</option>
                  </select>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    placeholder="City / area *"
                    aria-label="City or area"
                    className="h-12 rounded-xl border border-gray-200 bg-ivory px-3 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="Password (min 8 chars) *"
                aria-label="Password"
                className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 pr-12 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted"
                aria-label="Toggle password"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              placeholder="Confirm password *"
              aria-label="Confirm password"
              className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
            />

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={form.terms}
                onChange={(e) => update('terms', e.target.checked)}
                className="size-4 rounded border-gray-300 text-brand-600 focus:ring-brand-600"
              />
              I agree to the LocalLens terms of use
            </label>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white active:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/app" className="font-semibold text-brand-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
