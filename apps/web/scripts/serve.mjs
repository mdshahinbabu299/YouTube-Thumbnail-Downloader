// Zero-dependency production preview for Termux/Android:
// serves ./dist like Cloudflare Pages (clean URLs, 404.html, _headers ignored)
// and runs /api/thumb through the real Pages Function handler.
//
// Usage: npm run build && npm run serve   ->  http://localhost:4321
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { handleThumbRequest } from '../functions/api/thumb.js';

const ROOT = resolve('dist');
const PORT = Number(process.env.PORT) || 4321;
const env = { BLOCKED_IDS: process.env.BLOCKED_IDS || '' };

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
};

async function tryFile(path) {
  try {
    const s = await stat(path);
    return s.isFile() ? path : null;
  } catch {
    return null;
  }
}

async function resolveStatic(pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const base = join(ROOT, safe);
  if (!base.startsWith(ROOT)) return null;
  if (pathname.endsWith('/')) return tryFile(join(base, 'index.html'));
  return (await tryFile(base)) || (await tryFile(`${base}.html`)) || (await tryFile(join(base, 'index.html')));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname === '/api/thumb') {
      const response = await handleThumbRequest(new Request(url, { method: req.method }), env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(req.method === 'HEAD' || !response.body ? undefined : Buffer.from(await response.arrayBuffer()));
    }
    if (url.pathname === '/sitemap.xml') {
      res.writeHead(301, { Location: '/sitemap-index.xml' });
      return res.end();
    }
    const file = await resolveStatic(url.pathname);
    if (file) {
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
      return res.end(await readFile(file));
    }
    res.writeHead(404, { 'Content-Type': MIME['.html'] });
    res.end(await readFile(join(ROOT, '404.html')));
  } catch (err) {
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal error');
  }
});

server.listen(PORT, () => {
  console.log(`SaveFast preview running at http://localhost:${PORT}`);
});
