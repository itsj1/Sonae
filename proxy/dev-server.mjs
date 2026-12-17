// Serveur de développement : sert la PWA (dossier app/) et le proxy sur le même port.
// Usage : node proxy/dev-server.mjs  →  http://localhost:8080  (proxy = http://localhost:8080)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './worker.js';

const root = fileURLToPath(new URL('../app/', import.meta.url));
const port = Number(process.env.PORT || 8080);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname.startsWith('/youtubei/') || url.pathname.startsWith('/audio/') || req.method === 'OPTIONS') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    try {
      const r = await worker.fetch(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), { ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN });
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) {
      res.writeHead(502, { 'access-control-allow-origin': '*' }).end(String(e.cause?.message || e.message));
    }
    return;
  }
  const file = normalize(join(root, url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, () => console.log(`MetroWeb : http://localhost:${port}`));
