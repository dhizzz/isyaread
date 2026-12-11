import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NavLinks } from '@/components/nav-links';
import { MAIN_NAV } from '@/lib/navigation';

describe('NavLinks', () => {
  it('marks only the current page', () => {
    render(<NavLinks items={MAIN_NAV} pathname="/belajar" />);
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Tentang' }).hasAttribute('aria-current')).toBe(false);
  });

  it('marks no link before the pathname is known', () => {
    render(<NavLinks items={MAIN_NAV} pathname={null} />);
    for (const link of screen.getAllByRole('link')) expect(link.hasAttribute('aria-current')).toBe(false);
  });
});
