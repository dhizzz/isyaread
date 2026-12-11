import { describe, expect, it } from 'vitest';
import { applyCuts, overlapWarnings, parseCsv, parseCutRows, parseTime, type CutRow } from './cuts.ts';

const HEADER = 'huruf,mulai,selesai,tangan,bergerak,catatan';

describe('parseCsv', () => {
  it('handles quoted commas, escaped quotes, and CRLF', () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\nd,,e\n')).toEqual([
      ['a', 'b, c', 'say "hi"'],
      ['d', '', 'e'],
    ]);
  });
});

describe('parseTime', () => {
  it('reads seconds and minutes:seconds, rounded to 0.1 s', () => {
    expect(parseTime('12.3')).toBe(12.3);
    expect(parseTime('0:12.5')).toBe(12.5);
    expect(parseTime('1:02')).toBe(62);
    expect(parseTime('1:12.3')).toBe(72.3);
  });

  it('rejects text that is not a time', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('1:75')).toBeNull();
    expect(parseTime('12,3')).toBeNull();
    expect(parseTime('-1')).toBeNull();
  });
});

describe('parseCutRows', () => {
  it('reads a marker export, ignoring extra columns and blank lines', () => {
    const csv = `${HEADER},cocokDataset\nA,0:05,6.4,1,tidak,,ya\n\nJ,20,23.5,1,ya,"ujung kurang jelas, cek lagi",-\n`;
    const { rows, issues } = parseCutRows(csv);
    expect(issues).toEqual([]);
    expect(rows).toEqual([
      { line: 2, label: 'A', startSec: 5, endSec: 6.4, handsUsed: 1, isMotion: false, notes: null },
      { line: 4, label: 'J', startSec: 20, endSec: 23.5, handsUsed: 1, isMotion: true, notes: 'ujung kurang jelas, cek lagi' },
    ]);
  });

  it('reports every bad cell with its line', () => {
    const csv = `${HEADER}\nA,,6,3,mungkin,\nB,8,7,2,ya,\nA,1,2,1,tidak,\n`;
    const messages = parseCutRows(csv).issues.map((issue) => `${issue.line}: ${issue.message}`);
    expect(messages).toEqual([
      '2: A: mulai "" bukan waktu (contoh 12.3 atau 0:12.3)',
      '2: A: tangan harus 1 atau 2, bukan "3"',
      '2: A: bergerak harus ya atau tidak, bukan "mungkin"',
      '3: B: selesai harus lebih besar dari mulai',
      '4: A sudah ada di baris 2',
    ]);
  });

  it('requires the columns it needs', () => {
    expect(parseCutRows('huruf,mulai\nA,1\n').issues).toEqual([
      { line: 1, message: 'kolom wajib tidak ada di baris judul: selesai, tangan, bergerak' },
    ]);
  });

  it('refuses a CSV with only a header', () => {
    expect(parseCutRows(`${HEADER}\n`).issues).toEqual([{ line: 1, message: 'CSV tidak berisi baris data' }]);
  });
});

const row = (label: string, startSec: number, endSec: number, line = 2): CutRow => ({
  line,
  label,
  startSec,
  endSec,
  handsUsed: 2,
  isMotion: false,
  notes: null,
});

describe('overlapWarnings', () => {
  it('flags a clip that starts before the previous one ends', () => {
    expect(overlapWarnings([row('A', 1, 3), row('B', 2.5, 4, 3), row('C', 4, 5, 4)])).toEqual([
      'baris 3: B mulai 2.5 sebelum A selesai 3',
    ]);
  });
});

describe('applyCuts', () => {
  const signs = [
    { system: 'bisindo', gloss: 'A', isMotion: false, handsUsed: null, notes: 'lama', video: { youtubeId: 'vid00000000', startSec: null, endSec: null } },
    { system: 'bisindo', gloss: 'B', isMotion: false, handsUsed: null, video: { youtubeId: 'vid00000000', startSec: null, endSec: null } },
    { system: 'sibi', gloss: 'A', isMotion: false, handsUsed: null, video: { youtubeId: 'vid00000000', startSec: null, endSec: null } },
    { system: 'bisindo', gloss: 'C', isMotion: false, handsUsed: null, video: { youtubeId: 'other000000', startSec: null, endSec: null } },
  ];
  const target = { system: 'bisindo', youtubeId: 'vid00000000' };

  it('fills times, hands, motion, and notes of the matching sign only, without touching the input', () => {
    const result = applyCuts(signs, [{ ...row('A', 1, 2), isMotion: true }], target);
    expect(result.issues).toEqual([]);
    expect(result.untouched).toEqual(['B']);
    expect(result.motionChanges).toEqual(['A: tidak -> ya']);
    const [a, b, sibiA] = result.data as (typeof signs)[number][];
    expect(a).toEqual({ system: 'bisindo', gloss: 'A', isMotion: true, handsUsed: 2, video: { youtubeId: 'vid00000000', startSec: 1, endSec: 2 } });
    expect(b?.video.startSec).toBeNull();
    expect(sibiA?.video.startSec).toBeNull();
    expect(signs[0]?.video.startSec).toBeNull();
  });

  it('reports no motion change when the CSV agrees with the content', () => {
    expect(applyCuts(signs, [row('A', 1, 2), row('B', 2, 3, 3)], target).motionChanges).toEqual([]);
  });

  it('refuses unknown glosses and signs on another video', () => {
    const result = applyCuts(signs, [row('Z', 1, 2, 5), row('C', 1, 2, 6)], target);
    expect(result.issues).toEqual([
      'baris 5: tidak ada isyarat bisindo bergloss "Z"',
      'baris 6: isyarat "C" memakai video other000000, bukan vid00000000',
    ]);
  });
});
