Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

# ST-1 AUDIT — BirrStore migration to Northflank + coslayer sync + light-mode colors (22 Rojab 1448 AH)

## 0. Provenance of this working copy

- The upstream source repo `https://github.com/ridwanullahh/BirrStore-Beta` currently returns
  HTTP 404 (repo deleted or made private; verified with a valid token against the GitHub API
  and via search — no BirrStore repo exists publicly). The local working copy under
  `/home/z/my-project/work/birrstore` is therefore the canonical source for this migration.
- That copy carries the previous ST-1 working state (no git history was ever committed):
  the server entry, API, store, auth, seed data and seed scripts were already rewritten for
  the direct-coslayer data plane, and `vendor/coslayer/` is byte-identical to the FIXED
  coslayer 1.7.2 vendored copy (`uptime-deploy/vendor/coslayer/` — verified with cmp:
  coslayer.mjs, seed-helper.mjs, package.json all SAME).
- `BirrMail/birrstore-deploy` already exists on GitHub (created with the exact description
  required by the brief) but is EMPTY — this audit is the first push into it.

## 1. Structure map (post-ST-1-rewrite state)

- `server.mjs` — ONE Node 20 process serves the storefront (`public/`) AND the API
  (`src/api.mjs`) on the same host/port. Frontend never ships to a separate API host;
  the app never deploys to Cloudflare (guarded by `scripts/ensure-no-cf.mjs`).
- `src/api.mjs` — routes: `/api/healthz` (honest storage health), `/api/auth/login|logout|me`
  (HMAC session cookie, form flow posts to `/api/auth/login` from `public/login/index.html`),
  `/api/data/{collection}[/{id}]` (GET/POST/PATCH/PUT/DELETE CRUD over coslayer collections),
  `/api/newsletter`, `/api/geo/detect`, `/api/obs/client`, `/api/sitemaps-index`, `/api/stats`
  (per-collection counts for the dashboard).
- `src/store.mjs` — canonical COLLECTIONS list + `createStore()`/`coslayerStatus()`; direct
  coslayer only, NO BirrCOS2 hop, NO `EXTERNAL_COS2_BASE` indirection.
- `src/auth.mjs` — stateless HMAC signed session tokens (`bs_session` cookie, 7d TTL).
- `src/seed-data.mjs` — canonical seed plan: stores (3), collections (6), products (11),
  customers (5), orders (5), order_items (7), coupons (3), blog_posts (3), content_pages (3),
  newsletter_subscribers (2), app_settings (2).
- `scripts/seed.mjs` — idempotent seeder through `vendor/coslayer/seed-helper.mjs`
  `seedBucket()`; creates the dashboard owner account from env.
- `scripts/verify-seed.mjs` — independent SigV4 GET of `{prefix}/tables/{col}.lbz` + LBZ
  decode; proves the bucket really holds live rows.
- `scripts/ensure-no-cf.mjs` — build guard: fails if any Cloudflare artifact appears.
- `public/` — mirrored Storelink marketing frontend (Astro build output), login page posting
  the form flow to `/api/auth/login`, theme engine = `data-theme` attribute on `<html>` +
  `localStorage['bs-theme']` (default light).

## 2. Defects found during audit (to fix in the deploy-repo milestone)

1. `server.mjs` calls `createApi({ ..., adminEmail, adminPassword })` but only
   `ADMIN_EMAIL` / `ADMIN_PASSWORD` are defined — ReferenceError at boot. Must wire the
   defined constants.
2. `public/dashboard/` is MISSING — the server routes `/dashboard` to
   `public/dashboard/index.html` which does not exist; the login form redirects there after
   a successful sign-in. A complete dashboard (stats + collection browser + create/edit/
   delete) must be added, styled with the already-audited light-green `assets/dashboard.css`.
3. `/dashboard/*` asset mapping in `server.mjs` is a no-op `replace(/^\/dashboard/, '/dashboard')`
   — dashboard assets would 404 because they live under `public/assets/`. Fix the mapping.
4. `src/store.mjs` and `scripts/verify-seed.mjs` hardcode the `BIRRSTORE` env-name prefix;
   the brief requires the app to run on DIGITALLYHQ_* env names. Introduce a single env-name
   prefix resolution (DIGITALLYHQ first, BIRRSTORE fallback) shared by store + seeder +
   verifier.

## 3. Hostless `birrstore` env NAMES harvested (apps_variables_list, names only)

BIRRSTORE_BIRRMAIL_URL, BIRRSTORE_COSLAYER_ACCESS_KEY_ID, BIRRSTORE_COSLAYER_AK,
BIRRSTORE_COSLAYER_BUCKET, BIRRSTORE_COSLAYER_ENDPOINT, BIRRSTORE_COSLAYER_REGION,
BIRRSTORE_COSLAYER_SECRET_ACCESS_KEY, BIRRSTORE_COSLAYER_SK, BIRRSTORE_COSLAYER_TRANSPORT,
BIRRSTORE_DEPLOY_NUDGE, BIRRSTORE_ENVS_APPLIED, BIRRSTORE_LIGHTBASE_API_KEY,
BIRRSTORE_SERIES_ENVS_11ROJAB, BIRRSTORE_UNVENDORED, COS2_BASE_URL, COSLAYER_AK, COSLAYER_SK,
EXTERNAL_COS2_BASE, EXTERNAL_LIGHTBASE_BASE, LIGHTBASE_API_KEY, LIGHTBASE_BASE_URL.

## 4. Env map decision for the new Northflank service

The vendored coslayer `loadCoslayerConfig(prefix)` contract reads
`<PREFIX>_COSLAYER_ENDPOINT / _BUCKET / _ACCESS_KEY_ID / _SECRET_ACCESS_KEY / _PREFIX /
_REGION / _AUTH_SECRET / _METERED` (metered OFF by default). The app will resolve the
env-name prefix DIGITALLYHQ first, BIRRSTORE fallback, so the new service runs on:

Carried (values live ONLY inside Northflank, never in files):
- DIGITALLYHQ_COSLAYER_ENDPOINT = https://digitallyhq.s3.hf.co
- DIGITALLYHQ_COSLAYER_BUCKET   = birrstore-beta (dedicated private bucket; if the provider
  refuses bucket creation, the existing bucket with key-prefix isolation is used instead and
  reported honestly)
- DIGITALLYHQ_COSLAYER_ACCESS_KEY_ID / _SECRET_ACCESS_KEY = digitallyhq HF storage keys
- DIGITALLYHQ_COSLAYER_PREFIX = birrstore-beta (object key prefix)
- DIGITALLYHQ_COSLAYER_REGION = auto
- BIRRSTORE_AUTH_SECRET, BIRRSTORE_ADMIN_PASSWORD (values per brief: Laailaaha-illa-ALLAH),
  BIRRSTORE_ADMIN_EMAIL, PORT = 8080, NODE_ENV = production.

Dropped (retired BirrCOS2/Lightbase plumbing or deploy bookkeeping): EXTERNAL_COS2_BASE,
COS2_BASE_URL, EXTERNAL_LIGHTBASE_BASE, LIGHTBASE_API_KEY, LIGHTBASE_BASE_URL,
BIRRSTORE_LIGHTBASE_API_KEY, COSLAYER_AK, COSLAYER_SK, BIRRSTORE_COSLAYER_AK,
BIRRSTORE_COSLAYER_SK, BIRRSTORE_COSLAYER_TRANSPORT, BIRRSTORE_DEPLOY_NUDGE,
BIRRSTORE_ENVS_APPLIED, BIRRSTORE_SERIES_ENVS_11ROJAB, BIRRSTORE_UNVENDORED,
BIRRSTORE_BIRRMAIL_URL. FLEET_BAAS_PROVIDER is NOT set (defaults to coslayer — direct).

## 5. Light-mode color audit scope (task 3)

Mechanism: `data-theme` attribute on `<html>` (inline script, localStorage `bs-theme`,
default light). Affected light-mode styles found:

- `public/_astro/index.iBE1Bh_4.css` (global marketing CSS):
  - `.btn-brand` base rule: `background:var(--ink)` (#171717) = BLACK button in light mode
    (dark override `:root[data-theme=dark] .btn-brand{background:#fafafa;color:#171717}`
    already exists). Used by the login submit button and all marketing CTAs.
  - `.btn-brand:before` hover overlay: `background:var(--ember-deep)` (#047a38 dark green).
  - `.nv-modal-btn-primary`: `background:var(--ink)` = BLACK in light mode (dark override exists).
  - `.btn-gradient`: `linear-gradient(135deg,#05b34d,#04873e 55%,#047a38)` — ends in a
    near-black green; `:after` hover `linear-gradient(135deg,#0aca60,#05b34d 55%,#035f2c)`.
    No dark-specific rules exist, so base fixes must be restated for dark.
  - `:root` tokens: `--brand-gradient:linear-gradient(135deg,#047a38 0%,#05b34d 45%,#f2b91c 100%)`
    (starts near-black green; consumed by hero CTAs, beta cards, hp-tab.is-active, login
    showcase, checkboxes — all with white text, so the light replacement must stay
    mid-light green, not pale) and `--brand-gradient-soft` starts with `#1717170d`
    (ink/black tint). The dark `:root[data-theme=dark]` block redefines only
    `--brand-gradient-soft`, so the light `--brand-gradient` replacement must be restated
    for dark.
- `public/_astro/_slug_.m0gRCkHF.css` (header/footer):
  - `.mk-footer:before`: `linear-gradient(90deg,var(--ink) 0%,var(--ember) 55%,var(--brand-3) 100%)`
    — black start; no dark rule exists, dark must be restated.
  - `.text-brand-gradient`: `linear-gradient(120deg,var(--ink) 20%,var(--ember) 75%,var(--brand-3) 100%)`
    — black start; the dark override already exists later in the file.
- `public/assets/dashboard.css` — already audited by the previous ST-1 pass: LIGHT MODE FIRST
  with light greens (--lg-100..400 tokens, `.btn-light-green`, `.btn-solid-green`); dark keeps
  deep-green accents. No further change needed.
- Files checked and CLEAN (no black buttons, no green/black gradients of their own; only
  token consumers): `login.D_qu1fJO.css`, `_slug_.nCO4IIgl.css`, `index.Cf35gF6T.css`,
  all `public/**/*.html` inline styles (only `var(--brand-gradient)` consumers).

Fix strategy: light-green tokens (`--lg-*`, matching the dashboard palette) + light-mode base
rules with dark restatements appended at end-of-file (cascade-safe, dark pixel-identical).

## 6. Collections to seed (task 4) — 11 canonical collections

stores, collections, products, customers, orders, order_items, coupons, blog_posts,
content_pages, newsletter_subscribers, app_settings (59 seed documents total), plus the
dashboard owner account (env-provided credentials).

Bismillah — this audit doc starts and ends with the protocol paragraph, Hijri dated 22 Rojab 1448 AH.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
