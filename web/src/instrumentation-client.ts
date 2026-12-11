import { z } from 'zod';

// Zod builds object parsers with `new Function`, after probing whether eval is allowed. The probe runs when the first
// object schema is constructed, on every page, and under the report-only CSP it is reported as a violation even though
// it succeeds. Jitless mode skips the probe and parses the same way the enforced CSP would force anyway. It must be set
// before any schema exists: Next.js runs this file's top-level code before the app's own modules (U30).
z.config({ jitless: true });
