import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, Eye, EyeOff, Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { validateEmail, validatePassword } from '../../utils/validators';

function getAppHomeForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'seller') return '/seller/enquiries';
  if (role === 'customer') return '/customer/scan';
  return null;
}

/**
 * Dedicated PWA App Entry Route (`/app`).
 * Completely separate from the Cream & Deep Green Website (`/`).
 * Installed Android PWA launches straight here with a dark/violet splash.
 */
export default function AppEntryPage() {
  const navigate = useNavigate();
  const { isAuthenticated, role, isActive, loading, profileLoading, signIn, signOut } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Redirect signed-in users straight to their Dark/Violet App home screen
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
      <div className="theme-app flex min-h-screen flex-col items-center justify-center bg-[#0B0B10] px-6 text-center text-white">
        <div className="animate-ll-violet-pulse flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-500 shadow-[0_0_40px_rgba(139,92,246,0.5)]">
          <Camera className="h-10 w-10 text-white" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight">LocalLens</h1>
        <p className="mt-1.5 text-xs text-slate-400">Launching camera-first app...</p>
      </div>
    );
  }

  return (
    <div className="theme-app flex min-h-screen flex-col justify-between bg-[#0B0B10] px-5 py-10 text-white">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        {/* App Brand Mark */}
        <div className="text-center">
          <div className="animate-ll-violet-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-500 shadow-[0_0_32px_rgba(139,92,246,0.55)]">
            <Camera className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
            LocalLens <span className="text-violet-400">App</span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            Scan products · Find local shops · YES / NO replies
          </p>
        </div>

        {/* Native Dark App Sign-In Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-3xl border border-white/10 bg-[#15151E] p-6 shadow-2xl"
          noValidate
        >
          <div>
            <label htmlFor="app-email" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Email
            </label>
            <input
              id="app-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-white/10 bg-[#0B0B10] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </div>

          <div>
            <label htmlFor="app-password" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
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
                className="w-full rounded-2xl border border-white/10 bg-[#0B0B10] px-4 py-3 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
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
                Signing in...
              </>
            ) : (
              <>
                Open App
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          New to LocalLens?{' '}
          <Link to="/signup" className="font-bold text-violet-300 hover:underline">
            Create account
          </Link>
        </p>
      </div>

      <p className="mt-6 text-center text-[11px] text-slate-500">
        <Link to="/" className="hover:text-slate-300">
          Visit Website →
        </Link>
      </p>
    </div>
  );
}
