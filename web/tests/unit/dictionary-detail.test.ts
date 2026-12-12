import type { ContentModule } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import { moduleSiblings } from '@/features/dictionary/detail';
import { getModules, signs } from '@/lib/content';

const lesson = (slug: string, signSlugs: string[], kind: 'lesson' | 'review' = 'lesson') => ({
  slug,
  title: slug,
  kind,
  objectives: ['uji'],
  signs: signSlugs,
  words: [],
  published: false,
});

// Only the fields moduleSiblings reads are meaningful here.
const MODULES = [
  { code: 'b1', system: 'bisindo', title: 'Abjad', order: 1, lessons: [lesson('b1-1', ['a', 'b', 'c']), lesson('b1-2', ['d', 'e']), lesson('b1-ulasan', ['a', 'd'], 'review')] },
  { code: 'b2', system: 'bisindo', title: 'Angka', order: 2, lessons: [lesson('b2-1', ['satu', 'dua'])] },
] as unknown as ContentModule[];

describe('moduleSiblings', () => {
  it('lists the other signs of the module once, in teaching order, unpublished lessons included', () => {
    expect(moduleSiblings('b', MODULES)).toEqual([{ code: 'b1', title: 'Abjad', signs: ['a', 'c', 'd', 'e'] }]);
  });

  it('returns nothing for a sign no module teaches', () => {
    expect(moduleSiblings('makan', MODULES)).toEqual([]);
  });

  it('finds the real B1 letters for a letter in content', () => {
    const letter = signs.find((sign) => sign.type === 'letter');
    if (!letter) return;
    const groups = moduleSiblings(letter.slug, getModules(letter.system));
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.flatMap((group) => group.signs)).not.toContain(letter.slug);
  });
});
