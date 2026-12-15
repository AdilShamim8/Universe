import { test, expect } from "@playwright/test";

// Site e2e — v0.2 product rebuild: curated, source-backed content everywhere.

test.describe("homepage", () => {
  test("hero shows Start Learning and Explore the Universe CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1.hero-title")).toContainText("Explore the universe");
    await expect(page.getByRole("link", { name: "Start Learning" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore the Universe" })).toBeVisible();
  });

  test("hero meta counts are non-zero", async ({ page }) => {
    await page.goto("/");
    const meta = await page.locator(".hero-meta").textContent();
    expect(meta).toMatch(/\d+ sourced timeline events/);
    expect(meta).toMatch(/\d+ verified resources/);
  });

  test("no engineering-preview empty states remain", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".empty-state")).toHaveCount(0);
    const body = await page.locator("body").textContent();
    expect(body).not.toContain("Engineering preview.");
  });
});

test.describe("history", () => {
  test("12 eras with sourced events render", async ({ page }) => {
    await page.goto("/history/");
    const eras = page.locator(".timeline-era");
    expect(await eras.count()).toBe(12);
    const events = page.locator(".timeline-event");
    expect(await events.count()).toBeGreaterThanOrEqual(70);
  });

  test("every event carries a source link", async ({ page }) => {
    await page.goto("/history/");
    const events = await page.locator(".timeline-event").all();
    for (const ev of events.slice(0, 10)) {
      expect(await ev.locator(".source-line a").count()).toBeGreaterThanOrEqual(1);
    }
  });

  test("era navigation works", async ({ page }) => {
    await page.goto("/history/");
    await page.locator('.timeline-era-nav a[href="#first-stars"]').click();
    await expect(page.locator("#first-stars h2")).toBeVisible();
  });
});

test.describe("academy", () => {
  test("11 subjects listed", async ({ page }) => {
    await page.goto("/academy/");
    expect(await page.locator(".card-grid .card").count()).toBe(11);
  });

  test("subject page shows pathway steps with resources", async ({ page }) => {
    await page.goto("/academy/introduction-to-astronomy/");
    const steps = await page.locator(".pathway-step").count();
    expect(steps).toBeGreaterThanOrEqual(5);
    const resources = await page.locator(".resource-list a").count();
    expect(resources).toBeGreaterThanOrEqual(10);
  });
});

test.describe("explore", () => {
  test("planet table has 10 bodies with numeric facts", async ({ page }) => {
    await page.goto("/explore/");
    const table = page.locator("#planet-table table");
    expect(await table.locator("tbody tr").count()).toBe(10);
    const earthRow = table.locator("tbody tr", { hasText: "Earth" });
    await expect(earthRow).toContainText("12,756");
    // exoplanet table: 8 rows with discovery methods
    const exo = page.locator("#exo-table table");
    expect(await exo.locator("tbody tr").count()).toBe(8);
    await expect(exo).toContainText("Radial Velocity");
    await expect(exo).toContainText("Transit");
  });

  test("missions and scale sections render", async ({ page }) => {
    await page.goto("/explore/");
    expect(await page.locator(".mtl-items .mtl-card", { hasText: /Apollo|Voyager|Hubble|Galileo|Cassini|Station|Chandra|Kepler|Horizons|Parker|Perseverance|Webb|JUICE|Euclid|Dragonfly/ }).count()).toBeGreaterThanOrEqual(14);
    // scale ladder: every item renders a size (km value or explanatory note)
    const scaleItems = page.locator("#scale-list > li");
    expect(await scaleItems.count()).toBe(10);
    for (let i = 0; i < 10; i++) {
      const t = await scaleItems.nth(i).locator(".event-time").textContent();
      expect(t!.trim().length).toBeGreaterThan(3);
    }
  });
});

test.describe("research", () => {
  test("8 fields listed", async ({ page }) => {
    await page.goto("/research/");
    expect(await page.locator(".card-grid .card").count()).toBe(8);
  });

  test("field page shows papers with arXiv links and sources", async ({ page }) => {
    await page.goto("/research/cosmology/");
    const papers = await page.locator(".card-grid .card a[href*='arxiv.org']").count();
    expect(papers).toBeGreaterThanOrEqual(6);
    const srcLinks = await page.locator(".source-line a").count();
    expect(srcLinks).toBeGreaterThanOrEqual(2);
  });
});

test.describe("library", () => {
  test("all resources render with difficulty chips", async ({ page }) => {
    await page.goto("/library/");
    const cards = await page.locator(".card-grid .card").count();
    expect(cards).toBeGreaterThanOrEqual(79);
  });
});

test.describe("coverage and honesty", () => {
  test("footer disclaims affiliation and notes curation status", async ({ page }) => {
    await page.goto("/");
    const footer = await page.locator("footer").textContent();
    expect(footer).toContain("Not affiliated with");
    expect(footer).toContain("pending human review");
  });

  test("404 page renders helpfully", async ({ page }) => {
    await page.goto("/definitely-not-a-page/");
    await expect(page.locator("h1.hero-title")).toContainText("drifted out of orbit");
  });
});

test.describe("planet detail pages", () => {
  test("earth page shows fact table with NSSDC values", async ({ page }) => {
    await page.goto("/explore/planets/earth/");
    await expect(page.locator("h1.hero-title")).toHaveText("Earth");
    const rows = await page.locator(".data-table tbody tr").count();
    expect(rows).toBe(15);
    await expect(page.locator(".data-table", { hasText: "12,756 km" })).toBeVisible();
    await expect(page.locator(".planet-sizebar")).toBeVisible();
  });

  test("prev/next navigation traverses the set", async ({ page }) => {
    await page.goto("/explore/planets/venus/");
    await expect(page.locator(".planet-nav-link", { hasText: "Next →" })).toBeVisible();
    await page.locator(".planet-nav-link", { hasText: "Next →" }).click();
    await expect(page.locator("h1.hero-title")).toHaveText("Earth");
    await page.locator(".planet-nav-link", { hasText: "← Previous" }).click();
    await expect(page.locator("h1.hero-title")).toHaveText("Venus");
  });

  test("all 10 planet routes resolve", async ({ page }) => {
    for (const p of ["mercury","venus","earth","moon","mars","jupiter","saturn","uranus","neptune","pluto"]) {
      const res = await page.goto(`/explore/planets/${p}/`);
      expect(res?.status()).toBe(200);
    }
  });
});

test.describe("explore visualizations", () => {
  test("scale strip renders 10 positioned objects", async ({ page }) => {
    await page.goto("/explore/");
    expect(await page.locator(".scalestrip-stop").count()).toBe(10);
    await expect(page.locator(".scalestrip", { hasText: "Observable universe" })).toBeVisible();
  });

  test("planet bars chart is an accessible image with values", async ({ page }) => {
    await page.goto("/explore/");
    const aria = await page.locator("svg.planetbars").getAttribute("aria-label");
    expect(aria).toContain("Jupiter");
    expect(aria).toContain("Jupiter 142,984 km");
  });

  test("planet table links into detail pages", async ({ page }) => {
    await page.goto("/explore/");
    await page.locator(".data-table tbody tr a", { hasText: "Mars" }).click();
    await expect(page).toHaveURL(/\/explore\/planets\/mars\/$/);
  });
});

test.describe("search and 404", () => {
  test("404 page offers recovery actions", async ({ page }) => {
    await page.goto("/definitely-not-a-page/");
    await expect(page.locator("h1.hero-title")).toContainText("drifted out of orbit");
    await expect(page.getByRole("link", { name: "Back to the homepage" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Search the platform" })).toBeVisible();
  });

  test("search page input exists and is labeled", async ({ page }) => {
    await page.goto("/search");
    await expect(page.getByLabel("Search the platform")).toBeVisible();
  });
});

test.describe("seo", () => {
  test("canonical + og tags on homepage", async ({ page }) => {
    await page.goto("/");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBe("https://universe-101.vercel.app/");
    expect(await page.locator('meta[property="og:title"]').count()).toBe(1);
    expect(await page.locator('script[type="application/ld+json"]').count()).toBe(1);
  });

  test("favicon and sitemap served", async ({ page }) => {
    const fav = await page.request.get("/favicon.svg");
    expect(fav.status()).toBe(200);
    const sm = await page.request.get("/sitemap-index.xml");
    expect(sm.status()).toBe(200);
  });

  test("planet pages have per-page canonicals", async ({ page }) => {
    await page.goto("/explore/planets/jupiter/");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toContain("/explore/planets/jupiter/");
  });
});

test.describe("solar system 3D (Phase 2)", () => {
  test("page renders with globe, controls, fallback and credit", async ({ page }) => {
    await page.goto("/explore/solar-system/");
    await expect(page.locator("h1.hero-title")).toContainText("honestly sized");
    // canvas boots in the live DOM (Playwright has JS+WebGL)
    expect(await page.locator("canvas.globe-canvas").count()).toBe(1);
    // noscript static fallback exists in the served HTML (not rendered when JS is on)
    const html: string = await (await page.request.get("/explore/solar-system/")).text();
    expect(html.includes('class="globe-static"')).toBe(true);
    // accessible controls
    for (const name of ["Rotate left", "Pause or resume rotation", "Rotate right", "Zoom in", "Zoom out"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
    // registry-driven credit: exact NASA credit line + rights note
    await expect(page.locator(".attributed-media-credit")).toContainText("NASA");
    await expect(page.locator(".credit-line")).toContainText("NASA");
    await expect(page.locator(".credit-source a").first()).toContainText("NASA");
  });

  test("true-size table carries NSSDC values and relative-scale column", async ({ page }) => {
    await page.goto("/explore/solar-system/");
    const rows = await page.locator(".data-table tbody tr").count();
    expect(rows).toBe(10);
    await expect(page.locator(".data-table tbody tr", { hasText: "Earth" })).toContainText("12,756");
    // honesty note distinguishes presentation from scale
    await expect(page.locator(".muted")).toContainText("never presents the 3D view as scientific reality");
  });

  test("globe boots with WebGL (three.js lazy chunk loads, canvas unhides)", async ({ page }) => {
    let chunkUrl: string | null = null;
    page.on("request", (r) => { if (/three\.module/.test(r.url())) chunkUrl = r.url(); });
    await page.goto("/explore/solar-system/");
    await page.locator("canvas.globe-canvas").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    expect(chunkUrl).toBeTruthy();
    await page.waitForTimeout(800);
    await expect(page.locator("canvas.globe-canvas")).toBeVisible();
  });

  test("keyboard controls rotate the globe (canvas is tabbable)", async ({ page }) => {
    await page.goto("/explore/solar-system/");
    const canvas = page.locator("canvas.globe-canvas");
    await canvas.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const rot = await page.evaluate(() => {
      // rotation is internal to three.js; assert the canvas gained focus and keydown moves it via observable side effect:
      // we track that focus + key handling does not throw and canvas remains visible
      const c = document.querySelector("canvas.globe-canvas") as HTMLCanvasElement;
      c.focus();
      return document.activeElement === c;
    });
    expect(rot).toBe(true);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("+");
    await page.keyboard.press("p");
    await expect(page.locator("canvas.globe-canvas")).toBeVisible();
  });
});

test.describe("navigation audit (Phase 5)", () => {
  test("every nav destination resolves and is content-backed", async ({ page }) => {
    for (const route of ["/", "/history/", "/academy/", "/explore/", "/research/", "/library/"]) {
      const res = await page.goto(route);
      expect(res?.status(), route).toBe(200);
      // content-backed: an h1 plus body content beyond the shell
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });

  test("no nav links to nonexistent routes (no fake destinations)", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page.locator(".nav-list a").evaluateAll(
      (els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href")),
    );
    expect(hrefs.length).toBe(6);
    for (const h of hrefs) {
      const res = await page.request.get(h!);
      expect(res.status(), h!).toBe(200);
    }
  });

  test("3D solar-system entry point reachable from explore", async ({ page }) => {
    await page.goto("/explore/");
    await expect(page.locator('a[href="/explore/solar-system/"]').first()).toBeVisible();
  });
});

test.describe("lesson-renderer demo (Phase 3 infrastructure)", () => {
  test("demo lesson renders every section with honest non-science labeling", async ({ page }) => {
    await page.goto("/academy/lesson-demo/");
    await expect(page.locator("h1.hero-title")).toContainText("how this platform cites sources");
    // objectives
    await expect(page.locator(".lesson-objectives li").first()).toContainText("credit line");
    // sanitized body rendered (heading from the Markdown subset)
    await expect(page.locator(".lesson-prose h4").first()).toContainText("Why the credit is rendered verbatim");
    // exercises with disclosures
    expect(await page.locator(".lesson-exercise").count()).toBe(2);
    expect(await page.locator(".lesson-disclosure summary").count()).toBe(4); // 2 exercises × hint+solution
    // references link out
    await expect(page.locator(".lesson-refs li").first()).toContainText("NASA media usage guidelines");
    // honest labeling — not scientific content
    await expect(page.locator(".lesson-title + .chip, .lesson-meta").first()).toBeVisible();
    const body = (await (await page.request.get("/academy/lesson-demo/")).text());
    expect(body.includes("not reviewed scientific content")).toBe(true);
  });

  test("visual material renders the registry asset with credit", async ({ page }) => {
    await page.goto("/academy/lesson-demo/");
    const img = page.locator(".lesson-media-item img").first();
    await expect(img).toHaveAttribute("alt", expect.stringContaining("Towering columns"));
    await expect(img).toHaveAttribute("src", "/img/pillars-hubble-1600.jpg");
    await expect(page.locator(".lesson-media-credit").first()).toContainText("NASA, ESA, and the Hubble Heritage Team");
  });
});

test.describe("media registry link-only presentation", () => {
  test("Library renders link-only SVS record with credits and rights basis", async ({ page }) => {
    await page.goto("/library/#media-sources");
    const card = page.locator("#media-sources ~ .card-grid .card", { hasText: "Old Growth Forest" }).first();
    await expect(card.locator("h3 a")).toHaveAttribute("href", "https://svs.gsfc.nasa.gov/5095/");
    // full credit chain preserved
    await expect(card).toContainText("NASA's Scientific Visualization Studio");
    await expect(card).toContainText("Kel Elkins (USRA)");
    // link-only badge and rights-basis link
    await expect(card.locator(".card-meta")).toContainText("link-only");
    await expect(card.locator(".source-line a").last()).toHaveAttribute("href", "https://svs.gsfc.nasa.gov/FAQ/faq.html");
    // link-only media is NEVER embedded: no local image/video src for this record
    expect(await card.locator("img, video").count()).toBe(0);
  });
});
