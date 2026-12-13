'use server';

import { reportSign as runReport, type ReportResult } from '@/features/report/service';
import { supabaseReportStore } from '@/features/report/store';
import { getSign } from '@/lib/content';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { createServerSupabase } from '@/lib/supabase/server';

/**
 * Server Action for the report form (brief §17 `reportSign`). Guests may report, so a missing session is not an
 * error: the report is saved without a user id and counts toward the guests' shared limit. When the session read
 * fails, the report is refused rather than counted as a guest's.
 */
export async function reportSign(input: unknown): Promise<ReportResult> {
  const supabase = await createServerSupabase();
  const admin = createAdminSupabase();
  if (!supabase || !admin) return { ok: false, error: 'not_configured' };
  let userId: string | null;
  try {
    const { data, error } = await supabase.auth.getClaims();
    userId = (error ? undefined : data?.claims.sub) ?? null;
  } catch (error) {
    console.error('Session read failed', error instanceof Error ? error.message : error);
    return { ok: false, error: 'server_error' };
  }
  return runReport({ store: supabaseReportStore(admin), isSign: (slug) => getSign(slug) !== undefined, userId }, input);
}
