'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuthForm } from '@/components/auth/AuthForm';
import { getSupabaseBrowser } from '@/lib/supabase/client';
import { saveReport } from '@/lib/reports';
import { track } from '@/lib/analytics';
import type { ExcelExport } from '@/hooks/useAnalysisEngine';
import type { AnalysisResult } from '@/lib/engine/types';

interface Props {
  result: AnalysisResult;
  /** Builds the cleaned Excel file (same file as the "Export to Excel" button). */
  buildExcel: () => Promise<ExcelExport>;
  originalFileName?: string;
}

type State = 'idle' | 'saving' | 'saved' | 'error';

/**
 * The "Save to Report History" strip shown above the results.
 * Saving is the ONLY time a file leaves the browser, and only when the user clicks the button.
 * If they're logged out, a pop-up lets them log in or sign up without losing the scan.
 */
export function SaveReportBar({ result, buildExcel, originalFileName }: Props) {
  const supabase = getSupabaseBrowser();
  const [state, setState] = useState<State>('idle');
  const [error, setError] = useState<string | null>(null);
  const [askLogin, setAskLogin] = useState(false);

  // A new scan (or changed sensitivity) is a new report, so the button resets.
  useEffect(() => {
    setState('idle');
    setError(null);
  }, [result.generatedAt]);

  if (!supabase) return null; // accounts not set up yet

  async function save() {
    if (!supabase) return;
    setError(null);
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setAskLogin(true);
      return;
    }
    setState('saving');
    try {
      const { blob, fileName } = await buildExcel();
      await saveReport(supabase, {
        blob,
        fileName,
        originalFileName,
        rowsScanned: result.summary.totalRows,
        rowsFlagged: result.summary.flaggedRows,
      });
      track('report_saved');
      setState('saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the report.');
      setState('error');
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-5 py-4 text-sm">
        <p className="mr-auto text-haze">
          {state === 'saved'
            ? 'Saved! You can download this report again any time.'
            : 'Keep a copy of this cleaned report in your private Report History.'}
        </p>
        {error && (
          <p role="alert" className="w-full text-bolt md:order-last">
            {error}
          </p>
        )}
        {state === 'saved' ? (
          <Link href="/history" className="rounded-full bg-pulse px-4 py-2 font-medium text-white shadow-glow hover:opacity-90">
            View Report History
          </Link>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={state === 'saving'}
            className="rounded-full bg-pulse px-4 py-2 font-medium text-white shadow-glow transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
          >
            {state === 'saving' ? 'Saving…' : 'Save to Report History'}
          </button>
        )}
      </div>

      {askLogin && (
        // Pop-up login, so the finished scan on this page isn't thrown away.
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Log in to save your report"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-5 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setAskLogin(false)}
        >
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-surface p-6 shadow-card">
            <button
              type="button"
              onClick={() => setAskLogin(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full px-2 text-xl leading-none text-haze hover:text-paper"
            >
              ×
            </button>
            <p className="mb-4 text-sm text-haze">Log in or create a free account to save this report.</p>
            <AuthForm
              initialMode="signup"
              next="/history"
              onSuccess={() => {
                setAskLogin(false);
                void save(); // carry on saving straight after logging in
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
