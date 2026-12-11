import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from '@/app/page';

describe('HomePage', () => {
  it('names the app and says lessons are not available yet', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'isyaread' })).toBeDefined();
    expect(screen.getByText('Situs ini sedang dibangun. Materi pelajaran belum tersedia.')).toBeDefined();
  });
});
