'use client';

/**
 * Results screen shown after a spreadsheet is scanned.
 *
 * It is "generic": instead of hard-coding which numbers to show, it looks at the analysis
 * result object and displays
 *   1. summary cards for simple values (numbers/text) and for lists (shown as a count), and
 *   2. a table for the first list of rows it finds (first 50 rows, up to 6 columns).
 * Buttons: "Export to Excel" (download the cleaned workbook) and "Scan another file".
 */
import type { useAnalysisEngine } from '@/hooks/useAnalysisEngine';

type Engine = ReturnType<typeof useAnalysisEngine>;

// What the home page passes in. Types are borrowed from the analysis engine hook so they always match.
type Props = {
  result: NonNullable<Engine['result']>; // the finished analysis
  config: Engine['config']; // current sensitivity settings (not used on this simple screen)
  updating: boolean; // true while the engine re-runs after a settings change
  onConfigChange: Engine['updateConfig'];
  onReset: Engine['reset']; // clears the result and goes back to the upload screen
  onExportExcel: Engine['exportExcel']; // builds + downloads the Excel report
};

type Row = Record<string, unknown>;

/** True for values that can be printed in a table cell as-is. */
function isPrimitive(v: unknown): v is string | number | boolean {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';
}

/** Turns code names into readable labels, e.g. "flaggedRows" → "Flagged Rows", "row_count" → "Row count". */
function pretty(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase());
}

export function Dashboard({ result, updating, onReset, onExportExcel }: Props) {
  // Look at every top-level field of the result.
  const data = result as unknown as Record<string, unknown>;
  const entries = Object.entries(data);

  // Simple values become summary cards; lists become "count" cards.
  const stats = entries.filter(([, v]) => typeof v === 'number' || typeof v === 'string');
  const lists = entries.filter(([, v]) => Array.isArray(v)) as [string, unknown[]][];

  // The first list made of objects (e.g. flagged rows) is shown as a table.
  const tableList = lists.find(
    ([, arr]) => arr.length > 0 && arr[0] !== null && typeof arr[0] === 'object' && !Array.isArray(arr[0]),
  );
  const rows = tableList ? (tableList[1] as Row[]).slice(0, 50) : []; // only the first 50 rows on screen
  // Columns = the first 6 fields of a row that can be printed directly.
  const columns = rows.length
    ? Object.keys(rows[0])
        .filter((k) => isPrimitive(rows[0][k]))
        .slice(0, 6)
    : [];

  return (
    <section aria-busy={updating}>
      {/* Title row with the two action buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-3xl font-semibold tracking-tight [font-stretch:110%]">Results</h2>
        {updating && <span className="text-sm text-haze">Updating…</span>}
        <div className="ml-auto flex gap-3">
          <button
            type="button"
            onClick={() => (onExportExcel as () => unknown)()}
            className="rounded-full bg-pulse px-5 py-2.5 text-sm font-medium text-white shadow-glow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper"
          >
            Export to Excel
          </button>
          <button
            type="button"
            onClick={() => (onReset as () => unknown)()}
            className="rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm text-paper transition-colors hover:border-pulse/60 hover:bg-pulse/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse"
          >
            Scan another file
          </button>
        </div>
      </div>

      {/* Summary cards: up to 8 single values, then up to 4 list counts */}
      {(stats.length > 0 || lists.length > 0) && (
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.slice(0, 8).map(([k, v]) => (
            <div key={k} className="fp-card p-5">
              <dt className="text-sm text-haze">{pretty(k)}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{String(v)}</dd>
            </div>
          ))}
          {lists.slice(0, 4).map(([k, arr]) => (
            <div key={k} className="fp-card p-5">
              <dt className="text-sm text-haze">{pretty(k)}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight">{arr.length}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Table of rows (first 50). The Excel export contains all of them. */}
      {tableList && columns.length > 0 && (
        <div className="mt-10">
          <h3 className="text-lg font-semibold tracking-tight">{pretty(tableList[0])}</h3>
          <div className="mt-4 fp-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-haze">
                <tr>
                  {columns.map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 font-medium">
                      {pretty(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-white/[0.06] transition-colors last:border-0 hover:bg-white/[0.03]">
                    {columns.map((c) => (
                      <td key={c} className="px-4 py-3 text-paper/80">
                        {String(r[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tableList[1].length > rows.length && (
            <p className="mt-3 text-sm text-haze">Showing the first {rows.length}. Export to Excel for everything.</p>
          )}
        </div>
      )}
    </section>
  );
}
