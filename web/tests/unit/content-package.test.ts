import { SYSTEMS, signSchema } from '@isyaread/content';
import { describe, expect, it } from 'vitest';

// Guards the workspace link that F1-03 builds on: the content schema is TypeScript source with `.ts` imports.
describe('@isyaread/content from the web app', () => {
  it('resolves the shared schema', () => {
    expect(SYSTEMS).toEqual(['bisindo', 'sibi']);
    expect(signSchema.safeParse({}).success).toBe(false);
  });
});
