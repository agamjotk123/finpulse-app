import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/** Keeps users logged in and guards private pages. The real logic lives in lib/supabase/middleware.ts. */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Run on pages, but skip static files (images, icons, sample spreadsheets, the web worker, the app manifest)
  // so they load as fast as before.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|samples/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|xlsx|csv|json|js|webmanifest)$).*)',
  ],
};
