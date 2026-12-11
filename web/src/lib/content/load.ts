import {
  formatIssuePath,
  validateContent,
  type ContentIssue,
  type ContentModule,
  type Lesson,
  type RawContentFile,
  type Sign,
  type SignSystem,
  type ValidContent,
} from '@isyaread/content';

export class ContentError extends Error {
  readonly issues: readonly ContentIssue[];

  constructor(issues: readonly ContentIssue[]) {
    super(formatContentIssues(issues));
    this.name = 'ContentError';
    this.issues = issues;
  }
}

/** Same line format as `pnpm validate:content`, so a failed build points at the file and field. */
export function formatContentIssues(issues: readonly ContentIssue[]): string {
  const lines = issues.map((issue) => {
    const field = formatIssuePath(issue.path);
    return field === '' ? `content/${issue.file}: ${issue.message}` : `content/${issue.file} › ${field}: ${issue.message}`;
  });
  return `Konten tidak valid, ${issues.length} masalah:\n${lines.join('\n')}`;
}

/**
 * import.meta.glob keys keep the pattern's relative prefix ("../../../content/signs/bisindo.json"). The validator
 * expects names relative to content/ ("signs/bisindo.json"), so the prefix is cut and anything else is refused.
 */
export function toRawContentFiles(globbed: Record<string, unknown>, prefix: string): RawContentFile[] {
  return Object.entries(globbed).map(([key, data]) => {
    if (!key.startsWith(prefix)) throw new Error(`Berkas konten di luar ${prefix}: ${key}`);
    return { file: key.slice(prefix.length), data };
  });
}

export type LessonEntry = { contentModule: ContentModule; lesson: Lesson };

export type ContentIndex = {
  signs: readonly Sign[];
  modules: readonly ContentModule[];
  getSign: (slug: string) => Sign | undefined;
  /** Modules of one system in curriculum order. */
  getModules: (system: SignSystem) => readonly ContentModule[];
  getLesson: (slug: string) => LessonEntry | undefined;
};

export function buildContentIndex(content: ValidContent): ContentIndex {
  const signsBySlug = new Map(content.signs.map((sign) => [sign.slug, sign]));
  const lessonsBySlug = new Map<string, LessonEntry>();
  for (const contentModule of content.modules) {
    for (const lesson of contentModule.lessons) lessonsBySlug.set(lesson.slug, { contentModule, lesson });
  }
  const sortedModules = [...content.modules].sort((a, b) => a.order - b.order);

  return {
    signs: content.signs,
    modules: content.modules,
    getSign: (slug) => signsBySlug.get(slug),
    getModules: (system) => sortedModules.filter((contentModule) => contentModule.system === system),
    getLesson: (slug) => lessonsBySlug.get(slug),
  };
}

/** Validates with the same rules as `pnpm validate:content` and throws ContentError listing every problem. */
export function loadContent(files: { signFiles: readonly RawContentFile[]; moduleFiles: readonly RawContentFile[] }): ContentIndex {
  const result = validateContent(files);
  if (!result.ok) throw new ContentError(result.issues);
  return buildContentIndex(result.content);
}
