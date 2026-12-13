import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { ProgressOverview } from '@/features/progress/progress-overview';
import { PROGRESS_KEY } from '@/features/progress/progress-store';
import { progressSummary, type SummaryCatalog } from '@/features/progress/summary';

const CATALOG: SummaryCatalog = {
  systems: [
    {
      system: 'bisindo',
      lessons: [
        { slug: 'b1-1', title: 'Huruf A sampai E', href: '/belajar/bisindo/b1-1' },
        { slug: 'b1-2', title: 'Huruf F sampai J', href: '/belajar/bisindo/b1-2' },
        { slug: 'b1-3', title: 'Huruf K sampai O', href: '/belajar/bisindo/b1-3' },
      ],
    },
    { system: 'sibi', lessons: [{ slug: 's1-1', title: 'Huruf A sampai E SIBI', href: '/belajar/sibi/s1-1' }] },
  ],
  glosses: { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F', g: 'G' },
};

const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T03:00:00.000Z`;

// Test data with known answers: 2 of 3 BISINDO lessons passed (plus one lesson no longer in content), 2 signs due
// on the 13th, and seven signs with stats of which five qualify as weak.
const PROGRESS: GuestProgress = {
  ...emptyProgress(),
  lessons: {
    'b1-1': { status: 'passed', updatedAt: at(1), bestScore: 9 },
    'b1-2': { status: 'passed', updatedAt: at(2), bestScore: 8 },
    'b1-3': { status: 'in_progress', updatedAt: at(3) },
    'lama-1': { status: 'passed', updatedAt: at(1) },
  },
  reviews: {
    a: { stage: 0, dueOn: '2026-12-13', doneAt: null },
    b: { stage: 1, dueOn: '2026-12-10', doneAt: null },
    c: { stage: 2, dueOn: '2026-12-16', doneAt: null },
    d: { stage: 2, dueOn: '2026-12-01', doneAt: at(1) },
  },
  signStats: {
    a: { attempts: 4, wrong: 3 }, // 75%
    b: { attempts: 3, wrong: 3 }, // 100%
    c: { attempts: 10, wrong: 5 }, // 50%
    d: { attempts: 2, wrong: 2 }, // too few attempts
    e: { attempts: 5, wrong: 0 }, // never wrong
    f: { attempts: 6, wrong: 3 }, // 50%, fewer attempts than c
    g: { attempts: 5, wrong: 1 }, // 20%
    zz: { attempts: 9, wrong: 9 }, // not in content
  },
  quizzes: [
    { lessonSlug: 'b1-1', score: 6, total: 10, passed: false, createdAt: at(1) },
    { lessonSlug: 'b1-1', score: 9, total: 10, passed: true, createdAt: at(2) },
    { lessonSlug: 'lama-1', score: 8, total: 10, passed: true, createdAt: at(3) },
  ],
};

describe('progressSummary', () => {
  const summary = progressSummary(PROGRESS, CATALOG, '2026-12-13');

  it('counts passed lessons per system out of the published ones', () => {
    expect(summary.systems).toEqual([
      { system: 'bisindo', passed: 2, total: 3 },
      { system: 'sibi', passed: 0, total: 1 },
    ]);
  });

  it('counts reviews due today and names the next date', () => {
    expect(summary.dueToday).toBe(2);
    expect(summary.nextDue).toBe('2026-12-16');
  });

  it('lists the five weakest signs with at least three attempts, by share of wrong answers', () => {
    expect(summary.weakest.map((sign) => `${sign.gloss} ${sign.wrong}/${sign.attempts}`)).toEqual(['B 3/3', 'A 3/4', 'C 5/10', 'F 3/6', 'G 1/5']);
  });

  it('lists quizzes newest first, keeping one whose lesson left content under its slug', () => {
    expect(summary.quizzes.map((quiz) => [quiz.title, quiz.score, quiz.href])).toEqual([
      ['lama-1', 8, null],
      ['Huruf A sampai E', 9, '/belajar/bisindo/b1-1'],
      ['Huruf A sampai E', 6, '/belajar/bisindo/b1-1'],
    ]);
  });
});

describe('ProgressOverview', () => {
  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it('shows the numbers of the test data', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T09:00:00+07:00'));
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(PROGRESS));
    render(<ProgressOverview catalog={CATALOG} />);

    const passed = screen.getByRole('region', { name: 'Pelajaran lulus' });
    expect(within(passed).getByText('2 dari 3')).toBeDefined();
    expect(within(passed).getByText('0 dari 1')).toBeDefined();
    expect(screen.getByText('2 isyarat perlu diulang.')).toBeDefined();
    expect(within(screen.getByRole('region', { name: 'Isyarat terlemah' })).getAllByRole('listitem')).toHaveLength(5);
    const history = within(screen.getByRole('region', { name: 'Riwayat kuis' })).getAllByRole('listitem');
    expect(history).toHaveLength(3);
    expect(history[1]?.textContent).toContain('Skor 9 dari 10, lulus');
    expect(screen.getByText('Progress ini hanya tersimpan di browser ini.')).toBeDefined();
  });

  it('explains empty sections for a new visitor', () => {
    render(<ProgressOverview catalog={CATALOG} />);
    expect(screen.getByText('Tidak ada ulangan hari ini.')).toBeDefined();
    expect(screen.getByText(/Belum ada kuis/)).toBeDefined();
    expect(screen.getByText(/minimal 3 kali di kuis/)).toBeDefined();
  });
});
