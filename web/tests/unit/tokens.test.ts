import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AA_TEXT, contrastRatio } from '@/lib/contrast';

const css = readFileSync(path.join(import.meta.dirname, '../../src/app/globals.css'), 'utf8');

function readTokens(block: string | undefined): Record<string, string> {
  if (block === undefined) throw new Error('Blok token tidak ditemukan di globals.css');
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, value]) => [name, value]));
}

// The light theme is the unindented :root block; the dark theme is the :root inside the prefers-color-scheme query.
const themes = {
  light: readTokens(/^:root\s*\{([^}]*)\}/m.exec(css)?.[1]),
  dark: readTokens(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1]),
};

// Every token that is used as text or as a text-colored mark, and the backgrounds it sits on (brief §10).
const TEXT_TOKENS = ['text', 'muted', 'primary', 'success', 'warning', 'danger', 'bisindo', 'sibi'];
const BACKGROUNDS = ['bg', 'surface'];

describe.each(Object.entries(themes))('%s theme tokens', (_name, tokens) => {
  it('defines the same tokens as the other theme', () => {
    expect(Object.keys(tokens).sort()).toEqual(Object.keys(themes.light).sort());
    expect(Object.keys(tokens)).toHaveLength(11);
  });

  it.each(TEXT_TOKENS.flatMap((text) => BACKGROUNDS.map((background) => [text, background])))(
    '%s on %s meets WCAG AA for text',
    (text, background) => {
      expect(contrastRatio(tokens[text] ?? '', tokens[background] ?? '')).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it('on-primary on primary meets WCAG AA for text', () => {
    expect(contrastRatio(tokens['on-primary'] ?? '', tokens.primary ?? '')).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
