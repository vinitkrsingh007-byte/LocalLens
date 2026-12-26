import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Store, Eye, EyeOff, ArrowRight, Info, AlertCircle } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { validateEmail, validatePassword } from '../../utils/validators';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/formatters';

export default function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password, { minLength: 6 }),
    };

    if (nextErrors.email || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    showToast({
      title: 'UI Preview Mode',
      description: `Authentication connects in Phase 2 (Supabase). Opening ${role} dashboard preview.`,
      tone: 'info',
    });
    navigate(role === 'seller' ? '/seller/dashboard' : '/customer/dashboard');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FB]">
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />
          <Link to="/signup" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            New here? <span className="font-semibold text-brand-600">Create account</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          <div className="card p-7 sm:p-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Sign in to access your LocalLens dashboard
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
                    onClick={() =>
                      showToast({
                        title: 'Password reset',
                        description: 'Email reset links will be enabled in Phase 2 with Supabase Auth.',
                        tone: 'info',
                      })
                    }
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

              <button type="submit" className="btn-primary w-full py-2.5">
                Sign in as {role === 'seller' ? 'Seller' : 'Customer'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-200/70 bg-brand-50/70 p-3 text-xs text-brand-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <span>
                <strong>Phase 1 notice:</strong> No real authentication backend is connected yet.
                Submit a valid form or use the quick preview links below.
              </span>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Preview Access
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Link
                  to="/customer/dashboard"
                  className="rounded-lg bg-slate-100 py-2 text-center text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                >
                  Customer
                </Link>
                <Link
                  to="/seller/dashboard"
                  className="rounded-lg bg-slate-100 py-2 text-center text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                >
                  Seller
                </Link>
                <Link
                  to="/admin/dashboard"
                  className="rounded-lg bg-slate-100 py-2 text-center text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                >
                  Admin
                </Link>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don’t have an account?{' '}
            <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign up for LocalLens
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
