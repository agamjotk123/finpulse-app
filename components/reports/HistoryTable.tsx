'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { deleteReport, formatBytes, getDownloadUrl, type ReportRow } from '@/lib/reports';
import { track } from '@/lib/analytics';

/**
 * The list on the Report History page: file name, date cleaned, re-download and delete.
 * Rows arrive from the server already filtered to the logged-in user (Row-Level Security).
 * Shows as a table on larger screens and as cards on phones.
 */
export function HistoryTable({ reports }: { reports: ReportRow[] }) {
  const router = useRouter();
  const supabase = getSupabaseBrowser();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Dates are shown in the visitor's own time zone, which is only known in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  async function download(r: ReportRow) {
    if (!supabase) return;
    setError(null);
    setBusyId(r.id);
    try {
      const url = await getDownloadUrl(supabase, r);
      window.location.assign(url); // starts the download; the page stays where it is
      track('report_downloaded');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(r: ReportRow) {
    if (!supabase) return;
    setError(null);
    setBusyId(r.id);
    try {
      await deleteReport(supabase, r);
      track('report_deleted');
      setConfirmId(null);
      router.refresh(); // reload the list from the server
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  }

  const when = (iso: string) =>
    mounted
      ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
      : new Date(iso).toISOString().slice(0, 10);

  const actions = (r: ReportRow) =>
    confirmId === r.id ? (
      <span className="inline-flex items-center gap-2">
        <span className="text-haze">Delete?</span>
        <button type="button" disabled={busyId === r.id} onClick={() => remove(r)} className="rounded-full bg-bolt px-3 py-1.5 text-white hover:opacity-90 disabled:opacity-60">
          {busyId === r.id ? 'Deleting…' : 'Yes'}
        </button>
        <button type="button" onClick={() => setConfirmId(null)} className="rounded-full px-3 py-1.5 text-haze hover:text-paper">
          No
        </button>
      </span>
    ) : (
      <span className="inline-flex items-center gap-2">
        <button
          type="button"
          disabled={busyId === r.id}
          onClick={() => download(r)}
          className="rounded-full bg-pulse px-4 py-1.5 font-medium text-white shadow-glow hover:opacity-90 disabled:opacity-60"
        >
          {busyId === r.id ? 'Preparing…' : 'Download'}
        </button>
        <button type="button" onClick={() => setConfirmId(r.id)} className="rounded-full px-3 py-1.5 text-haze hover:text-bolt">
          Delete
        </button>
      </span>
    );

  return (
    <div>
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-bolt/50 bg-bolt/10 px-4 py-3 text-sm text-paper">
          {error}
        </div>
      )}

      {/* Tablet & desktop: table */}
      <div className="hidden overflow-hidden rounded-2xl border border-white/[0.07] md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-haze">
            <tr>
              <th className="px-4 py-3 font-medium">File name</th>
              <th className="px-4 py-3 font-medium">Date cleaned</th>
              <th className="px-4 py-3 text-right font-medium">Rows (unusual)</th>
              <th className="px-4 py-3 text-right font-medium">Size</th>
              <th className="px-4 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {reports.map((r) => (
              <tr key={r.id} className="align-middle">
                <td className="max-w-[16rem] px-4 py-3">
                  <div className="truncate font-medium text-paper" title={r.file_name}>{r.file_name}</div>
                  {r.original_file_name && <div className="truncate text-xs text-haze" title={r.original_file_name}>from {r.original_file_name}</div>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-haze">{when(r.created_at)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-haze">
                  {r.rows_scanned.toLocaleString()} <span className={r.rows_flagged ? 'text-bolt' : ''}>({r.rows_flagged.toLocaleString()})</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-haze">{formatBytes(r.size_bytes)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">{actions(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phones: cards */}
      <ul className="space-y-3 md:hidden">
        {reports.map((r) => (
          <li key={r.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 text-sm">
            <div className="break-words font-medium text-paper">{r.file_name}</div>
            <div className="mt-1 text-haze">
              {when(r.created_at)} · {r.rows_scanned.toLocaleString()} rows, {r.rows_flagged.toLocaleString()} unusual · {formatBytes(r.size_bytes)}
            </div>
            <div className="mt-3">{actions(r)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
