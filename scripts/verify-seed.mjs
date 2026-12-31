#!/usr/bin/env node
/**
 * BirrStore seed verification — INDEPENDENT of coslayer (ST-1, 22 Rojab 1448 AH).
 * BismiLLAH.
 *
 * Reads every collection table straight from object storage with hand-rolled
 * SigV4 GETs ({prefix}/tables/{col}.lbz), decodes the LBZ container, and counts
 * live (non-tombstoned) rows. This proves the bucket really holds the data.
 *
 * Env: BIRRSTORE_COSLAYER_ENDPOINT/_BUCKET/_ACCESS_KEY_ID/_SECRET_ACCESS_KEY/_PREFIX
 */
import crypto from 'node:crypto';

import { ENV_PREFIX } from '../src/store.mjs';

const EP = String(process.env[`${ENV_PREFIX}_COSLAYER_ENDPOINT`] ?? process.env.BIRRSTORE_COSLAYER_ENDPOINT ?? '').replace(/\/+$/, '');
const BUCKET = String(process.env[`${ENV_PREFIX}_COSLAYER_BUCKET`] ?? process.env.BIRRSTORE_COSLAYER_BUCKET ?? '');
const AK = String(process.env[`${ENV_PREFIX}_COSLAYER_ACCESS_KEY_ID`] ?? process.env.BIRRSTORE_COSLAYER_ACCESS_KEY_ID ?? '');
const SK = String(process.env[`${ENV_PREFIX}_COSLAYER_SECRET_ACCESS_KEY`] ?? process.env.BIRRSTORE_COSLAYER_SECRET_ACCESS_KEY ?? '');
const PREFIX = String(process.env[`${ENV_PREFIX}_COSLAYER_PREFIX`] ?? process.env.BIRRSTORE_COSLAYER_PREFIX ?? 'birrstore').toLowerCase();
const REGION = String(process.env[`${ENV_PREFIX}_COSLAYER_REGION`] ?? process.env.BIRRSTORE_COSLAYER_REGION ?? 'auto');

const COLS = ['stores', 'products', 'collections', 'orders', 'order_items', 'customers', 'coupons', 'blog_posts', 'content_pages', 'newsletter_subscribers', 'app_settings'];

if (!EP || !BUCKET || !AK || !SK) {
  console.error('verify: coslayer env unconfigured');
  process.exit(1);
}
const ENDPOINT = EP;

function hmac(key, data) { return crypto.createHmac('sha256', key).update(data).digest(); }
function sha256hex(data) { return crypto.createHash('sha256').update(data).digest('hex'); }

/** Minimal SigV4 GET for object storage (path-style). */
async function sigv4Get(key) {
  const url = new URL(`${ENDPOINT}/${key}`);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256hex('');
  const canonicalHeaders = `host:${url.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalRequest = `GET\n${url.pathname}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const scope = `${dateStamp}/${REGION}/s3/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256hex(canonicalRequest)}`;
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${SK}`, dateStamp), REGION), 's3'), 'aws4_request');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  const auth = `AWS4-HMAC-SHA256 Credential=${AK}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const res = await fetch(url, { headers: { Authorization: auth, 'x-amz-date': amzDate, 'x-amz-content-sha256': payloadHash } });
  return res;
}

// ── LBZ decode (superset decoder: identity/deflate/gzip layers) ──────────────
async function lbzDecode(buf) {
  if (buf.length < 18 || buf[0] !== 0x4c || buf[1] !== 0x42 || buf[2] !== 0x5a || buf[3] !== 0x01) throw new Error('not LBZ');
  const zlib = await import('node:zlib');
  const orig = buf.readUInt32LE(4);
  const n = buf[12];
  let out = buf.subarray(buf.length - 0);
  let off = 13;
  const segs = [];
  for (let i = 0; i < n; i++) {
    const tid = buf[off]; const plen = buf.readUInt32LE(off + 1); off += 5;
    segs.push([tid, buf.subarray(off, off + plen)]); off += plen;
  }
  out = segs[segs.length - 1][1];
  for (let i = segs.length - 1; i >= 0; i--) {
    const [tid, seg] = segs[i];
    if (tid === 0) out = seg;
    else if (tid === 1) out = zlib.inflateRawSync(out);
    else if (tid === 2) out = zlib.gunzipSync(out);
    else throw new Error(`bad tid ${tid}`);
  }
  if (out.length !== orig) throw new Error('LBZ length mismatch');
  return out;
}

let failures = 0;
const rows = {};
console.log(`verify: endpoint=${ENDPOINT} bucket=${BUCKET} prefix=${PREFIX}`);
for (const col of COLS) {
  // path-style object address: ENDPOINT/BUCKET/KEY — key carries the cfg prefix
  const key = `${BUCKET}/${PREFIX}/tables/${col}.lbz`;
  try {
    const res = await sigv4Get(key);
    if (res.status === 404) { rows[col] = 0; console.log(`${col}: MISSING TABLE (404)`); failures++; continue; }
    if (res.status !== 200) { rows[col] = -1; console.log(`${col}: HTTP ${res.status}`); failures++; continue; }
    const body = Buffer.from(await res.arrayBuffer());
    const json = JSON.parse((await lbzDecode(body)).toString('utf8'));
    const docs = Object.values(json.docs ?? {}).filter((d) => !d?._deleted);
    rows[col] = docs.length;
    console.log(`${col}: ${docs.length} rows (${body.length} bytes LBZ)`);
  } catch (e) {
    rows[col] = -1; failures++;
    console.log(`${col}: ERROR ${e?.message ?? e}`);
  }
}
console.log('SUMMARY', JSON.stringify(rows));
process.exit(failures ? 2 : 0);
