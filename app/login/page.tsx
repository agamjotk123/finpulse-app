'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SubPageShell } from '@/components/SubPageShell';
import { AuthForm } from '@/components/auth/AuthForm';
import { safeNext } from '@/lib/supabase/config';

/** /login — log in, create an account, or reset a password. */
export default function LoginPage() {
  return (
    <SubPageShell eyebrow="Your account" title="Welcome to Benfora" subtitle="Log in to save cleaned reports and download them again any time.">
      {/* useSearchParams needs a Suspense boundary in the App Router. */}
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </SubPageShell>
  );
}

function LoginCard() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'), '/history');
  const linkError = params.get('error');
  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'login';

  return (
    <div className="max-w-md rounded-2xl border border-white/[0.07] bg-white/[0.03] p-6 shadow-card">
      {linkError && (
        <div role="alert" className="mb-5 rounded-lg border border-bolt/50 bg-bolt/10 px-3 py-2 text-sm text-paper">
          That link has expired or was already used. Log in, or request a new link below.
        </div>
      )}
      <AuthForm
        initialMode={initialMode}
        next={next}
        onSuccess={() => {
          router.replace(next);
          router.refresh(); // re-run the server so private pages see the new login
        }}
      />
    </div>
  );
}
