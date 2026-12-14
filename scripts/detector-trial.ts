import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { brotliCompressSync, constants } from 'node:zlib';

// F4-01: compares the MediaPipe hand detector on the main thread and in a worker (decision U49). Local tool only.
//   node scripts/detector-trial.ts --model <hand_landmarker.task>           page to measure with this Mac's camera
//   node scripts/detector-trial.ts --model <hand_landmarker.task> --sizes   download sizes, then exit

const { values } = parseArgs({
  options: {
    model: { type: 'string' },
    port: { type: 'string', default: '8788' },
    sizes: { type: 'boolean', default: false },
  },
});
const port = Number(values.port);
if (!values.model || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Pakai: node scripts/detector-trial.ts --model <hand_landmarker.task> [--port 8788] [--sizes]');
  process.exit(1);
}

const page = path.join(import.meta.dirname, 'detector-trial');
const mediapipe = path.join(import.meta.dirname, '..', 'web', 'node_modules', '@mediapipe', 'tasks-vision');
const JS = 'text/javascript; charset=utf-8';

// Only these files are served, so no path from the request ever reaches the disk.
const files: Record<string, [file: string, type: string]> = {
  '/': [path.join(page, 'index.html'), 'text/html; charset=utf-8'],
  '/trial.css': [path.join(page, 'trial.css'), 'text/css; charset=utf-8'],
  '/trial.js': [path.join(page, 'trial.js'), JS],
  '/detector.js': [path.join(page, 'detector.js'), JS],
  '/worker.js': [path.join(page, 'worker.js'), JS],
  '/ticker.js': [path.join(page, 'ticker.js'), JS],
  '/vendor/vision_bundle.mjs': [path.join(mediapipe, 'vision_bundle.mjs'), JS],
  '/vendor/wasm/vision_wasm_internal.js': [path.join(mediapipe, 'wasm/vision_wasm_internal.js'), JS],
  '/vendor/wasm/vision_wasm_internal.wasm': [path.join(mediapipe, 'wasm/vision_wasm_internal.wasm'), 'application/wasm'],
  '/vendor/wasm/vision_wasm_module_internal.js': [path.join(mediapipe, 'wasm/vision_wasm_module_internal.js'), JS],
  '/vendor/wasm/vision_wasm_module_internal.wasm': [path.join(mediapipe, 'wasm/vision_wasm_module_internal.wasm'), 'application/wasm'],
  '/vendor/hand_landmarker.task': [path.resolve(values.model), 'application/octet-stream'],
};

if (values.sizes) {
  const megabytes = (bytes: number) => (bytes / 1_000_000).toFixed(2).padStart(6);
  for (const [url, [file]] of Object.entries(files)) {
    if (!url.startsWith('/vendor/')) continue;
    const content = await readFile(file);
    const brotli = brotliCompressSync(content, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
    console.log(`${megabytes(content.length)} MB, brotli ${megabytes(brotli.length)} MB  ${url}`);
  }
  process.exit(0);
}

// The site's policy (web/src/lib/security-headers.ts) plus the one source WebAssembly needs. connect-src stays 'self',
// which also blocks the usage metrics the library sends to Google.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const host = '127.0.0.1';

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', `http://${host}`);
  const entry = Object.hasOwn(files, pathname) ? files[pathname] : undefined;
  if (request.method !== 'GET' || !entry) {
    response.writeHead(404).end();
    return;
  }
  try {
    const content = await readFile(entry[0]);
    response.writeHead(200, { 'Content-Type': entry[1], 'Content-Security-Policy': CSP, 'Cache-Control': 'no-store' });
    response.end(content);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
});

server.listen(port, host, () => {
  console.log(`Percobaan detektor: http://${host}:${port}/  (Ctrl+C untuk berhenti)`);
});
