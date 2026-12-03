import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from './config';

let client: SupabaseClient | null = null;

/**
 * Supabase client for code that runs in the browser (buttons, forms, the save bar).
 * Returns null if the Supabase env vars haven't been added yet, so callers can hide account features.
 * One shared client per tab keeps the login session in sync everywhere.
 */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) client = createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
}
