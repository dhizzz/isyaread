import { describe, expect, it } from 'vitest';
import {
  buildQuiz,
  isCorrectSpelling,
  MAX_FINGERSPELL,
  OPTIONS_PER_QUESTION,
  QUIZ_LENGTH,
  type Question,
  type QuizLesson,
  type SignQuestion,
} from '@/features/quiz/generator';
import { getModules } from '@/lib/content';

const SEEDS = Array.from({ length: 200 }, (_, i) => `seed-${i}`);

const signQuestions = (quiz: Question[]) => quiz.filter((q): q is SignQuestion => q.kind !== 'fingerspell');

const lesson = (slug: string, signs: string[], extra: Partial<QuizLesson> = {}): QuizLesson => ({
  slug,
  kind: 'lesson',
  signs,
  words: [],
  ...extra,
});

// A small module: two lessons of five letters and a review, like B1 in miniature.
const FIXTURE: QuizLesson[] = [
  lesson('l1', ['a', 'b', 'c', 'd', 'e'], { words: ['ADA', 'BEDA'] }),
  lesson('l2', ['f', 'g', 'h', 'i', 'j']),
  lesson('review', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'], { kind: 'review', words: ['HAJI'] }),
];

/** Every rule of brief §12 that holds for any quiz, whatever the lesson. */
function expectWellFormed(quiz: Question[], pool: readonly string[]) {
  expect(quiz).toHaveLength(QUIZ_LENGTH);
  for (const question of signQuestions(quiz)) {
    expect(question.options).toHaveLength(OPTIONS_PER_QUESTION);
    expect(new Set(question.options).size).toBe(OPTIONS_PER_QUESTION);
    expect(question.options[question.answerIndex]).toBe(question.sign);
    for (const option of question.options) expect(pool).toContain(option);
  }
  quiz.forEach((question, i) => {
    const previous = quiz[i - 1];
    if (i > 0 && question.kind !== 'fingerspell' && previous !== undefined && previous.kind !== 'fingerspell') {
      expect(question.sign, `question ${i} repeats the previous sign`).not.toBe(previous.sign);
    }
  });
  expect(quiz.filter((q) => q.kind === 'fingerspell').length).toBeLessThanOrEqual(MAX_FINGERSPELL);
}

describe('buildQuiz', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

  it('gives the same quiz for the same seed and a different one for another seed', () => {
    const one = buildQuiz({ lessons: FIXTURE, lessonSlug: 'l2', seed: 'x' });
    expect(buildQuiz({ lessons: FIXTURE, lessonSlug: 'l2', seed: 'x' })).toEqual(one);
    expect(SEEDS.some((seed) => JSON.stringify(buildQuiz({ lessons: FIXTURE, lessonSlug: 'l2', seed })) !== JSON.stringify(one))).toBe(true);
  });

  it('asks the first lesson only about itself, every sign at least once, with spelling in spare slots', () => {
    for (const seed of SEEDS) {
      const quiz = buildQuiz({ lessons: FIXTURE, lessonSlug: 'l1', seed });
      expectWellFormed(quiz, pool);
      const asked = signQuestions(quiz).map((q) => q.sign);
      for (const sign of FIXTURE[0]?.signs ?? []) expect(asked).toContain(sign);
      expect(asked.every((sign) => ['a', 'b', 'c', 'd', 'e'].includes(sign))).toBe(true);
      const spelled = quiz.flatMap((q) => (q.kind === 'fingerspell' ? [q.word] : []));
      expect(spelled).toHaveLength(MAX_FINGERSPELL);
      expect(new Set(spelled)).toEqual(new Set(['ADA', 'BEDA']));
    }
  });

  it('asks a later lesson 7 questions about itself and 3 about earlier lessons', () => {
    for (const seed of SEEDS) {
      const quiz = buildQuiz({ lessons: FIXTURE, lessonSlug: 'l2', seed });
      expectWellFormed(quiz, pool);
      const asked = signQuestions(quiz).map((q) => q.sign);
      for (const sign of ['f', 'g', 'h', 'i', 'j']) expect(asked).toContain(sign);
      expect(asked.filter((sign) => ['f', 'g', 'h', 'i', 'j'].includes(sign))).toHaveLength(7);
      const earlier = asked.filter((sign) => ['a', 'b', 'c', 'd', 'e'].includes(sign));
      expect(earlier).toHaveLength(3);
      expect(new Set(earlier).size).toBe(3);
      expect(quiz.some((q) => q.kind === 'fingerspell')).toBe(false);
    }
  });

  it('draws a review from the whole module and may spell its words', () => {
    for (const seed of SEEDS) {
      const quiz = buildQuiz({ lessons: FIXTURE, lessonSlug: 'review', seed });
      expectWellFormed(quiz, pool);
      for (const q of quiz) if (q.kind === 'fingerspell') expect(q.word).toBe('HAJI');
    }
  });

  it('mixes both sign question kinds and puts the answer in every position across seeds', () => {
    const quizzes = SEEDS.map((seed) => buildQuiz({ lessons: FIXTURE, lessonSlug: 'l2', seed }));
    for (const quiz of quizzes) {
      const kinds = signQuestions(quiz).map((q) => q.kind);
      expect(Math.abs(kinds.filter((k) => k === 'guess_meaning').length - kinds.filter((k) => k === 'pick_sign').length)).toBeLessThanOrEqual(1);
    }
    const positions = new Set(quizzes.flatMap((quiz) => signQuestions(quiz).map((q) => q.answerIndex)));
    expect(positions).toEqual(new Set([0, 1, 2, 3]));
  });

  it('prefers confusable signs as distractors', () => {
    for (const seed of SEEDS) {
      const quiz = buildQuiz({ lessons: FIXTURE, lessonSlug: 'l1', seed, confusables: [['a', 'j']] });
      for (const q of signQuestions(quiz)) if (q.sign === 'a') expect(q.options).toContain('j');
    }
  });

  it('refuses an unknown lesson and a module too small for four options', () => {
    expect(() => buildQuiz({ lessons: FIXTURE, lessonSlug: 'nope', seed: 1 })).toThrow('tidak ada');
    expect(() => buildQuiz({ lessons: [lesson('tiny', ['a', 'b', 'c'])], lessonSlug: 'tiny', seed: 1 })).toThrow('minimal 4');
  });
});

describe('buildQuiz on the real B1 module', () => {
  const b1 = getModules('bisindo').find((contentModule) => contentModule.code === 'b1');
  const lessons = (b1?.lessons ?? []) as QuizLesson[];
  const pool = [...new Set(lessons.flatMap((l) => l.signs))];

  it('builds a well-formed quiz for every lesson and seed', () => {
    expect(lessons.length).toBeGreaterThan(0);
    for (const { slug, kind, signs } of lessons) {
      for (const seed of SEEDS) {
        const quiz = buildQuiz({ lessons, lessonSlug: slug, seed });
        expectWellFormed(quiz, pool);
        if (kind === 'lesson') {
          const asked = signQuestions(quiz).map((q) => q.sign);
          for (const sign of signs) expect(asked, `${slug} ${seed}`).toContain(sign);
        }
      }
    }
  });
});

describe('isCorrectSpelling', () => {
  it('ignores letter case and spaces at either end only', () => {
    expect(isCorrectSpelling('  ada ', 'ADA')).toBe(true);
    expect(isCorrectSpelling('Ada', 'ADA')).toBe(true);
    expect(isCorrectSpelling('a da', 'ADA')).toBe(false);
    expect(isCorrectSpelling('ADAA', 'ADA')).toBe(false);
  });
});
