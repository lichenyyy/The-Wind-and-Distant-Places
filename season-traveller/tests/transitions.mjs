// Contact accuracy across non-periodic movement. Use WIND_RIG_ROOT to replay an
// older rig against the same inputs and compare its reported road distances.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";

const source = process.env.WIND_RIG_ROOT
  ? resolve(process.env.WIND_RIG_ROOT, "src/traveller.js")
  : new URL("../src/traveller.js", import.meta.url);
const { create, move, pose, blink, turnFront } = runInNewContext(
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

// Compare the same wall clock times sampled at three rates. Reading the
// pose again for a photo, a reflection or a footprint must not integrate it.
function upperBody(hz) {
  const s = { x: 400 }, m = create(), frames = [];
  for (const [dir, fast] of [[1,false], [1,true], [1,false], [-1,true], [0,false]]) {
    for (let i = 1; i <= hz; i++) {
      move(m, s, 1 / hz, dir, fast, 4000);
      const p = pose(m, i / hz);
      if (i % (hz / 30) !== 0) continue;
      const sample = [p.arm, p.elbow, p.lean, p.load, p.cloth];
      assert.ok(sample.every(Number.isFinite));
      assert.ok(Math.abs(p.lean) < 0.3 && Math.abs(p.load) < 1.5);
      assert.deepEqual(p, pose(m, i / hz));
      frames.push(sample);
    }
  }
  assert.equal(m.upper, null);
  return frames;
}
const reference = upperBody(120);
for (const rate of [30, 60]) {
  const frames = upperBody(rate);
  for (const [i, sample] of frames.entries())
    assert.ok(sample.every((v, j) => Math.abs(v - reference[i][j]) < 1e-8));
}
assert.ok(reference.some(([arm, elbow]) => Math.abs(arm - elbow) > 0.2));
assert.ok(reference.some(([, , , , cloth], i) => i > 127 && cloth > 0.05));
console.log("PASS shoulder, elbow, lean, pack and cloth at 30/60/120 Hz");

const m = create(), s = { x: 400 };
for (let i = 0; i < 240; i++) move(m, s, 1/60, 0, false, 4000);
assert.equal(m.gaze, 1);
assert.equal(s.x, 400);
move(m, s, 1/60, 1, true, 4000);
assert.ok(m.gaze > 0.9 && m.gaze < 1);
for (let i = 0; i < 15; i++) move(m, s, 1/60, 1, true, 4000);
assert.equal(m.gaze, 0);
let closed = 0, partner = 0;
for (let i = 0; i < 17.4 * 120; i++) {
  const a = blink(i/120), b = blink(i/120, true);
  assert.ok(a>=0 && a<=1 && b>=0 && b<=1);
  if (a>0.8) closed++;
  if (b>0.8) partner++;
  assert.ok(!a || !b);
}
assert.ok(closed>30 && partner>30);
console.log("PASS blink timing, gaze and return to movement");

// Release during a stride, then resume before both boots settle. A sprint
// may still carry the character briefly through the air while slowing.
let resumes = 0, hovering = 0, slip = 0, knee = 0, ankle = 0;
for (const running of [false, true]) {
  for (let phase = 0; phase < 80; phase++) {
    for (let pause = 1; pause <= 33; pause++) {
      const m = create(), s = { x: 120 };
      const tick = (dir, fast) => move(m, s, 1/120, dir, fast, 4000);
      for (let i=0; i<80+phase; i++) tick(1, running);
      for (let i=0; i<pause; i++) tick(0, false);
      let last = pose(m, 0);
      if (m.state !== "stop" || m.speed >= 155 || !last.legs.some(l => l.planted)) continue;
      resumes++;
      for (let i=0; i<26; i++) {
        const x = s.x;
        tick(1, false);
        const p = pose(m, i/120);
        if (p.legs.every(l => l.sole > 0.4)) hovering++;
        for (const [j, l] of p.legs.entries()) {
          const old = last.legs[j];
          if (old.planted && l.planted)
            slip = Math.max(slip, Math.abs(x + old.anchor - s.x - l.anchor));
          ankle = Math.max(ankle, Math.hypot(l.x-old.x, l.y-old.y));
          knee = Math.max(knee, Math.hypot(l.kx-old.kx, l.ky-old.ky));
        }
        last = p;
      }
    }
  }
}
console.log("Interrupted stops", resumes, "both soles clear", hovering, "peak slip", slip);
assert.ok(resumes >= 3600 && hovering < 350 && slip < 1e-5 && knee < 5 && ankle < 8);

// At the switch from the side drawing to the front, the trailing foot
// should already be beneath the waist. Cover short taps and long sprints.
let switches=0, widestStance=0, crossStep=0, slipAtTurn=0;
for (const hz of [30,60,120]) for (const speed of [170,330,398]) {
  for(let i=0;i<120;i++) {
    const m=create(), s={x:1600}, face=i%2 ? 1 : -1;
    m.face=face;
    for(let j=0;j<i+1;j++) move(m,s,1/120,face,speed!==170,3920,80,speed);
    let last=pose(m,0);
    for(let j=0;j<hz;j++) {
      const x=s.x;
      move(m,s,1/hz,-face,speed!==170,3920,80,speed);
      const next=pose(m,0);
      if (turnFront(m.turn,m.settle)>=0.31) {
        for(const leg of last.legs) {
          const width=Math.abs(leg.anchor);
          if(width>widestStance)widestStance=width;
        }
        switches++;
        break;
      }
      for(const [k,l] of next.legs.entries()) {
        const prev=last.legs[k];
        if(prev.planted && l.planted) slipAtTurn=Math.max(slipAtTurn,Math.abs((s.x-x)*face+l.anchor-prev.anchor));
        crossStep=Math.max(crossStep,Math.hypot(l.x-prev.x,l.y-prev.y)*hz);
      }
      last=next;
    }
  }
  console.log("Last profile before pivot",hz,speed,widestStance.toFixed(3));
  assert.ok(widestStance < 820/hz);
  widestStance=0;
}
assert.equal(switches,1080);
assert.ok(crossStep < 950 && slipAtTurn < 1e-6);
console.log("PASS 1080 grounded pivots");

// End a turn or acceleration mid-frame. Compare at 100 ms intervals.
function mixedRate(rates) {
  const m=create(), s={x:800}, frames=[];
  let n=0;
  for(const [dir,run,tenths] of [[1,false,8],[1,true,18],[1,false,6],
      [1,true,7],[-1,true,16],[0,false,7]]) {
    for(let i=0;i<tenths;i++) {
      for(let left=0.1;left>1e-9;) {
        const dt=Math.min(left,1/rates[n++%rates.length]);
        move(m,s,dt,dir,run,4000);
        left-=dt;
      }
      frames.push([s.x,m.turn,m.speed,pose(m,0)]);
    }
  }
  return frames;
}
const baseline=mixedRate([120]);
let error=0, footError=0;
for(const rates of [[59.94],[75],[90],[100],[144],[165],[240],[23,25,37,41,16,40,27,87]]) {
  for(const [i,[x,turn,speed,p]] of mixedRate(rates).entries()) {
    const [position,progress,velocity,q]=baseline[i];
    error=Math.max(error,Math.abs(x-position));
    assert.ok(Math.abs(turn-progress)<1e-7 && Math.abs(speed-velocity)<1e-6);
    for (const [k,foot] of p.legs.entries()) {
      const ref=q.legs[k];
      footError=Math.max(footError,Math.hypot(foot.x-ref.x,foot.y-ref.y));
    }
  }
}
console.log("Refresh rates up to 240 Hz, route error",error,"ankle error",footError);
assert.ok(error<1e-6 && footError<1.6);
for (const face of [-1,1]) {
  const m=create(), s={x:530};
  m.face=face;
  move(m,s,.19,-face,false,2000);
  assert.equal(s.x,530);
  assert.equal(m.turn,0);
  assert.equal(m.face,-face);
  move(m,s,.01,-face,false,2000);
  assert.ok(Math.abs(s.x-(530-face*.0775))<1e-8);
}
