import { z } from 'zod';
import { SYSTEMS, isSignSystem } from './common.ts';
import { moduleFileSchema, type ContentModule } from './module.ts';
import { signSchema, type Sign } from './sign.ts';

export type RawContentFile = {
  /** Path relative to the content root with "/" separators, e.g. "signs/bisindo.json". */
  file: string;
  data: unknown;
};

export type ContentIssue = {
  file: string;
  path: readonly PropertyKey[];
  message: string;
};

export type ValidContent = {
  signs: Sign[];
  modules: ContentModule[];
};

export type ContentValidationResult = { ok: true; content: ValidContent } | { ok: false; issues: ContentIssue[] };

type Report = (file: string, path: readonly PropertyKey[], message: string) => void;
type LocatedSign = { sign: Sign; file: string; index: number };
type LocatedModule = { contentModule: ContentModule; file: string };
type ParsedSigns = { bySlug: Map<string, LocatedSign>; invalidSlugs: Set<string> };

const SIGN_FILE = /^signs\/([a-z]+)\.json$/;
const MODULE_FILE = /^modules\/([a-z]+)\/([a-z0-9]+)\.json$/;

export function formatIssuePath(path: readonly PropertyKey[]): string {
  return z.core.toDotPath(path);
}

/** Switches Zod's built-in messages to Indonesian. z.config is process-wide, so only CLI entry points should call it. */
export function configureIndonesianZodMessages(): void {
  z.config(z.locales.id());
}

export function validateContent(input: {
  signFiles: readonly RawContentFile[];
  moduleFiles: readonly RawContentFile[];
}): ContentValidationResult {
  const issues: ContentIssue[] = [];
  const report: Report = (file, path, message) => {
    issues.push({ file, path, message });
  };

  const signs = parseSignFiles(input.signFiles, report);
  const modules = parseModuleFiles(input.moduleFiles, report);
  checkModules(modules, signs, report);

  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    content: {
      signs: [...signs.bySlug.values()].map(({ sign }) => sign),
      modules: modules.map(({ contentModule }) => contentModule),
    },
  };
}

function parseSignFiles(files: readonly RawContentFile[], report: Report): ParsedSigns {
  const parsed: ParsedSigns = { bySlug: new Map(), invalidSlugs: new Set() };
  for (const { file, data } of files) {
    const fileSystem = SIGN_FILE.exec(file)?.[1];
    if (fileSystem === undefined || !isSignSystem(fileSystem)) {
      report(file, [], `berkas isyarat harus bernama ${SYSTEMS.map((system) => `signs/${system}.json`).join(' atau ')}`);
      continue;
    }
    if (!Array.isArray(data)) {
      report(file, [], 'berkas isyarat harus berisi array');
      continue;
    }
    // Entries are parsed one by one so a single broken sign does not hide every other sign in the file.
    data.forEach((raw: unknown, index) => {
      const result = signSchema.safeParse(raw);
      if (!result.success) {
        for (const issue of result.error.issues) report(file, [index, ...issue.path], issue.message);
        const rawSlug = readSlug(raw);
        if (rawSlug !== null) parsed.invalidSlugs.add(rawSlug);
        return;
      }
      const sign = result.data;
      if (sign.system !== fileSystem) {
        report(file, [index, 'system'], `isyarat di berkas ini harus bersistem "${fileSystem}"`);
      }
      const existing = parsed.bySlug.get(sign.slug);
      if (existing !== undefined) {
        report(file, [index, 'slug'], `slug "${sign.slug}" sudah dipakai di ${existing.file} [${existing.index}]`);
        return;
      }
      parsed.bySlug.set(sign.slug, { sign, file, index });
    });
  }
  return parsed;
}

function readSlug(raw: unknown): string | null {
  return typeof raw === 'object' && raw !== null && 'slug' in raw && typeof raw.slug === 'string' ? raw.slug : null;
}

function parseModuleFiles(files: readonly RawContentFile[], report: Report): LocatedModule[] {
  const modules: LocatedModule[] = [];
  for (const { file, data } of files) {
    const match = MODULE_FILE.exec(file);
    const folderSystem = match?.[1];
    const fileCode = match?.[2];
    if (folderSystem === undefined || fileCode === undefined || !isSignSystem(folderSystem)) {
      report(file, [], 'berkas modul harus berada di modules/<sistem>/<kode>.json, misalnya modules/bisindo/b1.json');
      continue;
    }
    const result = moduleFileSchema.safeParse(data);
    if (!result.success) {
      for (const issue of result.error.issues) report(file, issue.path, issue.message);
      continue;
    }
    const contentModule = result.data;
    if (contentModule.system !== folderSystem) {
      report(file, ['system'], `modul di folder modules/${folderSystem}/ harus bersistem "${folderSystem}"`);
    }
    if (contentModule.code !== fileCode) {
      report(file, ['code'], `kode modul harus sama dengan nama berkas "${fileCode}"`);
    }
    modules.push({ contentModule, file });
  }
  return modules;
}

function checkModules(modules: readonly LocatedModule[], signs: ParsedSigns, report: Report): void {
  const lessonOwners = new Map<string, string>();
  for (const system of SYSTEMS) {
    // Spelling words may use letters taught in earlier modules, so modules are walked in teaching order.
    const ordered = modules
      .filter(({ contentModule }) => contentModule.system === system)
      .sort((a, b) => a.contentModule.order - b.contentModule.order);
    const orderOwners = new Map<number, string>();
    const taughtLetters = new Set<string>();

    for (const { contentModule, file } of ordered) {
      const orderOwner = orderOwners.get(contentModule.order);
      if (orderOwner !== undefined) {
        report(file, ['order'], `urutan ${contentModule.order} sudah dipakai ${orderOwner}`);
      } else {
        orderOwners.set(contentModule.order, file);
      }

      const taughtInModule = new Set<string>();
      contentModule.lessons.forEach((lesson, lessonIndex) => {
        const lessonOwner = lessonOwners.get(lesson.slug);
        if (lessonOwner !== undefined) {
          report(file, ['lessons', lessonIndex, 'slug'], `slug pelajaran "${lesson.slug}" sudah dipakai di ${lessonOwner}`);
        } else {
          lessonOwners.set(lesson.slug, `${file} lessons[${lessonIndex}]`);
        }

        lesson.signs.forEach((slug, signIndex) => {
          const path = ['lessons', lessonIndex, 'signs', signIndex];
          const located = signs.bySlug.get(slug);
          if (located === undefined) {
            // A sign that failed its own schema is already reported in its file; repeating it here only adds noise.
            if (!signs.invalidSlugs.has(slug)) report(file, path, `isyarat "${slug}" tidak ada di signs/*.json`);
            return;
          }
          const { sign } = located;
          if (sign.system !== contentModule.system) {
            report(file, path, `isyarat "${slug}" bersistem ${sign.system}, tidak boleh dipakai di modul ${contentModule.system}`);
            return;
          }
          if (lesson.kind === 'review' && !taughtInModule.has(slug)) {
            report(file, path, `pelajaran ulasan hanya boleh memuat isyarat dari pelajaran sebelumnya di modul ini`);
          }
          if (lesson.published) checkPublishable(located, file, path, report);
          if (sign.type === 'letter') taughtLetters.add(sign.gloss);
        });
        if (lesson.kind === 'lesson') {
          for (const slug of lesson.signs) taughtInModule.add(slug);
        }

        lesson.words.forEach((word, wordIndex) => {
          const untaught = [...new Set(word)].filter((letter) => !taughtLetters.has(letter));
          if (untaught.length > 0) {
            report(
              file,
              ['lessons', lessonIndex, 'words', wordIndex],
              `huruf ${untaught.join(', ')} di "${word}" belum diajarkan sampai pelajaran ini`,
            );
          }
        });
      });
    }
  }
}

// Brief §11: a published lesson may only contain signs that can be played as a clip and credited to their source.
function checkPublishable(located: LocatedSign, file: string, path: readonly PropertyKey[], report: Report): void {
  const { sign } = located;
  const where = `isyarat "${sign.slug}" (${located.file} [${located.index}])`;
  const required: Array<[field: string, value: unknown]> = [
    ['video.youtubeId', sign.video.youtubeId],
    ['video.startSec', sign.video.startSec],
    ['video.endSec', sign.video.endSec],
    ['source.title', sign.source.title],
    ['source.channel', sign.source.channel],
    ['source.url', sign.source.url],
  ];
  const missing = required.filter(([, value]) => value === null).map(([field]) => field);
  if (missing.length > 0) report(file, path, `pelajaran terbit butuh ${missing.join(', ')} pada ${where}`);
  if (sign.review.status === 'rejected') report(file, path, `pelajaran terbit tidak boleh memuat ${where} yang berstatus rejected`);
}
