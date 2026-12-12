import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { quizData } from '@/features/quiz/quiz-data';
import { QuizRunner } from '@/features/quiz/quiz-runner';
import { letterSign } from './sign-fixture';
import type { ContentModule } from '@isyaread/content';

// The players have their own tests; here they only show what they were asked to play and under which label.
vi.mock('@/features/learn/player/sign-player', () => ({
  SignPlayer: (props: { sign: { gloss: string }; label?: string }) => <div data-testid="player">{props.label}</div>,
  SequencePlayer: (props: { clips: unknown[]; label: string }) => (
    <div data-testid="player">
      {props.label} ({props.clips.length})
    </div>
  ),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const LETTERS = ['A', 'B', 'C', 'D', 'E'].map((gloss, index) =>
  letterSign(gloss, { video: { youtubeId: 'vid00000001', startSec: index * 2 + 1, endSec: index * 2 + 2 } }),
);
const MODULE = {
  code: 'b1',
  system: 'bisindo',
  title: 'Abjad',
  order: 1,
  lessons: [
    { slug: 'b1-1', title: 'b1-1', kind: 'lesson', objectives: ['uji'], signs: LETTERS.map((sign) => sign.slug), words: ['ABA'], published: true },
  ],
} as unknown as ContentModule;

function renderQuiz() {
  return render(<QuizRunner {...quizData(MODULE, LETTERS)} lessonSlug="b1-1" lessonHref="/belajar/bisindo/b1-1" />);
}

/** Answers the question on screen with its first choice, or a typed word, and returns the submit button. */
function answerCurrent() {
  const text = screen.queryByRole('textbox', { name: 'Jawaban' });
  if (text) fireEvent.change(text, { target: { value: 'aba' } });
  else fireEvent.click(screen.getAllByRole('radio')[0]!);
  return screen.getByRole('button', { name: 'Periksa' });
}

describe('QuizRunner', () => {
  it('never names the answer in the player', () => {
    renderQuiz();
    for (const player of screen.getAllByTestId('player')) {
      expect(player.textContent).not.toMatch(/isyarat [A-E]\b/);
    }
  });

  it('ignores Periksa without an answer, then locks the answer with feedback', () => {
    renderQuiz();
    expect(screen.getByRole('heading', { name: 'Soal 1 dari 10' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Periksa' }));
    expect(screen.queryByText(/^(Benar|Salah)/)).toBeNull();

    fireEvent.click(answerCurrent());
    expect(screen.getByText(/^(Benar\.|Salah\. Jawaban yang benar: )/)).toBeTruthy();
    for (const input of screen.queryAllByRole('radio')) expect((input as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Soal berikutnya' })).toBeTruthy();
  });

  it('runs through ten questions to a result, and starts a new quiz on Ulangi', () => {
    renderQuiz();
    for (let number = 1; number <= 10; number += 1) {
      expect(screen.getByRole('heading', { name: `Soal ${number} dari 10` })).toBeTruthy();
      fireEvent.click(answerCurrent());
      fireEvent.click(screen.getByRole('button', { name: number === 10 ? 'Lihat hasil' : 'Soal berikutnya' }));
    }
    const result = screen.getByRole('region', { name: 'Kuis selesai' });
    expect(within(result).getByText(/^\d+ dari 10 benar\.$/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ulangi kuis' }));
    expect(screen.getByRole('heading', { name: 'Soal 1 dari 10' })).toBeTruthy();
  });

  it('asks before leaving once a question has been answered', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }));
    expect(confirm).not.toHaveBeenCalled();

    fireEvent.click(answerCurrent());
    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }));
    expect(confirm).toHaveBeenCalledOnce();
    confirm.mockRestore();
  });
});
