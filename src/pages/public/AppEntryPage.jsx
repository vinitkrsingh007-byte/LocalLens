import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import AppLogo, { AppLogoMark } from '../../components/app/AppLogo';
import { useAuth } from '../../hooks/useAuth';
import { validateEmail, validatePassword } from '../../utils/validators';

function getAppHomeForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'seller') return '/seller/enquiries';
  if (role === 'customer') return '/customer/home';
  return null;
}

/**
 * Light-theme mobile App Entry / Sign-in (`/app`).
 * Forest green #123D32, lime #B7E36B, white surfaces, charcoal #252B29.
 */
export default function AppEntryPage() {
  const navigate = useNavigate();
  const { isAuthenticated, role, isActive, loading, profileLoading, signIn, signOut } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (loading || profileLoading) return;
    if (isAuthenticated && isActive && role) {
      const target = getAppHomeForRole(role);
      if (target) {
        navigate(target, { replace: true });
      }
    }
  }, [loading, profileLoading, isAuthenticated, isActive, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const emailErr = validateEmail(email);
    const passErr = validatePassword(password, { minLength: 6 });
    if (emailErr || passErr) {
      setErrorMsg(emailErr || passErr);
      return;
    }

    try {
      setSubmitting(true);
      const data = await signIn({ email, password });
      const profile = data?.profile ?? null;

      if (!profile || !profile.role) {
        await signOut();
        setErrorMsg('Your account profile could not be loaded. Please try again.');
        return;
      }
      if (!profile.is_active) {
        await signOut();
        setErrorMsg('Your account has been deactivated.');
        return;
      }

      const target = getAppHomeForRole(profile.role);
      if (!target) {
        await signOut();
        setErrorMsg('Unrecognized account role.');
        return;
      }
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid login credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || (isAuthenticated && profileLoading)) {
    return (
      <div className="theme-app flex min-h-dvh flex-col items-center justify-center bg-brand-600 px-6 text-center text-white">
        <div className="grid size-24 place-items-center rounded-3xl bg-white shadow-lg">
          <AppLogoMark size={64} variant="light" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">
          Local<span className="text-limeaccent-300">Lens</span>
        </h1>
        <p className="mt-1 text-sm text-white/80">Opening your local shops...</p>
      </div>
    );
  }

  return (
    <div className="theme-app min-h-dvh w-full overflow-x-clip bg-ivory text-charcoal">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white">
        {/* Forest-green Brand Header */}
        <div className="bg-brand-600 px-6 pb-10 pt-[calc(2rem+env(safe-area-inset-top))] text-center text-white">
          <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-white shadow-md">
            <AppLogoMark size={44} variant="light" />
          </div>
          <div className="mt-3 flex justify-center">
            <AppLogo variant="green" showMark={false} wordmarkClassName="text-2xl" />
          </div>
          <p className="mt-1 text-sm text-white/80">
            Snap products · Find nearby shops · YES / NO replies
          </p>
        </div>

        {/* White Sign-in Card */}
        <div className="flex flex-1 flex-col px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          <form
            onSubmit={handleSubmit}
            className="-mt-6 space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-card"
            noValidate
          >
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Sign in</h2>
              <p className="text-xs text-muted">Enter your email and password to continue</p>
            </div>

            <div>
              <label htmlFor="app-email" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Email
              </label>
              <input
                id="app-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="app-password" className="mb-1.5 block text-xs font-semibold text-charcoal">
                Password
              </label>
              <div className="relative">
                <input
                  id="app-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-12 w-full rounded-xl border border-gray-200 bg-ivory px-3.5 pr-12 text-base text-charcoal outline-none placeholder:text-muted focus:border-brand-600 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted active:bg-gray-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800">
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
                  Signing in...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            New to LocalLens?{' '}
            <Link to="/signup" className="font-semibold text-brand-600 underline-offset-2 hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
