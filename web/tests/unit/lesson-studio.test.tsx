import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { letterSigns, spellWords } from '@/features/learn/lesson';
import { LessonStudio } from '@/features/learn/lesson-studio';
import { CHARACTER_SHORTCUTS_KEY } from '@/features/learn/shortcut-preference';
import { letterSign } from './sign-fixture';

// The player has its own tests; here it only reports which sign it was given and how.
const { playerProps } = vi.hoisted(() => ({ playerProps: vi.fn() }));
vi.mock('@/features/learn/player/sign-player', () => ({
  SignPlayer: (props: { sign: { gloss: string }; showCredit?: boolean; keyboardShortcuts?: boolean }) => {
    playerProps(props);
    return <div data-testid="player">{props.sign.gloss}</div>;
  },
}));

const A = letterSign('A');
const B = letterSign('B');
const C = letterSign('C');
// Taught in an earlier lesson; only reachable through a spelled word.
const Z = letterSign('Z', { region: null });
const LESSON = [A, B, C];

function renderStudio(words: string[] = []) {
  const spelled = spellWords(words, letterSigns([A, B, C, Z], 'bisindo'));
  return render(<LessonStudio lessonSigns={LESSON} signs={[...LESSON, Z]} words={spelled} />);
}

function shownSign() {
  return screen.getByRole('heading', { level: 2, name: /^[A-Z]$/ }).textContent;
}

describe('LessonStudio', () => {
  beforeEach(() => playerProps.mockClear());

  it('starts on the first sign with its position, player, and info card', () => {
    renderStudio();

    expect(shownSign()).toBe('A');
    expect(screen.getByText('Isyarat 1 dari 3: A')).toBeDefined();
    expect(screen.getByTestId('player').textContent).toBe('A');
    expect(screen.getByText('Kota uji')).toBeDefined();
  });

  it('gives the player its shortcuts and leaves the credit to the info card', () => {
    renderStudio();

    expect(playerProps).toHaveBeenLastCalledWith(expect.objectContaining({ showCredit: false, keyboardShortcuts: true }));
    expect(screen.getAllByRole('link', { name: 'Video uji' })).toHaveLength(1);
  });

  it('steps through the signs with the arrow keys and stops at both ends', () => {
    renderStudio();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(shownSign()).toBe('A');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(shownSign()).toBe('B');
    expect(screen.getByText('Isyarat 2 dari 3: B')).toBeDefined();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(shownSign()).toBe('C');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(shownSign()).toBe('B');
  });

  it('keeps the arrow keys for fields and browser combinations', () => {
    const { container } = render(
      <>
        <input aria-label="Cari" />
        <LessonStudio lessonSigns={LESSON} signs={LESSON} words={[]} />
      </>,
    );
    const field = container.querySelector('input');
    if (!field) throw new Error('No input');

    fireEvent.keyDown(field, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight', altKey: true });

    expect(shownSign()).toBe('A');
  });

  it('steps with the previous and next buttons, which stay focusable but inert at the ends', () => {
    renderStudio();
    const previous = screen.getByRole('button', { name: 'Sebelumnya' });
    const next = screen.getByRole('button', { name: 'Berikutnya' });

    expect(previous.getAttribute('aria-disabled')).toBe('true');
    expect(previous.hasAttribute('disabled')).toBe(false);
    fireEvent.click(previous);
    expect(shownSign()).toBe('A');

    fireEvent.click(next);
    fireEvent.click(next);
    expect(shownSign()).toBe('C');
    expect(next.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(next);
    expect(shownSign()).toBe('C');
    expect(previous.getAttribute('aria-disabled')).toBe('false');
  });

  it('opens a sign from the list and marks it as pressed', () => {
    renderStudio();
    const list = screen.getByRole('complementary', { name: 'Isyarat di pelajaran ini' });

    fireEvent.click(within(list).getByRole('button', { name: 'C' }));

    expect(shownSign()).toBe('C');
    expect(within(list).getByRole('button', { name: 'C' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(list).getByRole('button', { name: 'A' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('shows each spelled word as a group of letters that open their signs', () => {
    renderStudio(['BACA']);
    const word = screen.getByRole('group', { name: 'Kata BACA' });

    expect(within(word).getAllByRole('button').map((button) => button.textContent)).toEqual(['B', 'A', 'C', 'A']);
    fireEvent.click(within(word).getAllByRole('button', { name: 'A' })[0] as HTMLElement);

    expect(shownSign()).toBe('A');
    // Both A letters point to the shown sign.
    expect(within(word).getAllByRole('button', { pressed: true })).toHaveLength(2);
  });

  it('shows a letter from an earlier lesson, then returns to the lesson list with the arrows', () => {
    renderStudio(['ZAB']);

    fireEvent.click(within(screen.getByRole('group', { name: 'Kata ZAB' })).getByRole('button', { name: 'Z' }));
    expect(shownSign()).toBe('Z');
    expect(screen.getByText('Huruf dari kata ejaan: Z')).toBeDefined();
    expect(screen.getByText('daerah tidak diketahui')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Sebelumnya' }).getAttribute('aria-disabled')).toBe('false');

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(shownSign()).toBe('A');
  });

  it('shows a letter without a sign as plain text', () => {
    renderStudio(['AX']);
    const word = screen.getByRole('group', { name: 'Kata AX' });

    expect(within(word).queryByRole('button', { name: 'X' })).toBeNull();
    expect(within(word).getByText('X')).toBeDefined();
  });

  it('leaves out the spelling section when the lesson has no words', () => {
    renderStudio();

    expect(screen.queryByRole('heading', { name: 'Ejaan kata' })).toBeNull();
  });

  describe('character shortcut switch', () => {
    afterEach(() => window.localStorage.clear());

    it('turns R, 1, 2, and 3 off for the player and remembers it on this device', () => {
      const { unmount } = renderStudio();
      const toggle = screen.getByRole('checkbox', { name: 'Pintasan R, 1, 2, dan 3 aktif' }) as HTMLInputElement;
      expect(toggle.checked).toBe(true);

      fireEvent.click(toggle);

      expect(toggle.checked).toBe(false);
      expect(playerProps).toHaveBeenLastCalledWith(expect.objectContaining({ keyboardShortcuts: false }));
      expect(window.localStorage.getItem(CHARACTER_SHORTCUTS_KEY)).toBe('off');

      unmount();
      renderStudio();
      expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
    });

    it('stores nothing while the shortcuts stay on', () => {
      renderStudio();
      const toggle = screen.getByRole('checkbox');

      fireEvent.click(toggle);
      fireEvent.click(toggle);

      expect(window.localStorage.getItem(CHARACTER_SHORTCUTS_KEY)).toBeNull();
      expect(playerProps).toHaveBeenLastCalledWith(expect.objectContaining({ keyboardShortcuts: true }));
    });

    it('keeps the arrow keys working while the switch has focus', () => {
      renderStudio();
      const toggle = screen.getByRole('checkbox');
      toggle.focus();

      fireEvent.keyDown(toggle, { key: 'ArrowRight' });

      expect(shownSign()).toBe('B');
    });
  });
});
