import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const script = fileURLToPath(new URL('./validate-content.ts', import.meta.url));
const fixture = (name: string): string => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

// Runs the real CLI through Node's type stripping, the same way `pnpm validate:content` does.
function runValidator(root: string) {
  return execFileAsync(process.execPath, [script, '--root', root]);
}

describe('validate-content CLI', () => {
  it('exits 0 and prints a summary for valid content', async () => {
    const { stdout } = await runValidator(fixture('content-valid'));
    expect(stdout).toContain('Konten valid: 3 isyarat, 1 modul.');
  });

  it('exits 1 and points at the file and field of each problem', async () => {
    await expect(runValidator(fixture('content-invalid'))).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(
        /signs\/bisindo\.json › \[0\]\.video\.endSec: endSec harus lebih besar dari startSec[\s\S]*modules\/bisindo\/b1\.json › lessons\[0\]\.signs\[2\]: isyarat "bisindo-huruf-z" tidak ada di signs\/\*\.json/,
      ),
    });
  });

  it('fails loudly when the content folder does not exist', async () => {
    await expect(runValidator(fixture('does-not-exist'))).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('Folder konten tidak ditemukan'),
    });
  });
});
