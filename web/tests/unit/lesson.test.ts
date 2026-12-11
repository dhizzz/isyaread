import { describe, expect, it } from 'vitest';
import { letterSigns, signsForLesson, spellWords } from '@/features/learn/lesson';
import { letterSign } from './sign-fixture';

const A = letterSign('A');
const B = letterSign('B');
const D = letterSign('D');
const SIBI_A = letterSign('A', { system: 'sibi' });
const WORD_SIGN = letterSign('MAKAN', { slug: 'bisindo-makan', type: 'word', category: 'kata' });

describe('letterSigns', () => {
  it('keys the letter signs of one system by their gloss', () => {
    const letters = letterSigns([A, B, SIBI_A, WORD_SIGN], 'bisindo');

    expect([...letters.keys()]).toEqual(['A', 'B']);
    expect(letters.get('A')).toBe(A);
  });

  it('keeps the other system apart', () => {
    expect(letterSigns([A, SIBI_A], 'sibi').get('A')).toBe(SIBI_A);
  });
});

describe('spellWords', () => {
  const letters = letterSigns([A, B, D], 'bisindo');

  it('splits each word into letters linked to their signs, repeats included', () => {
    expect(spellWords(['ADA'], letters)).toEqual([
      {
        word: 'ADA',
        letters: [
          { letter: 'A', slug: A.slug },
          { letter: 'D', slug: D.slug },
          { letter: 'A', slug: A.slug },
        ],
      },
    ]);
  });

  it('marks a letter without a sign instead of dropping it', () => {
    expect(spellWords(['BAX'], letters)[0]?.letters.at(-1)).toEqual({ letter: 'X', slug: null });
  });

  it('returns nothing for a lesson without words', () => {
    expect(spellWords([], letters)).toEqual([]);
  });
});

describe('signsForLesson', () => {
  const bySlug = (slug: string) => [A, B, D].find((sign) => sign.slug === slug);

  it('adds letters of spelled words that come from earlier lessons, once each, after the lesson signs', () => {
    const words = spellWords(['DAB', 'ADA'], letterSigns([A, B, D], 'bisindo'));

    expect(signsForLesson([B], words, bySlug)).toEqual([B, D, A]);
  });

  it('skips letters without a sign', () => {
    const words = spellWords(['BX'], letterSigns([B], 'bisindo'));

    expect(signsForLesson([B], words, bySlug)).toEqual([B]);
  });
});
