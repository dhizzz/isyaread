import { describe, expect, it } from 'vitest';
import { formatIssuePath, validateContent, type ContentValidationResult, type RawContentFile } from './validate.ts';

type Json = Record<string, unknown>;

// Synthetic fixtures: they exercise the validator only and describe no real sign.
function letterSign(letter: string, overrides: Json = {}): Json {
  return {
    slug: `bisindo-huruf-${letter.toLowerCase()}`,
    system: 'bisindo',
    gloss: letter,
    aliases: [],
    type: 'letter',
    category: 'abjad',
    region: null,
    isMotion: false,
    handsUsed: null,
    video: { youtubeId: 'fixtureVid0', startSec: 1, endSec: 2 },
    source: { title: 'Fixture video', channel: 'Fixture channel', url: 'https://example.com/fixture' },
    review: { status: 'unreviewed', reviewer: null, date: null },
    description: null,
    ...overrides,
  };
}

function lesson(slug: string, letters: readonly string[], overrides: Json = {}): Json {
  return {
    slug,
    title: `Fixture ${slug}`,
    objectives: ['Mengenali huruf fixture'],
    signs: letters.map((letter) => `bisindo-huruf-${letter.toLowerCase()}`),
    words: [],
    published: true,
    ...overrides,
  };
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function baseSigns(): Json[] {
  return LETTERS.map((letter) => letterSign(letter));
}

function baseLessons(): Json[] {
  return [
    lesson('bisindo-b1-1', ['A', 'B', 'C'], { words: ['CAB'] }),
    lesson('bisindo-b1-2', ['D', 'E'], { words: ['BEAD'] }),
    lesson('bisindo-b1-ulasan', LETTERS, { kind: 'review' }),
  ];
}

function abjadModule(lessons: Json[] = baseLessons(), overrides: Json = {}): Json {
  return { code: 'b1', system: 'bisindo', title: 'Abjad', order: 1, lessons, ...overrides };
}

function signFile(data: unknown, file = 'signs/bisindo.json'): RawContentFile {
  return { file, data };
}

function moduleFile(data: unknown, file = 'modules/bisindo/b1.json'): RawContentFile {
  return { file, data };
}

function validate({
  signFiles = [signFile(baseSigns())],
  moduleFiles = [moduleFile(abjadModule())],
}: { signFiles?: RawContentFile[]; moduleFiles?: RawContentFile[] } = {}): ContentValidationResult {
  return validateContent({ signFiles, moduleFiles });
}

function issuesOf(result: ContentValidationResult): Array<{ file: string; path: string; message: string }> {
  return result.ok ? [] : result.issues.map((issue) => ({ file: issue.file, path: formatIssuePath(issue.path), message: issue.message }));
}

function expectIssue(result: ContentValidationResult, file: string, path: string, messagePart = ''): void {
  expect(issuesOf(result)).toContainEqual({ file, path, message: expect.stringContaining(messagePart) });
}

function withSign(index: number, sign: Json): RawContentFile[] {
  const signs = baseSigns();
  signs[index] = sign;
  return [signFile(signs)];
}

describe('validateContent', () => {
  it('accepts a consistent module and defaults lesson kind to "lesson"', () => {
    const result = validate();
    expect(issuesOf(result)).toEqual([]);
    if (!result.ok) throw new Error('expected valid content');
    expect(result.content.signs).toHaveLength(5);
    expect(result.content.modules[0]?.lessons.map((item) => item.kind)).toEqual(['lesson', 'lesson', 'review']);
  });

  it('rejects duplicate sign slugs', () => {
    const result = validate({ signFiles: [signFile([...baseSigns(), letterSign('A')])] });
    expectIssue(result, 'signs/bisindo.json', '[5].slug', 'sudah dipakai di signs/bisindo.json [0]');
  });

  it('rejects a lesson that references a missing sign', () => {
    const lessons = baseLessons();
    lessons[0] = lesson('bisindo-b1-1', ['A', 'B', 'Z']);
    const result = validate({ moduleFiles: [moduleFile(abjadModule(lessons))] });
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[0].signs[2]', '"bisindo-huruf-z" tidak ada di signs/*.json');
  });

  it('rejects clips whose end is not after their start', () => {
    const result = validate({ signFiles: withSign(1, letterSign('B', { video: { youtubeId: 'fixtureVid0', startSec: 5, endSec: 5 } })) });
    expectIssue(result, 'signs/bisindo.json', '[1].video.endSec', 'endSec harus lebih besar dari startSec');
  });

  it('requires clip times and a full source for signs in a published lesson', () => {
    const incomplete = letterSign('A', {
      video: { youtubeId: 'fixtureVid0', startSec: null, endSec: null },
      source: { title: 'Fixture video', channel: null, url: 'https://example.com/fixture' },
    });
    const result = validate({ signFiles: withSign(0, incomplete) });
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[0].signs[0]', 'butuh video.startSec, video.endSec, source.channel');
  });

  it('allows incomplete signs while their lessons are unpublished', () => {
    const incomplete = letterSign('A', { video: { youtubeId: null, startSec: null, endSec: null } });
    const lessons = baseLessons().map((item) => ({ ...item, published: false }));
    const result = validate({ signFiles: withSign(0, incomplete), moduleFiles: [moduleFile(abjadModule(lessons))] });
    expect(issuesOf(result)).toEqual([]);
  });

  it('keeps rejected signs out of published lessons', () => {
    const rejected = letterSign('C', { review: { status: 'rejected', reviewer: 'Fixture reviewer', date: '2026-12-04' } });
    const result = validate({ signFiles: withSign(2, rejected) });
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[0].signs[2]', 'berstatus rejected');
  });

  it('only allows spelling words built from letters taught up to that lesson', () => {
    const lessons = baseLessons();
    lessons[0] = lesson('bisindo-b1-1', ['A', 'B', 'C'], { words: ['BED'] });
    const result = validate({ moduleFiles: [moduleFile(abjadModule(lessons))] });
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[0].words[0]', 'huruf E, D di "BED" belum diajarkan');
  });

  it('rejects unknown review statuses', () => {
    const result = validate({ signFiles: withSign(0, letterSign('A', { review: { status: 'approved', reviewer: null, date: null } })) });
    expectIssue(result, 'signs/bisindo.json', '[0].review.status');
  });

  it('requires a reviewer and a date once a sign leaves unreviewed', () => {
    const result = validate({
      signFiles: withSign(0, letterSign('A', { review: { status: 'community_reviewed', reviewer: null, date: null } })),
    });
    expectIssue(result, 'signs/bisindo.json', '[0].review.reviewer', 'wajib diisi untuk status community_reviewed');
    expectIssue(result, 'signs/bisindo.json', '[0].review.date', 'wajib diisi untuk status community_reviewed');
  });

  it('allows a written description only after community review', () => {
    const described = letterSign('A', {
      description: 'Fixture description',
      review: { status: 'self_checked', reviewer: 'Fixture reviewer', date: '2026-12-04' },
    });
    const result = validate({ signFiles: withSign(0, described) });
    expectIssue(result, 'signs/bisindo.json', '[0].description', 'community_reviewed');
  });

  it('rejects unknown fields so typos cannot pass silently', () => {
    const result = validate({ signFiles: withSign(0, { ...letterSign('A'), glos: 'A' }) });
    expectIssue(result, 'signs/bisindo.json', '[0]');
  });

  it('requires a letter gloss to be one capital letter without flooding lessons with follow-up errors', () => {
    const result = validate({ signFiles: withSign(0, letterSign('A', { gloss: 'a' })) });
    expectIssue(result, 'signs/bisindo.json', '[0].gloss', 'satu huruf kapital');
    expect(issuesOf(result).filter((issue) => issue.message.includes('tidak ada di signs'))).toEqual([]);
  });

  it('limits regular lessons to seven signs but lets review lessons cover the whole module', () => {
    const eight = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const signFiles = [signFile(eight.map((letter) => letterSign(letter)))];

    const tooBig = validate({ signFiles, moduleFiles: [moduleFile(abjadModule([lesson('bisindo-b1-1', eight)]))] });
    expectIssue(tooBig, 'modules/bisindo/b1.json', 'lessons[0].signs', 'maksimal 7 isyarat');

    const split = abjadModule([
      lesson('bisindo-b1-1', eight.slice(0, 4)),
      lesson('bisindo-b1-2', eight.slice(4)),
      lesson('bisindo-b1-ulasan', eight, { kind: 'review' }),
    ]);
    expect(issuesOf(validate({ signFiles, moduleFiles: [moduleFile(split)] }))).toEqual([]);
  });

  it('lets review lessons revisit only signs taught earlier in the module', () => {
    const lessons = [
      lesson('bisindo-b1-1', ['A', 'B', 'C']),
      lesson('bisindo-b1-ulasan', ['A', 'D'], { kind: 'review' }),
      lesson('bisindo-b1-2', ['D', 'E']),
    ];
    const result = validate({ moduleFiles: [moduleFile(abjadModule(lessons))] });
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[1].signs[1]', 'pelajaran ulasan');
  });

  it('keeps BISINDO and SIBI signs apart', () => {
    const sibiSign = { ...letterSign('A'), slug: 'sibi-huruf-a', system: 'sibi' };
    const lessons = [...baseLessons(), lesson('bisindo-b1-3', [], { signs: ['sibi-huruf-a'] })];
    const result = validate({
      signFiles: [signFile([...baseSigns(), sibiSign])],
      moduleFiles: [moduleFile(abjadModule(lessons))],
    });
    expectIssue(result, 'signs/bisindo.json', '[5].system', 'harus bersistem "bisindo"');
    expectIssue(result, 'modules/bisindo/b1.json', 'lessons[3].signs[0]', 'bersistem sibi, tidak boleh dipakai di modul bisindo');
  });

  it('checks file placement against the system and the module code', () => {
    const wrongCode = validate({ moduleFiles: [moduleFile(abjadModule(), 'modules/bisindo/b2.json')] });
    expectIssue(wrongCode, 'modules/bisindo/b2.json', 'code', 'nama berkas "b2"');

    const wrongName = validate({ signFiles: [signFile(baseSigns(), 'signs/isyarat.json')] });
    expectIssue(wrongName, 'signs/isyarat.json', '', 'signs/bisindo.json atau signs/sibi.json');
  });

  it('rejects duplicate lesson slugs and module orders', () => {
    const angka = { code: 'b2', system: 'bisindo', title: 'Angka', order: 1, lessons: [lesson('bisindo-b1-1', ['A'])] };
    const result = validate({ moduleFiles: [moduleFile(abjadModule()), moduleFile(angka, 'modules/bisindo/b2.json')] });
    expectIssue(result, 'modules/bisindo/b2.json', 'order', 'urutan 1 sudah dipakai modules/bisindo/b1.json');
    expectIssue(result, 'modules/bisindo/b2.json', 'lessons[0].slug', 'sudah dipakai di modules/bisindo/b1.json lessons[0]');
  });
});

describe('formatIssuePath', () => {
  it('produces the field part of the "file › field" format', () => {
    expect(formatIssuePath([3, 'video', 'endSec'])).toBe('[3].video.endSec');
    expect(formatIssuePath(['lessons', 0, 'signs', 2])).toBe('lessons[0].signs[2]');
  });
});
