'use server';

import { redirect } from 'next/navigation';
import { loginErrorPath } from '@/features/auth/account';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Signs out on this browser only; other devices keep their sessions. A Server Action, so Next.js checks that the
 * request comes from this site, and the form also works without JavaScript.
 */
export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      console.error('Sign-out failed', error.message);
      redirect(loginErrorPath('keluar'));
    }
  }
  redirect('/');
}
