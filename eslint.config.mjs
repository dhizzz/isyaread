import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Lints the Node side of the repo (scripts/, content/, root configs). web/ has its own config from
// create-next-app, run by `pnpm --filter @isyaread/web lint`, so its Next.js rules stay as Next.js ships them.
export default defineConfig([
  globalIgnores(['web/**', 'ml/**']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // Plain browser scripts of the F4-01 trial page. TypeScript checks names everywhere else.
    files: ['scripts/detector-trial/*.js'],
    languageOptions: {
      globals: Object.fromEntries(
        ['createImageBitmap', 'document', 'navigator', 'performance', 'requestAnimationFrame', 'self', 'setInterval', 'setTimeout', 'window', 'Worker'].map(
          (name) => [name, 'readonly'],
        ),
      ),
    },
  },
]);
