// Run without a DOM. Record drawing calls, including both head transforms.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const files = ["tale", "traveller", "journey", "shores", "company"];
const code = files.map(n =>
  readFileSync(new URL("../src/" + n + ".js", import.meta.url), "utf8")
).join("\n");
const { Traveller, Company, Shores } = runInNewContext(
  code + "\n;({Traveller, Company, Shores})",
  { Path2D: class { moveTo() {} lineTo() {} bezierCurveTo() {}
      quadraticCurveTo() {} closePath() {} } },
);

const areas = ["road", "pavilion", "ridge", "quay", "square", ...Object.keys(Shores.areas)];
assert.equal(areas.length, 20);
let samples = 0;
for (const area of areas) {
  for (const skyAmount of [0, 0.5, 1]) {
    const scene = {area, skyAmount};
    for (let i = 0; i < 420; i++) {
      const a = Traveller.climate(scene, i/60, 1);
      const b = Traveller.climate(scene, i/60, -1);
      assert.ok(a.wind === -b.wind && Math.abs(a.wind) < 0.9);
      assert.equal(a.cold, ["winter","peak","onsen","falls"].includes(area));
      if (area === "glasshouse" || area === "grotto") assert.equal(a.wind, 0);
      const still = Traveller.climate({...scene, still:true}, i/60, 1);
      assert.equal(still.wind, 0);
      assert.equal(still.cold, false);
      samples++;
    }
  }
}

function trace(area, t, still=false, clean=false, run=false) {
  const stack = [], clouds = [], angles = [];
  const gradient = {addColorStop() {}};
  const g = {
    globalAlpha: 1,
    save() { stack.push(this.globalAlpha); },
    restore() { assert.ok(stack.length); this.globalAlpha = stack.pop(); },
    translate(x,y) { assert.ok(Number.isFinite(x+y)); },
    rotate(a) { assert.ok(Number.isFinite(a)); angles.push(a); },
    scale(x,y) { assert.ok(Number.isFinite(x*y)); },
    createLinearGradient() { return gradient; },
    createRadialGradient(x,y,r0,x1,y1,r1) {
      assert.ok(x > r1 && x === x1 && y === y1 && y < 0 && r0 === 0);
      assert.ok(this.globalAlpha > 0 && this.globalAlpha <= 1);
      clouds.push([x,y,r1,this.globalAlpha]);
      return gradient;
    },
    fillRect() {}, roundRect() {}, fill() {}, stroke() {}, clip() {}, drawImage() {},
    beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    bezierCurveTo() {}, setLineDash() {}, closePath() {}, ellipse() {}, arc() {},
  };
  const s = {area, x:500, together:true, wait:{area,x:450},
    thread:{partner:"walking"}, story:["meet"], still, clean, skyAmount:1};
  const m = Traveller.create();
  Company.join(s);
  if (run) {
    for (const body of [m, Company.motion]) {
      body.amount = body.run = 1;
      body.phase = 0.25;
    }
  }
  Company.draw(g, {crew:{naturalHeight:2044}}, 0, t, s, null, ()=>{});
  const companion = clouds.length;
  Traveller.draw(g, {naturalWidth:1752,naturalHeight:1472}, s.x, m, t,
    ()=>{}, null, false, clean, s);
  assert.equal(stack.length, 0);
  assert.equal(g.globalAlpha, 1);
  return {companion, hero:clouds.length-companion, clouds, angles};
}
for (const area of areas) {
  const a = trace(area, 0.52);
  assert.deepEqual(a, trace(area, 0.52));
  if (["winter","peak","onsen","falls"].includes(area)) {
    assert.ok(a.hero > 0 && !a.companion);
    assert.ok(trace(area, 2.18).companion > 0);
  } else assert.equal(a.clouds.length, 0);
  for (const flags of [[true,false,false], [false,true,false], [false,false,true]]) {
    for (const t of [0.52,2.18]) assert.equal(trace(area, t, ...flags).clouds.length, 0);
  }
}
const sea = trace("summer",0.8).angles;
assert.ok(trace("autumn",0.8).angles.some((a,i) => a !== sea[i]));
console.log("PASS", samples, "wind samples, paired breaths, still views and portraits");
