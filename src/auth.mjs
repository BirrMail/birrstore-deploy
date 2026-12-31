/**
 * BirrStore auth — stateless HMAC session cookies + seeded admin login.
 * BismiLLAH (22 Rojab 1448 AH).
 *
 * Secrets come ONLY from env (BIRRSTORE_AUTH_SECRET, BIRRSTORE_ADMIN_EMAIL,
 * BIRRSTORE_ADMIN_PASSWORD) — nothing is hardcoded here. The seeded dashboard
 * owner account lives in the coslayer users table (created by scripts/seed.mjs
 * from the same env), and the admin login verifies against it.
 */
import crypto from 'node:crypto';

const enc = (s) => Buffer.from(String(s), 'utf8');
function b64url(buf) { return Buffer.from(buf).toString('base64url'); }

/** Sign a payload into a compact token: b64url(json).b64url(hmac). */
export function signToken(payload, secret, ttlSec) {
  const body = { ...payload, exp: Date.now() + ttlSec * 1000 };
  const data = b64url(enc(JSON.stringify(body)));
  const sig = b64url(crypto.createHmac('sha256', enc(secret)).update(enc(data)).digest());
  return `${data}.${sig}`;
}

/** Verify a signed token; null when invalid or expired. */
export function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const want = b64url(crypto.createHmac('sha256', enc(secret)).update(enc(data)).digest());
  const a = Buffer.from(sig), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch { return null; }
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const SESSION_COOKIE = 'bs_session';
const SESSION_TTL = 7 * 24 * 3600;

export function mintSession(user, secret) {
  return signToken({ sub: user.id ?? user.email, email: user.email, name: user.name ?? '', role: user.role ?? 'owner' }, secret, SESSION_TTL);
}

export function sessionFromRequest(req, secret) {
  const cookies = parseCookies(req.headers.cookie);
  return verifyToken(cookies[SESSION_COOKIE], secret);
}

export function sessionCookieHeaders(token) {
  const secure = process.env.BIRRSTORE_INSECURE_COOKIES ? '' : '; Secure';
  return [
    `Set-Cookie: ${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL}${secure}`,
  ];
}

export function clearSessionCookieHeaders() {
  const secure = process.env.BIRRSTORE_INSECURE_COOKIES ? '' : '; Secure';
  return [`Set-Cookie: ${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`];
}
