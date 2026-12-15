const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 400)));
  await p.goto("http://127.0.0.1:4173/explore/solar-system/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  // re-import three directly to see the error
  const r = await p.evaluate(async () => {
    try {
      const mod = await import("/_astro/three.module.DEG558T5.js");
      return { ok: true, keys: Object.keys(mod).length };
    } catch (e) {
      return { ok: false, err: String(e).slice(0, 300) };
    }
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
