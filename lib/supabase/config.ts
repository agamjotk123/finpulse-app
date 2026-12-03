/**
 * Supabase settings shared by the browser, the server and the middleware.
 *
 * Both values come from Vercel environment variables (Supabase → Project Settings → API Keys).
 * They are safe to expose in the browser: the publishable/anon key can only do what the
 * Row-Level Security rules in supabase/setup.sql allow. NEVER put the service_role / secret key here.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';

// Newer projects show a "publishable" key (sb_publishable_...); older ones show an "anon" key. Either works.
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** False until the env vars are added, so the rest of the site keeps working without accounts. */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Name of the private Storage bucket created by supabase/setup.sql. */
export const REPORTS_BUCKET = 'reports';

/**
 * Pages you must be logged in to see. The middleware sends logged-out visitors to /login.
 */
export const PROTECTED_PATHS = ['/history', '/reset-password'];

/**
 * Only allow redirects to pages on this site (e.g. "/history").
 * Blocks tricks like ?next=https://evil.com or ?next=//evil.com after logging in.
 */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next;
}
