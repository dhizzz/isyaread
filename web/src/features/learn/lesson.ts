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

/** A full name fits; a pasted paragraph would only make a wall of buttons. */
export const NAME_MAX_LETTERS = 40;

export type NameWords = {
  /** Uppercase words of A to Z only, ready for spellWords. */
  words: string[];
  /** True when digits, punctuation, or letters outside A to Z were left out. */
  skipped: boolean;
  /** True when the name was cut at NAME_MAX_LETTERS letters. */
  truncated: boolean;
};

/**
 * Turns a typed name into words to fingerspell. Accents are dropped (É is spelled E), spaces and hyphens separate
 * words, and anything else that is not A to Z is skipped, since the lessons only teach the 26 letters.
 */
export function nameWords(input: string): NameWords {
  const plain = input.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  const words: string[] = [];
  let skipped = false;
  let truncated = false;
  let total = 0;
  for (const part of plain.split(/[\s-]+/)) {
    const letters = part.replace(/[^A-Z]/g, '');
    if (letters.length !== part.length) skipped = true;
    if (letters === '') continue;
    const room = NAME_MAX_LETTERS - total;
    if (room <= 0) {
      truncated = true;
      break;
    }
    if (letters.length > room) truncated = true;
    const word = letters.slice(0, room);
    words.push(word);
    total += word.length;
  }
  return { words, skipped, truncated };
}
