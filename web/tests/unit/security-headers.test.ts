import { describe, expect, it } from 'vitest';
import { YOUTUBE_API_SRC, YOUTUBE_EMBED_HOST } from '@/features/learn/player/config';
import { contentSecurityPolicy, cspDirectives, securityHeaders } from '@/lib/security-headers';

function sources(directive: string, dev = false): string[] {
  return cspDirectives({ dev }).find(([name]) => name === directive)?.[1] ?? [];
}

describe('security headers', () => {
  it('sends the brief §18 headers, with the CSP enforced', () => {
    const headers = Object.fromEntries(securityHeaders({ dev: false }).map(({ key, value }) => [key, value]));

    expect(headers).toMatchObject({
      'Permissions-Policy': 'camera=(self), microphone=()',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    });
    expect(headers['Content-Security-Policy']).toBe(contentSecurityPolicy({ dev: false }));
    expect(headers).not.toHaveProperty('Content-Security-Policy-Report-Only');
  });

  it('allows the YouTube hosts the player loads from', () => {
    expect(sources('script-src')).toContain(new URL(YOUTUBE_API_SRC).origin);
    expect(sources('frame-src')).toEqual([YOUTUBE_EMBED_HOST]);
  });

  it('allows eval and inline styles only in development, where Next.js needs them', () => {
    expect(sources('script-src')).not.toContain("'unsafe-eval'");
    expect(sources('script-src', true)).toContain("'unsafe-eval'");
    // Production falls back to default-src 'self': CSS comes from files only.
    expect(sources('style-src')).toEqual([]);
    expect(sources('style-src', true)).toEqual(["'self'", "'unsafe-inline'"]);
  });

  it('names each directive once, since browsers ignore a repeated directive', () => {
    for (const dev of [false, true]) {
      const names = cspDirectives({ dev }).map(([name]) => name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('joins directives with semicolons into one header line', () => {
    const policy = contentSecurityPolicy({ dev: false });

    expect(policy).not.toMatch(/\n/);
    expect(policy.startsWith("default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.youtube.com;")).toBe(
      true,
    );
    expect(policy.endsWith("frame-ancestors 'none'")).toBe(true);
  });
});
