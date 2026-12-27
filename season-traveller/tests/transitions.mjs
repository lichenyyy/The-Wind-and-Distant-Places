// Contact accuracy across non-periodic movement. Use WIND_RIG_ROOT to replay an
// older rig against the same inputs and compare its reported road distances.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";

const source = process.env.WIND_RIG_ROOT
  ? resolve(process.env.WIND_RIG_ROOT, "src/traveller.js")
  : new URL("../src/traveller.js", import.meta.url);
const { create, move, pose } = runInNewContext(
  readFileSync(source, "utf8") + "\nTraveller",
  { Path2D: class {} },
);

const test = (name, start, direction, run, hz, count, speed) => {
  let slide = 0, ankle = 0, knee = 0, reach = 0, samples = 0, landing = 0;
  for (let offset = 0; offset < count; offset++) {
    const m = create(), s = { x: 1400 };
    m.face = offset % 2 ? -1 : 1;
    const initial = m.face;
    if (start !== null)
      for (let i = 0; i < offset + 100; i++)
        move(m, s, 1 / 120, initial, start, 4000, 80, speed);
    let last = pose(m, 0), previous = s.x;
    const travel = [0, 0];
    for (let j = 0; j < hz * 0.75; j++) {
      const input = typeof direction === "function" ? direction(j, offset) : direction;
      move(m, s, 1 / hz, initial * input, run, 4000, 80, speed);
      const p = pose(m, j / hz);
      for (const [i, l] of p.legs.entries()) {
        const a = last.legs[i];
        reach = Math.max(reach, Math.hypot(l.x - l.origin, l.y + p.hip));
        ankle = Math.max(ankle, Math.hypot(l.x - a.x, l.y - a.y));
        knee = Math.max(knee, Math.hypot(l.kx - a.kx, l.ky - a.ky));
        if (l.planted && a.planted) {
          travel[i] += (s.x - previous) * m.face + l.anchor - a.anchor;
          slide = Math.max(slide, Math.abs(travel[i]));
          samples++;
        } else {
          travel[i] = 0;
          if (l.planted) landing++;
        }
        assert.ok(l.sole >= -1e-8 && l.ky > -p.hip);
      }
      last = p;
      previous = s.x;
    }
    if (direction === 0) {
      assert.equal(m.state, "idle");
      assert.equal(m.run, 0);
      assert.ok(last.legs.every(l => Math.abs(l.y + 6.1) < 1e-6));
    }
  }
  console.log(name, hz, speed, samples, "contacts, slide", slide.toFixed(6),
    "ankle", ankle.toFixed(2), "knee", knee.toFixed(2), "reach", reach.toFixed(3));
  assert.ok(samples > 0 && landing > 0);
  assert.ok(ankle < 1020 / hz && knee < 980 / hz && reach < 64.1);
  return slide;
};
let max = 0;
for (const [hz, count, speed] of [[120, 90, 330], [60, 30, 398], [30, 30, 330]]) {
  for (const args of [
    ["start", null, 1, true], ["accelerate", false, 1, true],
    ["decelerate", true, 1, false], ["walk-stop", false, 0, false],
    ["run-stop", true, 0, false], ["reverse", true, -1, true],
    ["tap", null, (j, offset) => +(j % 22 < offset % 18), true],
  ]) max = Math.max(max, test(...args, hz, count, speed));
}
assert.ok(max < 1e-5, "planted foot moved " + max);
