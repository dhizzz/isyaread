import { readStored, storageKey, subscribeStored, writeStored } from '@/lib/local-store';

// R, 1, 2, and 3 are single-character shortcuts that work anywhere on the lesson page. WCAG 2.2 success criterion
// 2.1.4 asks for a way to turn such shortcuts off, since speech input and stray key presses can set them off. They
// are on until turned off, as brief §9 lists them; only "off" is stored. The arrow keys are not character keys and
// always work.
const NAME = 'character-shortcuts';
export const CHARACTER_SHORTCUTS_KEY = storageKey(NAME);

export function getCharacterShortcuts(): boolean {
  return readStored(NAME) !== 'off';
}

export function saveCharacterShortcuts(on: boolean): void {
  writeStored(NAME, on ? null : 'off');
}

export const subscribeCharacterShortcuts = subscribeStored;
