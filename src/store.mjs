/**
 * BirrStore data plane — direct COSLayer wiring (ST-1, 22 Rojab 1448 AH).
 *
 * BismiLLAH Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu,
 * wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH.
 * HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem.
 * SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduLILLAH, Laa ilaaha illa-ALLAH,
 * wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
 *
 * The store talks DIRECTLY to the S3-compatible object storage (digitallyhq HF endpoint)
 * through the vendored coslayer 1.7.2 — there is NO BirrCOS2 hop and NO EXTERNAL_COS2_BASE
 * indirection in this deployment (the BirrCOS2 service is retired on Northflank).
 * Config comes ONLY from env (never committed): the loadCoslayerConfig contract with the
 * BIRRSTORE prefix — BIRRSTORE_COSLAYER_ENDPOINT / _BUCKET / _ACCESS_KEY_ID /
 * _SECRET_ACCESS_KEY / _PREFIX (+ _REGION, _METERED which defaults OFF).
 */
import { createCoslayer, loadCoslayerConfig, resolveProvider } from '../vendor/coslayer/coslayer.mjs';

export const PREFIX = 'BIRRSTORE';

/**
 * ENV-NAME prefix for the coslayer config (ST-1, 22 Rojab 1448 AH): the deployment
 * runs on DIGITALLYHQ_* env names (digitallyhq HF object storage) when present, with
 * BIRRSTORE_* kept as a compatibility fallback so tooling and older platforms keep
 * working. The OBJECT KEY prefix inside the bucket is a separate value env
 * (<env>_COSLAYER_PREFIX, e.g. birrstore-beta) — never confused with this one.
 */
export const ENV_PREFIX = String(
  process.env.BIRRSTORE_ENV_PREFIX ??
  (process.env.DIGITALLYHQ_COSLAYER_ENDPOINT || process.env.DIGITALLYHQ_COSLAYER_BUCKET ? 'DIGITALLYHQ' : 'BIRRSTORE')
);

/** Canonical collection names (seeded complete by scripts/seed.mjs). */
export const COLLECTIONS = [
  'stores',
  'products',
  'collections',
  'orders',
  'order_items',
  'customers',
  'coupons',
  'blog_posts',
  'content_pages',
  'newsletter_subscribers',
  'app_settings',
];

export function coslayerStatus() {
  const cfg = loadCoslayerConfig(ENV_PREFIX);
  return {
    provider: resolveProvider(ENV_PREFIX),
    envPrefix: ENV_PREFIX,
    configured: Boolean(cfg),
    endpoint: cfg?.endpoint ?? null,
    bucket: cfg?.bucket ?? null,
    prefix: cfg?.prefix ?? null,
    metered: cfg?.metered === true,
  };
}

/** Build the direct-coslayer store; null when env is unconfigured (honest health). */
export function createStore(log = (m) => console.log(`[birrstore] ${m}`)) {
  const status = coslayerStatus();
  if (!status.configured) {
    log(`COSLayer env unconfigured (${ENV_PREFIX}_COSLAYER_* missing) — data plane DISABLED, health will report degraded.`);
    return null;
  }
  const store = createCoslayer({
    prefix: ENV_PREFIX,
    collections: COLLECTIONS,
    schemas: {},
    log,
  });
  if (!store) {
    log(`createCoslayer returned null — check ${ENV_PREFIX}_COSLAYER_* values.`);
    return null;
  }
  log(`data plane: COSLayer direct endpoint=${status.endpoint} bucket=${status.bucket} prefix=${status.prefix} metered=${status.metered}`);
  return store;
}
