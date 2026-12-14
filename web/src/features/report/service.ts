import { slugSchema } from '@isyaread/content';
import { z } from 'zod';
import { GUEST_REPORTS_PER_HOUR, NOTE_MAX, REPORT_REASONS, USER_REPORTS_PER_HOUR } from '@/features/report/constants';

/**
 * reportSign of brief §17 without Next.js: validates the raw input with Zod, checks the slug against content, and
 * saves through the store, which applies the hourly limit. The user id comes from verified claims, or is null for a
 * guest; it is never read from the input.
 */

export type ReportError = 'not_configured' | 'invalid_input' | 'unknown_sign' | 'rate_limited' | 'server_error';
export type ReportResult = { ok: true } | { ok: false; error: ReportError };

export type ReportInput = { signSlug: string; reason: (typeof REPORT_REASONS)[number]; note: string };

export interface ReportStore {
  /** Saves the report and answers true, or answers false when the hour's limit is reached. */
  report(userId: string | null, input: ReportInput, limits: { user: number; guest: number }): Promise<boolean>;
}

export type ReportDeps = { store: ReportStore; isSign: (slug: string) => boolean; userId: string | null };

const reportInput = z.object({
  signSlug: slugSchema,
  reason: z.enum(REPORT_REASONS),
  // Line breaks are kept; the note is shown as plain text, never as HTML (brief §18).
  note: z.string().trim().max(NOTE_MAX).default(''),
});

export async function reportSign(deps: ReportDeps, input: unknown): Promise<ReportResult> {
  const parsed = reportInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'invalid_input' };
  if (!deps.isSign(parsed.data.signSlug)) return { ok: false, error: 'unknown_sign' };
  try {
    const saved = await deps.store.report(deps.userId, parsed.data, {
      user: USER_REPORTS_PER_HOUR,
      guest: GUEST_REPORTS_PER_HOUR,
    });
    return saved ? { ok: true } : { ok: false, error: 'rate_limited' };
  } catch (error) {
    console.error('Sign report failed', error instanceof Error ? error.message : error);
    return { ok: false, error: 'server_error' };
  }
}
