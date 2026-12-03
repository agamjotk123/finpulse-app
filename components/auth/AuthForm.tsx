'use client';

import { useState, type FormEvent } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { track } from '@/lib/analytics';

export type AuthMode = 'login' | 'signup' | 'forgot';

interface Props {
  initialMode?: AuthMode;
  /** Page to land on after clicking the email confirmation link (e.g. "/history"). */
  next?: string;
  /** Called after a successful log in (or sign-up when email confirmation is turned off). */
  onSuccess?: () => void;
}

const MIN_PASSWORD = 8;

/**
 * One form for "Log in", "Create account" and "Forgot password".
 * Used on the /login page and inside the pop-up on the home page (so a finished scan isn't lost).
 */
export function AuthForm({ initialMode = 'login', next = '/history', onSuccess }: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const supabase = getSupabaseBrowser();

  if (!supabase) {
    return (
      <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-haze">
        Accounts aren&apos;t switched on yet. Add the Supabase keys to Vercel to enable them.
      </p>
    );
  }

  function switchTo(m: AuthMode) {
    setMode(m);
    setError(null);
    setNotice(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setNotice(null);

    if (mode !== 'forgot' && password.length < MIN_PASSWORD) {
      setError(`Your password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }

    setBusy(true);
    // Email links come back to /auth/confirm on this same site, which finishes the login.
    const confirmUrl = (to: string) => `${window.location.origin}/auth/confirm?next=${encodeURIComponent(to)}`;

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        track('logged_in');
        onSuccess?.();
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: confirmUrl(next) },
        });
        if (error) throw error;
        // Supabase returns a user with no identities when the email is already registered.
        if (data.user && data.user.identities?.length === 0) {
          setError('An account with this email already exists. Try logging in instead.');
          return;
        }
        track('signed_up');
        if (data.session) {
          onSuccess?.(); // "Confirm email" is off in Supabase → logged in straight away.
        } else {
          setNotice(`Almost done! We sent a confirmation link to ${email.trim()}. Open it to activate your account.`);
          setPassword('');
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: confirmUrl('/reset-password'),
        });
        if (error) throw error;
        setNotice('If that email has an account, a password reset link is on its way.');
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create your account' : 'Reset your password';
  const button = mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link';

  const input =
    'mt-1.5 w-full rounded-xl border border-white/10 bg-ink/60 px-4 py-3 text-paper placeholder:text-haze/60 focus:border-pulse focus:outline-none focus:ring-2 focus:ring-pulse/40';

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <h2 className="!mt-0 text-2xl font-semibold tracking-tight text-paper">{title}</h2>

      <label className="block text-sm text-haze">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
          placeholder="you@company.com"
        />
      </label>

      {mode !== 'forgot' && (
        <label className="block text-sm text-haze">
          Password
          <input
            type="password"
            required
            minLength={MIN_PASSWORD}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            placeholder={mode === 'signup' ? `At least ${MIN_PASSWORD} characters` : ''}
          />
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-bolt/50 bg-bolt/10 px-3 py-2 text-sm text-paper">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-mint/40 bg-mint/10 px-3 py-2 text-sm text-paper">
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-pulse px-4 py-3 font-medium text-white shadow-glow transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
      >
        {busy ? 'Please wait…' : button}
      </button>

      <div className="flex flex-wrap justify-between gap-2 text-sm text-haze">
        {mode === 'login' && (
          <>
            <button type="button" onClick={() => switchTo('signup')} className="text-[#8FA3FF] hover:underline">
              New here? Create an account
            </button>
            <button type="button" onClick={() => switchTo('forgot')} className="hover:text-paper hover:underline">
              Forgot password?
            </button>
          </>
        )}
        {mode !== 'login' && (
          <button type="button" onClick={() => switchTo('login')} className="text-[#8FA3FF] hover:underline">
            Already have an account? Log in
          </button>
        )}
      </div>
    </form>
  );
}

/** Turns Supabase's technical messages into plain English. */
function friendlyAuthError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err ?? '');
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'That email and password don’t match. Check them and try again.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first: open the link we sent you.';
  if (m.includes('already registered')) return 'An account with this email already exists. Try logging in instead.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (m.includes('password')) return message; // e.g. Supabase's own password-strength rules
  if (m.includes('email')) return 'Please enter a valid email address.';
  if (m.includes('fetch') || m.includes('network')) return 'Can’t reach the server. Check your connection and try again.';
  return message || 'Something went wrong. Please try again.';
}
