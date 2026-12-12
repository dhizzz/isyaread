// Imported by next.config.ts, which Node loads without the bundler: relative imports only, no `@/` alias.
import { z } from 'zod';

export type SupabaseEnv = {
  /** Project URL, such as https://<ref>.supabase.co. */
  url: string;
  /** Publishable key (sb_publishable_...), safe in a browser. The secret key is never read here. */
  publishableKey: string;
  /** Origin the login flow returns to (brief §18). */
  siteUrl: string;
};

type RawEnv = { url: string | undefined; publishableKey: string | undefined; siteUrl: string | undefined };

const NAMES: Record<keyof RawEnv, string> = {
  url: 'NEXT_PUBLIC_SUPABASE_URL',
  publishableKey: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  siteUrl: 'NEXT_PUBLIC_SITE_URL',
};

const originOnly = (url: string) => {
  const parsed = new URL(url);
  return parsed.pathname === '/' && parsed.search === '' && parsed.hash === '';
};

const schema = z.object({
  url: z.url({ protocol: /^https$/ }).refine(originOnly, 'must be an https origin without a path'),
  publishableKey: z.string().startsWith('sb_publishable_', 'must be a publishable key (sb_publishable_...)'),
  siteUrl: z.url({ protocol: /^https?$/ }).refine(originOnly, 'must be an origin without a path'),
});

/**
 * Login settings, or null when none of them is set: the site then runs as before, guests only (brief §7). Some set
 * and some missing, or a malformed value, throws, because that is a deployment mistake rather than a choice.
 */
export function parseSupabaseEnv(raw: RawEnv): SupabaseEnv | null {
  const entries = Object.entries(raw) as [keyof RawEnv, string | undefined][];
  const present = entries.filter(([, value]) => value !== undefined && value.trim() !== '');
  if (present.length === 0) return null;

  const missing = entries.filter(([, value]) => value === undefined || value.trim() === '').map(([key]) => NAMES[key]);
  if (missing.length > 0) throw new Error(`Supabase settings are incomplete: ${missing.join(', ')} not set.`);

  const result = schema.safeParse(Object.fromEntries(present.map(([key, value]) => [key, value?.trim()])));
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${NAMES[issue.path[0] as keyof RawEnv]} ${issue.message}`);
    throw new Error(`Supabase settings are invalid: ${problems.join('; ')}.`);
  }
  return {
    url: new URL(result.data.url).origin,
    publishableKey: result.data.publishableKey,
    siteUrl: new URL(result.data.siteUrl).origin,
  };
}

/** Each variable is named in full so Next.js inlines it at build time (NEXT_PUBLIC_ rule). */
export function supabaseEnv(): SupabaseEnv | null {
  return parseSupabaseEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  });
}

/** Host shown on Google's consent screen, so the login page can tell people what to expect. */
export function supabaseHost(env: SupabaseEnv): string {
  return new URL(env.url).host;
}
