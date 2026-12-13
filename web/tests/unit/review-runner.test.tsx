import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContentModule } from '@isyaread/content';
import { emptyProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { PROGRESS_KEY, getProgress } from '@/features/progress/progress-store';
import { reviewQuestion } from '@/features/quiz/generator';
import { reviewMaterial } from '@/features/review/review-data';
import { ReviewRunner } from '@/features/review/review-runner';
import { formatDay } from '@/features/review/schedule';
import { letterSign } from './sign-fixture';

vi.mock('@/features/learn/player/sign-player', () => ({
  SignPlayer: (props: { label?: string }) => <div data-testid="player">{props.label}</div>,
}));

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'].map((gloss) => letterSign(gloss));
const slug = (gloss: string) => `bisindo-huruf-${gloss.toLowerCase()}`;
const MODULE = {
  code: 'b1',
  system: 'bisindo',
  title: 'Abjad',
  order: 1,
  lessons: [{ slug: 'b1-1', title: 'b1-1', kind: 'lesson', objectives: ['uji'], signs: LETTERS.map((sign) => sign.slug), words: [], published: true }],
} as unknown as ContentModule;
const MATERIAL = reviewMaterial([MODULE], LETTERS);

function store(reviews: GuestProgress['reviews']) {
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyProgress(), reviews }));
}

/** Picks the option with the given gloss, or any other option when `wrong`, and checks it. */
function answer(gloss: string, wrong = false) {
  const radio = wrong
    ? screen.getAllByRole('radio').find((option) => option.parentElement?.textContent !== gloss)!
    : screen.getByRole('radio', { name: gloss });
  fireEvent.click(radio);
  fireEvent.click(screen.getByRole('button', { name: 'Periksa' }));
}


beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

describe('reviewQuestion and reviewMaterial', () => {
  it('asks the meaning with three distractors from the module and the answer among four options', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const question = reviewQuestion(slug('A'), MATERIAL.pools[slug('A')]!, seed);
      expect(question.kind).toBe('guess_meaning');
      expect(new Set(question.options).size).toBe(4);
      expect(question.options[question.answerIndex]).toBe(slug('A'));
      for (const option of question.options) expect(MATERIAL.pools[slug('A')]).toContain(option);
    }
  });

  it('formats a day in Indonesian', () => {
    expect(formatDay('2026-12-14')).toBe('Senin, 14 Desember 2026');
  });
});

describe('ReviewRunner with a faked date', () => {
  it('shows the next review date when nothing is due today', () => {
    vi.setSystemTime(new Date('2026-12-13T10:00:00+07:00'));
    store({ [slug('A')]: { stage: 0, dueOn: '2026-12-14', doneAt: null } });
    render(<ReviewRunner material={MATERIAL} />);
    expect(screen.getByText('Tidak ada ulangan hari ini.')).toBeDefined();
    expect(screen.getByText('Ulangan berikutnya: Senin, 14 Desember 2026.')).toBeDefined();
  });

  it('says how the queue fills when it is empty', () => {
    vi.setSystemTime(new Date('2026-12-13T10:00:00+07:00'));
    render(<ReviewRunner material={MATERIAL} />);
    expect(screen.getByText(/muncul di sini mulai besok/)).toBeDefined();
  });

  it('asks the signs due today, oldest first, and moves them by the schedule', async () => {
    // Tomorrow in Jakarta, though still the 13th in UTC: the day follows the learner's zone.
    vi.setSystemTime(new Date('2026-12-14T06:00:00+07:00'));
    store({
      [slug('A')]: { stage: 0, dueOn: '2026-12-14', doneAt: null },
      [slug('B')]: { stage: 1, dueOn: '2026-12-12', doneAt: null },
      [slug('C')]: { stage: 2, dueOn: '2026-12-20', doneAt: null },
    });
    render(<ReviewRunner material={MATERIAL} />);

    expect(screen.getByRole('heading', { name: 'Isyarat 1 dari 2' })).toBeDefined();
    // B waited longest, so it comes first; answer it right.
    await act(async () => answer('B'));
    expect(screen.getByText('Benar.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Isyarat berikutnya' }));

    expect(screen.getByRole('heading', { name: 'Isyarat 2 dari 2' })).toBeDefined();
    // A is next; answer it wrong.
    await act(async () => answer('A', true));
    expect(screen.getByText('Salah. Jawaban yang benar: A.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Selesai' }));
    expect(screen.getByText('Benar 1 dari 2. Isyarat yang salah muncul lagi besok.')).toBeDefined();

    expect(getProgress().reviews).toEqual({
      [slug('A')]: { stage: 0, dueOn: '2026-12-15', doneAt: null },
      [slug('B')]: { stage: 2, dueOn: '2026-12-21', doneAt: null },
      [slug('C')]: { stage: 2, dueOn: '2026-12-20', doneAt: null },
    });
  });

  it('takes a sign out of the queue after its third right review', async () => {
    vi.setSystemTime(new Date('2026-12-21T09:00:00+07:00'));
    store({ [slug('A')]: { stage: 2, dueOn: '2026-12-21', doneAt: null } });
    render(<ReviewRunner material={MATERIAL} />);
    await act(async () => answer('A'));
    expect(getProgress().reviews[slug('A')]?.doneAt).toBe(new Date('2026-12-21T09:00:00+07:00').toISOString());
  });

  it('shows at most 20 signs', () => {
    vi.setSystemTime(new Date('2026-12-14T09:00:00+07:00'));
    const many = Object.fromEntries(
      Array.from({ length: 25 }, (_, index) => [`bisindo-huruf-${['a', 'b', 'c', 'd', 'e', 'f'][index % 6]}${index}`, { stage: 0 as const, dueOn: '2026-12-14', doneAt: null }]),
    );
    const material = {
      signs: { ...MATERIAL.signs, ...Object.fromEntries(Object.keys(many).map((key) => [key, { ...MATERIAL.signs[slug('A')]!, slug: key, gloss: key }])) },
      pools: { ...MATERIAL.pools, ...Object.fromEntries(Object.keys(many).map((key) => [key, [key, ...MATERIAL.pools[slug('A')]!]])) },
    };
    store(many);
    render(<ReviewRunner material={material} />);
    expect(screen.getByRole('heading', { name: 'Isyarat 1 dari 20' })).toBeDefined();
  });

});
