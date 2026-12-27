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

// Sample both legs across a full cycle, including the intermediate gaits.
// At full weight neither knee may snap straight because a target was out
// of reach. Coordinates are in the mirrored, belt-relative drawing space.
for (const run of [0, 0.25, 0.5, 0.75, 1]) {
  const sample = (phase) =>
    Traveller.pose({ ...Traveller.create(), run, amount: 1, phase }, 0);
  let previous = sample(0),
    sum = 0,
    forward = 0,
    delta = 0;
  for (let i = 1; i <= 1000; i++) {
    const p = sample(i / 1000);
    for (const [index, leg] of p.legs.entries()) {
      const old = previous.legs[index];
      const thigh = Math.hypot(leg.kx - leg.origin, leg.ky + p.hip);
      const shin = Math.hypot(leg.kx - leg.x, leg.ky - leg.y);
      assert.ok(
        Math.abs(thigh - 32.05) < 1e-6 && Math.abs(shin - 32.05) < 1e-6,
      );
      delta = Math.max(delta, Math.hypot(old.kx - leg.kx, old.ky - leg.ky));
      forward = Math.max(forward, leg.x);
      sum += leg.kx;
    }
    previous = p;
  }
  const mean = sum / 2000;
  console.log(
    "Run mix",
    run,
    "mean knee",
    mean.toFixed(2),
    "max leading ankle",
    forward.toFixed(2),
    "peak knee change",
    delta.toFixed(3),
  );
  assert.ok(mean > 4 && mean < 10 && forward < 29 && delta < 0.4);
}

// A contact shadow stays under the same plant on a mirrored character.
// Each foot can fade independently, including full flight and sitting.
let flight = 0, heel = 0, toe = 0;
for (const run of [0, 1]) {
  for (let i = 0; i < 240; i++) {
    const p = Traveller.pose({ ...Traveller.create(), run, amount: 1, phase: i / 240 }, 0);
    function capture(face, visibility) {
      const marks = [];
      Traveller.contacts((...values) => marks.push(values), p, 740, 616, face, 1, visibility);
      return marks;
    }
    const right = capture(1, 1), left = capture(-1, 1);
    assert.equal(right.length, left.length);
    assert.equal(capture(1, 0).length, 0);
    for (const [j, [x, y, w, h, alpha]] of right.entries()) {
      assert.ok(Math.abs(x + left[j][0] - 1480) < 1e-7);
      assert.ok(y === 616 && w > h && alpha > 0 && alpha <= 0.5);
    }
    for (const l of p.legs) {
      if (!l.planted) continue;
      const x = 740 + l.anchor + (l.pitch > 0 ? 11.7 : -4.6);
      assert.ok(right.some(([cx,,rx,,opacity]) => Math.abs(x - cx) < rx && opacity > 0.39));
      if (l.pitch < -0.06) heel++;
      if (l.pitch > 0.4) toe++;
    }
    if (p.legs.every(l => !l.planted)) {
      flight++;
      assert.ok(right.every(mark => mark[4] < 0.5));
    }
  }
}
assert.ok(heel && toe && flight);
console.log("PASS heel, toe and airborne shadows", heel, toe, flight);

// Sample three successive frames centred at each of 1000 points around
// the cycle. Bound the change in displacement, not just the maximum speed.
for (const run of [0, 0.25, 0.5, 0.75, 1]) {
  const tick = (170 + 160 * run) / (104 + 64 * run) / 60;
  const sample = phase => Traveller.pose({
    ...Traveller.create(), run, amount: 1, phase: (phase + 2) % 1,
  }, 0);
  let knee = 0, ankle = 0, pitch = 0;
  for (let n = 0; n < 1000; n++) {
    const t = n / 1000;
    const poses = [t - tick, t, t + tick].map(sample);
    for (const i of [0, 1]) {
      const [a,b,c] = poses.map(p => p.legs[i]);
      const delta = field => a[field] - 2*b[field] + c[field];
      knee = Math.max(knee, Math.hypot(delta("kx"), delta("ky")));
      ankle = Math.max(ankle, Math.hypot(delta("x"), delta("y")));
      pitch = Math.max(pitch, Math.abs(delta("pitch")));
    }
  }
  console.log("60 Hz mix", run, "peak displacement change",
    knee.toFixed(3), ankle.toFixed(3), pitch.toFixed(3));
  assert.ok(knee < 2.8 + 1.1 * run);
  assert.ok(ankle < 2.15 + 1.1 * run && pitch < 0.05 + 0.16 * run);
}
