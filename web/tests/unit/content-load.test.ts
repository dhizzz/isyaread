import type { RawContentFile } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import { ContentError, loadContent, toRawContentFiles } from '@/lib/content/load';

type Json = Record<string, unknown>;

// Synthetic fixtures: they exercise the loader only and describe no real sign.
function letterSign(letter: string, video: Json = { youtubeId: 'fixtureVid0', startSec: 1, endSec: 2 }): Json {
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
    video,
    source: { title: 'Fixture video', channel: 'Fixture channel', url: 'https://example.com/fixture' },
    review: { status: 'unreviewed', reviewer: null, date: null },
    description: null,
  };
}

function moduleFile(code: string, order: number, lessons: Json[]): RawContentFile {
  return { file: `modules/bisindo/${code}.json`, data: { code, system: 'bisindo', title: `Fixture ${code}`, order, lessons } };
}

function lesson(slug: string, letters: readonly string[], published = true): Json {
  return {
    slug,
    title: `Fixture ${slug}`,
    objectives: ['Mengenali huruf fixture'],
    signs: letters.map((letter) => `bisindo-huruf-${letter.toLowerCase()}`),
    words: [],
    published,
  };
}

const signFiles = (signs: Json[]): RawContentFile[] => [{ file: 'signs/bisindo.json', data: signs }];

describe('loadContent', () => {
  it('indexes valid content: signs by slug, modules in order, lessons with their module', () => {
    const content = loadContent({
      signFiles: signFiles([letterSign('A'), letterSign('B')]),
      // Listed out of order on purpose: getModules sorts by `order`.
      moduleFiles: [moduleFile('fx2', 2, [lesson('fixture-2-1', ['B'])]), moduleFile('fx1', 1, [lesson('fixture-1-1', ['A'])])],
    });

    expect(content.getSign('bisindo-huruf-b')?.gloss).toBe('B');
    expect(content.getSign('bisindo-huruf-z')).toBeUndefined();
    expect(content.getModules('bisindo').map((contentModule) => contentModule.code)).toEqual(['fx1', 'fx2']);
    expect(content.getModules('sibi')).toEqual([]);
    const entry = content.getLesson('fixture-2-1');
    expect(entry?.contentModule.code).toBe('fx2');
    expect(entry?.lesson.signs).toEqual(['bisindo-huruf-b']);
    expect(content.getLesson('tidak-ada')).toBeUndefined();
  });

  // Brief §19 required case: published content without cut times fails the build.
  it('throws a ContentError naming the file and field when a published lesson lacks cut times', () => {
    const load = () =>
      loadContent({
        signFiles: signFiles([letterSign('A', { youtubeId: 'fixtureVid0', startSec: null, endSec: null })]),
        moduleFiles: [moduleFile('fx1', 1, [lesson('fixture-1-1', ['A'])])],
      });

    expect(load).toThrow(ContentError);
    try {
      load();
    } catch (error) {
      const contentError = error as ContentError;
      expect(contentError.issues).toHaveLength(1);
      expect(contentError.message).toMatch(/^Konten tidak valid, 1 masalah:\ncontent\/modules\/bisindo\/fx1\.json › lessons\[0\]\.signs\[0\]: /);
      expect(contentError.message).toContain('video.startSec');
    }
  });

  it('accepts the same sign without cut times while its lesson is unpublished', () => {
    const content = loadContent({
      signFiles: signFiles([letterSign('A', { youtubeId: 'fixtureVid0', startSec: null, endSec: null })]),
      moduleFiles: [moduleFile('fx1', 1, [lesson('fixture-1-1', ['A'], false)])],
    });
    expect(content.signs).toHaveLength(1);
  });
});

describe('toRawContentFiles', () => {
  it('turns glob keys into content-relative names', () => {
    expect(toRawContentFiles({ '../content/signs/bisindo.json': [] }, '../content/')).toEqual([
      { file: 'signs/bisindo.json', data: [] },
    ]);
  });

  it('refuses a key outside the content prefix', () => {
    expect(() => toRawContentFiles({ '../other/signs.json': [] }, '../content/')).toThrow('../other/signs.json');
  });
});
