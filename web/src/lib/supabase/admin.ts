import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseEnv } from '@/lib/supabase/env';

/**
 * The secret key, read on the server only. It has no NEXT_PUBLIC_ prefix, so Next.js never inlines it into browser
 * code, and only Server Actions import this module. Null when it is not set; the actions then answer
 * `not_configured` and the rest of the site keeps working.
 */
export function supabaseSecretKey(): string | null {
  const value = process.env.SUPABASE_SECRET_KEY?.trim();
  return value && value.startsWith('sb_secret_') ? value : null;
}

/**
 * A client with the secret key (brief §17): it passes RLS, so every call goes through a server function that takes
 * the user id from verified claims. No session is kept; each Server Action makes its own.
 */
export function createAdminSupabase(): SupabaseClient | null {
  const env = supabaseEnv();
  const secretKey = supabaseSecretKey();
  if (!env || !secretKey) return null;
  return createClient(env.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
