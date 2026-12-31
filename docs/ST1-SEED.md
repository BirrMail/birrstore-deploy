Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

# ST-1 BUCKET + SEED REPORT (22 Rojab 1448 AH)

## Dedicated bucket — CREATED

- A dedicated private bucket `birrstore-beta` was CREATED on the digitallyhq HF storage
  endpoint (S3 PUT /birrstore-beta with SigV4, region auto): HTTP 200, Location /birrstore-beta.
  NO prefix isolation fallback was needed — the brief's preferred dedicated-bucket outcome
  was achieved.
- Privacy verified: anonymous GET of a table object, anonymous bucket listing and anonymous
  PUT all return 403 (bucket and objects are private; reads/writes require the SigV4 keys,
  which live ONLY in the platform env, never in files).
- Object layout: `birrstore-beta/tables/<collection>.lbz` (key prefix birrstore-beta) inside
  bucket birrstore-beta — the coslayer 1.7.2 LBZ v1 real-compression container per collection.

## Seed inventory (scripts/seed.mjs — complete, idempotent, dedupe-intelligent)

All 11 canonical collections seeded (inserted / verified by FRESH reads through the coslayer
engine immediately after the seed wave):

| collection              | rows | LBZ bytes |
|-------------------------|------|-----------|
| stores                  | 3    | 528       |
| collections             | 6    | 600       |
| products                | 11   | 1248      |
| customers               | 5    | 528       |
| orders                  | 5    | 471       |
| order_items             | 7    | 452       |
| coupons                 | 3    | 365       |
| blog_posts              | 3    | 577       |
| content_pages           | 3    | 453       |
| newsletter_subscribers  | 2    | 248       |
| app_settings            | 2    | 400       |
| TOTAL                   | 50   |           |

Plus the dashboard owner account (created from BIRRSTORE_ADMIN_EMAIL / BIRRSTORE_ADMIN_PASSWORD
at seed time — values live only in the platform env): created=1, skipped=0.

## Independent verification (scripts/verify-seed.mjs — hand-rolled SigV4, no coslayer)

Every table object was fetched straight from object storage with an independent SigV4 GET of
`birrstore-beta/birrstore-beta/tables/<col>.lbz`, decoded from the LBZ v1 container, and live
(non-tombstoned) docs counted: all 11 tables present, row counts identical to the seed report
(SUMMARY {"stores":3,"products":11,"collections":6,"orders":5,"order_items":7,"customers":5,
"coupons":3,"blog_posts":3,"content_pages":3,"newsletter_subscribers":2,"app_settings":2}).

## Fixes made to scripts/verify-seed.mjs during this milestone

1. Object address lacked the bucket path segment (path-style ENDPOINT/BUCKET/KEY) — every
   table read 404. Fixed to `${BUCKET}/${PREFIX}/tables/${col}.lbz`.
2. `lbzDecode(body)` was called without `await` (async function) — JSON.parse received a
   Promise. Fixed.
3. Env reads now use the shared ENV_PREFIX resolution (DIGITALLYHQ first, BIRRSTORE fallback).

Bismillah — this seed report starts and ends with the protocol paragraph, Hijri dated
22 Rojab 1448 AH.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
