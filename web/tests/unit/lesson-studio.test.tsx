import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { letterSigns, spellWords } from '@/features/learn/lesson';
import { LessonStudio } from '@/features/learn/lesson-studio';
import { CHARACTER_SHORTCUTS_KEY } from '@/features/learn/shortcut-preference';
import { PROGRESS_KEY } from '@/features/progress/progress-store';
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
const NEXT_STEP = { href: '/belajar/bisindo/fx-2', label: 'Lanjut ke Huruf F sampai J' };

function renderStudio(words: string[] = [], spellName = false) {
  const spelled = spellWords(words, letterSigns([A, B, C, Z], 'bisindo'));
  return render(
    <LessonStudio
      lessonSlug="fx-1"
      previous={null}
      lessonSigns={LESSON}
      signs={[...LESSON, Z]}
      words={spelled}
      nextStep={NEXT_STEP}
      spellName={spellName}
    />,
  );
}

function storedProgress() {
  return JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? 'null') as {
    lessons: Record<string, { status: string }>;
    signs: Record<string, unknown>;
  } | null;
}

function shownSign() {
  return screen.getByRole('heading', { level: 2, name: /^[A-Z]$/ }).textContent;
}

describe('LessonStudio', () => {
  beforeEach(() => playerProps.mockClear());
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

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
        <LessonStudio lessonSlug="fx-1" previous={null} lessonSigns={LESSON} signs={LESSON} words={[]} nextStep={NEXT_STEP} spellName={false} />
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

  describe('Sudah paham', () => {
    const understoodButton = () => screen.getByRole('button', { name: 'Sudah paham' });
    const signList = () => screen.getByRole('complementary', { name: 'Isyarat di pelajaran ini' });

    it('puts the lesson in progress as soon as it opens', () => {
      renderStudio();

      expect(storedProgress()?.lessons['fx-1']?.status).toBe('in_progress');
    });

    it('marks the shown sign, ticks it in the list, and counts it', () => {
      renderStudio();
      expect(understoodButton().getAttribute('aria-pressed')).toBe('false');
      expect(within(signList()).getByText('0 dari 3 sudah paham')).toBeDefined();

      fireEvent.click(understoodButton());

      expect(understoodButton().getAttribute('aria-pressed')).toBe('true');
      expect(within(signList()).getByRole('button', { name: 'A, sudah paham' })).toBeDefined();
      expect(within(signList()).getByText('1 dari 3 sudah paham')).toBeDefined();
      expect(Object.keys(storedProgress()?.signs ?? {})).toEqual([A.slug]);
    });

    it('follows the shown sign and keeps marks after the page is opened again', () => {
      const { unmount } = renderStudio();
      fireEvent.click(understoodButton());
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(understoodButton().getAttribute('aria-pressed')).toBe('false');

      unmount();
      renderStudio();

      expect(understoodButton().getAttribute('aria-pressed')).toBe('true');
      expect(within(signList()).getByText('1 dari 3 sudah paham')).toBeDefined();
    });

    it('takes a mark back on a second press', () => {
      renderStudio();

      fireEvent.click(understoodButton());
      fireEvent.click(understoodButton());

      expect(understoodButton().getAttribute('aria-pressed')).toBe('false');
      expect(storedProgress()?.signs).toEqual({});
    });

    it('says the lesson is done once every sign is marked, with the next step', () => {
      renderStudio();
      const status = screen.getByRole('status');
      expect(status.textContent).toBe('');

      for (const gloss of ['A', 'B', 'C']) {
        fireEvent.click(within(signList()).getByRole('button', { name: gloss }));
        fireEvent.click(understoodButton());
      }

      expect(within(status).getByText('Semua isyarat di pelajaran ini sudah ditandai paham.')).toBeDefined();
      expect(within(status).getByRole('link', { name: NEXT_STEP.label }).getAttribute('href')).toBe(NEXT_STEP.href);
    });

    it('does not count a letter from an earlier lesson toward this one', () => {
      renderStudio(['ZA']);

      fireEvent.click(within(screen.getByRole('group', { name: 'Kata ZA' })).getByRole('button', { name: 'Z' }));
      fireEvent.click(understoodButton());

      expect(within(signList()).getByText('0 dari 3 sudah paham')).toBeDefined();
    });

    it('says so when the browser refuses to store the mark', async () => {
      renderStudio();
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError');
      });

      fireEvent.click(understoodButton());

      expect(understoodButton().getAttribute('aria-pressed')).toBe('false');
      expect(await within(screen.getByRole('status')).findByText(/browser ini menolak penyimpanan lokal/)).toBeDefined();
    });
  });

  describe('character shortcut switch', () => {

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
  it('offers name spelling only when asked to', () => {
    renderStudio();
    expect(screen.queryByRole('heading', { name: 'Eja nama kamu' })).toBeNull();
  });

  it('turns a typed name into letter buttons that play the sign, and keeps the name out of storage', () => {
    renderStudio([], true);
    fireEvent.change(screen.getByRole('textbox', { name: 'Nama' }), { target: { value: 'Abc ba' } });

    const first = screen.getByRole('group', { name: 'Kata ABC' });
    expect(within(first).getAllByRole('button').map((button) => button.textContent)).toEqual(['A', 'B', 'C']);
    fireEvent.click(within(screen.getByRole('group', { name: 'Kata BA' })).getByRole('button', { name: 'B' }));
    expect(shownSign()).toBe('B');

    const stored = Object.keys(window.localStorage).map((key) => window.localStorage.getItem(key) ?? '');
    expect(stored.some((value) => /abc/i.test(value))).toBe(false);
  });

  it('shows letters the lesson does not teach without a button, and says what was skipped', () => {
    renderStudio([], true);
    fireEvent.change(screen.getByRole('textbox', { name: 'Nama' }), { target: { value: 'Az2' } });

    const group = screen.getByRole('group', { name: 'Kata AZ' });
    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual(['A']);
    expect(within(group).getByText('Z')).toBeDefined();
    expect(screen.getByText(/Angka dan tanda baca dilewati/)).toBeDefined();
  });
});
