/**
 * BirrStore API routes (ST-1, 22 Rojab 1448 AH). BismiLLAH.
 *
 * Storage CRUD rides the direct coslayer store (collections + docs). Auth uses
 * HMAC session cookies. Every handler returns {status, headers, body} shapes so
 * the server entry stays dumb.
 */
import { mintSession, sessionFromRequest, sessionCookieHeaders, clearSessionCookieHeaders, verifyToken, SESSION_COOKIE } from './auth.mjs';
import { COLLECTIONS } from './store.mjs';

const jsonHeaders = ['Content-Type: application/json; charset=utf-8', 'Cache-Control: no-store'];
const okJson = (body, extra = []) => ({ status: 200, headers: [...jsonHeaders, ...extra], body: JSON.stringify(body) });
const errJson = (status, code, message) => ({ status, headers: jsonHeaders, body: JSON.stringify({ ok: false, error: code, message }) });

function readBody(req, limit = 2_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('body too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonOrForm(req) {
  const raw = await readBody(req);
  const text = raw.toString('utf8');
  const ctype = String(req.headers['content-type'] ?? '');
  if (ctype.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { _raw: text }; }
}

const safeEq = (a, b) => {
  const ba = Buffer.from(String(a ?? '')); const bb = Buffer.from(String(b ?? ''));
  if (ba.length !== bb.length) return false;
  return timingSafe(ba, bb);
};
function timingSafe(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function createApi({ store, authSecret, adminEmail, adminPassword, log = () => {} }) {
  const startedAt = Date.now();

  function requireSession(req) {
    return sessionFromRequest(req, authSecret);
  }

  async function handler(req, res) {
    const url = new URL(req.url, 'http://local');
    const p = url.pathname;
    const method = req.method ?? 'GET';

    // ── health (public, honest) ─────────────────────────────────────────────
    if (p === '/api/healthz' && method === 'GET') {
      let storage = { ok: false, reason: 'coslayer env unconfigured' };
      if (store) {
        try { storage = { ok: await store.health(), bucket: store.bucket, prefix: store.prefix, metered: store.metered === true }; }
        catch (e) { storage = { ok: false, reason: String(e?.message ?? e) }; }
      }
      return okJson({
        ok: true, service: 'birrstore', uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        storage, collections: COLLECTIONS, ts: new Date().toISOString(),
      });
    }

    // ── auth ────────────────────────────────────────────────────────────────
    if (p === '/api/auth/login' && method === 'POST') {
      const body = await readJsonOrForm(req);
      const email = String(body.email ?? '').toLowerCase().trim();
      const password = String(body.password ?? '');
      const formFlow = String(req.headers['content-type'] ?? '').includes('form-urlencoded') && !body._api;
      // owner/admin account from env (never committed), plus seeded coslayer users
      let user = null;
      if (safeEq(email, adminEmail) && safeEq(password, adminPassword)) {
        user = { id: 'admin', email, name: 'Store Owner', role: 'owner' };
        log(`login: owner ${email}`);
      }
      if (!user && store) {
        try {
          const out = await store.userLogin({ email, password });
          user = { id: out.user.id, email: out.user.email, name: out.user.name, role: (out.user.roles ?? []).includes('owner') ? 'owner' : 'member' };
        } catch { /* invalid credentials fall through */ }
      }
      if (!user) {
        if (formFlow) {
          const next = String(body.next ?? '/login');
          const target = `/login?error=invalid&next=${encodeURIComponent(next.startsWith('/login') ? '/dashboard' : next)}`;
          return { status: 302, headers: ['Location: ' + target], body: '' };
        }
        return errJson(401, 'INVALID_CREDENTIALS', 'Email or password did not match.');
      }
      const token = mintSession(user, authSecret);
      if (formFlow) {
        return { status: 303, headers: [...sessionCookieHeaders(token), 'Location: /dashboard'], body: '' };
      }
      return okJson({ ok: true, user, accessToken: token }, sessionCookieHeaders(token));
    }

    if (p === '/api/auth/logout' && (method === 'POST' || method === 'GET')) {
      const formFlow = method === 'GET';
      if (formFlow) return { status: 303, headers: [...clearSessionCookieHeaders(), 'Location: /'], body: '' };
      return okJson({ ok: true }, clearSessionCookieHeaders());
    }

    if (p === '/api/auth/me' && method === 'GET') {
      const session = requireSession(req);
      if (!session) return errJson(401, 'UNAUTHENTICATED', 'Sign in first.');
      return okJson({ ok: true, user: { email: session.email, name: session.name, role: session.role } });
    }

    // ── storefront data CRUD (coslayer collections) ─────────────────────────
    const dataMatch = p.match(/^\/api\/data\/([a-z_]+)(?:\/([^/]+))?$/);
    if (dataMatch && store) {
      const [, col, id] = dataMatch;
      if (!COLLECTIONS.includes(col)) return errJson(404, 'UNKNOWN_COLLECTION', `Collection "${col}" is not part of the BirrStore schema.`);
      const session = requireSession(req);
      const isRead = method === 'GET';
      if (!isRead && !session) return errJson(401, 'UNAUTHENTICATED', 'Sign in to mutate storefront data.');
      try {
        if (isRead && id) {
          const doc = await store.get(col, decodeURIComponent(id));
          if (!doc) return errJson(404, 'NOT_FOUND', `No ${col} document "${id}".`);
          return okJson({ ok: true, document: doc });
        }
        if (isRead) {
          const limit = Math.min(Number(url.searchParams.get('limit') ?? 200) || 200, 1000);
          const filterRaw = url.searchParams.get('filter');
          let filter;
          if (filterRaw) { try { filter = JSON.parse(filterRaw); } catch { return errJson(400, 'BAD_FILTER', 'filter must be JSON'); } }
          const out = await store.query(col, { filter, limit, withCount: true });
          return okJson({ ok: true, data: out.data, total: out.total ?? (out.data?.length ?? 0) });
        }
        if (method === 'POST' && !id) {
          const body = await readJsonOrForm(req);
          delete body._raw;
          const out = await store.insert(col, body);
          return okJson({ ok: true, document: out.document ?? out });
        }
        if ((method === 'PATCH' || method === 'PUT') && id) {
          const body = await readJsonOrForm(req);
          delete body._raw;
          const out = await store.update(col, decodeURIComponent(id), body);
          return okJson({ ok: true, document: out.document ?? out });
        }
        if (method === 'DELETE' && id) {
          await store.delete(col, decodeURIComponent(id));
          return okJson({ ok: true, deleted: decodeURIComponent(id) });
        }
        return errJson(405, 'METHOD_NOT_ALLOWED', `${method} not supported here.`);
      } catch (e) {
        const status = Number(e?.status) || 500;
        log(`api ${method} ${p} failed: ${e?.message ?? e}`);
        return errJson(status, e?.code ?? 'STORAGE_ERROR', String(e?.message ?? e));
      }
    }
    if (dataMatch && !store) {
      return errJson(503, 'STORAGE_UNCONFIGURED', 'COSLayer env is not configured on this deployment.');
    }

    // ── light marketing endpoints the mirrored frontend calls ───────────────
    if (p === '/api/newsletter' && method === 'POST') {
      try {
        const body = await readJsonOrForm(req);
        const email = String(body.email ?? '').toLowerCase().trim();
        if (email && store) await store.insert('newsletter_subscribers', { email, source: String(body.source ?? 'homepage') }).catch(() => {});
      } catch { /* never block the UI on marketing telemetry */ }
      return okJson({ ok: true });
    }
    if (p.startsWith('/api/geo/detect') && method === 'GET') {
      return okJson({ ok: true, country: 'NG', currency: 'NGN' });
    }
    if (p.startsWith('/api/obs/client') && method === 'POST') {
      try { await readBody(req, 200_000); } catch { /* ignore */ }
      return { status: 204, headers: [], body: '' };
    }
    if (p === '/api/sitemaps-index' && method === 'GET') {
      return okJson({ ok: true, sitemaps: ['platform', 'stores', 'products', 'content'] });
    }

    // ── storage stats for the dashboard (auth) ──────────────────────────────
    if (p === '/api/stats' && method === 'GET') {
      const session = requireSession(req);
      if (!session) return errJson(401, 'UNAUTHENTICATED', 'Sign in first.');
      if (!store) return errJson(503, 'STORAGE_UNCONFIGURED', 'COSLayer env is not configured.');
      const out = {};
      for (const col of COLLECTIONS) {
        try {
          const c = await store.count(col);
          // coslayer 1.7.2 count() returns a plain number; tolerate {count} shapes too.
          out[col] = typeof c === 'number' ? c : Number(c?.count ?? 0);
        }
        catch { try { const q = await store.query(col, { limit: 1, withCount: true }); out[col] = q.total ?? (q.data?.length ?? 0); } catch { out[col] = null; } }
      }
      return okJson({ ok: true, counts: out, bucket: store.bucket, prefix: store.prefix });
    }

    return null; // not an API route — let the static server try
  }

  return { handler, requireSession };
}
