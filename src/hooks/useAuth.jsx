import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { authService } from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  saveOfflineProfile,
  loadOfflineProfile,
  clearOfflineProfile,
} from '../utils/offlineCache';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const isMountedRef = useRef(true);
  const fetchSeqRef = useRef(0);

  const loadProfileForUser = useCallback(async (userId) => {
    const seq = ++fetchSeqRef.current;

    if (!userId || !isSupabaseConfigured) {
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setProfile(null);
        setProfileError('');
        setProfileLoading(false);
      }
      return null;
    }

    if (isMountedRef.current) {
      setProfileLoading(true);
      setProfileError('');
    }

    try {
      const nextProfile = await authService.fetchProfile(userId);
      if (nextProfile) {
        saveOfflineProfile(userId, nextProfile);
      }
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setProfile(nextProfile ?? null);
        setProfileError(
          nextProfile ? '' : 'Your user profile record could not be found in the database.'
        );
      }
      return nextProfile ?? null;
    } catch (err) {
      // Offline fallback: reuse the last verified profile after one successful login
      const cachedProfile = loadOfflineProfile(userId);
      if (cachedProfile) {
        if (isMountedRef.current && seq === fetchSeqRef.current) {
          setProfile(cachedProfile);
          setProfileError('');
        }
        return cachedProfile;
      }
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setProfile(null);
        setProfileError(err?.message || 'Unable to load your account profile.');
      }
      return null;
    } finally {
      if (isMountedRef.current && seq === fetchSeqRef.current) {
        setProfileLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        isMountedRef.current = false;
      };
    }

    let lastLoadedUserId = null;

    authService
      .getCurrentSession()
      .then(async (initialSession) => {
        if (!isMountedRef.current) return;
        const initialUser = initialSession?.user ?? null;
        setSession(initialSession);
        setUser(initialUser);
        if (initialUser?.id) {
          lastLoadedUserId = initialUser.id;
          await loadProfileForUser(initialUser.id);
        } else {
          setProfile(null);
          setProfileError('');
        }
      })
      .catch((err) => {
        if (!isMountedRef.current) return;
        setSession(null);
        setUser(null);
        setProfile(null);
        setProfileError(err?.message || 'Unable to restore session.');
      })
      .finally(() => {
        if (isMountedRef.current) setLoading(false);
      });

    const subscription = authService.onAuthStateChange((event, nextSession) => {
      if (!isMountedRef.current) return;
      const nextUser = nextSession?.user ?? null;
      setSession(nextSession);
      setUser(nextUser);

      if (!nextUser?.id) {
        lastLoadedUserId = null;
        fetchSeqRef.current += 1;
        setProfile(null);
        setProfileError('');
        setProfileLoading(false);
        setLoading(false);
        return;
      }

      // Refresh profile on sign-in, user updates, token refresh for a new user, etc.
      const shouldRefreshProfile =
        event === 'SIGNED_IN' ||
        event === 'USER_UPDATED' ||
        event === 'TOKEN_REFRESHED' ||
        nextUser.id !== lastLoadedUserId;

      if (shouldRefreshProfile) {
        lastLoadedUserId = nextUser.id;
        // Defer async query outside the auth callback to avoid deadlocks in supabase-js
        window.setTimeout(() => {
          if (isMountedRef.current) {
            loadProfileForUser(nextUser.id).finally(() => {
              if (isMountedRef.current) setLoading(false);
            });
          }
        }, 0);
      } else {
        setLoading(false);
      }
    });

    return () => {
      isMountedRef.current = false;
      fetchSeqRef.current += 1;
      subscription?.unsubscribe?.();
    };
  }, [loadProfileForUser]);

  const signIn = useCallback(
    async ({ email, password }) => {
      const data = await authService.signIn({ email, password });
      const nextUser = data.user ?? null;
      setSession(data.session ?? null);
      setUser(nextUser);
      const nextProfile = nextUser?.id ? await loadProfileForUser(nextUser.id) : null;
      return { ...data, profile: nextProfile };
    },
    [loadProfileForUser]
  );

  const signUp = useCallback(
    async ({ email, password, metadata }) => {
      const data = await authService.signUp({ email, password, metadata });
      let nextProfile = null;
      if (data.session && data.user?.id) {
        setSession(data.session);
        setUser(data.user);
        nextProfile = await loadProfileForUser(data.user.id);
      }
      return { ...data, profile: nextProfile };
    },
    [loadProfileForUser]
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    clearOfflineProfile();
    fetchSeqRef.current += 1;
    setSession(null);
    setUser(null);
    setProfile(null);
    setProfileError('');
    setProfileLoading(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return null;
    return loadProfileForUser(user.id);
  }, [user?.id, loadProfileForUser]);

  const resetPassword = useCallback(async (email) => {
    return authService.resetPassword(email);
  }, []);

  // Strictly derived from public.profiles — NEVER from user_metadata.
  const role = profile?.role ?? null;
  const isActive = profile ? Boolean(profile.is_active) : false;

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      profileError,
      profileLoading,
      role,
      isActive,
      loading,
      isAuthenticated: Boolean(session && user),
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      resetPassword,
    }),
    [
      session,
      user,
      profile,
      profileError,
      profileLoading,
      role,
      isActive,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      resetPassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
