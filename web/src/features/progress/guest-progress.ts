import { slugSchema } from '@isyaread/content';
import { z } from 'zod';

// Guest progress (brief "Progress tamu dan penggabungan", US-04, US-11). The shape follows the account tables
// lesson_progress (status in_progress or passed) and sign_marks (understood_at), so the merge at login in phase 2 maps
// each entry to one row. Pure functions only; the browser side is in progress-store.ts.

const timestamp = z.iso.datetime();

// Keys must look like content slugs. Besides catching hand-edited data, this keeps keys such as "__proto__" out.
const progressSchema = z.object({
  lessons: z.record(slugSchema, z.object({ status: z.enum(['in_progress', 'passed']), updatedAt: timestamp })),
  signs: z.record(slugSchema, z.object({ understoodAt: timestamp })),
});

export type GuestProgress = z.infer<typeof progressSchema>;
export type LessonProgress = GuestProgress['lessons'][string];

export function emptyProgress(): GuestProgress {
  return { lessons: {}, signs: {} };
}

/**
 * Stored text as progress. Missing, unreadable, or invalid data counts as no progress, so a damaged entry cannot
 * break a page; the next change then replaces it.
 */
export function parseProgress(raw: string | null): GuestProgress {
  if (raw === null) return emptyProgress();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }
  const result = progressSchema.safeParse(data);
  return result.success ? result.data : emptyProgress();
}

export function lessonProgress(progress: GuestProgress, lessonSlug: string): LessonProgress | undefined {
  return Object.hasOwn(progress.lessons, lessonSlug) ? progress.lessons[lessonSlug] : undefined;
}

/** A lesson counts as in progress once opened (brief, lesson statuses). A passed lesson never drops back. */
export function markLessonOpened(progress: GuestProgress, lessonSlug: string, now: Date): GuestProgress {
  if (lessonProgress(progress, lessonSlug)) return progress;
  return {
    ...progress,
    lessons: { ...progress.lessons, [lessonSlug]: { status: 'in_progress', updatedAt: now.toISOString() } },
  };
}

export function isUnderstood(progress: GuestProgress, signSlug: string): boolean {
  return Object.hasOwn(progress.signs, signSlug);
}

/** Sets or clears the "Sudah paham" mark. Returns the same object when nothing changes. */
export function setUnderstood(progress: GuestProgress, signSlug: string, understood: boolean, now: Date): GuestProgress {
  if (isUnderstood(progress, signSlug) === understood) return progress;
  if (understood) {
    return { ...progress, signs: { ...progress.signs, [signSlug]: { understoodAt: now.toISOString() } } };
  }
  const signs = { ...progress.signs };
  delete signs[signSlug];
  return { ...progress, signs };
}

export function understoodCount(progress: GuestProgress, signSlugs: readonly string[]): number {
  return signSlugs.filter((slug) => isUnderstood(progress, slug)).length;
}
