import { execFile } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const script = fileURLToPath(new URL('./import-cuts.ts', import.meta.url));
const fixture = fileURLToPath(new URL('./fixtures/content-valid', import.meta.url));

describe('import-cuts CLI', () => {
  let dir: string;
  let root: string;
  const signsFile = () => path.join(root, 'signs', 'bisindo.json');
  const run = async (csv: string, ...flags: string[]) => {
    const csvPath = path.join(dir, 'cuts.csv');
    await writeFile(csvPath, csv);
    return execFileAsync(process.execPath, [script, csvPath, '--root', root, '--video', 'fixtureVid0', ...flags]);
  };

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'isyaread-import-cuts-'));
    root = path.join(dir, 'content');
    await cp(fixture, root, { recursive: true });
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('writes the cut times of valid rows', async () => {
    const { stdout, stderr } = await run('huruf,mulai,selesai,tangan,bergerak,catatan\nA,0:10,11.5,2,tidak,\nB,12,13,1,ya,cek ujung\n');
    expect(stdout).toContain('2 isyarat diperbarui');
    expect(stderr).toContain('tidak diubah: C');
    const signs = JSON.parse(await readFile(signsFile(), 'utf8')) as Array<Record<string, unknown>>;
    expect(signs[0]).toMatchObject({ handsUsed: 2, isMotion: false, video: { startSec: 10, endSec: 11.5 } });
    expect(signs[1]).toMatchObject({ handsUsed: 1, isMotion: true, notes: 'cek ujung', video: { startSec: 12, endSec: 13 } });
  });

  it('leaves the file untouched when a row is invalid', async () => {
    const before = await readFile(signsFile(), 'utf8');
    await expect(run('huruf,mulai,selesai,tangan,bergerak\nA,5,4,1,tidak\n')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('selesai harus lebih besar dari mulai'),
    });
    expect(await readFile(signsFile(), 'utf8')).toBe(before);
  });

  it('changes nothing on a dry run', async () => {
    const before = await readFile(signsFile(), 'utf8');
    const { stdout } = await run('huruf,mulai,selesai,tangan,bergerak\nA,1,2,1,tidak\n', '--dry-run');
    expect(stdout).toContain('Uji coba');
    expect(await readFile(signsFile(), 'utf8')).toBe(before);
  });
});
