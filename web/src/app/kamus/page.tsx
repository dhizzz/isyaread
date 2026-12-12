import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { DictionaryBrowser, DictionaryPanel } from '@/features/dictionary/dictionary-browser';
import { EMPTY_QUERY, filterOptions, toDictionaryEntry } from '@/features/dictionary/search';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Kamus',
  description: 'Cari isyarat BISINDO dan SIBI dari kata bahasa Indonesia, lalu saring menurut sistem, kategori, jenis, dan daerah.',
  path: '/kamus',
});

// Brief §12: the index is built from the content files at build time and searched in the browser.
const entries = signs.map(toDictionaryEntry);
const options = filterOptions(entries);

/** "26 isyarat BISINDO dan belum ada isyarat SIBI", counted from the content so it never claims more than exists. */
function contentSummary(): string {
  const parts = (['bisindo', 'sibi'] as const).map((system) => {
    const count = entries.filter((entry) => entry.system === system).length;
    const name = SYSTEM_INFO[system].name;
    return count === 0 ? `belum ada isyarat ${name}` : `${count} isyarat ${name}`;
  });
  return `Isi kamus saat ini: ${parts.join(' dan ')}.`;
}

export default function DictionaryPage() {
  return (
    <PageContainer wide>
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-3xl font-bold">Kamus</h1>
        <p className="text-lg">Cari isyarat dari kata bahasa Indonesia. Hasil muncul saat kamu mengetik.</p>
        <p className="text-muted">{contentSummary()}</p>
      </div>
      {/*
       * The search and filters live in the query string (US-15), a runtime value. The prerendered shell shows the
       * full alphabet list with the controls disabled, then the live dictionary takes over with the address applied.
       */}
      <Suspense fallback={<DictionaryPanel entries={entries} options={options} query={EMPTY_QUERY} />}>
        <DictionaryBrowser entries={entries} options={options} />
      </Suspense>
    </PageContainer>
  );
}
