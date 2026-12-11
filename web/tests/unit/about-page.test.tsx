import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AboutPage from '@/app/tentang/page';
import PrivacyPage from '@/app/privasi/page';
import { DATASETS } from '@/features/about/credits';
import { signs } from '@/lib/content';

describe('AboutPage', () => {
  it('credits every video source in the content with its channel and link (content rule 6)', () => {
    render(<AboutPage />);
    const credits = screen.getByRole('region', { name: 'Kredit' });

    for (const { source } of signs) {
      if (!source.url || !source.title) continue;
      expect(within(credits).getAllByRole('link', { name: source.title })[0]?.getAttribute('href')).toBe(source.url);
      if (source.channel) expect(within(credits).getAllByText(new RegExp(`oleh ${source.channel}`)).length).toBeGreaterThan(0);
    }
  });

  it('credits every dataset with its license and DOI', () => {
    render(<AboutPage />);
    const credits = screen.getByRole('region', { name: 'Kredit' });

    expect(within(credits).getByRole('link', { name: 'CC BY 4.0' }).getAttribute('href')).toBe(
      'https://creativecommons.org/licenses/by/4.0/',
    );
    for (const dataset of DATASETS) {
      expect(within(credits).getByRole('link', { name: dataset.title }).getAttribute('href')).toBe(dataset.url);
      expect(within(credits).getByRole('link', { name: dataset.doi.replace('https://doi.org/', '') })).toBeDefined();
    }
  });

  it('states the review status from the content and that nothing is translated', () => {
    render(<AboutPage />);

    const unreviewed = signs.filter((sign) => sign.review.status === 'unreviewed').length;
    if (unreviewed === signs.length) expect(screen.getByText(/^Semua isyarat di sini belum ditinjau orang Tuli/)).toBeDefined();
    expect(screen.getByText('isyaread tidak menerjemahkan bahasa isyarat.')).toBeDefined();
  });

  it('compares the systems in a table with row and column headers', () => {
    render(<AboutPage />);
    const table = screen.getByRole('table', { name: 'Perbedaan BISINDO dan SIBI' });

    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Aspek', 'BISINDO', 'SIBI']);
    expect(within(table).getAllByRole('rowheader')).toHaveLength(6);
  });
});

describe('PrivacyPage', () => {
  it('names each localStorage key the app uses', () => {
    render(<PrivacyPage />);

    for (const key of ['isyarat:v1:progress', 'isyarat:v1:system', 'isyarat:v1:character-shortcuts']) {
      expect(screen.getByText(key)).toBeDefined();
    }
  });

  it('explains the YouTube data flow with a link to Google’s policy', () => {
    render(<PrivacyPage />);
    const youtube = screen.getByRole('region', { name: 'Video YouTube' });

    expect(within(youtube).getByText(/Sebelum tombol putar ditekan/)).toBeDefined();
    expect(within(youtube).getByRole('link', { name: 'Kebijakan Privasi Google' }).getAttribute('href')).toBe(
      'https://policies.google.com/privacy',
    );
  });
});
