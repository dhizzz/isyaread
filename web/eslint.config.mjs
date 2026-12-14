import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

// From create-next-app 16.5.1, unchanged apart from the Playwright output folders and the copied MediaPipe files.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'playwright-report/**',
    'test-results/**',
    // Third-party files copied by scripts/copy-wasm.mjs.
    'public/mediapipe/**',
  ]),
]);

export default eslintConfig;
