// Deterministic checks for the exact foot targets used by the Canvas rig.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const Traveller = runInNewContext(
  readFileSync(new URL("../src/traveller.js", import.meta.url), "utf8") +
    "\nTraveller",
  { Path2D: class {} },
);
for (const fast of [false, true]) {
  for (const hz of [30, 60, 120]) {
    const s = { x: 400 },
      m = Traveller.create();
    let previous,
      air = 0,
      contacts = 0,
      maxSlip = 0,
      maxShift = 0;
    for (let i = 0; i < 3 * hz; i++) {
      Traveller.move(m, s, 1 / hz, 1, fast, 3920);
      if (i < hz / 2) continue;
      const { legs, hip } = Traveller.pose(m, i / hz);
      if (!legs.some((l) => l.planted)) air++;
      for (const [index, l] of legs.entries()) {
        const last = previous?.legs[index];
        assert.ok(l.sole >= 0 && l.ky <= l.y + 9 && l.ky > -hip);
        if (l.planted) {
          const pivot = l.pitch > 0 ? 11.7 : -4.6;
          const contact =
            l.y + pivot * Math.sin(l.pitch) + 6.1 * Math.cos(l.pitch);
          assert.ok(Math.abs(contact) < 1e-6);
          if (last?.planted) {
            contacts++;
            maxSlip = Math.max(
              maxSlip,
              Math.abs(s.x + l.anchor - previous.x - last.anchor),
            );
          }
        }
        if (last)
          maxShift = Math.max(maxShift, Math.hypot(l.x - last.x, l.y - last.y));
      }
      previous = { legs, x: s.x };
    }
    console.log(
      fast ? "Run" : "Walk",
      hz,
      "Hz",
      contacts,
      "planted samples, max slip",
      maxSlip.toFixed(6),
      "air frames",
      air,
      "peak ankle movement",
      maxShift.toFixed(2),
    );
    assert.ok(contacts > hz && maxSlip < 1e-5 && (fast ? air > 0 : !air));
    assert.ok(maxShift < 960 / hz);
  }
}
const s = { x: 650 },
  m = Traveller.create(),
  states = new Set();
for (const [direction, run, frames] of [
  [1, false, 60],
  [1, true, 60],
  [-1, true, 60],
  [1, false, 4],
  [-1, true, 6],
  [1, false, 60],
  [0, false, 60],
]) {
  for (let i = 0; i < frames; i++) {
    const x = s.x;
    Traveller.move(m, s, 1 / 60, direction, run, 3920);
    assert.ok(Math.abs(s.x - x) <= 5.501);
    states.add(m.state);
  }
}
assert.deepEqual(
  states,
  new Set(["start", "walk", "run", "stop", "turn", "idle"]),
);
assert.ok(m.state === "idle" && m.face === 1);
