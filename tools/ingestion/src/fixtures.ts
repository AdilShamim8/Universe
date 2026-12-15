/**
 * NON-SCIENCE INGESTION FIXTURES — Crossref-shaped synthetic items.
 *
 * These are engineering test fixtures with invented DOIs and titles in the
 * reserved fixture.example namespace. They exist to test the adapter's
 * normalization, dedup, revision detection, and quarantine paths with zero
 * network access. They are never candidates for review and never science.
 */

export const fixtureItems: unknown[] = [
  {
    DOI: "10.9999/fixture.example-0001",
    title: ["Fixture Example Paper One (non-science)"],
    author: [{ given: "Fixture", family: "Author" }],
    "container-title": ["Fixture Journal of Testing"],
    issued: { "date-parts": [[2026]] },
    publisher: "Fixture Press",
    type: "journal-article",
    URL: "https://example.com/fixture/1",
    ISSN: ["0000-000X"],
    volume: "1",
    issue: "1",
    page: "1-2",
  },
  {
    DOI: "10.9999/fixture.example-0002",
    title: ["Fixture Example Paper Two (non-science)"],
    author: [],
    "container-title": [],
    issued: { "date-parts": [[2025]] },
    publisher: "Fixture Press",
    type: "proceedings-article",
    URL: "https://example.com/fixture/2",
    ISSN: [],
    volume: null,
    issue: null,
    page: null,
  },
];

export const fixtureSchemaDriftItem: unknown = {
  DOI: "10.9999/fixture.example-drift",
  title: ["Fixture Drift (non-science)"],
  abstract: "This field must never be read — its presence must quarantine the item.",
};

export const fixtureMissingDoiItem: unknown = {
  title: ["Fixture Missing DOI (non-science)"],
};

/** A realistic Crossref response envelope (fixture). */
export function fixtureResponseEnvelope(items: unknown[]): unknown {
  return { status: "ok", "message-type": "work-list", message: { "total-results": items.length, items } };
}

/**
 * NON-SCIENCE Horizons fixtures — synthetic responses in the REAL Horizons
 * text format (header provenance lines + $$SOE/$$EOE CSV rows). Values are
 * invented engineering numbers in the fixture.example namespace; they exist
 * to test the adapter's parse, provenance-preservation, quarantine and
 * idempotency paths with zero network access. Never science; never fetched.
 */
export const horizonsFixtureResponses: Map<string, string> = new Map([
  [
    "999",
    `Target body name: Fixture Planet (999)   {source: fxmodel999}
Center-site name: SOLAR SYSTEM BARYCENTER (SSB)
Reference frame: ICRF
Output units: AU-D
Output type: GEOMETRIC cartesian states
Coordinate center: Solar System Barycenter (SSB)
Timescale: TDB
Start time: A.D. 2026-Jan-01 00:00:00.0000 TDB
Stop time: A.D. 2026-Jan-05 00:00:0000 TDB

SOE
2461040.5, 2026-Jan-01 00:00,  1.234567890123456E+00, -2.345678901234560E-01,  3.456789012345670E-02,  4.567890123456780E-03, -5.678901234567890E-04,  6.789012345678900E-05,
2461041.5, 2026-Jan-02 00:00,  1.345678901234560E+00, -2.456789012345670E-01,  4.567890123456780E-02,  5.678901234567890E-03, -6.789012345678900E-04,  7.890123456789010E-05,
2461042.5, 2026-Jan-03 00:00,  1.456789012345670E+00, -2.567890123456780E-01,  5.678901234567890E-02,  6.789012345678900E-03, -7.890123456789010E-04,  8.901234567890120E-05,
EOE
$$SOE
2461040.5, 2026-Jan-01 00:00, 1.0, 2.0, 3.0, 0.1, 0.2, 0.3
2461041.5, 2026-Jan-02 00:00, 1.1, 2.1, 3.1, 0.11, 0.21, 0.31
$$EOE
`,
  ],
  [
    "998",
    `Target body name: Fixture Moon (998)   {source: fxmodel998}
Center-site name: SOLAR SYSTEM BARYCENTER (SSB)
Reference frame: ICRF
Output units: AU-D
Timescale: TDB

$$SOE
2461040.5, 2026-Jan-01 00:00, 0.5, 0.6, 0.7, 0.05, 0.06, 0.07
$$EOE
`,
  ],
]);

/** A malformed fixture (no $$SOE marker) for the quarantine path. */
export const horizonsFixtureBroken = `Target body name: Broken Fixture (997)   {source: fxmodel997}
Center-site name: SOLAR SYSTEM BARYCENTER (SSB)
Reference frame: ICRF
Output units: AU-D
Timescale: TDB

(no table below — marker missing)
`;

/** A fixture whose data rows have too few fields — row-parse quarantine. */
export const horizonsFixtureShortRow = `Target body name: Short Row Fixture (996)   {source: fxmodel996}
Center-site name: SOLAR SYSTEM BARYCENTER (SSB)
Reference frame: ICRF
Output units: AU-D
Timescale: TDB

$$SOE
2461040.5, 2026-Jan-01 00:00, 1.0, 2.0
$$EOE
`;
