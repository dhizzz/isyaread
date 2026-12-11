import path from 'node:path';
import { parseArgs } from 'node:util';
import { configureIndonesianZodMessages, formatIssuePath, validateContent } from '../content/schema/index.ts';
import { loadContentFiles } from './lib/content-files.ts';

const { values } = parseArgs({ options: { root: { type: 'string' } } });
const contentRoot = path.resolve(values.root ?? path.join(import.meta.dirname, '..', 'content'));

configureIndonesianZodMessages();
const loaded = await loadContentFiles(contentRoot);
const result = validateContent(loaded);
const issues = result.ok ? loaded.issues : [...loaded.issues, ...result.issues];

if (issues.length > 0) {
  for (const issue of issues) {
    const absolute = path.join(contentRoot, issue.file);
    const relative = path.relative(process.cwd(), absolute);
    const location = relative.startsWith('..') ? absolute : relative;
    const field = formatIssuePath(issue.path);
    console.error(field === '' ? `${location}: ${issue.message}` : `${location} › ${field}: ${issue.message}`);
  }
  console.error(`\n${issues.length} masalah konten ditemukan.`);
  process.exitCode = 1;
} else if (result.ok) {
  console.log(`Konten valid: ${result.content.signs.length} isyarat, ${result.content.modules.length} modul.`);
}
