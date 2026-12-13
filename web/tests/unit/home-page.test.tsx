import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import HomePage from '@/app/page';
import { markLessonOpened } from '@/features/progress/guest-progress';
import { updateProgress } from '@/features/progress/progress-store';
import { modules } from '@/lib/content';

describe('HomePage', () => {
  afterEach(() => window.localStorage.clear());

  it('states its purpose and starts learning from one button', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'isyaread' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Mulai belajar' }).getAttribute('href')).toBe('/belajar');
  });

  it('offers both systems as cards', () => {
    render(<HomePage />);
    const systems = screen.getByRole('region', { name: 'Pilih sistem' });

    expect(within(systems).getByRole('link', { name: 'Bahasa Isyarat Indonesia' }).getAttribute('href')).toBe('/belajar/bisindo');
    expect(within(systems).getByRole('link', { name: 'Sistem Isyarat Bahasa Indonesia' }).getAttribute('href')).toBe(
      '/belajar/sibi',
    );
  });

  it('carries a short privacy note linking to the privacy page', () => {
    render(<HomePage />);

    expect(screen.getByText(/Tanpa masuk, progress belajar hanya disimpan di browser ini/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Baca penjelasan privasi' }).getAttribute('href')).toBe('/privasi');
  });

  it('shows no continue card to a new visitor', () => {
    render(<HomePage />);

    expect(screen.queryByRole('region', { name: 'Lanjutkan' })).toBeNull();
  });

  it('offers the lesson in progress to a returning visitor', () => {
    const lesson = modules.flatMap((entry) => entry.lessons).find((candidate) => candidate.published);
    if (!lesson) return;
    updateProgress((progress) => markLessonOpened(progress, lesson.slug, new Date()));

    render(<HomePage />);

    const card = screen.getByRole('region', { name: 'Lanjutkan' });
    expect(within(card).getByRole('link', { name: lesson.title })).toBeDefined();
    expect(within(card).getByText(new RegExp(`0 dari ${lesson.signs.length} sudah paham`))).toBeDefined();
  });
});
