import { readdirSync, readFileSync } from 'node:fs';

// Expectations come from the content files themselves, so the checks stay right when lessons are published.

export type ModuleFile = {
  code: string;
  title: string;
  order: number;
  lessons: { slug: string; title: string; signs: string[]; words: string[]; published: boolean }[];
};

export type SignFile = {
  slug: string;
  gloss: string;
  region: string | null;
  video: { youtubeId: string | null; startSec: number | null; endSec: number | null };
  source: { title: string | null; channel: string | null; url: string | null };
  review: { status: string };
};

const CONTENT = new URL('../../../content/', import.meta.url);

export function modulesOnDisk(system: string): ModuleFile[] {
  const folder = new URL(`modules/${system}/`, CONTENT);
  let files: string[];
  try {
    files = readdirSync(folder).filter((name) => name.endsWith('.json'));
  } catch {
    return [];
  }
  return files
    .map((name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ModuleFile)
    .sort((a, b) => a.order - b.order);
}

export function signsOnDisk(system: string): SignFile[] {
  try {
    return JSON.parse(readFileSync(new URL(`signs/${system}.json`, CONTENT), 'utf8')) as SignFile[];
  } catch {
    return [];
  }
}

/** Paths of every published lesson of a system, in teaching order. */
export function publishedLessonPaths(system: string): string[] {
  return modulesOnDisk(system)
    .flatMap((entry) => entry.lessons)
    .filter((lesson) => lesson.published)
    .map((lesson) => `/belajar/${system}/${lesson.slug}`);
}

/** The first published lesson of a system with its signs in teaching order, or null when none is published. */
export function firstPublishedLesson(system: string) {
  const lesson = modulesOnDisk(system)
    .flatMap((entry) => entry.lessons)
    .find((candidate) => candidate.published);
  if (!lesson) return null;
  const bySlug = new Map(signsOnDisk(system).map((sign) => [sign.slug, sign]));
  const signs = lesson.signs.map((slug) => bySlug.get(slug)).filter((sign): sign is SignFile => sign !== undefined);
  return { ...lesson, path: `/belajar/${system}/${lesson.slug}`, signs };
}
