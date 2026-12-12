import { isSignSystem, SIGN_TYPES, type Sign, type SignSystem } from '@isyaread/content';

/** Pure dictionary search (brief §12, F3-01). The index is built from content at build time and searched in the browser. */

export type SignType = Sign['type'];

export type DictionaryEntry = Pick<Sign, 'slug' | 'system' | 'gloss' | 'aliases' | 'type' | 'category' | 'region'>;

export type DictionaryFilters = {
  system: SignSystem | null;
  category: string | null;
  type: SignType | null;
  region: string | null;
};

export type DictionaryQuery = DictionaryFilters & { q: string };

export const EMPTY_QUERY: DictionaryQuery = { q: '', system: null, category: null, type: null, region: null };

/** Address parameters, in Indonesian like the rest of the site's addresses. */
const PARAM = { q: 'q', system: 'sistem', category: 'kategori', type: 'jenis', region: 'daerah' } as const;

/** Longest search text kept from an address; no gloss comes close, and it bounds the work per keystroke. */
const MAX_QUERY_LENGTH = 100;

export const TYPE_LABEL: Record<SignType, string> = { letter: 'Huruf', number: 'Angka', word: 'Kata', phrase: 'Frasa' };

export function toDictionaryEntry({ slug, system, gloss, aliases, type, category, region }: Sign): DictionaryEntry {
  return { slug, system, gloss, aliases, type, category, region };
}

/** Brief §12: lowercase, spaces tidied. Accents are dropped too, so "kafe" finds "café". */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Rank of one entry for a normalized query, or null when it does not match. Brief §12 order: exact, prefix,
 * contains, then synonym (any match on an alias).
 */
function rank(entry: DictionaryEntry, query: string): number | null {
  const gloss = normalizeText(entry.gloss);
  if (gloss === query) return 0;
  if (gloss.startsWith(query)) return 1;
  if (gloss.includes(query)) return 2;
  if (entry.aliases.some((alias) => normalizeText(alias).includes(query))) return 3;
  return null;
}

const byGloss = (a: DictionaryEntry, b: DictionaryEntry) =>
  a.gloss.localeCompare(b.gloss, 'id', { sensitivity: 'base', numeric: true }) || a.system.localeCompare(b.system);

function passesFilters(entry: DictionaryEntry, filters: DictionaryFilters): boolean {
  return (
    (filters.system === null || entry.system === filters.system) &&
    (filters.category === null || entry.category === filters.category) &&
    (filters.type === null || entry.type === filters.type) &&
    (filters.region === null || entry.region === filters.region)
  );
}

/** Matching entries, best first. An empty query lists every entry that passes the filters, alphabetically. */
export function searchDictionary(entries: readonly DictionaryEntry[], query: DictionaryQuery): DictionaryEntry[] {
  const text = normalizeText(query.q);
  const filtered = entries.filter((entry) => passesFilters(entry, query));
  if (text === '') return filtered.sort(byGloss);
  return filtered
    .flatMap((entry) => {
      const score = rank(entry, text);
      return score === null ? [] : [{ entry, score }];
    })
    .sort((a, b) => a.score - b.score || byGloss(a.entry, b.entry))
    .map(({ entry }) => entry);
}

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function readParam(source: ParamSource, name: string): string | null {
  const raw = source instanceof URLSearchParams ? source.get(name) : source[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === undefined || value === null || value.trim() === '' ? null : value.trim();
}

/**
 * Query from an address. Values the content does not know, such as a mistyped system, are dropped instead of
 * producing an empty page, so a shared link with an old filter still shows something useful.
 */
export function parseDictionaryQuery(source: ParamSource, known: { categories: readonly string[]; regions: readonly string[] }): DictionaryQuery {
  const system = readParam(source, PARAM.system);
  const type = readParam(source, PARAM.type);
  const category = readParam(source, PARAM.category);
  const region = readParam(source, PARAM.region);
  return {
    q: (readParam(source, PARAM.q) ?? '').slice(0, MAX_QUERY_LENGTH),
    system: system !== null && isSignSystem(system) ? system : null,
    type: SIGN_TYPES.find((candidate) => candidate === type) ?? null,
    category: category !== null && known.categories.includes(category) ? category : null,
    region: region !== null && known.regions.includes(region) ? region : null,
  };
}

/** Address for a query, with empty parts left out so the plain dictionary stays /kamus. */
export function dictionaryHref(query: DictionaryQuery): string {
  const params = new URLSearchParams();
  if (query.q.trim() !== '') params.set(PARAM.q, query.q.trim());
  for (const key of ['system', 'category', 'type', 'region'] as const) {
    const value = query[key];
    if (value !== null) params.set(PARAM[key], value);
  }
  const search = params.toString();
  return search === '' ? '/kamus' : `/kamus?${search}`;
}

/** Choices for the filter menus, taken from the content so a filter never offers something with no entries. */
export function filterOptions(entries: readonly DictionaryEntry[]) {
  const sorted = (values: Iterable<string>) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'id'));
  return {
    systems: [...new Set(entries.map((entry) => entry.system))].sort(),
    categories: sorted(entries.map((entry) => entry.category)),
    types: SIGN_TYPES.filter((type) => entries.some((entry) => entry.type === type)),
    regions: sorted(entries.flatMap((entry) => (entry.region === null ? [] : [entry.region]))),
  };
}

/** "abjad" or "kata-sifat" as a menu label: "Abjad", "Kata sifat". */
export function categoryLabel(category: string): string {
  const words = category.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Address of one entry's page. */
export function entryHref(entry: Pick<DictionaryEntry, 'system' | 'slug'>): string {
  return `/kamus/${entry.system}/${entry.slug}`;
}

/** The same gloss in the other system, for the side-by-side comparison (US-16). Matched on the normalized gloss. */
export function counterpart<T extends DictionaryEntry>(entry: DictionaryEntry, entries: readonly T[]): T | undefined {
  const gloss = normalizeText(entry.gloss);
  return entries.find((other) => other.system !== entry.system && normalizeText(other.gloss) === gloss);
}

export type InitialGroup<T> = {
  /** "A" to "Z", or "#" for glosses that start with a digit or anything else. */
  initial: string;
  entries: T[];
};

/** Initial a gloss is listed under in the alphabet list. Accents are dropped, so "Élang" sits under E. */
export function glossInitial(gloss: string): string {
  const first = normalizeText(gloss).charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : '#';
}

/** Alphabet list for the browsing view: groups in A to Z order, then "#", each keeping the order it was given. */
export function groupByInitial<T extends Pick<DictionaryEntry, 'gloss'>>(entries: readonly T[]): InitialGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const entry of entries) {
    const initial = glossInitial(entry.gloss);
    groups.set(initial, [...(groups.get(initial) ?? []), entry]);
  }
  return [...groups.entries()]
    .map(([initial, grouped]) => ({ initial, entries: grouped }))
    .sort((a, b) => (a.initial === '#' ? 1 : b.initial === '#' ? -1 : a.initial.localeCompare(b.initial)));
}

/** True when any filter is set, so the page can offer to clear them. */
export function hasFilters(query: DictionaryFilters): boolean {
  return query.system !== null || query.category !== null || query.type !== null || query.region !== null;
}
