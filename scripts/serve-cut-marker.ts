import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { port: { type: 'string', default: '8787' } } });
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Port tidak valid: ${values.port}`);
  process.exit(1);
}
// Loopback only: this is a local tool for marking cut times, not something to expose on the network.
const host = '127.0.0.1';
const page = path.join(import.meta.dirname, 'cut-marker', 'index.html');

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', `http://${host}`);
  if (request.method !== 'GET' || (pathname !== '/' && pathname !== '/index.html')) {
    response.writeHead(404).end();
    return;
  }
  try {
    const html = await readFile(page);
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      // The IFrame API reference lists error 153 for a missing Referer, so the page must send its origin.
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': 'no-store',
    });
    response.end(html);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
});

server.listen(port, host, () => {
  console.log(`Penanda waktu potong: http://${host}:${port}/  (Ctrl+C untuk berhenti)`);
});
