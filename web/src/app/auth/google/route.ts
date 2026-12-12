import { NextResponse } from 'next/server';
import { loginErrorPath } from '@/features/auth/account';
import { supabaseEnv } from '@/lib/supabase/env';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Starts Google login with PKCE (Supabase "Login with Google" guide, server-side flow). The PKCE verifier goes into a
 * cookie set here, and the browser is sent on to Google through Supabase.
 *
 * Reached by a plain link, not a form: a form post that redirects to another site falls under CSP form-action.
 */
export async function GET(request: Request) {
  const env = supabaseEnv();
  const supabase = await createServerSupabase();
  // Without settings there is no site URL to trust, and /masuk explains that login is off.
  if (!env || !supabase) return NextResponse.redirect(new URL('/masuk', request.url), 303);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    // Supabase checks this against the project's Redirect URLs list; the site URL comes from configuration rather
    // than the Host header.
    options: { redirectTo: new URL('/auth/callback', env.siteUrl).href },
  });
  if (error || !data.url) {
    console.error('Google sign-in could not start', error?.message);
    return NextResponse.redirect(new URL(loginErrorPath('mulai'), env.siteUrl), 303);
  }
  return NextResponse.redirect(data.url, 303);
}
