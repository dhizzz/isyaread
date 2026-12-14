import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { previousLesson } from '@/features/learn/catalog';
import { LessonStudio } from '@/features/learn/lesson-studio';
import { LockedNotice } from '@/features/learn/locked-notice';
import { setMode } from '@/features/progress/account-store';
import { getProgress, updateProgress } from '@/features/progress/progress-store';
import type { Lesson } from '@isyaread/content';
import { letterSign } from './sign-fixture';

vi.mock('@/features/learn/player/sign-player', () => ({ SignPlayer: () => null }));

const FIRST = { slug: 'fx-1', title: 'Huruf A sampai E' };
const NOTICE = 'Pelajaran ini masih terkunci.';

function store(lessonSlug: string, status: 'in_progress' | 'passed') {
  updateProgress((progress) => ({
    ...progress,
    lessons: { ...progress.lessons, [lessonSlug]: { status, updatedAt: '2026-12-14T00:00:00.000Z' } },
  }));
}

function renderLesson(previous: typeof FIRST | null = FIRST) {
  const letter = letterSign('F');
  return render(
    <>
      <LockedNotice lessonSlug="fx-2" previous={previous} previousHref={previous && '/belajar/bisindo/fx-1'} />
      <LessonStudio
        lessonSlug="fx-2"
        previous={previous}
        lessonSigns={[letter]}
        signs={[letter]}
        words={[]}
        nextStep={{ href: '/belajar/bisindo', label: 'Kembali' }}
        spellName={false}
      />
    </>,
  );
}

describe('a lesson opened from its address', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
    act(() => updateProgress((progress) => ({ ...progress, lessons: {} })));
    window.localStorage.clear();
  });

  it('says it is locked, links the lesson to pass, and does not record the visit', () => {
    renderLesson();

    expect(screen.getByText(NOTICE)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Buka Huruf A sampai E' }).getAttribute('href')).toBe('/belajar/bisindo/fx-1');
    expect(getProgress().lessons).toEqual({});
  });

  it('opens once the lesson before it is passed', () => {
    renderLesson();
    act(() => store('fx-1', 'passed'));

    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(getProgress().lessons['fx-2']?.status).toBe('in_progress');
  });

  it('stays open when it was already started', () => {
    store('fx-2', 'in_progress');
    renderLesson();

    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it('is never locked as the first of its module', () => {
    renderLesson(null);

    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(getProgress().lessons['fx-2']?.status).toBe('in_progress');
  });

  it('is open in demo mode', () => {
    window.history.replaceState(null, '', '/?demo=1');
    renderLesson();

    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it('claims nothing before the session is read or when the account cannot be read', () => {
    setMode({ kind: 'pending' });
    const { unmount } = render(<LockedNotice lessonSlug="fx-2" previous={FIRST} previousHref="/belajar/bisindo/fx-1" />);
    expect(screen.queryByText(NOTICE)).toBeNull();
    unmount();

    setMode({ kind: 'account', snapshot: null });
    render(<LockedNotice lessonSlug="fx-2" previous={FIRST} previousHref="/belajar/bisindo/fx-1" />);
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});

it('previousLesson skips unpublished lessons and is null for the first or an unknown one', () => {
  const lessons = [
    { slug: 'a', title: 'A', published: true },
    { slug: 'b', title: 'B', published: false },
    { slug: 'c', title: 'C', published: true },
  ] as Lesson[];

  expect(previousLesson(lessons, 'c')).toEqual({ slug: 'a', title: 'A' });
  expect(previousLesson(lessons, 'a')).toBeNull();
  expect(previousLesson(lessons, 'zzz')).toBeNull();
});
