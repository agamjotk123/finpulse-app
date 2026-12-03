import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

/**
 * Supabase client for server code (the Report History page and the /auth routes).
 * It reads the user's login from their cookies, so every query runs AS that user
 * and Row-Level Security only returns their own rows.
 * Create a new one per request — never share it between users.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components can't write cookies. That's fine: middleware.ts refreshes the session instead.
        }
      },
    },
  });
}
