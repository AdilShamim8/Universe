# Universe Platform Audit — 2026-11-19

**Auditor:** engineering agent (per AGENTS.md role boundaries — findings and engineering fixes only; scientific questions flagged for human review, never rewritten by the agent).
**Baseline commit:** `5d98928` (main, 67 commits). **Verification baseline:** `npm ci` clean; lint pass; typecheck pass; validate pass; unit 145/145 pass; build clean (38 pages); e2e 26/26 pass (after reinstalling the recycled-sandbox Chromium binary; the first e2e run failed for that environmental reason only).

## Method

Read AGENTS.md, GOVERNANCE.md, CONTENT_LICENSE.md, THIRD_PARTY_NOTICES.md, docs/content-workflow.md, docs/editorial/review-process.md, docs/editorial/rights.md. Traced the scientific data path end-to-end: source API → builder/import → `content/curated/*.json` → `apps/web/src/lib/curated.ts` → pages. Checked units, conversions, timestamps, classifications, source locators, rights, media credits, accessibility, performance, and internal/external links on the built output.

## Findings

### P0-1 — Exoplanet distances: parsecs stored under a light-years label **(fixed, verified)**

- **Evidence:** NASA Exoplanet Archive TAP `sy_dist` returns parsecs. The 2026-11-19 import stored the raw values into `distanceLy` verbatim: 51 Pegasi b showed **15.5** "light-years" (true ≈ 50.4); K2-18 b **38** (true ≈ 124); Kepler-452b **551.7** (true ≈ 1799.5); Proxima b **1.3** (true 4.24 — the nearest star system). 7 of 8 curated exoplanets were wrong on `/explore/`. TRAPPIST-1 e was correct only because its null `sy_dist` left the pre-existing value untouched.
- **Fix (at the producing boundary):** converted all values with 1 pc = 3.26156 ly, added `distancePc` carrying the raw archive value, and stated the conversion in the provenance method. Cross-checked results against published distances (Proxima 4.2 ly, K2-18 b ~124 ly, 51 Peg b ~50 ly).
- **Regression test:** `packages/contracts/test/curated.test.ts` — asserts stored ly = pc × 3.26156 within 0.2, a ≥4 ly floor (nothing curated is nearer than the nearest star), and spot values for the corrected records. 27/27 pass.
- **Sibling check (per AGENTS.md §3):** swept all other curated numeric imports for the same failure mode. Planet facts come from NSSDC direct parsing (no unit conversion — safe). Missions/scale/timeline use qualitative or explicitly unit-labeled values (no mixed units found). `sy_dist` was the only TAP numeric imported.

### P1-1 — Hero claim "2 trillion galaxies" unsourced **(fixed, verified)**

- **Evidence:** homepage hero tagline stated the count as flat fact. NASA's current galaxies pages say only "billions of galaxies"; the 2T figure is from Conselice et al. 2016, revised downward by New Horizons-era measurements — a contested, dated estimate, not settled fact.
- **Fix:** tagline is site copy (engineering, not scientific prose) → replaced with NASA's own published phrasing "billions of galaxies". The "13.8 billion years" half stays: sourced to Planck 2018 (`ageGyr: 13.797` in timeline.json). Verified against science.nasa.gov pages on 2026-11-19.

### P1-2 — Hero image committed without a recorded rights decision **(open → Phase 1)**

- **Evidence:** `apps/web/public/img/pillars-hubble-1600.jpg` (716 KB) + LQIP is committed with a visible credit line (NASA, ESA, Hubble Heritage Team STScI/AURA — matches the NASA images-API record), and NASA's media usage guidance confirms educational reuse with source acknowledgment is permitted (imagery generally not copyright-protected; restrictions: NASA insignia/logos, marked third-party content, endorsement implications — none apply here).
- **Gap:** the repository's own rights policy requires per-record rights decisions; this asset has no rights metadata record anywhere. Same failure mode the Phase 1 media contract must eliminate: **unknown/implicit rights must fail closed into structured records, not live implicitly in the page.**
- **Plan:** encode it as the first media-registry record with provider, credit, rights basis, retrieval date, and asset type (Phase 1).

### Checks that came back clean

- **Units elsewhere:** NSSDC planet table values match the fact sheet verbatim (no conversion step = no conversion risk). Scale ladder sizes carry units inline; Betelgeuse/heliosphere/galaxy entries use explanatory notes, not fake numbers.
- **Timestamps:** timeline engine uses the decimal-safe temporal model; event times carry precision and uncertainty; "unknown" never silently becomes an epoch.
- **Accessibility:** 0 images missing alt; heading order correct on all 38 pages; skip link, focus-visible rings, reduced-motion honored; mobile overflow 0 px at 375/360 px on 10 key pages (20 checks).
- **Performance:** dist 3.6 MB total; largest asset the 716 KB hero (preloaded, fetchpriority=high, LQIP below 760 px); CSS 44 KB; JS 456 KB (Pagefind UI); no page HTML over 100 KB.
- **Links:** 0 broken internal links (filesystem-verified across all 38 pages); external curated URLs re-verified 297/301 reachable with 4 transient network errors (gwosc, losc, skyandtelescope CDN bot-block, readthedocs rate-limit — all confirmed alive by separate checks; documented in the verifier output).
- **Scientific review posture:** no `status: approved` anywhere; footer discloses curation status; reviewer roster empty; curated layer carries provenance envelopes. Consistent with the fail-closed policy.

### Issues list (severity, evidence, files, fix, acceptance criteria)

| ID | Sev | Finding | Files | Fix | Acceptance |
|---|---|---|---|---|---|
| P0-1 | P0 | parsecs as light-years on /explore/ | content/curated/explore.json, apps/web/src/lib/curated.ts | **done** pc→ly + distancePc + provenance note | regression test green; live page shows 50.4/4.2/124 |
| P1-1 | P1 | unsourced galaxy count in hero | apps/web/src/pages/index.astro | **done** NASA phrasing | hero reads "billions of galaxies" |
| P1-2 | P1 | hero image lacks rights record | apps/web/public/img/*, no registry entry | Phase 1: media registry record with rights basis | record exists; rights mode explicit; build fails closed without it |
| P2-1 | P2 | media governance generalizable: any future asset has nowhere structured to live | (missing infra) | Phase 1 contract+registry+component | media records validated in CI; unknown rights ⇒ link-only |
| P3-1 | P3 | e2e depends on Chromium binary that the sandbox recycles | environment, not repo | documented; CI unaffected (installs its own) | n/a |

## What the audit did NOT change

No scientific prose was rewritten by the agent (none exists in the curated layer; hero tagline was site copy). No review states were invented. No new scientific claims introduced. The two P0/P1 fixes above are engineering defects: a unit conversion at the producing boundary and a sourced-copy correction — both with tests/verification.
