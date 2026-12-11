import path from 'node:path';
import { parseArgs } from 'node:util';
import { validateContent } from '../content/schema/index.ts';
import { loadContentFiles } from './lib/content-files.ts';
import { checkVideos, collectVideoUsage, exitCodeFor, type VideoCheckResult } from './lib/video-check.ts';

const LABELS: Record<VideoCheckResult['status'], string> = {
  ok: 'OK',
  missing: 'TIDAK DITEMUKAN',
  blocked: 'DIBLOKIR',
  rejected: 'DITOLAK',
  unchecked: 'TIDAK BISA DICEK',
};

const { values } = parseArgs({
  options: {
    root: { type: 'string' },
    // Checks candidate videos before they enter content/, without touching content files.
    id: { type: 'string', multiple: true },
  },
});

const usage = values.id
  ? new Map(values.id.map((videoId): [string, string[]] => [videoId, []]))
  : await usageFromContent(path.resolve(values.root ?? path.join(import.meta.dirname, '..', 'content')));

if (usage === null) {
  console.error('Konten belum valid. Jalankan pnpm validate:content dan perbaiki dulu.');
  process.exitCode = 1;
} else if (usage.size === 0) {
  console.log('Tidak ada video untuk dicek.');
} else {
  const results = await checkVideos([...usage.keys()], {
    fetch,
    timeoutMs: 10_000,
    attempts: 3,
    retryDelayMs: 1_000,
    concurrency: 4,
  });
  for (const result of results) {
    const slugs = usage.get(result.videoId) ?? [];
    const label = LABELS[result.status].padEnd(16);
    if (result.status === 'ok') {
      const usedBy = slugs.length > 0 ? ` · dipakai ${slugs.length} isyarat` : '';
      console.log(`${label} ${result.videoId}  "${result.title}" (${result.channel})${usedBy}`);
    } else {
      const usedBy = slugs.length > 0 ? ` · dipakai: ${slugs.join(', ')}` : '';
      console.error(`${label} ${result.videoId}  ${result.detail}${usedBy}`);
    }
  }
  const count = (status: VideoCheckResult['status']): number => results.filter((result) => result.status === status).length;
  const problems = results.length - count('ok') - count('unchecked');
  console.log(`\n${results.length} video dicek: ${count('ok')} ok, ${problems} bermasalah, ${count('unchecked')} tidak bisa dicek.`);
  process.exitCode = exitCodeFor(results);
}

async function usageFromContent(contentRoot: string): Promise<Map<string, string[]> | null> {
  const loaded = await loadContentFiles(contentRoot);
  const result = validateContent(loaded);
  if (loaded.issues.length > 0 || !result.ok) return null;
  return collectVideoUsage(result.content.signs);
}
