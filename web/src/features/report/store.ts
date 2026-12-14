import type { SupabaseClient } from '@supabase/supabase-js';
import type { ReportStore } from '@/features/report/service';

/** ReportStore on the secret-key client, through the report_sign function of migration create_sign_reports. */
export function supabaseReportStore(client: SupabaseClient): ReportStore {
  return {
    async report(userId, input, limits) {
      const { data, error } = await client.rpc('report_sign', {
        p_user_id: userId,
        p_sign_slug: input.signSlug,
        p_reason: input.reason,
        p_note: input.note,
        p_user_limit: limits.user,
        p_guest_limit: limits.guest,
      });
      if (error) throw new Error(`report_sign failed: ${error.message}`);
      return data === true;
    },
  };
}
