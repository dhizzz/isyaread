import type { SignSystem } from '@isyaread/content';

type SystemInfo = {
  name: string;
  fullName: string;
  /** Neutral summary drawn from the sourced comparison in brief §4 (content rule 3). */
  summary: string;
};

export const SYSTEM_INFO: Record<SignSystem, SystemInfo> = {
  bisindo: {
    name: 'BISINDO',
    fullName: 'Bahasa Isyarat Indonesia',
    summary:
      'Tumbuh alami di komunitas Tuli dan dipakai sehari-hari. Abjad jarinya memakai satu atau dua tangan, dan isyaratnya bisa berbeda antardaerah.',
  },
  sibi: {
    name: 'SIBI',
    fullName: 'Sistem Isyarat Bahasa Indonesia',
    summary:
      'Dibakukan pada 1994 dan dipakai dalam pengajaran di SLB. Mengikuti tata bahasa Indonesia, dan abjad jarinya memakai satu tangan.',
  },
};
