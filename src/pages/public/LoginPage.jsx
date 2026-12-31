import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { User, Store, Eye, EyeOff, ArrowRight, Info, AlertCircle, Loader2 } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { validateEmail, validatePassword } from '../../utils/validators';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

function getRedirectPath(userRole) {
  if (userRole === 'admin') return '/admin/dashboard';
  if (userRole === 'seller') return '/seller/dashboard';
  if (userRole === 'customer') return '/customer/dashboard';
  return null;
}

function isPathAllowedForRole(pathname, userRole) {
  if (!pathname) return false;
  if (userRole === 'admin') return pathname.startsWith('/admin/');
  if (userRole === 'seller') return pathname.startsWith('/seller/');
  if (userRole === 'customer') return pathname.startsWith('/customer/');
  return false;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signOut, resetPassword, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [errors, setErrors] = useState({});

  const intendedPath = location.state?.from?.pathname || '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setAuthError('');

    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password, { minLength: 6 }),
    };

    if (nextErrors.email || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    if (!isConfigured) {
      showToast({
        title: 'Supabase not configured yet',
        description: 'Add your Supabase credentials to .env.local to sign in.',
        tone: 'info',
      });
      return;
    }

    try {
      setSubmitting(true);
      const data = await signIn({ email, password });
      const profile = data?.profile ?? null;

      // Fail closed if profile is missing — never fall back to user_metadata.role
      if (!profile || !profile.role) {
        await signOut();
        setAuthError(
          'Your account profile could not be loaded from the database. Please try again or contact support.'
        );
        return;
      }

      if (!profile.is_active) {
        await signOut();
        setAuthError('Your account has been deactivated. Please contact an administrator.');
        return;
      }

      const defaultPath = getRedirectPath(profile.role);
      if (!defaultPath) {
        await signOut();
        setAuthError('Your account role is not recognized. Please contact support.');
        return;
      }

      const targetPath = isPathAllowedForRole(intendedPath, profile.role)
        ? intendedPath
        : defaultPath;

      showToast({
        title: 'Signed in',
        description: `Welcome back${profile.full_name ? `, ${profile.full_name}` : ''}.`,
        tone: 'success',
      });
      navigate(targetPath, { replace: true });
    } catch (err) {
      setAuthError(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!isConfigured) {
      showToast({
        title: 'Password reset',
        description: 'Add your Supabase credentials in .env.local to enable email reset links.',
        tone: 'info',
      });
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      setErrors((prev) => ({ ...prev, email: emailError }));
      return;
    }

    try {
      await resetPassword(email);
      showToast({
        title: 'Reset email sent',
        description: `Check ${email.trim()} for a password reset link.`,
        tone: 'success',
      });
    } catch (err) {
      setAuthError(err?.message || 'Could not send reset email.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-[#252B29]/10 bg-ivory/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />
          <Link to="/signup" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            New here? <span className="font-semibold text-brand-600">Create account</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-14">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-elevated lg:grid-cols-12">
          {/* Editorial SaaS Brand Panel */}
          <div className="hidden flex-col justify-between bg-brand-600 p-10 text-white lg:col-span-5 lg:flex">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-limeaccent-300">
                <span className="h-1.5 w-1.5 rounded-full bg-limeaccent-300" />
                Find Anything. Right Around You.
              </span>
              <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight tracking-tight">
                Find real stock in shops around you.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Scan a product photo, explore verified retailers and wholesalers on the live map,
                and unlock seller contact only after availability is confirmed.
              </p>
            </div>
            <div className="space-y-3 border-t border-white/15 pt-6 text-xs font-medium text-white/85">
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-limeaccent-300/20 text-limeaccent-300">
                  ✓
                </span>
                Privacy-first contact protection
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-limeaccent-300/20 text-limeaccent-300">
                  ✓
                </span>
                Real OpenStreetMap pins &amp; GPS distance
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-limeaccent-300/20 text-limeaccent-300">
                  ✓
                </span>
                Instant YES / NO stock confirmations
              </div>
            </div>
          </div>

          {/* Login Form Side */}
          <div className="p-6 sm:p-10 lg:col-span-7">
            <div className="mx-auto w-full max-w-md">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Welcome back
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Sign in to access your LocalLens portal
                </p>
              </div>

            {/* Role Selector */}
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              {[
                { id: 'customer', label: 'Customer', icon: User },
                { id: 'seller', label: 'Seller', icon: Store },
              ].map((option) => {
                const Icon = option.icon;
                const active = role === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setRole(option.id)}
                    className={cn(
                      'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all',
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    )}
                  >
                    <Icon className={cn('h-4 w-4', active ? 'text-brand-600' : 'text-slate-400')} />
                    {option.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="label-text">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder={role === 'seller' ? 'store@yourshop.com' : 'you@example.com'}
                  className={cn(
                    'input-field',
                    errors.email && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                  )}
                />
                {errors.email && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="login-password" className="text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-medium text-brand-600 hover:text-brand-700"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    placeholder="Enter your password"
                    className={cn(
                      'input-field pr-10',
                      errors.password && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                    )}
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
                {errors.password && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.password}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Keep me signed in on this device
              </label>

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
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in as {role === 'seller' ? 'Seller' : 'Customer'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {!isConfigured && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-200/70 bg-brand-50/70 p-3 text-xs text-brand-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <span>
                  <strong>Supabase ready:</strong> Add <code>VITE_SUPABASE_URL</code> and{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to activate live
                  login. Preview links remain available below.
                </span>
              </div>
            )}

            <p className="mt-6 text-center text-sm text-slate-500">
              Don’t have an account?{' '}
              <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
                Sign up for LocalLens
              </Link>
            </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
