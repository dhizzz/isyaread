import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignComparison } from '@/features/dictionary/sign-comparison';
import { letterSign } from './sign-fixture';

// The player has its own tests; here it only shows which sign it was given.
vi.mock('@/features/learn/player/sign-player', () => ({
  SignPlayer: (props: { sign: { slug: string; gloss: string } }) => <div data-testid="player">{props.sign.slug}</div>,
}));

const BISINDO = letterSign('A');
const SIBI = letterSign('A', { system: 'sibi' });

const players = () => screen.queryAllByTestId('player').map((player) => player.textContent);

describe('SignComparison', () => {
  it('shows one player and no compare button when the other system has no pair', () => {
    render(<SignComparison sign={BISINDO} pair={null} />);
    expect(players()).toEqual([BISINDO.slug]);
    expect(screen.queryByRole('button', { name: /Bandingkan/ })).toBeNull();
  });

  it('compares side by side with only one player mounted at a time (Q10)', () => {
    render(<SignComparison sign={BISINDO} pair={SIBI} />);
    fireEvent.click(screen.getByRole('button', { name: 'Bandingkan dengan SIBI' }));

    expect(screen.getByRole('heading', { name: 'BISINDO dan SIBI' })).toBeTruthy();
    expect(screen.getAllByText('BISINDO').length).toBeGreaterThan(0);
    expect(players()).toEqual([BISINDO.slug]);

    fireEvent.click(screen.getByRole('button', { name: 'Putar isyarat SIBI' }));
    expect(players()).toEqual([SIBI.slug]);
    expect(screen.getByRole('button', { name: 'Putar isyarat BISINDO' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tutup perbandingan' }));
    expect(players()).toEqual([BISINDO.slug]);
  });
});
