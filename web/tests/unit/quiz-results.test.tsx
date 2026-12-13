import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GradedAnswer } from '@/features/quiz/grading';
import { QuizResults } from '@/features/quiz/quiz-results';
import { letterSign } from './sign-fixture';

vi.mock('@/features/learn/player/sign-player', () => ({
  SignPlayer: (props: { label?: string }) => <div data-testid="player">{props.label}</div>,
  SequencePlayer: (props: { label: string }) => <div data-testid="player">{props.label}</div>,
}));

const [A, B] = ['A', 'B'].map((gloss, index) => letterSign(gloss, { video: { youtubeId: 'vid00000001', startSec: index * 2 + 1, endSec: index * 2 + 2 } }));
const SIGNS = { [A!.slug]: A!, [B!.slug]: B! };

const answer = (patch: Partial<GradedAnswer>): GradedAnswer => ({
  questionType: 'guess_meaning',
  promptKey: A!.slug,
  answerValue: A!.slug,
  responseMs: 1,
  isCorrect: true,
  ...patch,
});

function renderResults(score: number, answers: GradedAnswer[], passed = score >= 8) {
  const onRetry = vi.fn();
  render(
    <QuizResults
      score={score}
      total={10}
      passed={passed}
      answers={answers}
      signs={SIGNS}
      spellings={{ AB: [A!.slug, B!.slug] }}
      save={{ kind: 'saved' }}
      onRetry={onRetry}
      lessonHref="/belajar/bisindo/b1-1"
      nextLesson={{ href: '/belajar/bisindo/b1-2', title: 'Huruf F sampai J' }}
      headingRef={null}
    />,
  );
  return onRetry;
}

describe('QuizResults', () => {
  it('shows a pass with the next lesson and Ulangi', () => {
    const onRetry = renderResults(10, [answer({})]);
    expect(screen.getByText('Lulus.')).toBeTruthy();
    expect(screen.getByText('Semua jawaban benar.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Pelajaran berikutnya: Huruf F sampai J' }).getAttribute('href')).toBe('/belajar/bisindo/b1-2');
    fireEvent.click(screen.getByRole('button', { name: 'Ulangi' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('lists wrong answers, each with a replay in one player, and offers the lesson instead of the next one', () => {
    renderResults(7, [
      answer({}),
      answer({ promptKey: B!.slug, answerValue: A!.slug, isCorrect: false }),
      answer({ questionType: 'fingerspell', promptKey: 'AB', answerValue: ' ba ', isCorrect: false }),
    ]);
    expect(screen.getByText('Belum lulus. Butuh minimal 8 benar.')).toBeTruthy();
    expect(screen.getByText('Soal 2: Isyarat B. Jawaban kamu: A.')).toBeTruthy();
    expect(screen.getByText('Soal 3: Ejaan AB. Jawaban kamu: BA.')).toBeTruthy();
    expect(screen.queryByTestId('player')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Putar ulang soal 2' }));
    expect(screen.getAllByTestId('player').map((player) => player.textContent)).toEqual(['B']);
    fireEvent.click(screen.getByRole('button', { name: 'Putar ulang soal 3' }));
    expect(screen.getAllByTestId('player').map((player) => player.textContent)).toEqual(['ejaan AB']);

    expect(screen.queryByRole('link', { name: /Pelajaran berikutnya/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Kembali ke pelajaran' })).toBeTruthy();
  });
});
