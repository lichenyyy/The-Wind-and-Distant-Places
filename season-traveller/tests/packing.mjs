// The front-pocket stamp already contains the entire fastener. Repainting
// a smaller region containing its stud produced a second, sliding tongue.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = file => readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
const art = { packing: {} };
const noop = () => {};
const gradient = () => ({ addColorStop: noop });
let pocket, overlays;
const context = new Proxy({
  canvas: { width: 1280 },
  createLinearGradient: gradient,
  createRadialGradient: gradient,
  drawImage(image, x, y, w, h) {
    if (image !== art.packing) return;
    // (1818,568) is the brass stud below the buckle on packing.webp.
    if (x > 1818 || x + w < 1818 || y > 568 || y + h < 568) return;
    if (w === 724 && h === 724) pocket++;
    else overlays++;
  },
}, { get: (target, key) => target[key] ?? noop });

const renderer = runInNewContext(
  source("journey.js") + "\n" + source("opening-art.js") + "\nOpeningArt",
  {
    document: { createElement: () => ({ getContext: () => context }) },
    Path2D: class { rect() {} },
    Spring: { draw: noop },
    Traveller: { create: () => ({}) },
    Tale: { respond: noop, start: noop },
  },
);
const film = renderer.create(context, art, "high");
for (let i = 0; i <= 180; i++) {
  const t = 49.84 + i * .009;
  pocket = overlays = 0;
  film.draw(t, 0, false, false);
  assert.ok(pocket, "Missing pocket at " + t);
  assert.equal(overlays, 0, "Separate stud patch at " + t);
}
console.log("PASS pocket and clasp through 181 samples");
