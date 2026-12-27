'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { AuthUser } from '@/lib/useAuth';

interface AuthFormProps {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

type Mode = 'signin' | 'signup';

// Shared look for the small header buttons, matching the "Live data" pill.
const pill =
  'px-3 py-1.5 border-2 border-cream rounded-full text-xs font-bold tracking-[0.08em] uppercase ' +
  'hover:bg-cream hover:text-ink transition-colors motion-reduce:transition-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral';

const input =
  'w-full bg-ink border-2 border-line rounded-lg px-3 py-2 text-sm text-cream placeholder-muted ' +
  'focus:outline-none focus:border-coral';

export default function AuthForm({ user, loading, signIn, signUp, signOut }: AuthFormProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const panelId = useId();
  const headingId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // When the panel opens, move focus to the email field.
  useEffect(() => {
    if (open) emailRef.current?.focus();
  }, [open]);

  // Close on Escape or on a click outside the panel.
  useEffect(() => {
    if (!open) return;

    function close() {
      setOpen(false);
      triggerRef.current?.focus();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    function onPointer(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }

    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open]);

  function switchMode() {
    setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    const action = mode === 'signin' ? signIn : signUp;
    const message = await action(email.trim(), password);

    setSubmitting(false);
    if (message) {
      setError(message);
      return;
    }

    // Success: don't keep the password around in state.
    setPassword('');
    if (mode === 'signin') {
      setOpen(false);
    } else {
      // If the backend requires email verification, the user won't be signed in yet.
      setNotice("Account created! If you aren't signed in automatically, check your email for a verification link.");
    }
  }

  // Avoid flashing the "Sign in" button while we check for an existing session.
  if (loading) {
    return <span className="w-20 h-8" aria-hidden="true" />;
  }

  // Reset the panel so it starts closed and clean after signing out.
  function handleSignOut() {
    setOpen(false);
    setError(null);
    setNotice(null);
    signOut();
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <span className="hidden sm:block text-xs text-muted max-w-[180px] truncate" title={user.email}>
          {user.email}
        </span>
        <button type="button" onClick={handleSignOut} className={pill}>
          Sign out
        </button>
      </div>
    );
  }

  const isSignIn = mode === 'signin';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className={pill}
      >
        Sign in
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-labelledby={headingId}
          className="absolute right-0 top-full mt-3 w-72 z-[2000] bg-panel border-2 border-cream rounded-xl p-4 shadow-[4px_4px_0_var(--color-coral)]"
        >
          <h2 id={headingId} className="font-display text-lg uppercase tracking-wide mb-3">
            {isSignIn ? 'Sign in' : 'Create account'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor={`${panelId}-email`} className="block text-xs font-bold uppercase tracking-[0.08em] text-muted mb-1">
                Email
              </label>
              <input
                ref={emailRef}
                id={`${panelId}-email`}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
              />
            </div>

            <div>
              <label htmlFor={`${panelId}-password`} className="block text-xs font-bold uppercase tracking-[0.08em] text-muted mb-1">
                Password
              </label>
              <input
                id={`${panelId}-password`}
                type="password"
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                required
                minLength={isSignIn ? undefined : 8}
                aria-describedby={isSignIn ? undefined : `${panelId}-pw-hint`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
              {!isSignIn && (
                <p id={`${panelId}-pw-hint`} className="text-xs text-muted mt-1">
                  At least 8 characters.
                </p>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="text-sm text-safe">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-coral text-ink font-bold text-sm uppercase tracking-[0.08em] rounded-lg border-2 border-cream hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              {submitting ? 'One moment…' : isSignIn ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="text-xs text-muted mt-3 text-center">
            {isSignIn ? 'New to WaveWise?' : 'Already have an account?'}{' '}
            <button type="button" onClick={switchMode} className="underline text-cream hover:text-coral">
              {isSignIn ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
