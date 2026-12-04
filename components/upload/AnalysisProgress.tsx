'use client';

/**
 * The "Scanning <file>…" card with a progress bar, shown while the first scan runs.
 * It accepts progress in several shapes (a number, or an object with a percent/label)
 * so it keeps working even if the engine's progress format changes.
 */
type Props = {
  progress: unknown; // e.g. { stage: 'parsing', label: 'Reading ledger.xlsx', pct: 40 }
  fileName?: string;
};

/** Pulls a percentage (0–100) and a status message out of whatever progress value we're given. */
function read(progress: unknown): { percent: number | null; label: string | null } {
  // Plain number: 0–1 is treated as a fraction, anything bigger as a percentage.
  if (typeof progress === 'number') {
    return { percent: progress <= 1 ? progress * 100 : progress, label: null };
  }
  if (progress && typeof progress === 'object') {
    const o = progress as Record<string, unknown>;
    // Use the first number field we recognise as the percentage.
    let percent: number | null = null;
    for (const k of ['percent', 'pct', 'progress', 'fraction', 'value']) {
      if (typeof o[k] === 'number') {
        const n = o[k] as number;
        percent = n <= 1 ? n * 100 : n;
        break;
      }
    }
    // Use the first text field we recognise as the status message.
    let label: string | null = null;
    for (const k of ['label', 'message', 'stage', 'phase', 'step']) {
      if (typeof o[k] === 'string') {
        label = o[k] as string;
        break;
      }
    }
    return { percent, label };
  }
  return { percent: null, label: null }; // unknown → show an animated bar with no number
}

export function AnalysisProgress({ progress, fileName }: Props) {
  const { percent, label } = read(progress);
  // Clamp to 0–100 and round; null means "we don't know yet".
  const pct = percent === null ? null : Math.max(0, Math.min(100, Math.round(percent)));

  return (
    // role="status" + aria-live let screen readers announce progress updates.
    <div role="status" aria-live="polite" className="fp-card rounded-[2.25rem] p-10 text-center">
      <p className="text-xl font-semibold tracking-tight">Scanning{fileName ? ` ${fileName}` : ''}</p>
      <p className="mt-2 text-sm text-haze">{label ?? 'Checking every row. This stays in your browser.'}</p>
      {/* Progress bar: fills to pct, or pulses at one third when the percentage is unknown */}
      <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full bg-gradient-to-r from-pulse to-[#6A86FF] shadow-[0_0_12px_rgba(26,60,255,0.7)] transition-[width] duration-300 ${pct === null ? 'w-1/3 animate-pulse' : ''}`}
          style={pct === null ? undefined : { width: `${pct}%` }}
        />
      </div>
      {pct !== null && <p className="mt-2 text-sm text-haze">{pct}%</p>}
    </div>
  );
}
