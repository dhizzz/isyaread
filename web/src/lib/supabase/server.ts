import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseEnv } from '@/lib/supabase/env';

/**
 * A Supabase client for one server request, with the session in cookies (@supabase/ssr 0.12.7). Null when login is
 * not set up. Create one per request: the library keeps request state in it.
 *
 * Cookies can be written from Route Handlers and Server Actions only. In a Server Component the write throws and is
 * ignored, which the Supabase Next.js guide allows because proxy.ts refreshes the session first.
 */
export async function createServerSupabase() {
  const env = supabaseEnv();
  if (!env) return null;
  const store = await cookies();
  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) store.set(name, value, options);
        } catch {
          // Called while rendering a Server Component; proxy.ts has already refreshed the session.
        }
      },
    },
  });
}
