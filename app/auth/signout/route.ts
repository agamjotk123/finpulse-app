import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { supabaseConfigured } from '@/lib/supabase/config';

/** /auth/signout — the "Log out" buttons post here. Clears the login and returns home. */
export async function POST(request: NextRequest) {
  if (supabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath('/', 'layout');
  // 303 turns the POST into a normal page load of the home page.
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}
