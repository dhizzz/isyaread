import { z } from 'zod';
import { nonEmptyText, slugSchema, systemSchema } from './common.ts';

export const REVIEW_STATUSES = ['unreviewed', 'self_checked', 'community_reviewed', 'rejected'] as const;
export const SIGN_TYPES = ['letter', 'number', 'word', 'phrase'] as const;

const videoSchema = z
  .strictObject({
    youtubeId: z
      .string()
      .regex(/^[A-Za-z0-9_-]{11}$/, { error: 'youtubeId harus 11 karakter ID video YouTube' })
      .nullable(),
    startSec: z.number().nonnegative().nullable(),
    endSec: z.number().nonnegative().nullable(),
  })
  .refine((video) => video.startSec === null || video.endSec === null || video.endSec > video.startSec, {
    error: 'endSec harus lebih besar dari startSec',
    path: ['endSec'],
  });

const sourceSchema = z.strictObject({
  title: nonEmptyText.nullable(),
  channel: nonEmptyText.nullable(),
  url: z.url({ protocol: /^https$/, error: 'url harus alamat https' }).nullable(),
});

const reviewSchema = z
  .strictObject({
    status: z.enum(REVIEW_STATUSES),
    reviewer: nonEmptyText.nullable(),
    date: z.iso.date({ error: 'date harus berformat YYYY-MM-DD' }).nullable(),
  })
  .superRefine((review, ctx) => {
    // A review claim without who and when cannot be verified, and brief §23 forbids unverifiable review claims.
    const isUnreviewed = review.status === 'unreviewed';
    for (const field of ['reviewer', 'date'] as const) {
      const isFilled = review[field] !== null;
      if (isUnreviewed && isFilled) {
        ctx.addIssue({ code: 'custom', path: [field], message: `${field} harus null selama status unreviewed`, input: review[field] });
      } else if (!isUnreviewed && !isFilled) {
        ctx.addIssue({ code: 'custom', path: [field], message: `${field} wajib diisi untuk status ${review.status}`, input: review[field] });
      }
    }
  });

export const signSchema = z
  .strictObject({
    slug: slugSchema,
    system: systemSchema,
    gloss: nonEmptyText,
    aliases: z.array(nonEmptyText),
    type: z.enum(SIGN_TYPES),
    category: slugSchema,
    region: nonEmptyText.nullable(),
    isMotion: z.boolean(),
    handsUsed: z.literal([1, 2]).nullable(),
    video: videoSchema,
    source: sourceSchema,
    review: reviewSchema,
    description: nonEmptyText.nullable(),
    // Internal note for doubtful entries, such as unclear clip boundaries. Never rendered in the UI.
    notes: nonEmptyText.nullable().optional(),
  })
  .superRefine((sign, ctx) => {
    // The spelling-word rule compares single letters, so a letter gloss must be exactly one capital letter.
    if (sign.type === 'letter' && !/^[A-Z]$/.test(sign.gloss)) {
      ctx.addIssue({ code: 'custom', path: ['gloss'], message: 'gloss isyarat huruf harus satu huruf kapital A-Z', input: sign.gloss });
    }
    // Brief §4 rule 5: a written description of a sign's form appears only after a reviewer has checked it.
    if (sign.description !== null && sign.review.status !== 'community_reviewed') {
      ctx.addIssue({
        code: 'custom',
        path: ['description'],
        message: 'description hanya boleh diisi setelah status community_reviewed (brief bagian 4, aturan 5)',
        input: sign.description,
      });
    }
  });

export type Sign = z.infer<typeof signSchema>;
