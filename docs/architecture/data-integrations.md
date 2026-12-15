# Data and Research Integration Architecture — Phase 4 design

**Status:** engineering design by the agent (per AGENTS.md scope). No integration is
implemented here; this documents the incremental path, the provenance requirements,
and what was directly verified. All data-layer decisions preserve the existing
ingestion safety controls (allowlists, SSRF protections, timeouts, bounded retries,
schema-drift quarantine, dry-run).

## Design invariants (every integration)

1. **Adapter at the boundary, provenance in the record.** Each provider gets one
   adapter under `tools/ingestion/src/` following the Crossref pattern: allowlisted
   fields only, size caps, timeouts, bounded retries, dry-run mode, idempotent
   re-runs. Fetched values become review candidates or curated records with full
   provenance — never automatic scientific claims.
2. **Units and frames are part of the record.** The parsec/light-year defect
   (audit P0-1) came from importing a number without its unit. Every numeric
   import must carry the source unit verbatim (`distancePc` precedent) plus the
   conversion used, stated in the provenance method.
3. **No large catalogs in Git.** Datasets stay link-only (`data-*` curated records
   with source URL, rights mode, and verification date). Reproducible notebooks
   fetch at run time from the provider's API with the query recorded.
4. **Dry-run first, always.** Every adapter ships with a fixture-based dry-run
   (`npm run ingest:dry-run` pattern) before any live mode, and live modes are
   owner-gated.

## Providers — verified status and interface notes

### JPL Horizons (solar-system ephemerides) — partially verified 2026-11-19

**Verified directly** (query executed this date, response captured):
- Endpoint `https://ssd.jpl.nasa.gov/api/horizons.api` (GET, `format=json`).
- Observer ephemeris for Mars (`COMMAND='499'`, `CENTER='500@399'` geocentric,
  `QUANTITIES='1,20'`, 1-day steps) returned: target line with **body model source
  (`{source: mar099}`)**, center-site, UT timescale, `$$SOE…$$EOE` delimited rows.
- The same server **rate-limited subsequent queries within minutes** (repeated
  vector queries got connection resets). Lesson: batch sparsely, cache responses
  under `registries/` as pinned artifacts, and never at build time.

**Provenance requirements for any Horizons-driven display** (per the task's mandate;
also good engineering): every ephemeris-bearing artifact must preserve
`COMMAND` (target id), `CENTER` (frame origin, e.g. `@sun`), `EPHEM_TYPE`
(vectors/observer), `REF_PLANE`/`REF_SYSTEM` (ICRF unless stated otherwise),
output units (AU/d or km/s as reported), the `START_TIME`/`STOP_TIME`/step,
the **timescale (UT/TDB as returned)**, the **body-model source line (e.g.
`mar099`)**, the query URL, and the retrieval date. Positions are computed by
Horizons, not by us; we must never re-derive or "correct" them.

**Open item for the owner:** JPL's citation/acknowledgment wording for published
Horizons-derived material — the manual pages (`ssd.jpl.nasa.gov/horizons/manual.html`)
were unreachable (rate-limited during research). Standard practice cites the Horizons
system (JPL/Caltech) with the body-model designator; the exact required wording
must be confirmed before any ephemeris data ships publicly.

**Integration status:** the adapter exists — `tools/ingestion/src/horizons.ts`
(dry-run fixtures in `fixtures.ts`, 6 tests, wired into `npm run ingest:dry-run`).
It enforces the provenance contract above (COMMAND/CENTER/frame/units/timescale/
step/body-model source/query URL/retrieval date parsed and preserved verbatim)
and quarantines malformed responses fail-closed. Live mode requires an
`horizons.ephemeris` entry in `registries/sources/allowlist.yaml` with
`refresh.enabled` — deliberately not configured until the owner confirms the
JPL citation wording. Remaining after that: pinned JSON artifacts + the
schematic display (positions for display, honest "as computed by JPL Horizons,
mar099, <retrieval date>" caption). No interpolation of our own beyond
Horizons' own step output.

### NASA Exoplanet Archive — verified (in production use)

Already integrated for the `/explore/` table via TAP
(`exoplanetarchive.ipac.caltech.edu/TAP/sync`, `ps` table). Post-parc-fix rules:
`sy_dist` is parsecs — store verbatim in `distancePc`, convert with the recorded
factor into `distanceLy` (regression-tested). Cloudflare-gates bursts: one query
per call, backoff on HTML responses.

### NASA Image and Video Library — verified (in production use)

`images-api.nasa.gov/search` + `images-assets.nasa.gov` asset pattern power the
media registry (Phase 1). Credit lines come from the API record; rights basis is
NASA's media usage guidelines per asset.

### NASA SVS, NASA 3D Resources — verified (in production use)

SVS content is public-domain unless noted per asset; 3D Resources README states
assets are "free and without copyright". Both already supply the registry's Earth
texture. Music in some SVS videos is *not* PD — future video records must check
per-asset notes.

### NASA MAST / PDS / ESA Gaia / GWOSC / SciX — designed, not yet integrated

| Provider | Interface | Verified? | Notes |
|---|---|---|---|
| MAST | `mast.stsci.edu/portal/Mashup/Mashup/asincl…` (CAOM) +vo`; portal API documented | docs only (not fetched) | mission data by DOI; large catalogs stay remote |
| PDS | `pds.nasa.gov` PDSSS/PDS4 APIs; node-specific | docs only | planetary datasets; link-only records with node + version |
| Gaia (ESA) | `gea.esac.esa.int` DRS + `gaiadiscovery` release pages | docs only | dumps stay external; link-only |
| GWOSC | `gwosc.org` bulk strain + event catalogs (JSON) | URL liveness only | strain data is big; catalog metadata only |
| SciX | `scix` API at `sci-x…` | docs only | bibliographic, same Crossref-style constraints |

All five: begin with **curated link records** (title, provider, access mode, rights
basis, verified URL) in `content/curated/research.json` datasets/tools sections —
zero content import until an adapter with the invariants above exists and the
owner approves the source.

## Reproducible notebooks (architecture)

`notebooks/` (new, gitignored outputs) with a runner that:
1. reads a *pinned query spec* (provider, endpoint, parameters, date) from the
   notebook front-matter;
2. fetches through the same allowlisted fetcher as ingestion (SSRF-safe, capped);
3. writes `download/<notebook>/data.json` with the response + provenance header;
4. never commits data to Git — only the query spec and the notebook code.

This gives reproducibility without catalog-in-Git.

## Suggested order (next smallest steps)

1. Curated link records for MAST/PDS/Gaia/GWOSC/SciX (pure curation, no adapter).
2. Horizons adapter behind dry-run with fixtures (no network in CI).
3. Owner confirms Horizons citation wording → ephemeris-driven schematic display.
4. Per-provider ADRs when any adapter goes live.
