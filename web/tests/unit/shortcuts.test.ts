import { describe, expect, it } from 'vitest';
import { PLAYBACK_SPEEDS } from '@/features/learn/player/config';
import { isTypingTarget, playerShortcut, signStepShortcut, stepSignIndex } from '@/features/learn/shortcuts';

function key(value: string, extra: Partial<Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'metaKey' | 'target'>> = {}) {
  return { key: value, altKey: false, ctrlKey: false, metaKey: false, target: null, ...extra };
}

describe('isTypingTarget', () => {
  it.each(['input', 'textarea', 'select'])('treats a %s as a place to type', (tag) => {
    expect(isTypingTarget(document.createElement(tag))).toBe(true);
  });

  it('treats editable content as a place to type', () => {
    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    // jsdom does not compute isContentEditable from the attribute.
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    expect(isTypingTarget(editable)).toBe(true);
  });

  it.each(['text', 'search', 'number', 'range'])('treats an input of type %s as owning its keys', (type) => {
    const input = document.createElement('input');
    input.type = type;
    expect(isTypingTarget(input)).toBe(true);
  });

  it.each(['checkbox', 'radio', 'button'])('does not treat an input of type %s as a place to type', (type) => {
    const input = document.createElement('input');
    input.type = type;
    expect(isTypingTarget(input)).toBe(false);
  });

  it('does not treat buttons, the page, or nothing as a place to type', () => {
    expect(isTypingTarget(document.createElement('button'))).toBe(false);
    expect(isTypingTarget(document.body)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('playerShortcut', () => {
  it('replays on R in either case', () => {
    expect(playerShortcut(key('r'))).toEqual({ type: 'replay' });
    expect(playerShortcut(key('R'))).toEqual({ type: 'replay' });
  });

  it('maps 1, 2, and 3 to the playback speeds in order', () => {
    expect(['1', '2', '3'].map((value) => playerShortcut(key(value)))).toEqual(
      PLAYBACK_SPEEDS.map((speed) => ({ type: 'speed', speed })),
    );
  });

  it('ignores other keys', () => {
    for (const value of ['4', '0', 'e', ' ', 'ArrowLeft', 'Enter']) expect(playerShortcut(key(value))).toBeNull();
  });

  it('leaves browser and system combinations alone', () => {
    expect(playerShortcut(key('r', { ctrlKey: true }))).toBeNull();
    expect(playerShortcut(key('r', { metaKey: true }))).toBeNull();
    expect(playerShortcut(key('1', { altKey: true }))).toBeNull();
  });

  it('leaves keys typed into a field alone', () => {
    expect(playerShortcut(key('r', { target: document.createElement('input') }))).toBeNull();
  });
});

describe('signStepShortcut', () => {
  it('steps back on the left arrow and forward on the right arrow', () => {
    expect(signStepShortcut(key('ArrowLeft'))).toBe(-1);
    expect(signStepShortcut(key('ArrowRight'))).toBe(1);
  });

  it('ignores other keys, combinations, and typing', () => {
    expect(signStepShortcut(key('ArrowUp'))).toBeNull();
    expect(signStepShortcut(key('ArrowRight', { metaKey: true }))).toBeNull();
    expect(signStepShortcut(key('ArrowLeft', { altKey: true }))).toBeNull();
    expect(signStepShortcut(key('ArrowRight', { target: document.createElement('textarea') }))).toBeNull();
  });
});

describe('stepSignIndex', () => {
  it('moves one step within the list', () => {
    expect(stepSignIndex(1, 5, 1)).toBe(2);
    expect(stepSignIndex(1, 5, -1)).toBe(0);
  });

  it('stops at both ends instead of wrapping', () => {
    expect(stepSignIndex(0, 5, -1)).toBe(0);
    expect(stepSignIndex(4, 5, 1)).toBe(4);
  });

  it('enters the list at the matching end from a sign outside it', () => {
    expect(stepSignIndex(-1, 5, 1)).toBe(0);
    expect(stepSignIndex(-1, 5, -1)).toBe(4);
  });

  it('has nowhere to go in an empty list', () => {
    expect(stepSignIndex(-1, 0, 1)).toBe(-1);
  });
});
