import { accountLabel, type AccountState } from '@/features/auth/account';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Who is signed in, for Server Components. getClaims verifies the token on the server (brief §17); getSession is not
 * trusted there. A Supabase outage reads as a guest, so pages keep working (brief §22).
 */
export async function readAccount(): Promise<AccountState> {
  const supabase = await createServerSupabase();
  if (!supabase) return { kind: 'unconfigured' };

  try {
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims) return { kind: 'guest' };

    // RLS lets a user read only their own row (migration create_profiles). Without the row, the email is shown.
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('user_id', claims.sub)
      .maybeSingle();
    if (profileError) console.error('Profile read failed', profileError.message);
    return { kind: 'signed_in', label: accountLabel(profile?.display_name, claims.email) };
  } catch (error) {
    console.error('Session read failed', error);
    return { kind: 'guest' };
  }
}
