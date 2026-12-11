import { describe, expect, it } from 'vitest';
import { parseSupabaseEnv, supabaseHost } from '@/lib/supabase/env';

const VALID = {
  url: 'https://abcdefghijklmnopqrst.supabase.co',
  publishableKey: 'sb_publishable_example',
  siteUrl: 'http://localhost:3000',
};

describe('parseSupabaseEnv', () => {
  it('turns login off when nothing is set, so the site runs for guests only', () => {
    expect(parseSupabaseEnv({ url: undefined, publishableKey: undefined, siteUrl: undefined })).toBeNull();
    expect(parseSupabaseEnv({ url: '', publishableKey: ' ', siteUrl: '' })).toBeNull();
  });

  it('accepts complete settings and keeps only the origins', () => {
    expect(parseSupabaseEnv({ ...VALID, url: `${VALID.url}/`, siteUrl: 'https://isyaread.example/' })).toEqual({
      url: VALID.url,
      publishableKey: VALID.publishableKey,
      siteUrl: 'https://isyaread.example',
    });
  });

  it('names the missing variables when only some are set', () => {
    expect(() => parseSupabaseEnv({ ...VALID, publishableKey: undefined, siteUrl: '' })).toThrow(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SITE_URL not set',
    );
  });

  it('rejects a Supabase URL that is not https or carries a path', () => {
    expect(() => parseSupabaseEnv({ ...VALID, url: 'http://abcdefghijklmnopqrst.supabase.co' })).toThrow(
      'NEXT_PUBLIC_SUPABASE_URL',
    );
    expect(() => parseSupabaseEnv({ ...VALID, url: `${VALID.url}/rest/v1` })).toThrow('NEXT_PUBLIC_SUPABASE_URL');
  });

  it('rejects anything but a publishable key, so a secret key never ends up in the browser bundle', () => {
    expect(() => parseSupabaseEnv({ ...VALID, publishableKey: 'sb_secret_example' })).toThrow(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a publishable key',
    );
  });

  it('rejects a site URL with a path, which would break the callback address', () => {
    expect(() => parseSupabaseEnv({ ...VALID, siteUrl: 'http://localhost:3000/belajar' })).toThrow(
      'NEXT_PUBLIC_SITE_URL must be an origin without a path',
    );
  });
});

describe('supabaseHost', () => {
  it('gives the host Google shows on its consent screen', () => {
    expect(supabaseHost(VALID)).toBe('abcdefghijklmnopqrst.supabase.co');
  });
});
