import type { Sign, SignSystem } from '@isyaread/content';

// Copied from docs/CREDITS.md, the record of every third-party source. A unit test checks that each entry here is
// still in that file, so the page cannot drift from it unnoticed.

export type DatasetCredit = {
  title: string;
  creators: string;
  version: string;
  published: string;
  url: string;
  doi: string;
};

const CC_BY = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' } as const;

export const DATASET_LICENSE = CC_BY;

// CC BY 4.0 asks for creator, title, link, license, and a note of changes (brief §15).
export const DATASET_CHANGES =
  'Berkas dataset tidak diubah. Gambarnya tidak disimpan di repo dan tidak ditampilkan di web. Yang disimpan hanya angka audit dan, nanti, titik tangan hasil MediaPipe.';

export const DATASETS: readonly DatasetCredit[] = [
  {
    title: 'BISINDO DATASET',
    creators: 'Arya Raden, MUHAMMAD ASSHAFI (State University of Malang)',
    version: 'V1',
    published: '2026-07-03',
    url: 'https://data.mendeley.com/datasets/4xnkvr88tk/1',
    doi: 'https://doi.org/10.17632/4xnkvr88tk.1',
  },
  {
    title:
      'A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand Gesture Recognition',
    creators:
      'lilis Nur Hayati, Anik Nur Handayani, Wahyu Sakti Gunawan Irianto, Rosa Andrie Asmara, Dolly Indra (Politeknik Negeri Malang, Universitas Muslim Indonesia, Universitas Negeri Malang)',
    version: 'V2',
    published: '2025-12-15',
    url: 'https://data.mendeley.com/datasets/235c78xbmk/2',
    doi: 'https://doi.org/10.17632/235c78xbmk.2',
  },
  {
    title: 'SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition',
    creators: 'Anik Nur Handayani, Desi Fatkhi Azizah (State University of Malang)',
    version: 'V1',
    published: '2026-06-04',
    url: 'https://data.mendeley.com/datasets/xdn2gj38xf/1',
    doi: 'https://doi.org/10.17632/xdn2gj38xf.1',
  },
  {
    title: 'Labeled Official Indonesian Sign Language (SIBI) Alphabet',
    creators: 'Teguh Andriyanto (Universitas Negeri Malang)',
    version: 'V1',
    published: '2024-05-22',
    url: 'https://data.mendeley.com/datasets/yhsgmynccf/1',
    doi: 'https://doi.org/10.17632/yhsgmynccf.1',
  },
];

export type OtherCredit = { name: string; creator: string; license: string; licenseUrl: string; url: string; use: string };

export const OTHER_CREDITS: readonly OtherCredit[] = [
  {
    name: 'Plus Jakarta Sans',
    creator: 'Tokotype, The Plus Jakarta Sans Project Authors',
    license: 'SIL Open Font License 1.1',
    // The license file in the Google Fonts copy that CREDITS.md was checked against.
    licenseUrl: 'https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt',
    url: 'https://github.com/tokotype/PlusJakartaSans',
    use: 'Huruf di seluruh situs',
  },
  {
    name: 'MediaPipe Hand Landmarker',
    creator: 'Google',
    license: 'Apache-2.0',
    licenseUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
    url: 'https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full',
    use: 'Mendeteksi titik tangan pada gambar dataset saat audit data, dan pada gambar kamera di halaman Cek kamera',
  },
];

export type VideoCredit = {
  title: string | null;
  channel: string | null;
  url: string | null;
  /** How many signs of each system use this video. */
  signCounts: Partial<Record<SignSystem, number>>;
};

/** Every video source in the content, once each, in the order first used (content rule 6). */
export function videoCredits(signs: readonly Sign[]): VideoCredit[] {
  const credits = new Map<string, VideoCredit>();
  for (const { source, system } of signs) {
    if (source.url === null && source.title === null && source.channel === null) continue;
    const key = source.url ?? `${source.title ?? ''}|${source.channel ?? ''}`;
    const credit = credits.get(key) ?? { ...source, signCounts: {} };
    credit.signCounts[system] = (credit.signCounts[system] ?? 0) + 1;
    credits.set(key, credit);
  }
  return [...credits.values()];
}
