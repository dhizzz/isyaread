/** Cut times marked by hand (scripts/cut-marker) turned into sign entries. Pure functions, no file access. */

export type CutRow = {
  /** 1-based line in the CSV, for error messages. */
  line: number;
  label: string;
  startSec: number;
  endSec: number;
  handsUsed: 1 | 2;
  isMotion: boolean;
  notes: string | null;
};

export type CutIssue = { line: number; message: string };

const LABEL_HEADERS = ['huruf', 'label', 'gloss'];
const REQUIRED_HEADERS = ['mulai', 'selesai', 'tangan', 'bergerak'];

/** RFC 4180 fields: commas split, double quotes wrap fields that hold commas, quotes, or newlines. */
export function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      record.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records;
}

/** Seconds from "12.3", "0:12.5", or "1:02". Null when the text is not a time. */
export function parseTime(value: string): number | null {
  const match = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(value.trim());
  if (match === null) return null;
  const [, minutes, seconds] = match;
  if (minutes !== undefined && Number(seconds) >= 60) return null;
  // Rounded to 0.1 s, the precision the marker records; avoids float noise such as 72.30000000000001.
  return Math.round(((minutes === undefined ? 0 : Number(minutes) * 60) + Number(seconds)) * 10) / 10;
}

export function parseCutRows(text: string): { rows: CutRow[]; issues: CutIssue[] } {
  const records = parseCsv(text.replace(/^\uFEFF/, ''));
  const issues: CutIssue[] = [];
  const header = (records[0] ?? []).map((name) => name.trim().toLowerCase());
  const labelColumn = header.findIndex((name) => LABEL_HEADERS.includes(name));
  const columns = Object.fromEntries(REQUIRED_HEADERS.map((name) => [name, header.indexOf(name)]));
  const notesColumn = header.indexOf('catatan');
  const missing = [...(labelColumn === -1 ? ['huruf'] : []), ...REQUIRED_HEADERS.filter((name) => columns[name] === -1)];
  if (missing.length > 0) {
    return { rows: [], issues: [{ line: 1, message: `kolom wajib tidak ada di baris judul: ${missing.join(', ')}` }] };
  }

  const rows: CutRow[] = [];
  const seen = new Map<string, number>();
  records.slice(1).forEach((record, index) => {
    const line = index + 2;
    if (record.every((value) => value.trim() === '')) return;
    const cell = (column: number) => (record[column] ?? '').trim();
    const report = (message: string) => issues.push({ line, message });

    const label = cell(labelColumn);
    if (label === '') return report('label kosong');
    const firstLine = seen.get(label);
    if (firstLine !== undefined) report(`${label} sudah ada di baris ${firstLine}`);
    seen.set(label, firstLine ?? line);

    const start = parseTime(cell(columns.mulai ?? -1));
    const end = parseTime(cell(columns.selesai ?? -1));
    if (start === null) report(`${label}: mulai "${cell(columns.mulai ?? -1)}" bukan waktu (contoh 12.3 atau 0:12.3)`);
    if (end === null) report(`${label}: selesai "${cell(columns.selesai ?? -1)}" bukan waktu (contoh 12.3 atau 0:12.3)`);
    if (start !== null && end !== null && end <= start) report(`${label}: selesai harus lebih besar dari mulai`);

    const hands = cell(columns.tangan ?? -1);
    if (hands !== '1' && hands !== '2') report(`${label}: tangan harus 1 atau 2, bukan "${hands}"`);
    const motion = cell(columns.bergerak ?? -1).toLowerCase();
    if (motion !== 'ya' && motion !== 'tidak') report(`${label}: bergerak harus ya atau tidak, bukan "${motion}"`);

    if (start === null || end === null || end <= start || (hands !== '1' && hands !== '2') || (motion !== 'ya' && motion !== 'tidak')) {
      return;
    }
    const notes = notesColumn === -1 ? '' : cell(notesColumn);
    rows.push({ line, label, startSec: start, endSec: end, handsUsed: hands === '1' ? 1 : 2, isMotion: motion === 'ya', notes: notes || null });
  });
  if (rows.length === 0 && issues.length === 0) issues.push({ line: 1, message: 'CSV tidak berisi baris data' });
  return { rows, issues };
}

/** Rows whose clip starts before the previous row's clip ends, in CSV order. Allowed, but worth a second look. */
export function overlapWarnings(rows: readonly CutRow[]): string[] {
  const warnings: string[] = [];
  rows.forEach((row, index) => {
    const previous = rows[index - 1];
    if (previous !== undefined && row.startSec < previous.endSec) {
      warnings.push(`baris ${row.line}: ${row.label} mulai ${row.startSec} sebelum ${previous.label} selesai ${previous.endSec}`);
    }
  });
  return warnings;
}

type RawSign = Record<string, unknown> & { video?: Record<string, unknown> };

export const NEW_SIGN_TYPES = ['word', 'number', 'phrase'] as const;
export type NewSignType = (typeof NEW_SIGN_TYPES)[number];

/** What a row with an unknown gloss becomes when import:cuts runs with --create. */
export type NewSignDefaults = {
  type: NewSignType;
  category: string;
  /** From the video's oEmbed data, so the credit names the real title and channel. */
  source: { title: string; channel: string };
};

/**
 * Slug for a new sign: system, an "angka" segment for numbers (so "10" does not read as an ID), then the gloss in
 * lowercase ASCII with dashes. "Terima kasih" becomes bisindo-terima-kasih. Null when nothing usable is left.
 */
export function newSignSlug(system: string, type: NewSignType, gloss: string): string | null {
  const words = gloss
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (words === '') return null;
  return [system, ...(type === 'number' ? ['angka'] : []), words].join('-');
}

/**
 * A full entry for a gloss the content does not have yet. Everything the marker did not record stays empty or
 * unreviewed: no region (the page shows "daerah tidak diketahui"), no aliases, and no description (brief §4 rule 5).
 */
function newSign(row: CutRow, slug: string, target: { system: string; youtubeId: string }, create: NewSignDefaults): RawSign {
  return {
    slug,
    system: target.system,
    gloss: row.label,
    aliases: [],
    type: create.type,
    category: create.category,
    region: null,
    isMotion: row.isMotion,
    handsUsed: row.handsUsed,
    video: { youtubeId: target.youtubeId, startSec: row.startSec, endSec: row.endSec },
    source: { ...create.source, url: `https://www.youtube.com/watch?v=${target.youtubeId}` },
    review: { status: 'unreviewed', reviewer: null, date: null },
    description: null,
    ...(row.notes === null ? {} : { notes: row.notes }),
  };
}

const yesNo = (value: unknown) => (value === true ? 'ya' : value === false ? 'tidak' : String(value));

/**
 * Copies the sign file data with the cut rows applied. Each row must match exactly one sign of the system by gloss,
 * and that sign must already point at the given video, so times marked on one video never land on another.
 * `motionChanges` lists signs whose isMotion the CSV flips: that value may come from a source other than the
 * marker (the brief marks J and R as motion), and the marker leaves the box unticked by default.
 * With `create`, a row whose gloss the system does not have yet becomes a new entry instead of an issue.
 */
export function applyCuts(
  signFileData: unknown,
  rows: readonly CutRow[],
  target: { system: string; youtubeId: string },
  create?: NewSignDefaults,
): { data: unknown; issues: string[]; untouched: string[]; motionChanges: string[]; created: string[] } {
  if (!Array.isArray(signFileData)) {
    return { data: signFileData, issues: ['berkas isyarat bukan array JSON'], untouched: [], motionChanges: [], created: [] };
  }
  const data = structuredClone(signFileData) as RawSign[];
  const issues: string[] = [];
  const motionChanges: string[] = [];
  const updated = new Set<RawSign>();
  const created: string[] = [];
  for (const row of rows) {
    const matches = data.filter((sign) => sign.system === target.system && sign.gloss === row.label);
    if (matches.length === 0 && create !== undefined) {
      const slug = newSignSlug(target.system, create.type, row.label);
      if (slug === null) {
        issues.push(`baris ${row.line}: "${row.label}" tidak bisa dijadikan slug`);
      } else if (data.some((sign) => sign.slug === slug)) {
        issues.push(`baris ${row.line}: slug ${slug} untuk "${row.label}" sudah dipakai isyarat lain`);
      } else {
        const sign = newSign(row, slug, target, create);
        data.push(sign);
        updated.add(sign);
        created.push(slug);
      }
      continue;
    }
    if (matches.length !== 1) {
      issues.push(`baris ${row.line}: ${matches.length === 0 ? 'tidak ada' : 'lebih dari satu'} isyarat ${target.system} bergloss "${row.label}"`);
      continue;
    }
    const sign = matches[0] as RawSign;
    if (sign.video?.youtubeId !== target.youtubeId) {
      issues.push(`baris ${row.line}: isyarat "${row.label}" memakai video ${String(sign.video?.youtubeId)}, bukan ${target.youtubeId}`);
      continue;
    }
    sign.video = { ...sign.video, startSec: row.startSec, endSec: row.endSec };
    sign.handsUsed = row.handsUsed;
    if (sign.isMotion !== row.isMotion) motionChanges.push(`${row.label}: ${yesNo(sign.isMotion)} -> ${yesNo(row.isMotion)}`);
    sign.isMotion = row.isMotion;
    if (row.notes === null) delete sign.notes;
    else sign.notes = row.notes;
    updated.add(sign);
  }
  const untouched = data
    .filter((sign) => sign.system === target.system && sign.video?.youtubeId === target.youtubeId && !updated.has(sign))
    .map((sign) => String(sign.gloss));
  return { data, issues, untouched, motionChanges, created };
}
