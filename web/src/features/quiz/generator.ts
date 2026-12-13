/**
 * Seeded quiz builder (brief §12, F2-01). Pure: the same input and seed always give the same quiz, so a quiz can be
 * rebuilt for tests and, later, for checking a submitted score on the server (Q8).
 */

export const QUIZ_LENGTH = 10;
/** Questions from the lesson itself when earlier lessons exist; the other 3 revisit those lessons. */
export const OWN_QUESTIONS = 7;
export const OPTIONS_PER_QUESTION = 4;
/** Fingerspelling only fills slots left after every lesson sign has its question (U37). */
export const MAX_FINGERSPELL = 2;

export type QuizLesson = {
  slug: string;
  kind: 'lesson' | 'review';
  signs: readonly string[];
  words: readonly string[];
};

export type QuizInput = {
  /** The module's lessons in teaching order. Distractors and earlier-lesson questions come from these. */
  lessons: readonly QuizLesson[];
  lessonSlug: string;
  seed: string | number;
  /** Pairs of sign slugs that learners often confuse; preferred as distractors (Q14). */
  confusables?: readonly (readonly [string, string])[];
};

export type SignQuestion = {
  kind: 'guess_meaning' | 'pick_sign';
  /** The sign being asked about. */
  sign: string;
  /** Four sign slugs: shown as glosses for guess_meaning, as clips for pick_sign. */
  options: string[];
  answerIndex: number;
};

export type FingerspellQuestion = { kind: 'fingerspell'; word: string };

export type Question = SignQuestion | FingerspellQuestion;

/** FNV-1a, so a string seed such as an attempt ID maps to a 32-bit number. */
function hashSeed(seed: string | number): number {
  const text = String(seed);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32: small, fast, and good enough to shuffle ten questions; not for anything secret. */
function createRandom(seed: string | number): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/** `count` picks: each item once in random order, then random repeats when the pool is smaller than the count. */
function pick<T>(pool: readonly T[], count: number, random: () => number): T[] {
  if (pool.length === 0) return [];
  const picked = shuffle(pool, random).slice(0, count);
  while (picked.length < count) picked.push(pool[Math.floor(random() * pool.length)] as T);
  return picked;
}

const unique = (slugs: readonly string[]) => [...new Set(slugs)];

type Slot = { sign: string } | { word: string };

const sameSign = (a: Slot | undefined, b: Slot | undefined) => a !== undefined && b !== undefined && 'sign' in a && 'sign' in b && a.sign === b.sign;

/**
 * Reorders so the same sign is never asked twice in a row (brief §12). Each clash swaps the later slot with the first
 * slot further on that fits both neighbourhoods; if none exists the order stays, which only happens when one sign
 * fills more than half the quiz.
 */
function separateRepeats(slots: Slot[]): Slot[] {
  const result = [...slots];
  for (let i = 1; i < result.length; i += 1) {
    if (!sameSign(result[i - 1], result[i])) continue;
    for (let j = 0; j < result.length; j += 1) {
      if (j === i || j === i - 1) continue;
      const swapped = [...result];
      [swapped[i], swapped[j]] = [swapped[j] as Slot, swapped[i] as Slot];
      const clashes = [i, j].some((k) => sameSign(swapped[k - 1], swapped[k]) || sameSign(swapped[k], swapped[k + 1]));
      if (!clashes) {
        result.splice(0, result.length, ...swapped);
        break;
      }
    }
  }
  return result;
}

function distractors(target: string, pool: readonly string[], confusables: QuizInput['confusables'], random: () => number): string[] {
  const others = pool.filter((slug) => slug !== target);
  const partners = new Set(
    (confusables ?? []).flatMap(([a, b]) => (a === target ? [b] : b === target ? [a] : [])).filter((slug) => others.includes(slug)),
  );
  const preferred = shuffle([...partners], random);
  const rest = shuffle(
    others.filter((slug) => !partners.has(slug)),
    random,
  );
  return [...preferred, ...rest].slice(0, OPTIONS_PER_QUESTION - 1);
}

/**
 * Ten questions for one lesson (brief §12): 7 from the lesson and 3 from earlier lessons of the module, or 10 from the
 * lesson when it is the first, or 10 random signs of the module for a review lesson. Every sign of a regular lesson is
 * asked at least once. Throws when the module has fewer than four signs, since a question needs three distractors.
 */
export function buildQuiz({ lessons, lessonSlug, seed, confusables }: QuizInput): Question[] {
  const index = lessons.findIndex((lesson) => lesson.slug === lessonSlug);
  const lesson = lessons[index];
  if (lesson === undefined) throw new Error(`Pelajaran ${lessonSlug} tidak ada di modul ini`);
  const pool = unique(lessons.flatMap((candidate) => candidate.signs));
  if (pool.length < OPTIONS_PER_QUESTION) {
    throw new Error(`Modul butuh minimal ${OPTIONS_PER_QUESTION} isyarat untuk kuis, hanya ada ${pool.length}`);
  }
  const random = createRandom(seed);

  // The first `ownCount` slots belong to the lesson; their last `spareSlots` are repeats that fingerspelling may take.
  let slots: Slot[];
  let ownCount: number;
  let spareSlots: number;
  if (lesson.kind === 'review') {
    slots = pick(pool, QUIZ_LENGTH, random).map((sign) => ({ sign }));
    ownCount = QUIZ_LENGTH;
    spareSlots = QUIZ_LENGTH;
  } else {
    const earlier = unique(lessons.slice(0, index).flatMap((candidate) => candidate.signs)).filter((slug) => !lesson.signs.includes(slug));
    ownCount = earlier.length === 0 ? QUIZ_LENGTH : OWN_QUESTIONS;
    spareSlots = Math.max(0, ownCount - lesson.signs.length);
    const own = [...shuffle(lesson.signs, random), ...pick(lesson.signs, spareSlots, random)];
    slots = [...own.map((sign) => ({ sign })), ...pick(earlier, QUIZ_LENGTH - ownCount, random).map((sign) => ({ sign }))];
  }

  const lessonWords = unique(lesson.words);
  pick(lessonWords, Math.min(MAX_FINGERSPELL, spareSlots, lessonWords.length), random).forEach((word, offset) => {
    slots[ownCount - 1 - offset] = { word };
  });

  const ordered = separateRepeats(shuffle(slots, random));
  // Meaning and sign questions alternate from a random start, so a quiz holds about five of each (U37).
  let signTurn = random() < 0.5 ? 0 : 1;
  return ordered.map((slot): Question => {
    if ('word' in slot) return { kind: 'fingerspell', word: slot.word };
    const kind = signTurn % 2 === 0 ? 'guess_meaning' : 'pick_sign';
    signTurn += 1;
    const options = distractors(slot.sign, pool, confusables, random);
    const answerIndex = Math.floor(random() * OPTIONS_PER_QUESTION);
    options.splice(answerIndex, 0, slot.sign);
    return { kind, sign: slot.sign, options, answerIndex };
  });
}

/**
 * One review question for the /ulang queue (F2-05): a meaning question with three distractors from the sign's module,
 * so it reads like the quiz the sign was missed in. Throws when the pool cannot fill four options.
 */
export function reviewQuestion(sign: string, pool: readonly string[], seed: string | number): SignQuestion {
  const random = createRandom(seed);
  const options = distractors(sign, unique(pool), undefined, random);
  if (options.length < OPTIONS_PER_QUESTION - 1) throw new Error(`Isyarat ${sign} butuh minimal ${OPTIONS_PER_QUESTION - 1} pengecoh`);
  const answerIndex = Math.floor(random() * OPTIONS_PER_QUESTION);
  options.splice(answerIndex, 0, sign);
  return { kind: 'guess_meaning', sign, options, answerIndex };
}

/** Brief §12: spelling answers ignore letter case and spaces at either end. */
export function isCorrectSpelling(answer: string, word: string): boolean {
  return answer.trim().toUpperCase() === word.toUpperCase();
}
