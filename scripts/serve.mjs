// Loopback-only static preview. The optional base path matches a Pages project site.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('../public/', import.meta.url);
const shared = new URL('../shared/', import.meta.url);
const base = process.env.TEMPLE_FRONT_BASE || '/';
const port = Number(process.env.PORT || 4173);
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error('Base path must begin and end with /.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');

const types = {
  '.bin': 'application/octet-stream',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
};

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  }
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (!pathname.startsWith(base)) return res.writeHead(404).end();
  const name = pathname.slice(base.length) || 'index.html';
  if (!/^[\w./-]+$/.test(name) || name.split('/').some(part => part.startsWith('.') || !part)) {
    return res.writeHead(404).end();
  }
  // Mirror the production /shared/ URL without duplicating shared files.
  const isShared = name.startsWith('shared/');
  if (isShared && !/^shared\/(?:crowd|cushions|lectures|room|rules|wire|world)\.js$/.test(name)) return res.writeHead(404).end();
  const file = isShared ? new URL(name.slice(7), shared) : new URL(name, root);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Length': info.size,
    'Content-Type': types[extname(name)] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(file);
  stream.once('error', () => res.destroy());
  stream.pipe(res);
}).listen(port, '127.0.0.1', () => {
  console.log(`Temple Front: http://127.0.0.1:${port}${base}?demo`);
});
