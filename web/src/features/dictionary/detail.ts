import type { ContentModule } from '@isyaread/content';

export type ModuleSiblings = {
  code: string;
  title: string;
  /** Other signs of the module in teaching order, each once, without the sign itself. */
  signs: string[];
};

/**
 * Modules that teach a sign, with the other signs they teach, for the "same module" list of the detail page (brief
 * §9). Unpublished lessons count too: the dictionary lists every sign in content, not only the ones already taught.
 * Review lessons repeat signs from earlier lessons, so each sign appears once.
 */
export function moduleSiblings(slug: string, modules: readonly ContentModule[]): ModuleSiblings[] {
  return modules.flatMap((contentModule) => {
    const taught = contentModule.lessons.flatMap((lesson) => lesson.signs);
    if (!taught.includes(slug)) return [];
    const signs = [...new Set(taught)].filter((other) => other !== slug);
    return [{ code: contentModule.code, title: contentModule.title, signs }];
  });
}
