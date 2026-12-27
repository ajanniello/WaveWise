'use client';

import { useCallback, useEffect, useState } from 'react';
import { getBackend } from './backend';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

// Turns whatever the SDK returns as an error into a message you can show in the UI.
function toMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return fallback;
}

/**
 * Sign-in state for the whole app.
 *
 * const { user, loading, signIn, signUp, signOut } = useAuth();
 *
 * - user:    the signed-in user, or null
 * - loading: true while checking for an existing session on page load
 * - signIn / signUp: return null on success, or an error message string to display
 * - signOut: signs out and clears user
 */
// Looks up the current session; returns the signed-in user or null.
async function loadSessionUser(): Promise<AuthUser | null> {
  try {
    const { data } = await getBackend().auth.getSession();
    return (data as { user?: AuthUser } | null)?.user ?? null;
  } catch (err) {
    console.error('[auth] could not load session:', err);
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setUser(await loadSessionUser());
  }, []);

  // Check for an existing session on page load.
  useEffect(() => {
    let cancelled = false;
    loadSessionUser().then((sessionUser) => {
      if (cancelled) return;
      setUser(sessionUser);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        const { error } = await getBackend().auth.signIn.email({ email, password });
        if (error) return toMessage(error, 'Sign-in failed. Check your email and password.');
        await refresh();
        return null;
      } catch (err) {
        return toMessage(err, 'Sign-in failed. Please try again.');
      }
    },
    [refresh]
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        const { error } = await getBackend().auth.signUp.email({
          email,
          password,
          name: email.split('@')[0], // the auth service requires a display name
        });
        if (error) return toMessage(error, 'Sign-up failed. Please try again.');
        await refresh();
        return null;
      } catch (err) {
        return toMessage(err, 'Sign-up failed. Please try again.');
      }
    },
    [refresh]
  );

  const signOut = useCallback(async () => {
    try {
      await getBackend().auth.signOut();
    } catch (err) {
      console.error('[auth] sign-out failed:', err);
    } finally {
      setUser(null);
    }
  }, []);

  return { user, loading, signIn, signUp, signOut };
}
