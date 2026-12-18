
import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type UserRole = 'customer' | 'artist' | 'admin';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const requestId = useRef(0);

  async function fetchRole(userId: string): Promise<UserRole> {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new Error('Could not verify your account permissions.');
    }

    if (
      data.role !== 'admin' &&
      data.role !== 'artist' &&
      data.role !== 'customer'
    ) {
      throw new Error('Your account does not have a valid role.');
    }

    return data.role as UserRole;
  }

  useEffect(() => {
    let mounted = true;
    let authEventOccurred = false;

    async function loadRole(userId: string, currentRequest: number) {
      try {
        const userRole = await fetchRole(userId);

        if (mounted && currentRequest === requestId.current) {
          setRole(userRole);
        }
      } catch (error) {
        console.error('Could not load account role:', error);

        if (mounted && currentRequest === requestId.current) {
          setRole(null);
        }
      } finally {
        if (mounted && currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      authEventOccurred = true;
      const currentRequest = ++requestId.current;

      setUser(session?.user ?? null);

      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setRole(null);
        setLoading(false);
        return;
      }

      if (!session) {
        setRole(null);
        setLoading(false);
        setRecoveryMode(false);
        return;
      }

      setRole(null);
      setLoading(true);

      queueMicrotask(() => {
        if (mounted && currentRequest === requestId.current) {
          void loadRole(session.user.id, currentRequest);
        }
      });
    });

    async function initializeAuth() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted || authEventOccurred) return;

      if (error || !data.session) {
        setUser(null);
        setRole(null);
        setLoading(false);
        return;
      }

      const currentRequest = ++requestId.current;

      setUser(data.session.user);
      setLoading(true);

      await loadRole(data.session.user.id, currentRequest);
    }

    void initializeAuth();

    const hashParams = new URLSearchParams(
      window.location.hash.substring(1)
    );

    if (hashParams.get('type') === 'recovery') {
      void supabase.auth.getSession().then(({ data, error }) => {
        if (mounted && !error && data.session) {
          setUser(data.session.user);
          setRecoveryMode(true);
          setLoading(false);
        }
      });
    }

    return () => {
      mounted = false;
      requestId.current++;
      subscription.unsubscribe();
    };
  }, []);

  async function handleAuthenticated(userId: string): Promise<UserRole> {
    const userRole = await fetchRole(userId);

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      throw new Error('Could not verify your signed-in account.');
    }

    setUser(data.user);
    setRole(userRole);
    setLoading(false);

    return userRole;
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    setUser(null);
    setRole(null);
    setRecoveryMode(false);
    setLoading(false);
  }

  return {
    user,
    role,
    loading,
    recoveryMode,
    setRecoveryMode,
    handleAuthenticated,
    signOut,
  };
}
