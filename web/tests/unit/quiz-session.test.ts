import { describe, expect, it } from 'vitest';
import type { Question } from '@/features/quiz/generator';
import {
  canCheck,
  checkAnswer,
  chooseAnswer,
  correctCount,
  currentQuestion,
  isFinished,
  isLocked,
  nextQuestion,
  startSession,
} from '@/features/quiz/session';

const QUESTIONS: Question[] = [
  { kind: 'guess_meaning', sign: 'a', options: ['b', 'a', 'c', 'd'], answerIndex: 1 },
  { kind: 'pick_sign', sign: 'c', options: ['c', 'a', 'b', 'd'], answerIndex: 0 },
  { kind: 'fingerspell', word: 'BACA' },
];

describe('quiz session', () => {
  it('checks a choice, locks it, and only then moves on', () => {
    let session = startSession(QUESTIONS, 1000);
    expect(canCheck(session)).toBe(false);
    expect(nextQuestion(session, 1100)).toBe(session);

    session = chooseAnswer(session, { kind: 'choice', index: 2 });
    session = chooseAnswer(session, { kind: 'choice', index: 1 });
    session = checkAnswer(session, 3500);
    expect(isLocked(session)).toBe(true);
    expect(session.checked[0]).toEqual({ answer: { kind: 'choice', index: 1 }, correct: true, responseMs: 2500 });

    // US-06: a checked answer cannot change, and checking twice records nothing new.
    expect(chooseAnswer(session, { kind: 'choice', index: 0 })).toBe(session);
    expect(checkAnswer(session, 4000)).toBe(session);

    session = nextQuestion(session, 5000);
    expect(currentQuestion(session)?.kind).toBe('pick_sign');
    expect(session.draft).toBeNull();
    expect(session.shownAt).toBe(5000);
  });

  it('marks a wrong choice as wrong', () => {
    const session = checkAnswer(chooseAnswer(startSession(QUESTIONS, 0), { kind: 'choice', index: 0 }), 10);
    expect(session.checked[0]?.correct).toBe(false);
  });

  it('accepts spelling in any case with spaces at the ends, and refuses a blank answer', () => {
    let session = startSession(QUESTIONS.slice(2), 0);
    session = chooseAnswer(session, { kind: 'text', value: '   ' });
    expect(canCheck(session)).toBe(false);
    session = chooseAnswer(session, { kind: 'text', value: ' baca ' });
    session = checkAnswer(session, 10);
    expect(session.checked[0]?.correct).toBe(true);
  });

  it('finishes after the last question and counts the correct answers', () => {
    let session = startSession(QUESTIONS, 0);
    const answers = [
      { kind: 'choice', index: 1 },
      { kind: 'choice', index: 3 },
      { kind: 'text', value: 'BACA' },
    ] as const;
    for (const answer of answers) {
      session = nextQuestion(checkAnswer(chooseAnswer(session, answer), 1), 2);
    }
    expect(isFinished(session)).toBe(true);
    expect(currentQuestion(session)).toBeUndefined();
    expect(correctCount(session)).toBe(2);
    expect(chooseAnswer(session, { kind: 'choice', index: 0 })).toBe(session);
  });
});
