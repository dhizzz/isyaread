// The BISINDO and SIBI comparison from brief §4, with the same wording and sources. Content rule 3: presented side by
// side, without calling either one wrong. A cell's link covers the claim its source supports.

export type Cell = { text: string; href?: string };
export type ComparisonRow = { aspect: string; bisindo: Cell; sibi: Cell };

const UNIMED = 'https://jurnal.unimed.ac.id/2012/index.php/gorga/article/viewFile/48894/23375';

export const COMPARISON: readonly ComparisonRow[] = [
  {
    aspect: 'Asal',
    bisindo: { text: 'Tumbuh alami di komunitas Tuli', href: UNIMED },
    sibi: { text: 'Dibakukan 1994 lewat Kepmendikbud 0161/U/1994', href: UNIMED },
  },
  {
    aspect: 'Tata bahasa',
    bisindo: { text: 'Punya pola sendiri' },
    sibi: {
      text: 'Mengikuti bahasa Indonesia, termasuk isyarat imbuhan',
      href: 'https://p2k.stekom.ac.id/ensiklopedia/Bahasa_Isyarat_Indonesia',
    },
  },
  {
    aspect: 'Abjad jari',
    bisindo: { text: 'Satu atau dua tangan', href: 'https://data.mendeley.com/datasets/4gtxgjy6xv' },
    sibi: {
      text: 'Satu tangan, mirip ASL',
      href: 'https://jutif.if.unsoed.ac.id/index.php/jurnal/article/download/5337/1192/20350',
    },
  },
  {
    aspect: 'Huruf bergerak',
    bisindo: { text: 'J dan R butuh gerakan', href: 'https://ojs.uajy.ac.id/index.php/jbi/article/view/12013/4269' },
    sibi: {
      text: 'J dan Z, lazim dikeluarkan dari riset huruf diam',
      href: 'https://ojs.udb.ac.id/Senatib/article/download/5327/3457',
    },
  },
  {
    aspect: 'Variasi',
    bisindo: { text: 'Berbeda antar daerah', href: UNIMED },
    sibi: { text: 'Dibakukan secara nasional' },
  },
  {
    aspect: 'Konteks pakai',
    bisindo: { text: 'Keseharian komunitas Tuli' },
    sibi: {
      text: 'Pengajaran di SLB',
      href: 'https://openlibrary.telkomuniversity.ac.id/home/information/id/339.html',
    },
  },
];

/** The two sourced context sentences that follow the table in brief §4. */
export const CONTEXT = {
  acceptance: { text: 'SIBI tidak sepenuhnya diterima komunitas Tuli.', href: UNIMED },
  bilingual: {
    text: 'Pada 30 Juni 2026, Kemendikdasmen meluncurkan program pendidikan bilingual yang memakai BISINDO.',
    href: 'https://pkplk.kemendikdasmen.go.id/pendidikan-bilingual-membuka-kesempatan-belajar-yang-setara-bagi-murid-tuli/',
  },
} as const;
