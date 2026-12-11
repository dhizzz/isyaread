import { isSignSystem, type Sign, type SignSystem } from '@isyaread/content';

type FoundLesson = { contentModule: { system: SignSystem }; lesson: { published: boolean } };

/**
 * The lesson shown at /belajar/<system>/<slug>, or null. Unpublished lessons, and lessons asked for under another
 * system, have no page (Q7 default, U25).
 */
export function lessonPage<T extends FoundLesson>(found: T | undefined, system: string): (T & { system: SignSystem }) | null {
  if (!found || !isSignSystem(system) || found.contentModule.system !== system || !found.lesson.published) return null;
  return { ...found, system };
}

export type SpelledLetter = { letter: string; slug: string | null };
export type SpelledWord = { word: string; letters: SpelledLetter[] };

/** Letter signs of one system, keyed by their gloss ("A" to "Z"). */
export function letterSigns(signs: readonly Sign[], system: SignSystem): Map<string, Sign> {
  return new Map(signs.filter((sign) => sign.system === system && sign.type === 'letter').map((sign) => [sign.gloss, sign]));
}

/**
 * Splits each spelled word into letters and finds each letter's sign. The validator already ensures the letters were
 * taught in this lesson or an earlier one, so a missing sign only happens with content that skipped validation.
 */
export function spellWords(words: readonly string[], letters: ReadonlyMap<string, Sign>): SpelledWord[] {
  return words.map((word) => ({
    word,
    letters: [...word].map((letter) => ({ letter, slug: letters.get(letter)?.slug ?? null })),
  }));
}

/** The signs a lesson page needs: its own, plus letters of spelled words that were taught in earlier lessons. */
export function signsForLesson(lessonSigns: readonly Sign[], words: readonly SpelledWord[], bySlug: (slug: string) => Sign | undefined): Sign[] {
  const needed = new Map(lessonSigns.map((sign) => [sign.slug, sign]));
  for (const { slug } of words.flatMap((word) => word.letters)) {
    if (slug === null || needed.has(slug)) continue;
    const sign = bySlug(slug);
    if (sign) needed.set(slug, sign);
  }
  return [...needed.values()];
}
