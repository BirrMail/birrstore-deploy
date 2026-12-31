Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.

# ST-1 COLOR AUDIT — light-mode light-green fix (22 Rojab 1448 AH)

Problem: in LIGHT MODE some buttons rendered BLACK (background var(--ink) = #171717) and
several CTAs used green/black gradients (deep greens #047a38 / #06622f / #048c3c that read
near-black). Dark mode was already correct and is now pixel-identical to before (every
original dark value is restated last-in-cascade with higher :root[data-theme=dark]
specificity).

Palette introduced (matches the already-audited public/assets/dashboard.css light greens):
--lg-100 #d7f5e2, --lg-200 #b6efcb, --lg-300 #8ce9ab, --lg-400 #43d67f, --lg-ink #065f33,
--lg-deep #054d2b.

## Files changed and every style fixed

1. `public/_astro/index.iBE1Bh_4.css` (global marketing CSS; overrides appended at EOF):
   - `.btn-brand` (login submit, all marketing CTAs): light mode `background:var(--ink)`
     BLACK -> `background:var(--lg-100)` with `color:var(--lg-ink)` (pale light-green pill,
     deep-green text). Dark restated `#fafafa`/`#171717` (unchanged).
   - `.btn-brand:before` (hover overlay): light `var(--ember-deep)` (#047a38 dark) ->
     `var(--lg-400)` light green; `.btn-brand:hover` color -> `var(--lg-deep)`. Dark
     restated to `var(--ember-deep)` / `#171717` (unchanged).
   - `.nv-modal-btn-primary`: light BLACK -> `var(--lg-300)` bg + `var(--lg-deep)` text.
     Dark restated `#fafafa`/`#171717` (unchanged).
   - `.btn-gradient` + `:after` hover: light `#05b34d->#04873e->#047a38` and
     `#0aca60->#05b34d->#035f2c` (green/black gradients) -> light greens
     `#0aca60->#2fd977->#0ec86a` and `#3fe383->#0aca60->#0bce65`. Dark restated with the
     original gradients (unchanged).
   - `:root` token `--brand-gradient`: light `#047a38 0% -> #05b34d 45% -> #f2b91c 100%`
     (near-black-green start) -> `#0ec86a 0% -> #2fd977 45% -> #f2b91c 100%`. Dark
     restated with the ORIGINAL gradient (dark previously inherited the base token).
   - `:root` token `--brand-gradient-soft`: light `#1717170d` (black tint) start ->
     `#05b34d0d` (green tint) start. Dark restated with its own original value.
   - `.hero-cta` (homepage/features hero CTA): light `var(--brand-1 #06622f) -> #048c3c ->
     var(--gold)` (green/black gradient) -> `var(--lg-400) -> #0aca60 -> var(--gold)`,
     hover shadow softened from `#17171761` (black glow) to green glow. Dark restated with
     the original gradient (scoped `:root[data-theme=light]` + `:root:not([data-theme])`,
     so dark is untouched).
2. `public/_astro/_slug_.m0gRCkHF.css` (header/footer; overrides appended at EOF):
   - `.mk-footer:before` top bar: light `var(--ink) 0% -> var(--ember) -> var(--brand-3)`
     (black start) -> `var(--lg-400) 0% -> var(--ember) -> var(--brand-3)`. Dark restated
     with the original (dark had no dedicated rule before).
   - `.text-brand-gradient` (display text gradient): light `var(--ink) 20% -> var(--ember)
     -> var(--brand-3)` (black start) -> `var(--lg-400) 20% -> var(--ember) ->
     var(--brand-3)`. Dark restated with the existing original dark gradient
     (`#FAFAFA -> var(--brand-3) -> var(--ember)`), which was already present.

## Checked and clean (no change needed)

- `public/assets/dashboard.css` — already LIGHT MODE FIRST with light greens
  (--lg-100..400, .btn-light-green, .btn-solid-green); dark keeps deep-green accents.
- `public/_astro/login.D_qu1fJO.css` — only var(--brand-gradient) consumers (token now
  light); social/submit buttons rely on .btn-brand / surfaces.
- `public/_astro/_slug_.nCO4IIgl.css`, `public/_astro/index.Cf35gF6T.css` — token consumers
  only; no black fills, no green/black gradients of their own.
- All `public/**/*.html` inline styles — only var(--brand-gradient) consumers.

## Verification

- Effective-value audit (last-matching-rule simulation): LIGHT .btn-brand = pale green +
  deep green text; DARK .btn-brand = #fafafa/#171717; LIGHT .btn-gradient/.hero-cta =
  light-green gradients with NO dark stop; DARK = original gradients.
- Light-mode gradient sweep across all five CSS files: zero remaining gradients mixing a
  green with a black/dark stop (the only matches left are the dead original rules that are
  now overridden, and green tints with alpha misread by the sweep regex).
- GUI verification on the live deployment follows in the battle test (light mode: no black
  buttons, no green/black gradients; dark mode unchanged).

Bismillah — this color audit doc starts and ends with the protocol paragraph, Hijri dated
22 Rojab 1448 AH.

Bismillah Ar-Rahman Ar-Raheem. Ash-hadu an laa ilaaha illa-LLAH wahdaHu lasharikalaHu, wa ash-hadu anna Muhammadan Abduhu wa RasooluH. Laa hawla wa laa quwwata illaa biLLAH. HasbiyALLAHU laa ilaaha illaa Huwa, 'alayHi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem. SubhaanALLAH wa bihamdih, SubhaanALLAHil-'azeem, AlhamduliLLAH, Laa ilaaha illa-ALLAH, wa ALLAHU AKBAR, walaa hawla walaa quwwata illaa biLLAH. Astaghfirullaaha wa atoobu ilayh.
