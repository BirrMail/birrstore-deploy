#!/usr/bin/env node
/**
 * BirrStore seeder (ST-1, 22 Rojab 1448 AH). BismiLLAH.
 *
 * Seeds the COMPLETE canonical collections into the dedicated bucket/prefix via
 * the vendored coslayer seedBucket helper (idempotent, dedupe-intelligent), and
 * creates the dashboard owner account from env (BIRRSTORE_ADMIN_EMAIL /
 * BIRRSTORE_ADMIN_PASSWORD — values live only in the platform, never in files).
 *
 * Usage: node scripts/seed.mjs [--flush]
 */
process.env.COSLAYER_METERED = process.env.COSLAYER_METERED ?? '1'; // batch the seed wave for rate-limited providers
import { createStore, COLLECTIONS } from '../src/store.mjs';
import { seedPlan } from '../src/seed-data.mjs';
import { seedBucket } from '../vendor/coslayer/seed-helper.mjs';

const log = (m) => console.log(`[seed ${new Date().toISOString()}] ${m}`);

const store = createStore(log);
if (!store) {
  console.error('seed: coslayer env unconfigured — set BIRRSTORE_COSLAYER_ENDPOINT/_BUCKET/_ACCESS_KEY_ID/_SECRET_ACCESS_KEY/_PREFIX');
  process.exit(1);
}

const adminEmail = String(process.env.BIRRSTORE_ADMIN_EMAIL ?? 'owner@storelink.app').toLowerCase();
const adminPassword = process.env.BIRRSTORE_ADMIN_PASSWORD ?? '';
if (!adminPassword) log('seed: BIRRSTORE_ADMIN_PASSWORD unset — skipping owner account creation');

const report = await seedBucket(store, {
  collections: seedPlan.collections,
  users: adminPassword ? [{ email: adminEmail, password: adminPassword, name: 'Store Owner' }] : [],
}, { log: (m) => log(m), batchSize: 500 });

await store.flushAll?.();

log('=== SEED REPORT ===');
for (const [name, r] of Object.entries(report)) log(`${name}: ${JSON.stringify(r)}`);
log(`collections seeded: ${seedPlan.collections.filter((c) => report[c.name]).length}/${COLLECTIONS.length}`);

// verify by fresh reads
log('=== VERIFY (fresh reads) ===');
let bad = 0;
for (const c of seedPlan.collections) {
  try {
    const q = await store.query(c.name, { limit: 1, withCount: true });
    const total = q.total ?? q.data?.length ?? 0;
    log(`${c.name}: ${total} rows`);
    if (total < c.docs.length) { bad++; log(`  WARNING: expected >= ${c.docs.length}`); }
  } catch (e) { bad++; log(`${c.name}: read FAILED ${e?.message ?? e}`); }
}
process.exit(bad ? 2 : 0);
