/**
 * BirrStore server entry (ST-1, 22 Rojab 1448 AH). BismiLLAH.
 *
 * ONE Node process serves EVERYTHING: the storefront frontend (public/) and the
 * API (src/api.mjs) on the same host — the frontend never ships to a separate
 * API host, and this app never deploys to Cloudflare. Data rides the direct
 * coslayer (vendor/coslayer 1.7.2) configured purely by env.
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore, coslayerStatus } from './src/store.mjs';
import { createApi } from './src/api.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT ?? process.env.BIRRSTORE_PORT ?? 8080) || 8080;
const BIND = String(process.env.BIND ?? '0.0.0.0');
const AUTH_SECRET = process.env.BIRRSTORE_AUTH_SECRET ?? process.env.BIRR_JWT_SECRET ?? '';
export const ADMIN_EMAIL = String(process.env.BIRRSTORE_ADMIN_EMAIL ?? 'owner@storelink.app').toLowerCase();
export const ADMIN_PASSWORD = process.env.BIRRSTORE_ADMIN_PASSWORD ?? '';

const log = (m) => console.log(`[birrstore ${new Date().toISOString()}] ${m}`);
const store = createStore(log);
const api = createApi({
  store,
  authSecret: AUTH_SECRET || 'birrstore-dev-secret',
  adminEmail: ADMIN_EMAIL,
  adminPassword: ADMIN_PASSWORD,
  log,
});

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.map': 'application/json',
};

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

async function serveStatic(urlPath, res) {
  let pathname = decodeURIComponent(urlPath.split('?')[0]);
  if (pathname.includes('..')) { send(res, 400, { 'Content-Type': 'text/plain' }, 'bad path'); return true; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const candidates = pathname.endsWith('.html') ? [pathname]
    : [pathname, `${pathname}.html`, path.join(pathname, 'index.html')];
  for (const rel of candidates) {
    const file = path.join(PUBLIC_DIR, rel);
    try {
      const s = await stat(file);
      if (!s.isFile()) continue;
      const data = await readFile(file);
      const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': rel.includes('/_astro/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
      send(res, 200, headers, data);
      return true;
    } catch { /* try next candidate */ }
  }
  // pretty 404
  try {
    const data = await readFile(path.join(PUBLIC_DIR, '404.html'));
    send(res, 404, { 'Content-Type': 'text/html; charset=utf-8' }, data);
    return true;
  } catch {
    send(res, 404, { 'Content-Type': 'text/plain' }, 'Not found');
    return true;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://local');
    if (url.pathname.startsWith('/api/') || url.pathname === '/healthz') {
      const handled = await api.handler(req, res);
      if (handled) { send(res, handled.status, Object.fromEntries(handled.headers.map((h) => { const i = h.indexOf(':'); return [h.slice(0, i), h.slice(i + 1).trim()]; })), handled.body); return; }
      if (url.pathname === '/healthz') { send(res, 200, { 'Content-Type': 'application/json' }, JSON.stringify({ ok: true })); return; }
    }
    if (url.pathname === '/dashboard' || url.pathname.startsWith('/dashboard/')) {
      const session = api.requireSession(req);
      if (!session) { send(res, 303, { Location: '/login?next=%2Fdashboard' }, ''); return; }
      if (url.pathname === '/dashboard' || url.pathname === '/dashboard/') {
        const data = await readFile(path.join(PUBLIC_DIR, 'dashboard', 'index.html'));
        send(res, 200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, data);
        return;
      }
      // dashboard assets: /dashboard/assets/* maps onto public/assets/*
      if (await serveStatic(url.pathname.replace(/^\/dashboard\//, '/'), res)) return;
      return;
    }
    if (await serveStatic(url.pathname, res)) return;
  } catch (e) {
    log(`request ${req.method} ${req.url} crashed: ${e?.stack ?? e}`);
    if (!res.headersSent) send(res, 500, { 'Content-Type': 'application/json' }, JSON.stringify({ ok: false, error: 'INTERNAL' }));
    else res.end();
  }
});

server.listen(PORT, BIND, () => {
  const s = coslayerStatus();
  log(`BirrStore listening on http://${BIND}:${PORT} (pid ${process.pid})`);
  log(`storage: ${s.configured ? `coslayer direct ${s.endpoint} bucket=${s.bucket} prefix=${s.prefix} metered=${s.metered}` : 'UNCONFIGURED — set BIRRSTORE_COSLAYER_* env'}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    log(`${sig} received — closing`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
