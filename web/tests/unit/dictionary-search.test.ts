import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  counterpart,
  dictionaryHref,
  EMPTY_QUERY,
  filterOptions,
  glossInitial,
  groupByInitial,
  hasFilters,
  normalizeText,
  parseDictionaryQuery,
  searchDictionary,
  toDictionaryEntry,
  type DictionaryEntry,
  type DictionaryQuery,
} from '@/features/dictionary/search';
import { signs } from '@/lib/content';

const entry = (gloss: string, extra: Partial<DictionaryEntry> = {}): DictionaryEntry => ({
  slug: `bisindo-${normalizeText(gloss).replace(/ /g, '-')}`,
  system: 'bisindo',
  gloss,
  aliases: [],
  type: 'word',
  category: 'umum',
  region: null,
  ...extra,
});

const ENTRIES = [
  entry('makan malam', { type: 'phrase' }),
  entry('makan'),
  entry('termakan'),
  entry('santap', { aliases: ['makan'] }),
  entry('minum'),
  entry('makan', { slug: 'sibi-makan', system: 'sibi' }),
  entry('A', { slug: 'bisindo-huruf-a', type: 'letter', category: 'abjad', region: 'Surabaya' }),
];

const glosses = (found: DictionaryEntry[]) => found.map((e) => `${e.gloss}/${e.system}`);

describe('normalizeText', () => {
  it('lowercases, tidies spaces, and drops accents', () => {
    expect(normalizeText('  Terima   Kasih ')).toBe('terima kasih');
    expect(normalizeText('Café')).toBe('cafe');
  });
});

describe('searchDictionary', () => {
  it('ranks exact, then prefix, then contains, then synonym (brief §12)', () => {
    expect(glosses(searchDictionary(ENTRIES, { ...EMPTY_QUERY, q: 'Makan' }))).toEqual([
      'makan/bisindo',
      'makan/sibi',
      'makan malam/bisindo',
      'termakan/bisindo',
      'santap/bisindo',
    ]);
  });

  it('lists everything alphabetically for an empty query', () => {
    expect(searchDictionary(ENTRIES, EMPTY_QUERY).map((e) => e.gloss)).toEqual([
      'A',
      'makan',
      'makan',
      'makan malam',
      'minum',
      'santap',
      'termakan',
    ]);
  });

  it('applies every filter together', () => {
    expect(glosses(searchDictionary(ENTRIES, { ...EMPTY_QUERY, q: 'makan', system: 'sibi' }))).toEqual(['makan/sibi']);
    expect(glosses(searchDictionary(ENTRIES, { ...EMPTY_QUERY, type: 'phrase' }))).toEqual(['makan malam/bisindo']);
    expect(glosses(searchDictionary(ENTRIES, { ...EMPTY_QUERY, category: 'abjad', region: 'Surabaya' }))).toEqual(['A/bisindo']);
    expect(searchDictionary(ENTRIES, { ...EMPTY_QUERY, q: 'zebra' })).toEqual([]);
  });

  it('searches several thousand entries well within the 200 ms budget (G3)', () => {
    const many = Array.from({ length: 5000 }, (_, i) => entry(`kata${i}`, { slug: `bisindo-kata-${i}`, aliases: [`sinonim${i}`] }));
    searchDictionary(many, { ...EMPTY_QUERY, q: 'warm-up' });
    // Brief §12's budget is per keystroke, so each one is timed on its own and the slowest must fit.
    const timings = ['k', 'ka', 'kat', 'kata', 'kata1', 'sinonim42'].map((q) => {
      const started = performance.now();
      searchDictionary(many, { ...EMPTY_QUERY, q });
      return performance.now() - started;
    });
    expect(Math.max(...timings)).toBeLessThan(200);
  });
});

describe('query string', () => {
  const known = { categories: ['abjad', 'umum'], regions: ['Surabaya'] };

  it('round-trips through the address with Indonesian parameter names', () => {
    const query = { q: 'makan', system: 'sibi', category: 'umum', type: 'word', region: 'Surabaya' } as const;
    const href = dictionaryHref(query);
    expect(href).toBe('/kamus?q=makan&sistem=sibi&kategori=umum&jenis=word&daerah=Surabaya');
    expect(parseDictionaryQuery(new URL(href, 'https://x').searchParams, known)).toEqual(query);
  });

  it('keeps the plain dictionary at /kamus', () => {
    expect(dictionaryHref(EMPTY_QUERY)).toBe('/kamus');
    expect(dictionaryHref({ ...EMPTY_QUERY, q: '   ' })).toBe('/kamus');
  });

  it('drops unknown values instead of returning an empty page', () => {
    expect(parseDictionaryQuery({ sistem: 'asl', jenis: 'emoji', kategori: 'tidak-ada', daerah: 'Mars', q: ['a', 'b'] }, known)).toEqual({
      ...EMPTY_QUERY,
      q: 'a',
    });
  });

  it('caps a very long search text', () => {
    expect(parseDictionaryQuery({ q: 'a'.repeat(500) }, known).q).toHaveLength(100);
  });
});

describe('helpers', () => {
  it('builds filter choices only from what the content has', () => {
    expect(filterOptions(ENTRIES)).toEqual({
      systems: ['bisindo', 'sibi'],
      categories: ['abjad', 'umum'],
      types: ['letter', 'word', 'phrase'],
      regions: ['Surabaya'],
    });
  });

  it('labels categories', () => {
    expect(categoryLabel('kata-sifat')).toBe('Kata sifat');
  });

  it('finds the same gloss in the other system only', () => {
    expect(counterpart(ENTRIES[1] as DictionaryEntry, ENTRIES)?.slug).toBe('sibi-makan');
    expect(counterpart(ENTRIES[4] as DictionaryEntry, ENTRIES)).toBeUndefined();
  });

  it('indexes the real content: every sign once, with its system', () => {
    const index = signs.map(toDictionaryEntry);
    expect(index).toHaveLength(signs.length);
    expect(searchDictionary(index, { ...EMPTY_QUERY, q: 'a' })[0]?.slug).toBe('bisindo-huruf-a');
  });

  it('groups the alphabet list by initial, accents dropped, with digits and others last', () => {
    expect(glossInitial('Élang')).toBe('E');
    expect(glossInitial('10')).toBe('#');
    const groups = groupByInitial([entry('10'), entry('bola'), entry('apel'), entry('Ayam'), entry('élang')]);
    expect(groups.map((group) => group.initial)).toEqual(['A', 'B', 'E', '#']);
    expect(groups[0]?.entries.map((grouped) => grouped.gloss)).toEqual(['apel', 'Ayam']);
  });

  it('tells whether any filter is set', () => {
    expect(hasFilters(EMPTY_QUERY)).toBe(false);
    const textOnly: DictionaryQuery = { ...EMPTY_QUERY, q: 'makan' };
    expect(hasFilters(textOnly)).toBe(false);
    expect(hasFilters({ ...EMPTY_QUERY, region: 'Surabaya' })).toBe(true);
  });
});
