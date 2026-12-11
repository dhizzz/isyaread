import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bundledContentFiles, getLesson, getModules, getSign } from '@/lib/content';

const CONTENT_ROOT = path.join(import.meta.dirname, '../../../content');

function jsonFilesOnDisk(): string[] {
  return readdirSync(CONTENT_ROOT, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split(path.sep).join('/'))
    .filter((file) => file.endsWith('.json') && (file.startsWith('signs/') || file.startsWith('modules/')))
    .sort();
}

describe('bundled content', () => {
  // A file the glob misses would be validated by the CLI but silently absent from the site.
  it('includes every content JSON file on disk', () => {
    expect([...bundledContentFiles].sort()).toEqual(jsonFilesOnDisk());
  });

  it('loads the real content through the web loader', () => {
    expect(getModules('bisindo').map((contentModule) => contentModule.code)).toContain('b1');
    expect(getSign('bisindo-huruf-a')?.system).toBe('bisindo');
    expect(getLesson('bisindo-b1-ulasan')?.contentModule.code).toBe('b1');
  });
});
