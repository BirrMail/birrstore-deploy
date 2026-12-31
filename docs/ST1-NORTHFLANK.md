Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

# ST-1b NORTHFLANK DEPLOY REPORT (22 Rojab 1448 AH)

## Service created — LIVE

- Project: alpharidwanullah (cluster nf-europe-west). New service id: birrstore-beta-r1,
  name "BirrStore Beta r1", serviceType: deployment (prebuilt external image), 1 instance on
  billing plan nf-compute-20 (0.2 vCPU / 512 MB box as required), ephemeral storage 1024 MB,
  architecture x86.
- Image: ghcr.io/birrmail/birrstore-deploy:latest — PUBLIC GHCR image built by the repo's
  .github/workflows/docker-publish.yml from BirrMail/birrstore-deploy (push of 117d1da7).
  No registry credentials needed on Northflank (image is public; no secrets in git).
- Port: "bs" internal 8080 HTTP, public. Public URL:
  https://bs--birrstore-beta-r1--skbggd426pg6.code.run
- ALL runtime env values live INSIDE Northflank (runtimeEnvironment), never in git:
  DIGITALLYHQ_COSLAYER_ENDPOINT / _BUCKET (birrstore-beta) / _ACCESS_KEY_ID /
  _SECRET_ACCESS_KEY / _PREFIX (birrstore-beta) / _REGION (auto), BIRRSTORE_AUTH_SECRET,
  BIRRSTORE_ADMIN_EMAIL (owner@storelink.app), BIRRSTORE_ADMIN_PASSWORD, PORT=8080,
  NODE_ENV=production. Values per the brief (password-related values = the brief's fixed
  value). The env NAMES mirror the hostless birrstore set minus the retired
  BirrCOS2/Lightbase plumbing (see docs/ST1-AUDIT.md section 4).

## BirrCOS2 deletion check (honest result)

- GET /v1/projects/alpharidwanullah/services lists EXACTLY TWO services after creation:
  birrstack-server-beta-r1 ("BirrStack Server Beta r1") and birrstore-beta-r1 (the new
  BirrStore). NO service whose name contains birrcos2 exists on this Northflank token
  (alpharidwanullah team) — BirrCOS2 was already absent BEFORE creation (verified prior to
  the create call; only BirrStack Server Beta r1 was listed). Nothing to delete here; the
  brief's DELETE-BirrCOS2 step is therefore satisfied by prior state, reported honestly.
  The LinkMe-account token quoted in the progress note is only available as a truncated
  fragment in the record, so the LinkMe account could not be re-scanned; the app itself
  never referenced BirrCOS2 (direct coslayer only — src/store.mjs).

## API migration note (this repo's API surface on the new Northflank version)

- The current Northflank v1 API creates services at POST
  /v1/projects/{projectId}/services/{combined|deployment|build} (NOT POST .../services,
  which is GET-only) and takes runtime env as the top-level "runtimeEnvironment" object;
  plan values carry inside "billing": { "deploymentPlan": "nf-compute-20" }. Recorded here
  so future runs do not re-derive it.
- Redeploy-on-new-image: POST /v1/projects/{projectId}/services/{serviceId}/deployment with
  { "external": { "imagePath": "ghcr.io/birrmail/birrstore-deploy:latest" } } pulls the
  freshly published image.

## Fix made during deployment verification

- src/api.mjs /api/stats: coslayer 1.7.2 count() returns a PLAIN NUMBER, so
  `(await store.count(col)).count` was undefined for every collection and the dashboard
  stats endpoint serialized counts as {}. Fixed to normalize number/{count} shapes
  (commit 117d1da7, image rebuilt, service redeployed).

## Deployment verification (through the new URL)

- /api/healthz: ok=true, storage.ok=true, bucket=birrstore-beta, prefix=birrstore-beta,
  metered=false, all 11 collections registered.
- /api/auth/login (owner account) HTTP 200, role owner; /api/stats now reports the FULL
  seed counts: stores 3, products 11, collections 6, orders 5, order_items 7, customers 5,
  coupons 3, blog_posts 3, content_pages 3, newsletter_subscribers 2, app_settings 2.
- Storage round-trip through the deployment (create/read/patch/delete via
  /api/data/products with the session cookie): created myc4802sa6b29088a06b, read back,
  patched (price 222.5, status live, stock 42), deleted, read-after-delete = 404,
  fresh products total back to 11 — bucket persistence proven through the live service.

Bismillah — this Northflank deploy report starts and ends with the protocol paragraph,
Hijri dated 22 Rojab 1448 AH.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
