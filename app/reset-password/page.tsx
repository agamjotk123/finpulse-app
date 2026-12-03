'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { SubPageShell } from '@/components/SubPageShell';
import { getSupabaseBrowser } from '@/lib/supabase/client';

/** /reset-password — the "reset password" email link logs the user in and lands here to pick a new one. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    if (password.length < 8) {
      setError('Your password needs at least 8 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace('/history');
    router.refresh();
  }

  return (
    <SubPageShell eyebrow="Your account" title="Choose a new password">
      <form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-6 shadow-card">
        <label className="block text-sm text-haze">
          New password
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-ink/60 px-4 py-3 text-paper placeholder:text-haze/60 focus:border-pulse focus:outline-none focus:ring-2 focus:ring-pulse/40"
          />
        </label>
        {error && (
          <div role="alert" className="rounded-lg border border-bolt/50 bg-bolt/10 px-3 py-2 text-sm text-paper">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-pulse px-4 py-3 font-medium text-white shadow-glow hover:opacity-90 disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </SubPageShell>
  );
}
