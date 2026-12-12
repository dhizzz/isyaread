import { isCorrectSpelling, type Question } from '@/features/quiz/generator';

/**
 * One quiz attempt as a pure state machine (brief §9 and §12, F2-02): one question at a time, an answer is chosen,
 * checked, and then locked, and only a checked question moves on. The screen only renders this state.
 */

export type Answer = { kind: 'choice'; index: number } | { kind: 'text'; value: string };

export type CheckedAnswer = {
  answer: Answer;
  correct: boolean;
  /** Time from showing the question to checking it. Brief §12 records it without scoring it. */
  responseMs: number;
};

export type QuizSession = {
  questions: readonly Question[];
  /** Index of the question on screen; equals questions.length once the quiz is over. */
  current: number;
  /** The not yet checked answer to the current question. */
  draft: Answer | null;
  /** Checked answers, one per question so far, in order. */
  checked: CheckedAnswer[];
  /** When the current question appeared, in the clock's milliseconds. */
  shownAt: number;
};

export function startSession(questions: readonly Question[], now: number): QuizSession {
  return { questions, current: 0, draft: null, checked: [], shownAt: now };
}

export function currentQuestion(session: QuizSession): Question | undefined {
  return session.questions[session.current];
}

/** True after "Periksa" on the current question, until "Lanjut". */
export function isLocked(session: QuizSession): boolean {
  return session.checked.length > session.current;
}

export function isFinished(session: QuizSession): boolean {
  return session.current >= session.questions.length;
}

export function isCorrect(question: Question, answer: Answer): boolean {
  if (question.kind === 'fingerspell') return answer.kind === 'text' && isCorrectSpelling(answer.value, question.word);
  return answer.kind === 'choice' && answer.index === question.answerIndex;
}

/** Whether a draft can be checked: a choice was made, or the typed answer has more than spaces. */
export function canCheck(session: QuizSession): boolean {
  const { draft } = session;
  if (isFinished(session) || isLocked(session) || draft === null) return false;
  return draft.kind === 'choice' || draft.value.trim() !== '';
}

/** Choosing or typing changes the draft; a checked question keeps its answer (US-06: locked after checking). */
export function chooseAnswer(session: QuizSession, answer: Answer): QuizSession {
  if (isFinished(session) || isLocked(session)) return session;
  return { ...session, draft: answer };
}

export function checkAnswer(session: QuizSession, now: number): QuizSession {
  const question = currentQuestion(session);
  if (!question || !canCheck(session) || session.draft === null) return session;
  const result: CheckedAnswer = {
    answer: session.draft,
    correct: isCorrect(question, session.draft),
    responseMs: Math.max(0, now - session.shownAt),
  };
  return { ...session, checked: [...session.checked, result] };
}

export function nextQuestion(session: QuizSession, now: number): QuizSession {
  if (!isLocked(session)) return session;
  return { ...session, current: session.current + 1, draft: null, shownAt: now };
}

export function correctCount(session: QuizSession): number {
  return session.checked.filter((result) => result.correct).length;
}
