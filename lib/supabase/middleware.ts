import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { PROTECTED_PATHS, SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from './config';

/**
 * Runs before every page request (called from /middleware.ts):
 *  1. Refreshes the user's login cookie so they stay signed in.
 *  2. Sends logged-out visitors away from private pages (Report History) to /login.
 *  3. Sends logged-in users away from /login (they're already in).
 */
export async function updateSession(request: NextRequest) {
  // Accounts not set up yet (no env vars): let everything through unchanged.
  if (!supabaseConfigured) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Copy refreshed cookies onto both the request (for this render) and the response (for the browser).
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Stops shared caches (CDNs) from storing a page that carries someone's login cookie.
        if (headers) Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // IMPORTANT: keep this call directly after createServerClient. It checks the login is genuine
  // (signature-verified), not just present, and refreshes it if it's about to expire.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);

  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!loggedIn && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(path)}`;
    return redirectKeepingCookies(url, response);
  }

  if (loggedIn && path === '/login') {
    const url = request.nextUrl.clone();
    url.pathname = '/history';
    url.search = '';
    return redirectKeepingCookies(url, response);
  }

  // Return the response object that carries the refreshed cookies.
  return response;
}

/** A redirect that still delivers any refreshed login cookies, so the user isn't logged out by accident. */
function redirectKeepingCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
