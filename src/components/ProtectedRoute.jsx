import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, UserX, RefreshCw, LogOut, AlertCircle } from 'lucide-react';
import LoadingState from './LoadingState';
import { useAuth } from '../hooks/useAuth';

function getHomePathForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'seller') return '/seller/dashboard';
  if (role === 'customer') return '/customer/dashboard';
  return '/';
}

/**
 * Role-based route guard backed strictly by `public.profiles.role` and `is_active`.
 * Never reads editable `user_metadata.role`.
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    loading,
    profile,
    profileLoading,
    profileError,
    role,
    isActive,
    refreshProfile,
    signOut,
  } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  // Wait while session or database profile is still loading
  if (loading || (isAuthenticated && profileLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] px-4">
        <LoadingState
          title="Verifying your account..."
          description="Checking your session and permissions."
          className="w-full max-w-md"
        />
      </div>
    );
  }

  // Unauthenticated users go to login, preserving intended path
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Missing or failed profile lookup — fail closed (do NOT fall back to user_metadata)
  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Profile unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">
            {profileError || 'We could not verify your account role from the database.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={refreshProfile} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
            <button type="button" onClick={handleSignOut} className="btn-secondary">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Deactivated account — block dashboard access
  if (!isActive) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <UserX className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Account deactivated</h1>
          <p className="mt-2 text-sm text-slate-500">
            This account is currently inactive. Contact a LocalLens administrator if you believe
            this is a mistake.
          </p>
          <button type="button" onClick={handleSignOut} className="btn-secondary mt-6">
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // Authenticated & active, but wrong role for this route
  if (allowedRoles.length > 0 && (!role || !allowedRoles.includes(role))) {
    const homePath = getHomePathForRole(role);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Access restricted</h1>
          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to open this page with your current account role.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(homePath, { replace: true })}
              className="btn-primary"
            >
              Go to my dashboard
            </button>
            <button type="button" onClick={handleSignOut} className="btn-secondary">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
