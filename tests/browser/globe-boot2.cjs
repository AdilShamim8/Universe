const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("http://127.0.0.1:4173/explore/solar-system/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const out = { steps: [] };
    try {
      out.steps.push("probe");
      const THREE = await import("/_astro/three.module.DEG558T5.js");
      out.steps.push("import");
      const tex = await new THREE.TextureLoader().loadAsync("/models/earth/earth-nasa-1024.jpg");
      out.steps.push("texture");
      const canvas = document.querySelector("canvas.globe-canvas");
      out.hasCanvas = !!canvas;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      out.steps.push("renderer");
      out.gl = !!renderer.getContext();
    } catch (e) {
      out.err = String(e).slice(0, 300);
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
