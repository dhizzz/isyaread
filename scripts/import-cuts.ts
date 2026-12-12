import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { configureIndonesianZodMessages, formatIssuePath, isSignSystem, validateContent } from '../content/schema/index.ts';
import { loadContentFiles } from './lib/content-files.ts';
import { applyCuts, NEW_SIGN_TYPES, overlapWarnings, parseCutRows, type NewSignDefaults, type NewSignType } from './lib/cuts.ts';
import { checkVideo } from './lib/video-check.ts';

const USAGE =
  'Pakai: pnpm import:cuts <berkas.csv> --video <ID YouTube> [--system bisindo|sibi] [--create --type word|number|phrase --category <slug>] [--dry-run]';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    video: { type: 'string' },
    system: { type: 'string', default: 'bisindo' },
    root: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    create: { type: 'boolean', default: false },
    type: { type: 'string' },
    category: { type: 'string' },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const csvPath = positionals[0];
if (csvPath === undefined || values.video === undefined) fail(USAGE);
if (!isSignSystem(values.system)) fail(`Sistem tidak dikenal: ${values.system}`);
const isNewSignType = (value: string | undefined): value is NewSignType => NEW_SIGN_TYPES.some((type) => type === value);
if (values.create) {
  if (!isNewSignType(values.type)) fail(`--create butuh --type ${NEW_SIGN_TYPES.join('|')}\n${USAGE}`);
  if (values.category === undefined || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.category)) {
    fail(`--create butuh --category berupa slug, misalnya keluarga\n${USAGE}`);
  }
} else if (values.type !== undefined || values.category !== undefined) {
  fail(`--type dan --category hanya dipakai bersama --create\n${USAGE}`);
}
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

// New entries credit the video's real title and channel, so the import needs them from YouTube before writing.
let create: NewSignDefaults | undefined;
if (values.create && isNewSignType(values.type) && values.category !== undefined) {
  const video = await checkVideo(values.video, { fetch, timeoutMs: 10_000, attempts: 3, retryDelayMs: 1_000 });
  if (video.status !== 'ok') fail(`Judul dan kanal video ${values.video} tidak bisa diambil: ${video.detail}. Tidak ada berkas yang diubah.`);
  create = { type: values.type, category: values.category, source: { title: video.title, channel: video.channel } };
}

const applied = applyCuts(target.data, rows, { system: values.system, youtubeId: values.video }, create);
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

if (applied.created.length > 0) {
  console.log(`Isyarat baru (${applied.created.length}): ${applied.created.join(' ')}`);
  console.log(`Sumber: "${create?.source.title}" oleh ${create?.source.channel}. Daerah kosong, status belum ditinjau.`);
}

if (values['dry-run']) {
  console.log(`Uji coba: ${rows.length} isyarat valid, ${signFile} tidak diubah.`);
} else {
  const destination = path.join(contentRoot, signFile);
  // Write next to the file and rename, so an interrupted write never leaves half a JSON file.
  const partial = `${destination}.part`;
  await writeFile(partial, `${JSON.stringify(applied.data, null, 2)}\n`);
  await rename(partial, destination);
  const updatedCount = rows.length - applied.created.length;
  console.log(`${updatedCount} isyarat diperbarui dan ${applied.created.length} dibuat di ${path.relative(process.cwd(), destination)}.`);
}
