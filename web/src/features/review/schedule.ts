/**
 * The review schedule of brief §12 "Jadwal ulang", as pure functions over calendar dates. A wrong answer anywhere
 * puts a sign at stage 0, due tomorrow; a right answer in a review moves a due sign up a stage (3 days, then 7 days,
 * then out of the queue). A right answer before the due date changes nothing. Dates are plain YYYY-MM-DD days in the
 * learner's time zone, so "tomorrow" never depends on the server's clock zone.
 */

export const DEFAULT_TIMEZONE = 'Asia/Jakarta';

/** Most items shown in one review session (brief §9). */
export const QUEUE_LIMIT = 20;

export type Stage = 0 | 1 | 2;

export type ReviewItem = {
  signSlug: string;
  stage: Stage;
  /** YYYY-MM-DD in the learner's time zone. */
  dueOn: string;
  /** Set once the sign leaves the queue after three right reviews. */
  doneAt: string | null;
};

/** Days until the next review after moving up to the given stage. */
const INTERVAL: Record<1 | 2, number> = { 1: 3, 2: 7 };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Today's date in a time zone. An unknown zone falls back to Asia/Jakarta, the brief's default. */
export function todayIn(timeZone: string, now: Date): string {
  const zone = isTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export const isDue = (item: ReviewItem, today: string): boolean => item.doneAt === null && item.dueOn <= today;

/** A wrong answer, in a quiz or a review, at any stage: back to stage 0, due tomorrow. */
export function afterWrong(signSlug: string, today: string): ReviewItem {
  return { signSlug, stage: 0, dueOn: addDays(today, 1), doneAt: null };
}

/**
 * A review answer. Wrong always resets; right moves a due sign up one stage, and the third right answer takes it out
 * of the queue. A right answer on a sign that is not due, or already done, leaves it as it is.
 */
export function afterReview(item: ReviewItem, correct: boolean, today: string, now: Date): ReviewItem {
  if (!correct) return afterWrong(item.signSlug, today);
  if (!isDue(item, today)) return item;
  if (item.stage === 2) return { ...item, doneAt: now.toISOString() };
  const stage = (item.stage + 1) as 1 | 2;
  return { ...item, stage, dueOn: addDays(today, INTERVAL[stage]) };
}

/**
 * The queue after a quiz: each sign answered wrong goes to stage 0, due tomorrow. Right answers in a quiz do not
 * move the schedule, since only a review counts as one (brief table: "Ulangan benar"). Spelled words never enter the
 * queue; callers pass sign answers only.
 */
export function afterQuiz(items: readonly ReviewItem[], wrongSigns: readonly string[], today: string): ReviewItem[] {
  const bySlug = new Map(items.map((item) => [item.signSlug, item]));
  for (const slug of new Set(wrongSigns)) bySlug.set(slug, afterWrong(slug, today));
  return [...bySlug.values()];
}

/** Due signs, the longest waiting first (earliest due date, then name for a stable order), at most 20. */
export function dueQueue(items: readonly ReviewItem[], today: string, limit = QUEUE_LIMIT): ReviewItem[] {
  return items
    .filter((item) => isDue(item, today))
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.signSlug.localeCompare(b.signSlug))
    .slice(0, limit);
}

export const dueCount = (items: readonly ReviewItem[], today: string): number => items.filter((item) => isDue(item, today)).length;

/** The next date something falls due after today, for the empty queue (brief §9), or null when nothing waits. */
export function nextDueDate(items: readonly ReviewItem[], today: string): string | null {
  const later = items.filter((item) => item.doneAt === null && item.dueOn > today).map((item) => item.dueOn);
  return later.length === 0 ? null : later.sort()[0]!;
}

/**
 * Brief §12 merge rule for the queue: of two entries for one sign, keep the lower stage and the nearer date. A sign
 * still in either queue stays in the queue.
 */
export function mergeReviewItem(a: ReviewItem, b: ReviewItem): ReviewItem {
  if (a.doneAt !== null && b.doneAt !== null) return a.doneAt <= b.doneAt ? a : b;
  if (a.doneAt !== null) return b;
  if (b.doneAt !== null) return a;
  return {
    signSlug: a.signSlug,
    stage: Math.min(a.stage, b.stage) as Stage,
    dueOn: a.dueOn <= b.dueOn ? a.dueOn : b.dueOn,
    doneAt: null,
  };
}

/** A YYYY-MM-DD day in Indonesian, for example "Senin, 14 Desember 2026". */
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
