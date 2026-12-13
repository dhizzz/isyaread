import { isCorrectSpelling, MAX_FINGERSPELL, OWN_QUESTIONS, QUIZ_LENGTH, type QuizLesson } from '@/features/quiz/generator';
import type { QuizSession } from '@/features/quiz/session';

/** Brief §12 "Penilaian": one point per question, no penalty, a lesson passes with 8 of 10. */
export const PASS_SCORE = 8;

export const isPassing = (score: number): boolean => score >= PASS_SCORE;

export type QuestionType = 'guess_meaning' | 'pick_sign' | 'fingerspell';

/** One answer as the client sends it (brief §17, submitQuiz): what was asked and what was chosen, never a verdict. */
export type SubmittedAnswer = {
  questionType: QuestionType;
  /** The sign slug that was asked, or the spelled word. */
  promptKey: string;
  /** The sign slug that was chosen, or the typed word. */
  answerValue: string;
  responseMs: number;
};

export type GradedAnswer = SubmittedAnswer & { isCorrect: boolean };

export type QuizGrade = { score: number; total: number; passed: boolean; answers: GradedAnswer[] };

export type GradeError = 'unknown_lesson' | 'wrong_count' | 'unknown_prompt' | 'unknown_answer' | 'wrong_composition';

export type GradeResult = { ok: true; grade: QuizGrade } | { ok: false; error: GradeError };

/** A finished session as the answers the server grades. The session's own verdicts are not sent. */
export function answersFromSession(session: QuizSession): SubmittedAnswer[] {
  return session.checked.flatMap((checked, index): SubmittedAnswer[] => {
    const question = session.questions[index];
    if (question === undefined) return [];
    const responseMs = Math.round(checked.responseMs);
    if (question.kind === 'fingerspell') {
      const value = checked.answer.kind === 'text' ? checked.answer.value : '';
      return [{ questionType: 'fingerspell', promptKey: question.word, answerValue: value, responseMs }];
    }
    const chosen = checked.answer.kind === 'choice' ? question.options[checked.answer.index] : undefined;
    return [{ questionType: question.kind, promptKey: question.sign, answerValue: chosen ?? '', responseMs }];
  });
}

const isRight = (answer: SubmittedAnswer): boolean =>
  answer.questionType === 'fingerspell' ? isCorrectSpelling(answer.answerValue, answer.promptKey) : answer.answerValue === answer.promptKey;

/**
 * Grades a quiz from what was asked and what was chosen (brief §12 and §17). The client builds the questions, so
 * the server cannot know the options it showed; instead every key must belong to the module, and the questions must
 * have the shape the generator gives (Q8): 10 questions, 7 from the lesson and 3 from earlier lessons (or 10 from
 * the lesson when it is first or a review), every sign of a regular lesson asked, and at most two spelled words, all
 * from this lesson. The score is then counted here, never taken from the client.
 */
export function gradeQuiz(lessons: readonly QuizLesson[], lessonSlug: string, answers: readonly SubmittedAnswer[]): GradeResult {
  const index = lessons.findIndex((lesson) => lesson.slug === lessonSlug);
  const lesson = lessons[index];
  if (lesson === undefined) return { ok: false, error: 'unknown_lesson' };
  if (answers.length !== QUIZ_LENGTH) return { ok: false, error: 'wrong_count' };

  const pool = new Set(lessons.flatMap((candidate) => candidate.signs));
  const words = new Set(lesson.words);
  const own = new Set(lesson.kind === 'review' ? pool : lesson.signs);
  const earlier = new Set(
    lesson.kind === 'review' ? [] : lessons.slice(0, index).flatMap((candidate) => candidate.signs).filter((slug) => !own.has(slug)),
  );

  let ownCount = 0;
  let earlierCount = 0;
  let spelled = 0;
  const asked = new Set<string>();
  for (const answer of answers) {
    if (answer.questionType === 'fingerspell') {
      if (!words.has(answer.promptKey)) return { ok: false, error: 'unknown_prompt' };
      spelled += 1;
      ownCount += 1;
      continue;
    }
    if (!pool.has(answer.promptKey)) return { ok: false, error: 'unknown_prompt' };
    if (!pool.has(answer.answerValue)) return { ok: false, error: 'unknown_answer' };
    asked.add(answer.promptKey);
    if (own.has(answer.promptKey)) ownCount += 1;
    else if (earlier.has(answer.promptKey)) earlierCount += 1;
    else return { ok: false, error: 'wrong_composition' };
  }

  const expectedOwn = earlier.size === 0 ? QUIZ_LENGTH : OWN_QUESTIONS;
  const everySignAsked = lesson.kind === 'review' || lesson.signs.every((slug) => asked.has(slug));
  if (ownCount !== expectedOwn || earlierCount !== QUIZ_LENGTH - expectedOwn || spelled > MAX_FINGERSPELL || !everySignAsked) {
    return { ok: false, error: 'wrong_composition' };
  }

  const graded = answers.map((answer) => ({ ...answer, isCorrect: isRight(answer) }));
  const score = graded.filter((answer) => answer.isCorrect).length;
  return { ok: true, grade: { score, total: QUIZ_LENGTH, passed: isPassing(score), answers: graded } };
}
