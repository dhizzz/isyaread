import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const script = fileURLToPath(new URL('./check-videos.ts', import.meta.url));
const fixture = (name: string): string => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

// Covers only the paths that never reach YouTube; the oEmbed logic is tested with a fake fetch in lib/.
function runChecker(root: string) {
  return execFileAsync(process.execPath, [script, '--root', root]);
}

describe('check-videos CLI', () => {
  it('refuses to check videos of invalid content', async () => {
    await expect(runChecker(fixture('content-invalid'))).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('Konten belum valid'),
    });
  });

  it('exits 0 when no sign has a video yet', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'isyaread-empty-content-'));
    try {
      const { stdout } = await runChecker(root);
      expect(stdout).toContain('Tidak ada video untuk dicek.');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
