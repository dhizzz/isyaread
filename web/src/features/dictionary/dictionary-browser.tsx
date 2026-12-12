'use client';

import type { SignSystem } from '@isyaread/content';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SystemBadge } from '@/components/system-badge';
import {
  categoryLabel,
  dictionaryHref,
  entryHref,
  groupByInitial,
  hasFilters,
  parseDictionaryQuery,
  searchDictionary,
  TYPE_LABEL,
  type DictionaryEntry,
  type DictionaryQuery,
  type SignType,
} from '@/features/dictionary/search';
import { SYSTEM_INFO } from '@/features/learn/systems';

export type DictionaryOptions = {
  systems: SignSystem[];
  categories: string[];
  types: SignType[];
  regions: string[];
};

type BrowserProps = { entries: DictionaryEntry[]; options: DictionaryOptions };

/**
 * The dictionary with its state in the address (US-15). Typing writes the address with history.replaceState, which
 * Next.js 16.5.1 folds into the router without a request, so the results stay instant and every keystroke does not
 * add a history entry. useSearchParams makes this a runtime value, so the page renders it inside Suspense.
 */
export function DictionaryBrowser({ entries, options }: BrowserProps) {
  const searchParams = useSearchParams();
  const known = { categories: options.categories, regions: options.regions };
  const [query, setQuery] = useState(() => parseDictionaryQuery(searchParams, known));

  // The router reports our own replaceState calls back a little later, in a transition, so while typing it can echo
  // an older address. Those echoes are ignored; any other address change (a link to /kamus while already here, or
  // back and forward) is taken over.
  const written = useRef({ latest: dictionaryHref(query), pending: new Set<string>() });
  const search = searchParams.toString();
  useEffect(() => {
    const parsed = parseDictionaryQuery(new URLSearchParams(search), known);
    const href = dictionaryHref(parsed);
    const { current } = written;
    if (href === current.latest) {
      current.pending.clear();
      return;
    }
    if (current.pending.has(href)) return;
    current.pending.clear();
    current.latest = href;
    setQuery(parsed);
    // known is rebuilt each render from props that do not change on this page; search is the only real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(next: DictionaryQuery) {
    setQuery(next);
    const href = dictionaryHref(next);
    const { current } = written;
    if (href === current.latest) return;
    current.pending.add(current.latest);
    current.latest = href;
    window.history.replaceState(null, '', href);
  }

  return <DictionaryPanel entries={entries} options={options} query={query} onChange={update} />;
}

type PanelProps = BrowserProps & {
  query: DictionaryQuery;
  /** Left out for the prerendered shell, where the controls are shown but cannot be used until the page is live. */
  onChange?: (query: DictionaryQuery) => void;
};

const fieldClass = 'min-h-11 w-full rounded-control border border-muted/60 bg-surface px-3 disabled:opacity-60';

export function DictionaryPanel({ entries, options, query, onChange }: PanelProps) {
  const results = useMemo(() => searchDictionary(entries, query), [entries, query]);
  const disabled = onChange === undefined;
  const set = (patch: Partial<DictionaryQuery>) => onChange?.({ ...query, ...patch });
  const browsing = query.q.trim() === '';

  return (
    <div className="flex flex-col gap-6">
      <form role="search" className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Cari isyarat</span>
          <input
            type="search"
            value={query.q}
            onChange={(event) => set({ q: event.target.value })}
            placeholder="Contoh: makan"
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            // Brief §9: the search box takes focus as soon as the dictionary opens.
            autoFocus={!disabled}
            disabled={disabled}
            className={`${fieldClass} text-lg`}
          />
        </label>
        <fieldset className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <legend className="sr-only">Saringan</legend>
          <FilterSelect
            label="Sistem"
            value={query.system}
            choices={options.systems.map((system) => ({ value: system, label: SYSTEM_INFO[system].name }))}
            onChange={(system) => set({ system: options.systems.find((candidate) => candidate === system) ?? null })}
            disabled={disabled}
          />
          <FilterSelect
            label="Kategori"
            value={query.category}
            choices={options.categories.map((category) => ({ value: category, label: categoryLabel(category) }))}
            onChange={(category) => set({ category })}
            disabled={disabled}
          />
          <FilterSelect
            label="Jenis"
            value={query.type}
            choices={options.types.map((type) => ({ value: type, label: TYPE_LABEL[type] }))}
            onChange={(type) => set({ type: options.types.find((candidate) => candidate === type) ?? null })}
            disabled={disabled}
          />
          <FilterSelect
            label="Daerah"
            value={query.region}
            choices={options.regions.map((region) => ({ value: region, label: region }))}
            onChange={(region) => set({ region })}
            disabled={disabled}
          />
        </fieldset>
        {hasFilters(query) && !disabled && (
          <button
            type="button"
            onClick={() => set({ system: null, category: null, type: null, region: null })}
            className="inline-flex min-h-11 items-center self-start rounded-control underline underline-offset-4"
          >
            Hapus saringan
          </button>
        )}
      </form>

      <p role="status" className="text-sm text-muted">
        {results.length === 0 ? 'Tidak ada hasil' : `${results.length} isyarat`}
      </p>

      {results.length === 0 ? (
        <EmptyResults query={query} />
      ) : browsing ? (
        <AlphabetList entries={results} />
      ) : (
        <section aria-labelledby="hasil" className="flex flex-col gap-3">
          <h2 id="hasil" className="sr-only">
            Hasil pencarian
          </h2>
          <ResultList entries={results} />
        </section>
      )}
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  value: string | null;
  choices: { value: string; label: string }[];
  onChange: (value: string | null) => void;
  disabled: boolean;
};

function FilterSelect({ label, value, choices, onChange, disabled }: FilterSelectProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value === '' ? null : event.target.value)}
        disabled={disabled}
        className={fieldClass}
      >
        <option value="">Semua</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmptyResults({ query }: { query: DictionaryQuery }) {
  // Brief §9 also puts a "request this sign" button here; it arrives with the report form in F3-04, and a button that
  // goes nowhere until then would break CLAUDE.md rule 3.
  return query.q.trim() === '' ? (
    <p>Tidak ada isyarat yang cocok dengan saringan ini. Coba hapus salah satu saringan.</p>
  ) : (
    <p className="text-lg font-semibold">Belum ada isyarat untuk kata ini</p>
  );
}

function ResultList({ entries }: { entries: DictionaryEntry[] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map((entry) => (
        <li key={entry.slug}>
          <EntryCard entry={entry} />
        </li>
      ))}
    </ul>
  );
}

const anchorId = (initial: string) => (initial === '#' ? 'abjad-lain' : `abjad-${initial.toLowerCase()}`);

function AlphabetList({ entries }: { entries: DictionaryEntry[] }) {
  const groups = groupByInitial(entries);
  return (
    <div className="flex flex-col gap-6">
      {/* Only initials that have entries get a link, so the index never jumps to an empty spot. */}
      <nav aria-label="Daftar abjad">
        <ul className="flex flex-wrap gap-1">
          {groups.map(({ initial }) => (
            <li key={initial}>
              <a
                href={`#${anchorId(initial)}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-muted/30 font-semibold hover:bg-surface"
              >
                {initial === '#' ? <span aria-label="Angka dan lainnya">#</span> : initial}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {groups.map(({ initial, entries: grouped }) => (
        <section key={initial} aria-labelledby={anchorId(initial)} className="flex scroll-mt-4 flex-col gap-3">
          <h2 id={anchorId(initial)} className="text-xl font-semibold">
            {initial === '#' ? 'Angka dan lainnya' : initial}
          </h2>
          <ResultList entries={grouped} />
        </section>
      ))}
    </div>
  );
}

function EntryCard({ entry }: { entry: DictionaryEntry }) {
  const details = [TYPE_LABEL[entry.type], categoryLabel(entry.category), entry.region].filter((part) => part !== null);
  return (
    <div className="relative flex h-full flex-col gap-2 rounded-card border border-muted/30 bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold break-words">
          {/* The link's ::after covers the card, so the whole card is one click target with one accessible name. */}
          <Link href={entryHref(entry)} className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
            {entry.gloss}
          </Link>
        </h3>
        <SystemBadge system={entry.system} />
      </div>
      <p className="text-sm text-muted">{details.join(' · ')}</p>
      {entry.aliases.length > 0 && <p className="text-sm">Juga: {entry.aliases.join(', ')}</p>}
    </div>
  );
}
