// Imported by next.config.ts, which Node loads without the bundler: relative imports only, no `@/` alias.

export type Header = { key: string; value: string };

type Options = {
  /**
   * `next dev` evaluates code for fast refresh and injects CSS as inline style elements, so it needs 'unsafe-eval' and
   * inline styles. Production builds load CSS from files and need neither.
   */
  dev: boolean;
};

/**
 * CSP directives in the order they are sent (brief §18, decision U30). Each entry lists only what the app loads today;
 * Supabase adds its source in the ticket that needs it.
 */
export function cspDirectives({ dev }: Options): [string, string[]][] {
  return [
    ['default-src', ["'self'"]],
    // 'unsafe-inline' covers the inline scripts that carry the React Server Components payload. A nonce would make
    // every page dynamic, which Partial Prerendering does not allow, and the scripts differ per page, so no fixed hash.
    // 'wasm-unsafe-eval' lets the hand detector run WebAssembly (U49). It is sent for every page, because a page opened
    // through a link keeps the policy of the page the visit started on.
    ['script-src', ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'https://www.youtube.com', ...(dev ? ["'unsafe-eval'"] : [])]],
    ...(dev ? [['style-src', ["'self'", "'unsafe-inline'"]] satisfies [string, string[]]] : []),
    ['frame-src', ['https://www.youtube-nocookie.com']],
    // Keeping this at 'self' also blocks the usage metrics MediaPipe sends to Google (U49).
    ['connect-src', ["'self'"]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'none'"]],
    ['form-action', ["'self'"]],
    ['frame-ancestors', ["'none'"]],
  ];
}

export function contentSecurityPolicy(options: Options): string {
  return cspDirectives(options)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ');
}

/** Response headers for every route (brief §18). */
export function securityHeaders(options: Options): Header[] {
  return [
    // Enforced since Q17 (U46); it was report-only from F1-10 until then (U30).
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(options) },
    { key: 'Permissions-Policy', value: 'camera=(self), microphone=()' },
    // Without the origin as referrer, YouTube refuses to play embeds with error 153.
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    // frame-ancestors now blocks framing; this header covers older browsers that do not read it.
    { key: 'X-Frame-Options', value: 'DENY' },
  ];
}
