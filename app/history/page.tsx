import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { SubPageShell } from '@/components/SubPageShell';
import { HistoryTable } from '@/components/reports/HistoryTable';
import { createClient } from '@/lib/supabase/server';
import { supabaseConfigured } from '@/lib/supabase/config';
import type { ReportRow } from '@/lib/reports';

export const metadata: Metadata = { title: 'Report History' };
// Always load fresh from the database: this page is different for every user.
export const dynamic = 'force-dynamic';

/** /history — the logged-in user's saved reports, newest first. */
export default async function HistoryPage() {
  if (!supabaseConfigured) redirect('/');

  const supabase = await createClient();
  // Double-check the login on the server (middleware already does this, but pages should never rely on it alone).
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims) redirect('/login?next=/history');

  // Row-Level Security already limits this to the user's own rows; the .eq() just makes that explicit.
  const { data, error } = await supabase
    .from('reports')
    .select('id, file_name, original_file_name, storage_path, size_bytes, rows_scanned, rows_flagged, created_at')
    .eq('user_id', claims.sub)
    .order('created_at', { ascending: false });

  const reports = (data ?? []) as ReportRow[];
  const email = typeof claims.email === 'string' ? claims.email : '';

  return (
    <SubPageShell eyebrow="Your account" title="Report History" subtitle={email ? `Signed in as ${email}` : undefined}>
      {error ? (
        <div role="alert" className="rounded-xl border border-bolt/50 bg-bolt/10 px-5 py-4 text-sm text-paper">
          We couldn&apos;t load your reports right now. Refresh the page to try again.
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-haze">
          No saved reports yet. Scan a spreadsheet on the <Link href="/">home page</Link>, then press{' '}
          <span className="text-paper">Save to Report History</span>.
        </div>
      ) : (
        <HistoryTable reports={reports} />
      )}

      <form action="/auth/signout" method="post" className="mt-10">
        <button type="submit" className="rounded-full border border-white/10 px-4 py-2 text-sm text-haze hover:border-white/20 hover:text-paper">
          Log out
        </button>
      </form>
    </SubPageShell>
  );
}
