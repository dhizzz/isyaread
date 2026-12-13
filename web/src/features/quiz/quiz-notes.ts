import type { SignSystem } from '@isyaread/content';

/**
 * Notes shown above a quiz, per module. B1 BISINDO: the alphabet video shows each letter as large text in the middle
 * of its clip (Q16, seen 2026-12-11), so some questions can be answered by reading the screen. Yudhis decided on
 * 2026-12-13 to keep the B1 quiz with this note until a replacement video passes the source check.
 */
const NOTES: Partial<Record<`${SignSystem}/${string}`, string>> = {
  'bisindo/b1':
    'Catatan: video abjad di modul ini menampilkan tulisan huruf di layar, jadi sebagian soal bisa dijawab dengan membaca tulisan itu. Video pengganti tanpa tulisan masih dicari.',
};

export function quizNote(system: SignSystem, moduleCode: string): string | null {
  return NOTES[`${system}/${moduleCode}`] ?? null;
}
