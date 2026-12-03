/**
 * Saving, downloading and deleting reports in a user's Report History.
 *
 * Where things live in Supabase:
 *  - The Excel file itself → private Storage bucket "reports", in a folder named after the user's id
 *    (e.g. "8f2c.../5b1e....xlsx"). Storage rules only let a user touch their own folder.
 *  - The details shown on the History page (file name, date, counts) → the "reports" table,
 *    protected by Row-Level Security so a user only ever sees their own rows.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { REPORTS_BUCKET } from '@/lib/supabase/config';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** One row of the History page (matches the columns in supabase/setup.sql). */
export interface ReportRow {
  id: string;
  file_name: string;
  original_file_name: string | null;
  storage_path: string;
  size_bytes: number;
  rows_scanned: number;
  rows_flagged: number;
  created_at: string;
}

export interface SaveReportInput {
  blob: Blob;
  fileName: string; // name of the cleaned workbook, e.g. "ledger - Benfora audit.xlsx"
  originalFileName?: string; // the spreadsheet the user dropped in
  rowsScanned: number;
  rowsFlagged: number;
}

/** Uploads the cleaned workbook and records it in the user's history. */
export async function saveReport(supabase: SupabaseClient, input: SaveReportInput): Promise<ReportRow> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) throw new Error('Please log in to save reports.');

  // A random file id means two reports with the same name never overwrite each other.
  const path = `${user.id}/${crypto.randomUUID()}.xlsx`;

  const upload = await supabase.storage.from(REPORTS_BUCKET).upload(path, input.blob, {
    contentType: XLSX_MIME,
    upsert: false,
  });
  if (upload.error) throw new Error(friendlyStorageError(upload.error.message));

  const { data, error } = await supabase
    .from('reports')
    .insert({
      file_name: input.fileName.slice(0, 255),
      original_file_name: input.originalFileName?.slice(0, 255) ?? null,
      storage_path: path,
      size_bytes: input.blob.size,
      rows_scanned: input.rowsScanned,
      rows_flagged: input.rowsFlagged,
      // user_id is filled in by the database (auth.uid()), so it can't be faked from the browser.
    })
    .select()
    .single();

  if (error) {
    // Don't leave an orphan file behind if the history row couldn't be written.
    await supabase.storage.from(REPORTS_BUCKET).remove([path]);
    throw new Error('Saved the file but could not add it to your history. Please try again.');
  }
  return data as ReportRow;
}

/**
 * A short-lived (60 second) private download link. The browser opens it straight away,
 * so links can't be shared around or reused later.
 */
export async function getDownloadUrl(supabase: SupabaseClient, report: Pick<ReportRow, 'storage_path' | 'file_name'>) {
  const { data, error } = await supabase.storage
    .from(REPORTS_BUCKET)
    .createSignedUrl(report.storage_path, 60, { download: report.file_name });
  if (error || !data) throw new Error('Could not prepare the download. Please try again.');
  return data.signedUrl;
}

/** Removes the file and its history row. */
export async function deleteReport(supabase: SupabaseClient, report: Pick<ReportRow, 'id' | 'storage_path'>) {
  const removed = await supabase.storage.from(REPORTS_BUCKET).remove([report.storage_path]);
  if (removed.error) throw new Error('Could not delete the file. Please try again.');
  const { error } = await supabase.from('reports').delete().eq('id', report.id);
  if (error) throw new Error('Could not remove the report from your history. Please try again.');
}

/** Human-friendly file size, e.g. "48 KB". */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function friendlyStorageError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('size') || m.includes('too large')) return 'This report is larger than 50 MB, so it can’t be saved.';
  if (m.includes('bucket not found')) return 'Report storage isn’t set up yet. Run supabase/setup.sql in Supabase.';
  if (m.includes('row-level security') || m.includes('unauthorized')) return 'Your session has expired. Please log in again.';
  return 'Could not upload the report. Please check your connection and try again.';
}
