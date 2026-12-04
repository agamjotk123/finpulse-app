'use client';

/**
 * "No file handy? Try a sample." buttons under the upload box.
 * Each button downloads a demo spreadsheet from the site and scans it exactly like an uploaded file,
 * so visitors can see Benfora working without using their own data.
 */
import { useState } from 'react';

type Props = {
  onFile: (file: File) => void; // starts the scan (same function the upload box uses)
};

// The demo files live in /public/samples, which the site serves at /samples/<name>.
const SAMPLES_FOLDER = '/samples';
const SAMPLES = [
  { file: 'sample-ledger.xlsx', label: 'Sample ledger', note: 'Four planted problems' },
  { file: 'sample-expenses.xlsx', label: 'Sample expenses', note: 'Split claims under a limit' },
];

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function SampleFiles({ onFile }: Props) {
  const [loading, setLoading] = useState<string | null>(null); // which sample is downloading
  const [error, setError] = useState<string | null>(null);

  /** Fetch the sample, wrap it as a File (as if the user picked it) and scan it. */
  async function load(name: string) {
    setLoading(name);
    setError(null);
    try {
      const res = await fetch(`${SAMPLES_FOLDER}/${name}`);
      if (!res.ok) throw new Error('missing');
      const blob = await res.blob();
      onFile(new File([blob], name, { type: XLSX_TYPE }));
    } catch {
      setError('Couldn’t load that sample. Check the file is in the public/samples folder.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mt-10 text-center">
      <p className="text-sm text-haze">No file handy? Try a sample.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {SAMPLES.map((s) => (
          <button
            key={s.file}
            type="button"
            disabled={loading !== null} // stop double-clicks while one is loading
            onClick={() => load(s.file)}
            className="fp-card rounded-full px-6 py-3 text-left transition-colors hover:border-pulse/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse disabled:opacity-50"
          >
            <span className="block text-sm font-medium text-paper">
              {loading === s.file ? 'Loading…' : s.label}
            </span>
            <span className="block text-xs text-haze">{s.note}</span>
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-bolt">
          {error}
        </p>
      )}
    </div>
  );
}
