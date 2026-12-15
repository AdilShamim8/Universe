const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "info") console.log("[console]", m.text().slice(0, 200)); });
  p.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 300)));
  await p.goto("http://127.0.0.1:4173/explore/solar-system/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    return {
      webgl: !!gl,
      canvas: document.querySelectorAll("canvas.globe-canvas").length,
      static: document.querySelectorAll("img.globe-static").length,
      moduleLoaded: !!document.querySelector('script[type="module"]'),
    };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
