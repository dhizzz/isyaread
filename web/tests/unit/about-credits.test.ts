import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPARISON, CONTEXT } from '@/features/about/comparison';
import { DATASETS, OTHER_CREDITS, videoCredits } from '@/features/about/credits';
import { signs } from '@/lib/content';
import { letterSign } from './sign-fixture';

// jsdom gives import.meta.url a non-file scheme here, so the folder comes from import.meta.dirname.
const DOCS = path.join(import.meta.dirname, '../../../docs');
const credits = readFileSync(path.join(DOCS, 'CREDITS.md'), 'utf8');
const brief = readFileSync(path.join(DOCS, 'BRIEF.md'), 'utf8');

describe('dataset and other credits', () => {
  it.each(DATASETS.map((dataset) => [dataset.title, dataset] as const))('%s matches docs/CREDITS.md', (title, dataset) => {
    expect(credits).toContain(`### ${title}`);
    expect(credits).toContain(dataset.url);
    expect(credits).toContain(dataset.doi);
    expect(credits).toContain(`terbit ${dataset.published}`);
    expect(credits).toContain(`Pembuat: ${dataset.creators}`);
  });

  it('lists every dataset that CREDITS.md records as downloaded', () => {
    const downloaded = credits.split('## Dataset yang diunduh')[1]?.split('\n## ')[0] ?? '';
    const titles = [...downloaded.matchAll(/^### (.+)$/gm)].map((match) => match[1]);

    expect(DATASETS.map((dataset) => dataset.title).sort()).toEqual(titles.sort());
  });

  it.each(OTHER_CREDITS.map((credit) => [credit.name, credit] as const))('%s is recorded in docs/CREDITS.md', (_, credit) => {
    expect(credits).toContain(credit.url);
    expect(credits).toContain(credit.license);
  });
});

describe('BISINDO and SIBI comparison', () => {
  const section = brief.split('## 4. Konteks BISINDO, SIBI, dan etika')[1]?.split('### Aturan isi')[0] ?? '';
  const rows = section.split('\n').filter((line) => line.startsWith('| ') && !line.startsWith('| Aspek') && !line.startsWith('| ---'));
  // A cell such as "Tumbuh [alami di komunitas Tuli](url)" read as plain text plus its link.
  const plain = (cell: string) => cell.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
  const links = (cell: string) => [...cell.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);

  it('has the same rows as brief §4', () => {
    expect(COMPARISON.map((row) => row.aspect)).toEqual(rows.map((line) => line.split('|')[1]?.trim()));
  });

  it.each(COMPARISON.map((row) => [row.aspect, row] as const))('%s keeps the wording and sources of brief §4', (aspect, row) => {
    const line = rows.find((candidate) => candidate.split('|')[1]?.trim() === aspect) ?? '';
    const [, , bisindo = '', sibi = ''] = line.split('|');

    expect(row.bisindo.text).toBe(plain(bisindo));
    expect(row.sibi.text).toBe(plain(sibi));
    expect(row.bisindo.href ? [row.bisindo.href] : []).toEqual(links(bisindo));
    expect(row.sibi.href ? [row.sibi.href] : []).toEqual(links(sibi));
  });

  it('takes the context sentences and their sources from brief §4', () => {
    for (const { href } of Object.values(CONTEXT)) expect(section).toContain(href);
    expect(section).toContain('program pendidikan bilingual yang memakai BISINDO');
    expect(section).toContain('tidak sepenuhnya diterima komunitas Tuli');
  });
});

describe('videoCredits', () => {
  it('lists each video once with how many signs of each system use it', () => {
    const other = { title: 'Video lain', channel: 'Kanal lain', url: 'https://www.youtube.com/watch?v=vid00000002' };
    const result = videoCredits([
      letterSign('A'),
      letterSign('B'),
      letterSign('A', { system: 'sibi' }),
      letterSign('C', { source: other }),
    ]);

    expect(result).toEqual([
      { title: 'Video uji', channel: 'Kanal uji', url: 'https://www.youtube.com/watch?v=vid00000001', signCounts: { bisindo: 2, sibi: 1 } },
      { ...other, signCounts: { bisindo: 1 } },
    ]);
  });

  it('skips signs with no source at all and keeps a source without a link', () => {
    const book = { title: 'Buku uji', channel: null, url: null };
    const result = videoCredits([
      letterSign('A', { source: { title: null, channel: null, url: null } }),
      letterSign('B', { source: book }),
    ]);

    expect(result).toEqual([{ ...book, signCounts: { bisindo: 1 } }]);
  });

  it('covers every source in the content', () => {
    const listed = new Set(videoCredits(signs).map((credit) => credit.url));

    for (const sign of signs) if (sign.source.url) expect(listed).toContain(sign.source.url);
  });
});
