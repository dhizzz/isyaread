import { z } from 'zod';

// Zod builds object parsers with `new Function`, after probing whether eval is allowed. The probe runs when the first
// object schema is constructed, on every page, and the CSP reports it as a violation (U30). Jitless mode skips the probe
// and parses without eval, which the enforced CSP (U46) forbids anyway. It must be set
// before any schema exists: Next.js runs this file's top-level code before the app's own modules (U30).
z.config({ jitless: true });
