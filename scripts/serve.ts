/**
 * Tiny zero-dependency static server for the exported `out/` directory.
 * Mimics Cloudflare Pages' clean-URL + _headers behaviour closely enough for
 * local PWA testing:  tsx scripts/serve.ts [port]
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

const out = path.join(process.cwd(), 'out');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);

/**
 * Optional sub-path emulation (e.g. SERVE_BASE_PATH=/toolbox) to test a GitHub Pages
 * project-site build exactly as it will be served: requests must start with the base
 * path and are mapped onto the files in out/ (which stay at the folder root).
 */
const rawBase = (process.env.SERVE_BASE_PATH || '').trim().replace(/\/+$/, '');
const basePath = !rawBase || rawBase === '/' ? '' : rawBase.startsWith('/') ? rawBase : `/${rawBase}`;

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.txt', '.xml', '.svg']);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

function resolveFile(pathname: string): { file: string; status: number } {
  const decoded = decodeURIComponent(pathname.split('?')[0]);
  const safe = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const base = path.join(out, safe);
  if (!base.startsWith(out)) return { file: '', status: 403 };

  const candidates = [base, `${base}.html`, path.join(base, 'index.html')];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return { file: candidate, status: 200 };
  }
  return { file: path.join(out, '404.html'), status: 404 };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let pathname = url.pathname;
  if (basePath) {
    if (pathname === basePath || pathname === `${basePath}/`) {
      pathname = '/';
    } else if (pathname.startsWith(`${basePath}/`)) {
      pathname = pathname.slice(basePath.length);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found (outside base path)');
      return;
    }
  }
  const { file, status } = resolveFile(pathname);
  if (!file || !fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(file).toLowerCase();
  const headers: Record<string, string> = { 'Content-Type': MIME[ext] ?? 'application/octet-stream' };

  if (ext === '.html') headers['Cache-Control'] = 'public, max-age=300, stale-while-revalidate=60';
  else if (pathname.startsWith('/_next/static/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (pathname === '/sw.js' || pathname === '/manifest.webmanifest') headers['Cache-Control'] = 'no-cache';
  if (pathname === '/sw.js') headers['Service-Worker-Allowed'] = basePath ? `${basePath}/` : '/';

  // Mirror Cloudflare's text compression so local Lighthouse runs reflect production.
  let body = fs.readFileSync(file);
  if (req.method !== 'HEAD' && COMPRESSIBLE.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
    body = zlib.gzipSync(body, { level: 6 });
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  }
  headers['Content-Length'] = String(req.method === 'HEAD' ? fs.statSync(file).size : body.length);

  res.writeHead(status, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  // `body` is already a buffer (compressed or plain); end the response with it.
  res.end(body);
});

server.listen(port, () => {
  console.log(`Toolbox preview running at http://localhost:${port}`);
});
