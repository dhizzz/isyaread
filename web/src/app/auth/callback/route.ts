import { NextResponse, type NextRequest } from 'next/server';
import { loginErrorPath } from '@/features/auth/account';
import { supabaseEnv } from '@/lib/supabase/env';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Google returns here through Supabase with a one-time code, which is exchanged for a session using the PKCE verifier
 * cookie from /auth/google. Every redirect goes to a fixed path on this site, never to a value from the URL, so the
 * callback cannot be used as an open redirect (brief §18).
 */
export async function GET(request: NextRequest) {
  const env = supabaseEnv();
  const supabase = await createServerSupabase();
  if (!env || !supabase) return NextResponse.redirect(new URL('/masuk', request.url), 303);

  // Without a code, Google or Supabase sent an error instead, such as the person cancelling at the consent screen.
  const code = request.nextUrl.searchParams.get('code');
  if (!code) return NextResponse.redirect(new URL(loginErrorPath('batal'), env.siteUrl), 303);

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('Code exchange failed', error.message);
    return NextResponse.redirect(new URL(loginErrorPath('gagal'), env.siteUrl), 303);
  }
  return NextResponse.redirect(new URL('/', env.siteUrl), 303);
}
