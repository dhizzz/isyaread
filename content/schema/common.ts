import { z } from 'zod';

export const SYSTEMS = ['bisindo', 'sibi'] as const;
export const systemSchema = z.enum(SYSTEMS);
export type SignSystem = z.infer<typeof systemSchema>;

export function isSignSystem(value: string): value is SignSystem {
  return (SYSTEMS as readonly string[]).includes(value);
}

// Slugs become URL segments: /belajar/[system]/[lesson] and /kamus/[system]/[sign].
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: 'harus huruf kecil, angka, dan tanda hubung' });

export const nonEmptyText = z.string().trim().min(1, { error: 'tidak boleh kosong' });
