import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Camera,
  User,
  Store,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  WifiOff,
} from 'lucide-react';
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
        navigate(dbRole === 'seller' ? '/seller/enquiries' : '/customer/scan', { replace: true });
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
    <div className="theme-app flex min-h-screen flex-col justify-center bg-[#0B0B10] px-5 py-8 text-white">
      <div className="mx-auto w-full max-w-sm">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-500 shadow-[0_0_28px_rgba(139,92,246,0.5)]">
            <Camera className="h-7 w-7 text-white" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
            Create App Account
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Scan products or list your local storefront
          </p>
        </div>

        {!isOnline && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
            You’re offline — connect to sign up.
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-3.5 rounded-3xl border border-white/10 bg-[#15151E] p-5 shadow-2xl"
          noValidate
        >
          {/* Role Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0B0B10] p-1">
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
                    'flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all',
                    active ? 'bg-violet-500 text-white' : 'text-slate-400 hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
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
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="Email address *"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="Phone number *"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />

          {role === 'seller' && (
            <>
              <input
                type="text"
                value={form.shopName}
                onChange={(e) => update('shopName', e.target.value)}
                placeholder="Shop / Business name *"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.sellerType}
                  onChange={(e) => update('sellerType', e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                >
                  <option value="retailer">Retailer</option>
                  <option value="wholesaler">Wholesaler</option>
                </select>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  placeholder="City / area *"
                  className="rounded-xl border border-white/10 bg-[#0B0B10] px-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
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
              className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="Toggle password"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <input
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
            placeholder="Confirm password *"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-400">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(e) => update('terms', e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#0B0B10] text-violet-500 focus:ring-violet-500"
            />
            I agree to the LocalLens terms of use
          </label>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-500 py-3.5 text-sm font-extrabold text-white shadow-[0_6px_24px_rgba(139,92,246,0.45)] transition-colors hover:bg-violet-400 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/app" className="font-bold text-violet-300 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
