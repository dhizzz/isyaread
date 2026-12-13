import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SystemBadge } from '@/components/system-badge';
import type { LessonEntry, LessonStatus } from '@/features/learn/catalog';
import { LessonCard } from '@/features/learn/lesson-card';

function entry(status: LessonStatus, href: string | null, extra: Partial<LessonEntry> = {}): LessonEntry {
  const signs = ['fx-a', 'fx-b', 'fx-c', 'fx-d', 'fx-e'];
  return { slug: 'fx-1', title: 'Huruf A sampai E', isReview: false, signs, status, href, previous: null, ...extra };
}

describe('LessonCard', () => {
  it.each([
    [{ kind: 'open' } as const, 'Terbuka'],
    [{ kind: 'in_progress' } as const, 'Sedang dipelajari'],
    [{ kind: 'passed' } as const, 'Lulus'],
  ])('links an openable lesson and names its status (%o)', (status, label) => {
    render(<LessonCard lesson={entry(status, '/belajar/bisindo/fx-1')} />);

    expect(screen.getByRole('link', { name: 'Huruf A sampai E' }).getAttribute('href')).toBe('/belajar/bisindo/fx-1');
    expect(screen.getByText(label)).toBeDefined();
    expect(screen.getByText('5 isyarat')).toBeDefined();
  });

  it('shows a coming-soon lesson without a link', () => {
    render(<LessonCard lesson={entry({ kind: 'coming_soon' }, null)} />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { level: 3, name: 'Huruf A sampai E' })).toBeDefined();
    expect(screen.getByText('Segera hadir')).toBeDefined();
  });

  it('explains how a locked lesson opens', () => {
    render(<LessonCard lesson={entry({ kind: 'locked', reason: 'Lulus kuis pelajaran sebelumnya dulu.' }, null)} />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Terkunci')).toBeDefined();
    expect(screen.getByText('Lulus kuis pelajaran sebelumnya dulu.')).toBeDefined();
  });

  it('pairs every status text with an icon that screen readers skip', () => {
    const { container } = render(<LessonCard lesson={entry({ kind: 'open' }, '/x')} />);

    const icon = container.querySelector('svg');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.parentElement?.textContent).toBe('Terbuka');
  });

  it('marks review lessons', () => {
    const signs = Array.from({ length: 26 }, (_, index) => `fx-${index}`);
    render(<LessonCard lesson={entry({ kind: 'open' }, '/x', { isReview: true, signs })} />);

    expect(screen.getByText('26 isyarat · ulasan seluruh modul')).toBeDefined();
  });

  it('counts the signs marked as understood, and says so once all are', () => {
    const { rerender } = render(<LessonCard lesson={entry({ kind: 'in_progress' }, '/x')} understood={2} />);
    expect(screen.getByText('5 isyarat · 2 sudah paham')).toBeDefined();

    rerender(<LessonCard lesson={entry({ kind: 'in_progress' }, '/x')} understood={5} />);
    expect(screen.getByText('5 isyarat · semua sudah paham')).toBeDefined();
  });
});

describe('SystemBadge', () => {
  it('always writes the system name', () => {
    render(
      <>
        <SystemBadge system="bisindo" />
        <SystemBadge system="sibi" />
      </>,
    );

    expect(screen.getByText('BISINDO')).toBeDefined();
    expect(screen.getByText('SIBI')).toBeDefined();
  });
});
