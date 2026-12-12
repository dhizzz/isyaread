import { configureIndonesianZodMessages } from '@isyaread/content';
import { loadContent, toRawContentFiles } from '@/lib/content/load';

// The web server is an entry point like the CLIs, so it sets Zod's process-wide messages to Indonesian.
configureIndonesianZodMessages();

// Relative to this file: web/src/lib/content/ up to the repo root.
const CONTENT_PREFIX = '../../../../content/';

// import.meta.glob runs at build time (Turbopack, and Vite under Vitest), so every content file is bundled with the
// app and nothing reads the disk at runtime. New files are picked up without a list to maintain (U23).
const signFiles = toRawContentFiles(
  import.meta.glob('../../../../content/signs/*.json', { eager: true, import: 'default' }),
  CONTENT_PREFIX,
);
const moduleFiles = toRawContentFiles(
  import.meta.glob('../../../../content/modules/*/*.json', { eager: true, import: 'default' }),
  CONTENT_PREFIX,
);

/** Content-relative names of every bundled file, for the test that compares them with the disk. */
export const bundledContentFiles: readonly string[] = [...signFiles, ...moduleFiles].map(({ file }) => file);

// Throws ContentError at import time, so any page that uses content fails the build when content is broken.
const content = loadContent({ signFiles, moduleFiles });

export const { signs, modules, getSign, getModules, getLesson } = content;
