import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { ContentIssue, RawContentFile } from '../../content/schema/index.ts';

export type LoadedContentFiles = {
  signFiles: RawContentFile[];
  moduleFiles: RawContentFile[];
  /** Files that exist but are not valid JSON. */
  issues: ContentIssue[];
};

export async function loadContentFiles(contentRoot: string): Promise<LoadedContentFiles> {
  const rootStats = await stat(contentRoot).catch((error: unknown) => {
    if (isErrnoException(error) && error.code === 'ENOENT') {
      throw new Error(`Folder konten tidak ditemukan: ${contentRoot}`, { cause: error });
    }
    throw error;
  });
  if (!rootStats.isDirectory()) throw new Error(`Bukan folder: ${contentRoot}`);

  const issues: ContentIssue[] = [];
  return {
    signFiles: await readJsonFiles(contentRoot, 'signs', issues),
    moduleFiles: await readJsonFiles(contentRoot, 'modules', issues),
    issues,
  };
}

async function readJsonFiles(contentRoot: string, folder: string, issues: ContentIssue[]): Promise<RawContentFile[]> {
  const files: RawContentFile[] = [];
  for (const file of await listJsonFiles(contentRoot, folder)) {
    const text = await readFile(path.join(contentRoot, file), 'utf8');
    try {
      files.push({ file, data: JSON.parse(text) as unknown });
    } catch (error) {
      issues.push({ file, path: [], message: `JSON tidak valid: ${error instanceof Error ? error.message : String(error)}` });
    }
  }
  return files;
}

async function listJsonFiles(contentRoot: string, folder: string): Promise<string[]> {
  const entries = await readdir(path.join(contentRoot, folder), { recursive: true, withFileTypes: true }).catch(
    (error: unknown) => {
      // A folder that does not exist yet simply holds no content to check.
      if (isErrnoException(error) && error.code === 'ENOENT') return [];
      throw error;
    },
  );
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => path.relative(contentRoot, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}
