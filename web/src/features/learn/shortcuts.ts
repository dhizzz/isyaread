import { PLAYBACK_SPEEDS } from '@/features/learn/player/config';

// Lesson page keys from brief §9: left and right move between signs, R replays, 1 2 3 change speed.

type KeyInput = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'target'>;

export type PlayerShortcut = { type: 'replay' } | { type: 'speed'; speed: number };

// Inputs that take no typed text, such as the shortcut switch on the lesson page itself. A range input is left out
// on purpose: it uses the arrow keys.
const NON_TEXT_INPUTS = ['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'color', 'file'];

/** Keys typed into a field belong to the field, never to a shortcut. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(target.type);
  return target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName);
}

// Shortcuts stay out of the way of browser and system key combinations.
function isPlainKey(event: KeyInput): boolean {
  return !event.altKey && !event.ctrlKey && !event.metaKey && !isTypingTarget(event.target);
}

export function playerShortcut(event: KeyInput): PlayerShortcut | null {
  if (!isPlainKey(event)) return null;
  if (event.key === 'r' || event.key === 'R') return { type: 'replay' };
  const index = ['1', '2', '3'].indexOf(event.key);
  const speed = PLAYBACK_SPEEDS[index];
  return speed === undefined ? null : { type: 'speed', speed };
}

/** -1 or +1 for the arrow keys, null for anything else. */
export function signStepShortcut(event: KeyInput): -1 | 1 | null {
  if (!isPlainKey(event)) return null;
  if (event.key === 'ArrowLeft') return -1;
  if (event.key === 'ArrowRight') return 1;
  return null;
}

/**
 * The sign index after a step. Stops at both ends rather than wrapping, so the last sign never jumps back to the
 * first. From a sign outside the list (a letter picked from a spelled word), a step lands on the first or last.
 */
export function stepSignIndex(index: number, length: number, step: -1 | 1): number {
  if (length === 0) return -1;
  if (index < 0) return step > 0 ? 0 : length - 1;
  return Math.min(length - 1, Math.max(0, index + step));
}
