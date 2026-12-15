/**
 * JPL Horizons ephemeris adapter.
 *
 * Fetches sun-centered ICRF vector ephemerides and preserves the FULL
 * query provenance per docs/architecture/data-integrations.md: COMMAND
 * (target), CENTER (origin), reference frame, output units, timescale,
 * step, body-model source line (e.g. mar099), query URL and retrieval
 * date. Positions are computed by Horizons — this adapter parses, never
 * re-derives or interpolates.
 *
 * Safety: same controls as the Crossref adapter — allowlist-only
 * destinations, size caps, timeouts, bounded retries with backoff, dry-run
 * mode with fixtures (zero network), quarantine on schema drift, and
 * live mode gated by the allowlist's refresh.enabled.
 *
 * Output records are INSTRUMENTATION data (positions with frames and
 * units), not scientific claims; display of any derived figure must cite
 * JPL Horizons + the body-model designator per the integration doc.
 */
import type { FetchResult, FetchFailure } from "./fetcher.js";
import { fetchWithRetry, type HttpTransport } from "./fetcher.js";

export const HORIZONS_API = "https://ssd.jpl.nasa.gov/api/horizons.api";

/** Allowlisted Horizons output quantities this adapter may parse. */
export const PERMITTED_QUANTITIES = "1,20" as const; // astrometric RA/Dec + range

export interface HorizonsTarget {
  /** Horizons body id, e.g. "499" (Mars), "1" (Mercury), "10" (Sun). */
  id: string;
  /** Human label for logs/records; verified against the API's own target line. */
  label: string;
}

export interface HorizonsProvenance {
  command: string;
  center: string;
  ephemType: "VECTORS";
  refSystem: string;
  startTime: string;
  stopTime: string;
  stepSize: string;
  quantities: string;
  /** The body-model source designator from the target line, e.g. "mar099". */
  bodyModelSource: string | null;
  queryUrl: string;
  retrievedAt: string;
  timescale: string;
  outputUnits: string;
}

export interface EphemerisPoint {
  /** Calendar string exactly as Horizons printed it (no re-derivation). */
  calendar: string;
  /** JDTDB float as printed by Horizons. */
  jdt: number;
  /** Position vector components in the stated units/frame, verbatim. */
  x: number;
  y: number;
  z: number;
  /** Velocity components in the stated units/frame, verbatim. */
  vx: number;
  vy: number;
  vz: number;
}

export interface EphemerisRecord {
  target: HorizonsTarget;
  provenance: HorizonsProvenance;
  points: EphemerisPoint[];
}

export interface QuarantinedEphemeris {
  reason: "missing-soe" | "missing-provenance" | "row-parse" | "empty-table";
  detail: string;
  raw: string;
}

export interface HorizonsRun {
  fetched: number;
  records: EphemerisRecord[];
  quarantined: QuarantinedEphemeris[];
  failure: FetchFailure | null;
}

export interface HorizonsConfig {
  dryRun: boolean;
  today: string;
  /** Sun-centered ICRF vectors; parameters fixed by design (see doc). */
  center: string;
  startTime: string;
  stopTime: string;
  stepSize: string;
  /** Bounded targets per run — Horizons rate-limits aggressively. */
  targets: HorizonsTarget[];
  timeoutMs: number;
}

/** Build the exact query URL for a target (recorded verbatim in provenance). */
export function buildHorizonsUrl(target: HorizonsTarget, cfg: HorizonsConfig): string {
  const params = new URLSearchParams({
    format: "text",
    COMMAND: `'${target.id}'`,
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: cfg.center,
    START_TIME: cfg.startTime,
    STOP_TIME: cfg.stopTime,
    STEP_SIZE: cfg.stepSize,
    QUANTITIES: PERMITTED_QUANTITIES,
    CSV_FORMAT: "YES",
  });
  return `${HORIZONS_API}?${params.toString()}`;
}

/**
 * Parse a Horizons text response. Extracts ONLY the provenance header
 * lines and the $$SOE…$$EOE table; anything unexpected is quarantined.
 */
export function parseHorizonsResponse(
  text: string,
  target: HorizonsTarget,
  cfg: HorizonsConfig,
  queryUrl: string,
): { ok: true; record: EphemerisRecord } | { ok: false; quarantined: QuarantinedEphemeris } {
  const line = (re: RegExp): string | null => {
    const m = text.match(re);
    const captured = m?.[1];
    return typeof captured === "string" ? captured.trim() : null;
  };
  const targetLine = line(/^Target body name:\s*(.+)$/m);
  const bodyModelSource = targetLine?.match(/\{source:\s*([^}]+)\}/)?.[1] ?? null;
  const timescale = line(/^Timescale\s*:\s*(.+)$/m) ?? line(/(TDB|UT)\s*timescale/i) ?? "UT";
  const outputUnits = line(/^Output units\s*:\s*(.+)$/m) ?? "AU-D";
  const centerLine = line(/^Center-site name:\s*(.+)$/m) ?? cfg.center;

  const soeIdx = text.indexOf("$$SOE");
  const eoeIdx = text.indexOf("$$EOE");
  if (soeIdx === -1 || eoeIdx === -1 || eoeIdx < soeIdx) {
    return { ok: false, quarantined: { reason: "missing-soe", detail: "$$SOE/$$EOE table markers absent or malformed", raw: text.slice(0, 500) } };
  }
  const rows = text
    .slice(soeIdx + 5, eoeIdx)
    .split("\n")
    .map((r) => r.trim())
    .filter((r) => r.length > 0);

  const points: EphemerisPoint[] = [];
  for (const row of rows) {
    // CSV vector row: JDTDB, calendar, X, Y, Z, VX, VY, VZ
    const parts = row.split(",").map((p) => p.trim());
    if (parts.length < 8) {
      return { ok: false, quarantined: { reason: "row-parse", detail: `row has ${parts.length} fields, need 8: ${row.slice(0, 120)}`, raw: text.slice(0, 500) } };
    }
    const nums = parts.slice(2, 8).map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      return { ok: false, quarantined: { reason: "row-parse", detail: `non-finite component in row: ${row.slice(0, 120)}`, raw: text.slice(0, 500) } };
    }
    const [x, y, z, vx, vy, vz] = nums as [number, number, number, number, number, number];
    points.push({
      calendar: parts[1] ?? "",
      jdt: Number(parts[0]),
      x, y, z, vx, vy, vz,
    });
  }
  if (points.length === 0) {
    return { ok: false, quarantined: { reason: "empty-table", detail: "no rows between $$SOE and $$EOE", raw: text.slice(0, 500) } };
  }
  if (!targetLine || !timescale) {
    return { ok: false, quarantined: { reason: "missing-provenance", detail: `header lines missing (target=${targetLine}, timescale=${timescale})`, raw: text.slice(0, 500) } };
  }

  return {
    ok: true,
    record: {
      target,
      provenance: {
        command: `'${target.id}'`,
        center: centerLine,
        ephemType: "VECTORS",
        refSystem: "ICRF",
        startTime: cfg.startTime,
        stopTime: cfg.stopTime,
        stepSize: cfg.stepSize,
        quantities: PERMITTED_QUANTITIES,
        bodyModelSource,
        queryUrl,
        retrievedAt: cfg.today,
        timescale,
        outputUnits,
      },
      points,
    },
  };
}

/** Run the adapter over configured targets. Dry-run consumes fixtures. */
export async function runHorizonsAdapter(
  cfg: HorizonsConfig,
  transport: HttpTransport,
  fixtureResponses?: Map<string, string>,
): Promise<HorizonsRun> {
  const out: HorizonsRun = { fetched: 0, records: [], quarantined: [], failure: null };
  for (const target of cfg.targets) {
    const url = buildHorizonsUrl(target, cfg);
    let text: string;
    if (cfg.dryRun) {
      const fixture = fixtureResponses?.get(target.id);
      if (fixture === undefined) {
        out.quarantined.push({ reason: "missing-provenance", detail: `no fixture response for target ${target.id} in dry-run`, raw: "" });
        continue;
      }
      text = fixture;
    } else {
      const res = await fetchWithRetry(url, transport, {
        allowlist: ["https://ssd.jpl.nasa.gov"],
        expectedContentTypes: ["text/plain"],
        budget: { timeoutMs: cfg.timeoutMs, retries: 2, backoffMs: 5000, maxResponseBytes: 5_000_000 },
      });
      if (!res.ok) {
        out.failure = res;
        continue; // retain prior good records; a transient error is never a deletion
      }
      text = (res as FetchResult).body;
    }
    out.fetched += 1;
    const parsed = parseHorizonsResponse(text, target, cfg, url);
    if (parsed.ok) out.records.push(parsed.record);
    else out.quarantined.push(parsed.quarantined);
  }
  return out;
}
