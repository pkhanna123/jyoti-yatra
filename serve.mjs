// Tiny local server for playing offline: node serve.mjs  ->  http://localhost:8018
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)), port = +process.env.PORT || 8018;
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
createServer(async (q, r) => {
  try { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); const f = join(root, p.endsWith(sep) ? join(p, 'index.html') : p); if (!f.startsWith(root)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(b); } catch { r.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Jyoti Yatra: http://localhost:${port}`));
