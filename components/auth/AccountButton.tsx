'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase/client';

/**
 * Header button: "Log in" when signed out, "My reports" + "Log out" when signed in.
 * Hidden entirely until Supabase is set up.
 */
export function AccountButton() {
  const supabase = getSupabaseBrowser();
  // undefined = still checking, null = logged out, string = logged-in email
  const [email, setEmail] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    // Update instantly when the user logs in or out (in this tab or another one).
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user?.email ?? null));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase || email === undefined) return null;

  const pill =
    'rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-paper transition-colors hover:border-pulse/60 hover:bg-pulse/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse';

  if (!email) {
    return (
      <Link href="/login" className={pill}>
        Log in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link href="/history" className={pill} title={`Signed in as ${email}`}>
        My reports
      </Link>
      {/* A real form POST, so logging out works even if JavaScript is slow to load. */}
      <form action="/auth/signout" method="post" className="hidden md:block">
        <button type="submit" className="rounded-full px-3 py-2 text-sm text-haze hover:text-paper">
          Log out
        </button>
      </form>
    </div>
  );
}
