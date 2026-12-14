import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// Copies the MediaPipe WebAssembly files from the installed package to web/public, so the site serves them itself
// (brief §14). The folder carries the version, which lets browsers cache the files forever. Runs before dev and build.
const web = path.join(import.meta.dirname, '..', 'web');
const source = path.join(web, 'node_modules', '@mediapipe', 'tasks-vision');
const { version } = JSON.parse(await readFile(path.join(source, 'package.json'), 'utf8'));
const target = path.join(web, 'public', 'mediapipe', `wasm-${version}`);

await mkdir(target, { recursive: true });
// Next.js runs the worker as a classic script, so it needs the files without "module" in their name (U49).
for (const name of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  await copyFile(path.join(source, 'wasm', name), path.join(target, name));
}
