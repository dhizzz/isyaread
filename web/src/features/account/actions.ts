'use server';

import { contentIndex } from '@/features/account/content-index';
import * as service from '@/features/account/service';
import type { Deps, Result } from '@/features/account/service';
import { supabaseStore } from '@/features/account/store';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { modules, signs } from '@/lib/content';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * The Server Actions of brief §17. Each one reads the user id from claims that getClaims verified, never from the
 * client, and passes the raw input to service.ts, which validates it. Next.js checks that a Server Action request
 * comes from this site.
 */

const content = contentIndex(modules, signs);

async function withDeps<T>(run: (deps: Deps) => Promise<Result<T>>): Promise<Result<T>> {
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase || !admin) return { ok: false, error: 'not_configured' };
  let userId: string | undefined;
  try {
    const { data, error } = await supabase.auth.getClaims();
    userId = error ? undefined : data?.claims.sub;
  } catch (error) {
    console.error('Session read failed', error instanceof Error ? error.message : error);
    return { ok: false, error: 'server_error' };
  }
  if (!userId) return { ok: false, error: 'not_signed_in' };
  return run({ store: supabaseStore(admin), content, userId, now: new Date() });
}

export async function getMyProgress() {
  return withDeps((deps) => service.getMyProgress(deps));
}

export async function submitQuiz(input: unknown) {
  return withDeps((deps) => service.submitQuiz(deps, input));
}

export async function markLessonOpened(input: unknown) {
  return withDeps((deps) => service.markLessonOpened(deps, input));
}

export async function markSignUnderstood(input: unknown) {
  return withDeps((deps) => service.markSignUnderstood(deps, input));
}

export async function getReviewQueue() {
  return withDeps((deps) => service.getReviewQueue(deps));
}

export async function submitReview(input: unknown) {
  return withDeps((deps) => service.submitReview(deps, input));
}

export async function mergeGuestProgress(input: unknown) {
  return withDeps((deps) => service.mergeGuestProgress(deps, input));
}

export async function exportMyData() {
  return withDeps((deps) => service.exportMyData(deps));
}

export async function deleteMyAccount(input: unknown) {
  const result = await withDeps((deps) => service.deleteMyAccount(deps, input));
  if (result.ok) {
    // The account is gone; drop this browser's session cookies too.
    const supabase = await createServerSupabase();
    await supabase?.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }
  return result;
}
