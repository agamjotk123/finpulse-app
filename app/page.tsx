'use client';

/**
 * Home page (benfora.vercel.app).
 * Three states, one at a time:
 *   1. Upload screen  – headline, drop box and sample buttons (before any file is chosen)
 *   2. Progress card  – while the first scan is running
 *   3. Results        – the Save to Report History bar + the Dashboard
 * All analysis happens in the browser via the useAnalysisEngine hook (a Web Worker does the heavy maths).
 */
import Link from 'next/link';
import { BrandMark } from '@/components/brand/BrandMark';
import { Dashboard } from '@/components/dashboard/Dashboard';
import { AnalysisProgress } from '@/components/upload/AnalysisProgress';
import { FileDropzone } from '@/components/upload/FileDropzone';
import { SampleFiles } from '@/components/upload/SampleFiles';
import { AccountButton } from '@/components/auth/AccountButton';
import { SaveReportBar } from '@/components/reports/SaveReportBar';
import { SITE, contactHref } from '@/lib/site';
import { track } from '@/lib/analytics';
import { useAnalysisEngine } from '@/hooks/useAnalysisEngine';
import { DETECTOR_COUNT } from '@/lib/engine/types';

const MAX_MB = 50; // largest spreadsheet we accept, in megabytes

export default function HomePage() {
  // The analysis engine: holds the file, progress, result and the actions (analyse, export, reset).
  const engine = useAnalysisEngine({ maxFileBytes: MAX_MB * 1024 * 1024 });
  // Work out which of the three screens to show.
  const working = engine.status === 'working';
  const firstScan = working && !engine.result;
  const showUpload = !engine.result && !working;
  const contact = contactHref(); // email/LinkedIn link from lib/site.ts (empty = hide the button)

  return (
    <div className="min-h-screen text-paper">
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-8 md:px-8">
        {/* Top bar: logo + name on the left, contact and account buttons on the right */}
        <header className="flex items-center gap-3 rounded-full border border-white/[0.07] bg-white/[0.04] py-2.5 pl-3 pr-3 backdrop-blur-xl">
          <BrandMark size={42} variant="full" />
          <span className="text-lg font-semibold tracking-tight [font-stretch:110%]">{SITE.name}</span>
          {/* Right side of the header: contact link (if set) + Log in / My reports */}
          <div className="ml-auto flex items-center gap-2">
          {contact && (
            <a
              href={contact}
              target={contact.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              onClick={() => track('contact_clicked', { place: 'header' })}
              className="hidden rounded-full sm:inline-block border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-paper transition-colors hover:border-pulse/60 hover:bg-pulse/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse"
            >
              Get in touch
            </a>
          )}
            <AccountButton />
          </div>
        </header>

        {/* Red message box if the file couldn't be read */}
        {engine.error && (
          <div role="alert" className="mt-8 rounded-xl border border-bolt/50 bg-bolt/10 px-5 py-4 text-sm text-paper">
            {engine.error}
          </div>
        )}

        {/* 1. Upload screen */}
        {showUpload && (
          <div className="mx-auto mt-24 max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-pulse/30 bg-pulse/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#8FA3FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-pulse shadow-[0_0_8px_2px_rgba(26,60,255,0.8)]" />
              Private anomaly detection
            </p>
            <h1 className="fp-gradient-text mt-6 text-5xl font-semibold leading-[1.05] tracking-tighter md:text-7xl">
              Find the numbers that don&apos;t belong.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-haze">
              Every row of your ledger is scored by {DETECTOR_COUNT} detection models, and every flag comes with a plain-language reason.
            </p>
            <div className="mt-14 text-left">
              <FileDropzone onFile={(f) => engine.analyzeFile(f, 'upload')} maxMb={MAX_MB} />
            </div>
            <SampleFiles onFile={(f) => engine.analyzeFile(f, 'sample')} />
          </div>
        )}

        {/* 2. Progress card (only for the first scan; later re-runs show "Updating…" on the dashboard) */}
        {firstScan && (
          <div className="mx-auto mt-24 max-w-3xl">
            <AnalysisProgress progress={engine.progress} fileName={engine.file?.name} />
          </div>
        )}

        {/* 3. Results */}
        {engine.result && (
          <div className="mt-12">
            {/* Optional: save the cleaned Excel file to the user's private Report History. */}
            <div className="mb-6">
              <SaveReportBar result={engine.result} buildExcel={() => engine.buildExcel()} originalFileName={engine.file?.name} />
            </div>
            <Dashboard
              result={engine.result}
              config={engine.config}
              updating={working}
              onConfigChange={engine.updateConfig}
              onReset={engine.reset}
              onExportExcel={engine.exportExcel}
            />
          </div>
        )}
        {/* Footer: privacy note, links, credit */}
        <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-6 text-sm text-haze">
          <p className="max-w-xl">Your files are analysed in your browser. Nothing is uploaded unless you choose to save a report to your account. We count anonymous usage, like how many scans are run, but never see your data.</p>
          <p className="flex gap-4">
            <Link href="/about" className="text-paper underline-offset-4 hover:underline">
              About us
            </Link>
            <Link href="/feedback" className="text-paper underline-offset-4 hover:underline">
              Feedback
            </Link>
          </p>
          <p>
            Built by {SITE.ownerName}
            {contact && (
              <>
                {', '}
                <a
                  href={contact}
                  onClick={() => track('contact_clicked', { place: 'footer' })}
                  className="text-paper underline-offset-4 hover:underline"
                  target={contact.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                >
                  get in touch
                </a>
              </>
            )}
            .
          </p>
        </footer>
      </div>
    </div>
  );
}
