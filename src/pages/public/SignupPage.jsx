import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Store, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import {
  validateEmail,
  validatePassword,
  validateRequired,
  validatePhone,
} from '../../utils/validators';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function SignupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signUp, isConfigured } = useAuth();
  const { showToast } = useToast();

  const initialRole = searchParams.get('role') === 'seller' ? 'seller' : 'customer';
  const [role, setRole] = useState(initialRole);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    shopName: '',
    sellerType: 'retailer',
    city: '',
    terms: false,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const paramRole = searchParams.get('role');
    if (paramRole === 'seller' || paramRole === 'customer') {
      setRole(paramRole);
    }
  }, [searchParams]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
    if (authError) setAuthError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setAuthError('');

    const nextErrors = {
      fullName: validateRequired(form.fullName, 'Full name'),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password, { minLength: 8 }),
      confirmPassword:
        form.confirmPassword !== form.password ? 'Passwords do not match.' : '',
      terms: !form.terms ? 'Please accept the terms to continue.' : '',
    };

    if (role === 'seller') {
      nextErrors.shopName = validateRequired(form.shopName, 'Shop name');
      nextErrors.city = validateRequired(form.city, 'Area / city');
    }

    const hasErrors = Object.values(nextErrors).some(Boolean);
    if (hasErrors) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    if (!isConfigured) {
      showToast({
        title: 'Supabase not configured yet',
        description: `Add credentials to .env.local to save accounts. Opening ${role} dashboard preview.`,
        tone: 'info',
      });
      navigate(role === 'seller' ? '/seller/dashboard' : '/customer/dashboard');
      return;
    }

    const metadata = {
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
    };

    try {
      setSubmitting(true);
      const data = await signUp({
        email: form.email,
        password: form.password,
        metadata,
      });

      if (data?.session) {
        const dbRole = data?.profile?.role;
        if (!dbRole || !data?.profile?.is_active) {
          showToast({
            title: 'Account created',
            description: 'Please sign in once your profile finishes initializing.',
            tone: 'info',
          });
          navigate('/login', { replace: true });
          return;
        }
        const redirectPath =
          dbRole === 'admin'
            ? '/admin/dashboard'
            : dbRole === 'seller'
              ? '/seller/dashboard'
              : '/customer/dashboard';
        showToast({
          title: 'Account created',
          description: `Welcome to LocalLens${data.profile.full_name ? `, ${data.profile.full_name}` : ''}!`,
          tone: 'success',
        });
        navigate(redirectPath, { replace: true });
      } else {
        showToast({
          title: 'Check your email',
          description: `We sent a confirmation link to ${form.email.trim()}. Confirm it before signing in.`,
          tone: 'success',
        });
        navigate('/login');
      }
    } catch (err) {
      setAuthError(err?.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-[#252B29]/10 bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />
          <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Already registered? <span className="font-semibold text-brand-600">Log in</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-elevated lg:grid-cols-12">
          <div className="hidden flex-col justify-between bg-brand-600 p-10 text-white lg:col-span-4 lg:flex">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-limeaccent-300">
                <span className="h-1.5 w-1.5 rounded-full bg-limeaccent-300" />
                Join LocalLens
              </span>
              <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight tracking-tight">
                {role === 'seller'
                  ? 'Put your local store on the map.'
                  : 'Discover stock right around the corner.'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {role === 'seller'
                  ? 'Pin your storefront on OpenStreetMap, publish catalog products for smart search, and reply YES or NO to ready-to-buy shoppers.'
                  : 'Search products by photo or text, compare retailers and wholesalers nearby, and get real-time availability replies.'}
              </p>
            </div>
            <div className="space-y-2.5 border-t border-white/15 pt-6 text-xs font-medium text-white/85">
              <p>✓ Free to join for shoppers &amp; sellers</p>
              <p>✓ Protected by Row Level Security (RLS)</p>
              <p>✓ Installable Android PWA</p>
            </div>
          </div>

          <div className="p-6 sm:p-9 lg:col-span-8">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Create your LocalLens account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Choose whether you are discovering products or listing a local shop
              </p>
            </div>

            {/* Account Type Cards */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  id: 'customer',
                  title: 'Customer Account',
                  desc: 'Scan products and find nearby shops',
                  icon: User,
                },
                {
                  id: 'seller',
                  title: 'Seller Account',
                  desc: 'Retailers & wholesalers receiving enquiries',
                  icon: Store,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = role === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRole(opt.id)}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl border p-4 text-left transition-all',
                      active
                        ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{opt.title}</span>
                        {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">{opt.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="full-name" className="label-text">
                    Full name
                  </label>
                  <input
                    id="full-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="e.g., Aarav Mehta"
                    className={cn('input-field', errors.fullName && 'border-rose-400')}
                  />
                  {errors.fullName && <FieldError message={errors.fullName} />}
                </div>

                <div>
                  <label htmlFor="phone" className="label-text">
                    Phone number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={cn('input-field', errors.phone && 'border-rose-400')}
                  />
                  {errors.phone && <FieldError message={errors.phone} />}
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="label-text">
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="you@example.com"
                  className={cn('input-field', errors.email && 'border-rose-400')}
                />
                {errors.email && <FieldError message={errors.email} />}
              </div>

              {role === 'seller' && (
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Shop Information
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="shop-name" className="label-text">
                        Shop / business name
                      </label>
                      <input
                        id="shop-name"
                        type="text"
                        value={form.shopName}
                        onChange={(e) => updateField('shopName', e.target.value)}
                        placeholder="e.g., Verma Electronics"
                        className={cn('input-field', errors.shopName && 'border-rose-400')}
                      />
                      {errors.shopName && <FieldError message={errors.shopName} />}
                    </div>

                    <div>
                      <label htmlFor="seller-type" className="label-text">
                        Business type
                      </label>
                      <select
                        id="seller-type"
                        value={form.sellerType}
                        onChange={(e) => updateField('sellerType', e.target.value)}
                        className="input-field"
                      >
                        <option value="retailer">Retailer (Single units)</option>
                        <option value="wholesaler">Wholesaler (Bulk orders)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="shop-city" className="label-text">
                      Neighborhood / city
                    </label>
                    <input
                      id="shop-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="e.g., Indiranagar, Bengaluru"
                      className={cn('input-field', errors.city && 'border-rose-400')}
                    />
                    {errors.city && <FieldError message={errors.city} />}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="signup-password" className="label-text">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="Min. 8 characters"
                      className={cn('input-field pr-10', errors.password && 'border-rose-400')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && <FieldError message={errors.password} />}
                </div>

                <div>
                  <label htmlFor="confirm-password" className="label-text">
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    placeholder="Re-enter password"
                    className={cn('input-field', errors.confirmPassword && 'border-rose-400')}
                  />
                  {errors.confirmPassword && <FieldError message={errors.confirmPassword} />}
                </div>
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(e) => updateField('terms', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>
                    I agree to LocalLens terms and privacy policy for local product discovery.
                  </span>
                </label>
                {errors.terms && <FieldError message={errors.terms} />}
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create {role === 'seller' ? 'Seller' : 'Customer'} Account
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {!isConfigured && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-200/70 bg-brand-50/70 p-3 text-xs text-brand-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <span>
                  <strong>Supabase ready:</strong> Form validates client-side until{' '}
                  <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> are set in{' '}
                  <code>.env.local</code>.
                </span>
              </div>
            )}
            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function FieldError({ message }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {message}
    </p>
  );
}
