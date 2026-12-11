import { z } from 'zod';
import { nonEmptyText, slugSchema, systemSchema } from './common.ts';

// Brief §12: every sign of a lesson must appear in its 10-question quiz, and 7 of those questions come from the lesson.
export const MAX_SIGNS_PER_LESSON = 7;
// Brief §11: a lesson states at most three testable objectives.
export const MAX_OBJECTIVES = 3;
export const LESSON_KINDS = ['lesson', 'review'] as const;

const lessonSchema = z
  .strictObject({
    slug: slugSchema,
    title: nonEmptyText,
    // Review lessons revisit a whole module and need not cover every sign (brief §12), so the sign limit does not apply.
    kind: z.enum(LESSON_KINDS).default('lesson'),
    objectives: z.array(nonEmptyText).min(1).max(MAX_OBJECTIVES),
    signs: z.array(slugSchema).min(1),
    words: z.array(z.string().regex(/^[A-Z]+$/, { error: 'kata ejaan hanya boleh huruf kapital A-Z tanpa spasi' })),
    published: z.boolean(),
  })
  .superRefine((lesson, ctx) => {
    if (lesson.kind === 'lesson' && lesson.signs.length > MAX_SIGNS_PER_LESSON) {
      ctx.addIssue({
        code: 'custom',
        path: ['signs'],
        message: `pelajaran biasa berisi maksimal ${MAX_SIGNS_PER_LESSON} isyarat (brief bagian 12), pecah jadi beberapa pelajaran`,
        input: lesson.signs,
      });
    }
    const seen = new Set<string>();
    lesson.signs.forEach((slug, index) => {
      if (seen.has(slug)) {
        ctx.addIssue({ code: 'custom', path: ['signs', index], message: `isyarat "${slug}" disebut dua kali di pelajaran ini`, input: slug });
      }
      seen.add(slug);
    });
  });

export const moduleFileSchema = z.strictObject({
  code: z.string().regex(/^[a-z0-9]+$/, { error: 'kode modul hanya huruf kecil dan angka, misalnya "b1"' }),
  system: systemSchema,
  title: nonEmptyText,
  order: z.int().positive(),
  lessons: z.array(lessonSchema).min(1),
});

export type ContentModule = z.infer<typeof moduleFileSchema>;
export type Lesson = ContentModule['lessons'][number];
