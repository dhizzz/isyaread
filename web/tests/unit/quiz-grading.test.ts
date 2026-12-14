import { describe, expect, it } from 'vitest';
import { buildQuiz, type Question, type QuizLesson } from '@/features/quiz/generator';
import { gradeQuiz, isPassing, PASS_SCORE, type SubmittedAnswer } from '@/features/quiz/grading';

const lesson = (slug: string, signs: string[], extra: Partial<QuizLesson> = {}): QuizLesson => ({ slug, kind: 'lesson', signs, words: [], ...extra });

const LESSONS: QuizLesson[] = [
  lesson('l1', ['a', 'b', 'c', 'd', 'e'], { words: ['ADA', 'BEDA'] }),
  lesson('l2', ['f', 'g', 'h', 'i', 'j'], { words: ['HAJI'] }),
  lesson('review', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'], { kind: 'review', words: ['JIHAD'] }),
];

/** The answers a learner sends after answering every question right, or every sign question wrong. */
function answersFor(quiz: Question[], right: boolean): SubmittedAnswer[] {
  return quiz.map((question) => {
    if (question.kind === 'fingerspell') {
      return { questionType: 'fingerspell', promptKey: question.word, answerValue: right ? ` ${question.word.toLowerCase()} ` : 'X', responseMs: 900 };
    }
    const index = right ? question.answerIndex : (question.answerIndex + 1) % question.options.length;
    return { questionType: question.kind, promptKey: question.sign, answerValue: question.options[index]!, responseMs: 900 };
  });
}

describe('gradeQuiz', () => {
  it('Skor 8 dan skor 7: a lesson passes at 8 of 10 and not at 7', () => {
    expect(PASS_SCORE).toBe(8);
    expect(isPassing(8)).toBe(true);
    expect(isPassing(7)).toBe(false);

    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l2', seed: 'skor' });
    const right = answersFor(quiz, true);
    const wrong = answersFor(quiz, false);
    const withScore = (score: number) => right.map((answer, index) => (index < score ? answer : wrong[index]!));

    const eight = gradeQuiz(LESSONS, 'l2', withScore(8));
    const seven = gradeQuiz(LESSONS, 'l2', withScore(7));
    expect(eight).toMatchObject({ ok: true, grade: { score: 8, total: 10, passed: true } });
    expect(seven).toMatchObject({ ok: true, grade: { score: 7, total: 10, passed: false } });
  });

  it.each(['l1', 'l2', 'review'])('accepts every quiz the generator builds for %s and counts it right', (slug) => {
    for (let i = 0; i < 200; i += 1) {
      const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: slug, seed: `seed-${i}` });
      expect(gradeQuiz(LESSONS, slug, answersFor(quiz, true))).toMatchObject({ ok: true, grade: { score: 10, passed: true } });
      const spelled = quiz.filter((question) => question.kind === 'fingerspell').length;
      expect(gradeQuiz(LESSONS, slug, answersFor(quiz, false))).toMatchObject({ ok: true, grade: { score: 0, passed: false } });
      expect(spelled).toBeLessThanOrEqual(2);
    }
  });

  it('marks each answer, ignoring case and outer spaces in spelling', () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 'eja' });
    const result = gradeQuiz(LESSONS, 'l1', answersFor(quiz, true));
    expect(result.ok && result.grade.answers.every((answer) => answer.isCorrect)).toBe(true);
  });

  it('never trusts a score: ten answers naming the same sign right are refused', () => {
    const cheat: SubmittedAnswer[] = Array.from({ length: 10 }, () => ({ questionType: 'guess_meaning', promptKey: 'a', answerValue: 'a', responseMs: 1 }));
    expect(gradeQuiz(LESSONS, 'l2', cheat)).toEqual({ ok: false, error: 'wrong_composition' });
    // l1 is first, so all ten from the lesson is the right shape, but every sign must be asked.
    expect(gradeQuiz(LESSONS, 'l1', cheat)).toEqual({ ok: false, error: 'wrong_composition' });
  });

  it('refuses unknown lessons, signs, answers, words, and the wrong number of answers', () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l2', seed: 'x' });
    const answers = answersFor(quiz, true);
    const signIndex = answers.findIndex((answer) => answer.questionType !== 'fingerspell');
    const replace = (patch: Partial<SubmittedAnswer>) => answers.map((answer, index) => (index === signIndex ? { ...answer, ...patch } : answer));

    expect(gradeQuiz(LESSONS, 'l9', answers)).toEqual({ ok: false, error: 'unknown_lesson' });
    expect(gradeQuiz(LESSONS, 'l2', answers.slice(1))).toEqual({ ok: false, error: 'wrong_count' });
    expect(gradeQuiz(LESSONS, 'l2', replace({ promptKey: 'zz' }))).toEqual({ ok: false, error: 'unknown_prompt' });
    expect(gradeQuiz(LESSONS, 'l2', replace({ answerValue: 'zz' }))).toEqual({ ok: false, error: 'unknown_answer' });
    expect(gradeQuiz(LESSONS, 'l2', replace({ questionType: 'fingerspell', promptKey: 'ADA' }))).toEqual({ ok: false, error: 'unknown_prompt' });
  });
});
