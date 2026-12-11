import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { configureIndonesianZodMessages, formatIssuePath, isSignSystem, validateContent } from '../content/schema/index.ts';
import { loadContentFiles } from './lib/content-files.ts';
import { applyCuts, overlapWarnings, parseCutRows } from './lib/cuts.ts';

const USAGE = 'Pakai: pnpm import:cuts <berkas.csv> --video <ID YouTube> [--system bisindo|sibi] [--dry-run]';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    video: { type: 'string' },
    system: { type: 'string', default: 'bisindo' },
    root: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const csvPath = positionals[0];
if (csvPath === undefined || values.video === undefined) fail(USAGE);
if (!isSignSystem(values.system)) fail(`Sistem tidak dikenal: ${values.system}`);
const contentRoot = path.resolve(values.root ?? path.join(import.meta.dirname, '..', 'content'));
const signFile = `signs/${values.system}.json`;

const csvText = await readFile(csvPath, 'utf8').catch((error: unknown) =>
  fail(`Tidak bisa membaca ${csvPath}: ${error instanceof Error ? error.message : String(error)}`),
);
const { rows, issues: csvIssues } = parseCutRows(csvText);
if (csvIssues.length > 0) {
  for (const issue of csvIssues) console.error(`${csvPath}:${issue.line}: ${issue.message}`);
  fail(`\n${csvIssues.length} masalah di CSV. Tidak ada berkas yang diubah.`);
}

configureIndonesianZodMessages();
const loaded = await loadContentFiles(contentRoot);
const target = loaded.signFiles.find((file) => file.file === signFile);
if (target === undefined) fail(`${signFile} tidak ditemukan di ${contentRoot}`);

const applied = applyCuts(target.data, rows, { system: values.system, youtubeId: values.video });
if (applied.issues.length > 0) {
  for (const issue of applied.issues) console.error(`${csvPath}: ${issue}`);
  fail(`\n${applied.issues.length} baris tidak bisa diterapkan. Tidak ada berkas yang diubah.`);
}

// Validate the whole content with the new times before writing, so a bad import never reaches the repo.
const signFiles = loaded.signFiles.map((file) => (file === target ? { file: file.file, data: applied.data } : file));
const result = validateContent({ signFiles, moduleFiles: loaded.moduleFiles });
const contentIssues = result.ok ? loaded.issues : [...loaded.issues, ...result.issues];
if (contentIssues.length > 0) {
  for (const issue of contentIssues) console.error(`${issue.file} › ${formatIssuePath(issue.path)}: ${issue.message}`);
  fail(`\n${contentIssues.length} masalah konten setelah impor. Tidak ada berkas yang diubah.`);
}

for (const warning of overlapWarnings(rows)) console.warn(`Peringatan, tumpang tindih: ${warning}`);
if (applied.untouched.length > 0) {
  console.warn(`Belum punya baris di CSV, tidak diubah: ${applied.untouched.join(' ')}`);
}
if (applied.motionChanges.length > 0) {
  console.warn(`Peringatan, nilai "bergerak" berubah dari isi konten: ${applied.motionChanges.join(', ')}`);
}

if (values['dry-run']) {
  console.log(`Uji coba: ${rows.length} isyarat valid, ${signFile} tidak diubah.`);
} else {
  const destination = path.join(contentRoot, signFile);
  // Write next to the file and rename, so an interrupted write never leaves half a JSON file.
  const partial = `${destination}.part`;
  await writeFile(partial, `${JSON.stringify(applied.data, null, 2)}\n`);
  await rename(partial, destination);
  console.log(`${rows.length} isyarat diperbarui di ${path.relative(process.cwd(), destination)}.`);
}
