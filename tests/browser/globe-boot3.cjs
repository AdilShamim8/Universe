const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  // capture the real boot error by wrapping console.error? The catch in the page logs via console.info only.
  // Instead: intercept the page's own script execution with a hook on window error events:
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 250)));
  await p.goto("http://127.0.0.1:4173/explore/solar-system/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  const probe = await p.evaluate(async () => {
    // Re-run the page's own boot path: emulate exactly what the page script does
    const root = document.querySelector("[data-globe-root]");
    const canvas0 = root?.querySelector(".globe-canvas");
    // after fail(), canvas was removed. Recreate one to test the resize path:
    const c = document.createElement("canvas");
    c.className = "globe-canvas";
    root?.querySelector(".globe-stage")?.appendChild(c);
    const stage = root?.querySelector(".globe-stage");
    return {
      stageExists: !!stage,
      stageWidth: stage ? stage.clientWidth : -1,
      resizeObserver: "ResizeObserver" in window,
      io: "IntersectionObserver" in window,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
  });
  console.log(JSON.stringify({ ...probe, pageErrors: errs }, null, 1));
  await b.close();
})();
