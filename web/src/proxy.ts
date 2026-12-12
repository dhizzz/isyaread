import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseEnv } from '@/lib/supabase/env';

/** Supabase names its cookies sb-<project ref>-auth-token, split into .0, .1, ... when long. */
const SUPABASE_COOKIE_PREFIX = 'sb-';

/**
 * Refreshes the login session before a page renders (brief §17), following the Supabase Next.js guide for
 * @supabase/ssr 0.12.7. getClaims verifies the token; Server Components cannot write the refreshed cookies themselves.
 */
export async function proxy(request: NextRequest) {
  const env = supabaseEnv();
  // Guests carry no Supabase cookie, so there is nothing to refresh and no cookie is ever set for them.
  if (!env || !request.cookies.getAll().some(({ name }) => name.startsWith(SUPABASE_COOKIE_PREFIX))) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        // The request copy lets this render see the refreshed session; the response copy reaches the browser.
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Cache-Control and friends, so no CDN stores a response that carries someone's session.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  try {
    await supabase.auth.getClaims();
  } catch (error) {
    // Pages, lessons, and guest progress work without Supabase (brief §7), so an outage must not fail the request.
    console.error('Session refresh failed', error);
  }
  return response;
}

export const config = {
  // Pages only: build output, images, and files with an extension never need the session.
  matcher: ['/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)'],
};
