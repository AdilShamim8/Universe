const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("http://127.0.0.1:4173/explore/solar-system/", { waitUntil: "networkidle" });
  const c = await p.evaluate(() => ({
    canvas: document.querySelectorAll("canvas.globe-canvas").length,
    anyCanvas: document.querySelectorAll("canvas").length,
    stage: document.querySelectorAll(".globe-stage").length,
    controls: document.querySelectorAll("[data-globe-act]").length,
    credit: document.querySelectorAll(".attributed-media-credit").length,
    static: document.querySelectorAll("img.globe-static").length,
  }));
  console.log(JSON.stringify(c, null, 1));
  await b.close();
})();
