// Geometry, migrations and following are deterministic and have no DOM requirements.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const sources = ["tale", "traveller", "journey", "shores", "rubbings", "relay", "lantern", "birds", "finds", "wildlife", "wind", "fish", "seven","chapter", "guide", "company", "atlas", "circuit"].map(
  (name) =>
    readFileSync(new URL("../src/" + name + ".js", import.meta.url), "utf8"),
);
const { Traveller, Chapter, Shores, Company, Atlas, Journey, Guide, Circuit, Fish, Seven } = runInNewContext(
  sources.join("\n") + "\n;({Traveller,Chapter,Shores,Company,Atlas,Journey,Guide,Circuit,Fish,Seven})",
  { Path2D: class {} },
);

const regions = Object.keys(Chapter.areas);
assert.equal(regions.length, 20);
let total = 0;
for (const area of regions) {
  const [lo, hi] = Chapter.bounds(area);
  total += hi - lo;
  const entries = Chapter.gates.filter(g => g.area === area).map(g => g.x).sort((a,b) => a-b);
  for (let i=1; i<entries.length; i++) {
    assert.ok(entries[i]-entries[i-1] >= (area === "quay" ? 175 : area === "road" ? 470 : area === "ferry" ? 300 : 570));
  }
  const seen = new Set([area]);
  for (const current of seen) {
    for (const gate of Chapter.gates.filter((p) => p.area === current)) {
      seen.add(gate.to);
      assert.equal(Chapter.nearest({ area: current, x: gate.x }).to, gate.to);
      if (Shores.wide(current) || Shores.wide(gate.to)) {
        const back = Chapter.nearest({ area: gate.to, x: gate.y });
        assert.equal(back.to, current);
        assert.equal(back.y, gate.x);
        continue;
      }
      assert.deepEqual(
        Atlas.position(current, gate.x),
        Atlas.position(gate.to, gate.y),
      );
    }
  }
  assert.equal(seen.size, regions.length);
}
assert.equal(total, 8440 + 15 * 1980);
for (const area of Shores.hidden.map(card=>card.area)) {
  const [west,east]=Chapter.gates.filter(g=>g.area===area);
  assert.equal(west.to,east.to);
  // The opposite gate has the same name but is not the instructed exit.
  const target=Guide.places.find(p=>p.area===west.to && p.x<west.y);
  const s={area,x:west.x,guide:target.id,story:[]};
  assert.equal(Guide.next(s).step,west);
  assert.doesNotMatch(Guide.describe(s,east),/按 E/);
}
for (const [area, id, x, r] of Shores.stops) {
  for (const offset of [-r, 0, r]) assert.equal(Chapter.nearest({area, x:x+offset}).id, id);
  for (const together of [true,false]) {
    const key = Chapter.choose({ area,together }, {spot:{id}});
    assert.ok(Chapter.scenes[key]);
    if (!together) assert.ok(!Chapter.scenes[key].slice(1).some(line => line[1] === "时屿"));
  }
}
assert.equal(Chapter.nearest({ area:"mill", x:1758 }).kind, "mail");
for (const offset of [-108,108]) assert.equal(Chapter.nearest({area:"mill",x:1758+offset}).id,"millBox");
const roadGates = Chapter.gates.filter(gate => gate.area === "road");
for (const gate of roadGates)
  for (const spot of Journey.stops)
    assert.ok(
      Math.abs((spot.trigger ?? spot.x) - gate.x) > spot.radius + Chapter.gateRadius("road"),
      gate.title + " overlaps " + spot.id,
    );
const bad = { x: 301, moments: [] };
Chapter.restore(bad, {
  story: ["meet", "echo", "summit", "__proto__"],
  together: true,
  area: "toString",
  wait: { area: "quay", x: "500" },
  pictures: [null, { area: "road", data: "invalid" }],
});
assert.equal(bad.together, false);
assert.equal(bad.area, "road");
assert.equal(bad.story.length + bad.pictures.length, 0);
const migrated = { x: 3120, moments: ["peony"] };
Chapter.restore(migrated, {});
assert.ok(migrated.story.includes("flower"));
assert.equal(migrated.x, 3120);
for (const hz of [20, 30, 60, 120]) {
  const s = {
      x: 1450,
      area: "road",
      wait: { area: "road", x: 1370 },
      together: true,
    },
    m = Traveller.create();
  Company.join(s);
  assert.equal(s.wait.x, 1370);
  let peak = 0;
  for (const [direction, run, seconds] of [
    [1, false, 3],
    [1, true, 3],
    [-1, true, 4],
    [0, false, 2],
    [1, false, 1],
    [-1, true, 1],
    [0, false, 2],
  ]) {
    for (let i = 0; i < seconds * hz; i++) {
      Traveller.move(m, s, 1 / hz, direction, run, 3920);
      const before = s.wait.x;
      Company.update(s, null, 1 / hz, m);
      peak = Math.max(peak, Math.abs(s.wait.x - s.x));
      assert.ok(Math.abs(s.wait.x - before) <= 398 / hz + 0.001);
    }
    if (!direction)
      assert.ok(
        Math.abs(s.x - s.wait.x) >= 45 && Math.abs(s.x - s.wait.x) < 56,
      );
  }
  assert.ok(peak < 190);
  console.log("Companion", hz, "Hz, max separation", peak.toFixed(2));
}
console.log(
  "PASS routes, map alignment, migration, story dependencies, reversals",
);

// A route may only use gates that actually work from the walking lane.
// Walk simulated gates from both ends and the midpoint of every area.
{
  const state={finds:["sail"],story:[]};
  Guide.select(state,"seaArch","find");
  assert.match(Guide.label(state,Guide.resolve(state.guide,state)),/1 \/ 3/);
  assert.equal(Guide.finish(state,"seaArch","note"),false);
  assert.equal(Guide.finish(state,"roseWindow","find"),false);
  assert.equal(Guide.finish(state,"seaArch","find"),true);
  assert.equal(state.guideAction,undefined);
  for (const [id,action] of [["wake","find"],["seaArch","bird"],["dipper","lamp"],
      ["wake","rub"],["seaArch","__proto__"],["seaArch",["note"]]]) {
    Guide.select(state,id,action);
    assert.equal(state.guide,id);
    assert.equal(state.guideAction,undefined);
  }
  Guide.select(state,"wake","bird");
  Guide.select(state,"__proto__","bird");
  assert(!state.guide && !state.guideAction);
}
let walks=0;
const starts=new Map();
const story=["ticketCut","wick","tassel","bamboo"];
assert.equal(Guide.resolve("fourLights",{story:[]}),undefined);
assert.equal(Guide.resolve("__proto__",{story}),undefined);
for (const dest of Guide.places) {
  for (const area of regions) {
    const [lo,hi]=Chapter.bounds(area);
    for (const x of [lo,(lo+hi)/2,hi]) {
      const current={area,x,guide:dest.id,story,thread:{partner:"unmet"}};
      const start=area+"@"+x;
      if (!starts.has(start)) starts.set(start,Guide.costsFrom(current));
      assert.equal(starts.get(start)(dest.id),Guide.next(current).cost,start+" → "+dest.id);
      const used=new Set();
      while (true) {
        const {step}=Guide.next(current);
        assert.equal(step.area,current.area);
        assert(!used.has(step),"repeated gate going to "+dest.id);
        used.add(step);
        current.x=step.x;
        const near=Chapter.nearest(current);
        if (!step.to) {
          assert.equal(near?.id,dest.chat||dest.id,dest.id);
          assert.match(Guide.describe(current,near),/到了/);
          assert.equal(Guide.steering(Guide.next(current),near,current.x),0);
          break;
        }
        assert.equal(near?.to,step.to);
        assert.equal(near.x,step.x);
        assert.match(Guide.describe(current,near),/按 E/);
        assert.equal(Guide.steering(Guide.next(current),near,current.x),0);
        current.area=near.to;
        current.x=near.y;
      }
      walks++;
    }
  }
}
console.log("PASS",walks,"walking routes and matching forward costs across all twenty areas");

assert.deepEqual(Object.keys(Circuit.stops).sort(),regions.sort());
for (const area of regions) {
  const state={area,x:Chapter.bounds(area)[0],found:[area],story:[],together:true};
  for (const target of regions) {
    const node=Circuit.destination(target,state);
    if (area===target) {
      assert.equal(node.action,"所在");
      continue;
    }
    assert.equal(Guide.resolve(node.id,state).area,target);
    const way=Circuit.trace({...state,guide:node.id});
    assert.ok(way.size>0 && way.size<=regions.length);
    for(const edge of way)
      assert.ok(Chapter.gates.some(g=>edge===g.area+"-"+g.to));
    const destination=Circuit.destination(target,{...state,found:regions});
    const [lo,hi]=Chapter.bounds(target);
    assert.ok(destination.x>=lo && destination.x<=hi);
  }
}
console.log("PASS 20 stops, 380 guided walks and 380 return positions");

// Check approach and overshoot with the game's real acceleration, braking,
// shortest-path planner, gate priority and the slowest allowed simulation tick.
let approaches=0;
for (const dest of Guide.places) {
  for (const start of Chapter.bounds(dest.area)) {
    for (const fast of [false,true]) {
      const current={area:dest.area,x:start,guide:dest.id,story,thread:{partner:"unmet"}};
      const m=Traveller.create();
      const [lo,hi]=Chapter.bounds(current.area);
      let brake=false;
      for (let i=0;i<500;i++) {
        const route=Guide.next(current);
        const dir=brake?0:Guide.steering(route,Chapter.nearest(current),current.x);
        if (!dir) {
          if (route.step.to) {
            assert(Guide.atStep(route,Chapter.nearest(current)));
            break;
          }
          brake=true;
        }
        Traveller.move(m,current,.08,dir,fast,hi,lo);
        if (!m.speed && brake) {
          assert.equal(Chapter.nearest(current)?.id,dest.chat||dest.id,dest.id);
          break;
        }
        assert(i<499,dest.id);
      }
      approaches++;
    }
  }
}
console.log("PASS",approaches,"guided approaches with braking at 80 ms");
// The partner's feet and shadow must remain planted while the vista replays.
for (const card of Shores.stamps) {
  const spot=Guide.resolve(card.id,{});
  for (const dt of [0.08,1/15,1/20,1/30,1/60,1/120]) {
    for (const delta of [-135,-50,50,135]) {
      const state={together:true,x:spot.x,area:spot.area,wait:{area:spot.area,x:spot.x+delta}};
      Company.join(state);
      const pose={stage:"stay",spot,pose:1};
      for(let i=0;i<Math.ceil(3/dt);i++)Company.update(state,pose,dt);
      const x=state.wait.x;
      assert(Math.abs(x-spot.x-64)<3.1,[card.id,dt,delta,x]);
      for(let i=0;i<Math.ceil(5/dt);i++) {
        Company.update(state,pose,dt);
        assert.equal(state.wait.x,x,[card.id,dt,delta].join(" "));
      }
    }
  }
}
console.log("PASS 96 companion positions held steady at four vistas");

// A passing pair should give each other room without the follower sprinting
// head-on, then snapping away in depth. Include low frame rates and C to wait.
let widest = 0, fastest = 0;
for (const hz of [15, 20, 30, 60, 120]) {
  for (const fast of [false, true]) {
    for (const side of [-1, 1]) {
      const s = {area:"road", x:1410, wait:{area:"road",x:1410+side*50},together:true};
      const m = Traveller.create();
      Company.join(s);
      let y = Company.walkingGround(side * 50);
      for (const [dir, seconds] of [[1,2],[-1,2],[1,1],[0,2],[1,1],[0,2]]) {
        for (let i=0;i<seconds*hz;i++) {
          const before = s.wait.x;
          Traveller.move(m,s,1/hz,dir,fast,3920);
          Company.update(s,null,1/hz,m);
          const ground = Company.walkingGround(s.wait.x-s.x);
          fastest = Math.max(fastest, Math.abs(ground-y)*hz);
          widest = Math.max(widest, Math.abs(s.wait.x-s.x));
          y = ground;
          if (!dir && i>hz) assert.equal(s.wait.x,before);
        }
        if (!dir) assert.ok(Math.abs(Math.abs(s.wait.x-s.x)-50)<3.1);
      }
      for (let i=0;i<hz;i++) {
        Traveller.move(m,s,1/hz,1,true,3920);
        Company.update(s,null,1/hz,m);
      }
      const mark=s.wait.x;
      s.together=false;
      for (let i=0;i<2*hz;i++) {
        Traveller.move(m,s,1/hz,-1,true,3920);
        Company.update(s,null,1/hz,m);
      }
      assert.equal(s.wait.x,mark);
      assert.equal(Company.motion.state,"idle");
      assert.equal(Company.motion.face,-1);
    }
  }
}
assert.ok(widest < 90 && fastest < 135);
console.log("PASS passing, switching, waiting. Peak gap",widest.toFixed(2),"depth speed",fastest.toFixed(2));
for (const area of regions) {
  const [first,last] = Chapter.bounds(area);
  for (const side of [-1,1]) {
    const x = side<0 ? first+100 : last-100;
    const s={area,x,together:true,wait:{area,x:x-side*50}};
    const m=Traveller.create();
    Company.join(s);
    for (let i=0;i<180;i++) {
      Traveller.move(m,s,1/30,i<48 ? side : 0,true,last,first);
      Company.update(s,null,1/30,m);
      assert.ok(s.wait.x>=first && s.wait.x<=last);
    }
    assert.ok(Math.abs(s.x-s.wait.x+(-side)*50)<3.1);
    assert.equal(Company.motion.state,"idle");
  }
}
console.log("PASS companion at both ends of all twenty maps");

// Hold the direction at an end, or ask a sprinting companion to wait mid-path.
let impacts = 0, air = 0, idle = 0, ankleJump = 0, kneeJump = 0, slipAtEdge = 0;
for (const area of regions) {
  const [lo, hi] = Chapter.bounds(area);
  for (const face of [-1, 1]) {
    for (const speed of [170, 330, 398]) {
      for (const hz of [20, 30, 60, 120]) {
        const wait = speed === 398;
        const boundary = face === 1 ? hi : lo;
        const edge = wait ? (lo + hi) / 2 : boundary;
        const m = Traveller.create();
        m.face = face;
        const s = { x: edge - face * (175 + regions.indexOf(area)*8.31) };
        for (let i=0; i<3*hz && face*(edge-s.x) > 0; i++)
          Traveller.move(m, s, 1/hz, face, speed > 170, hi, lo, speed);
        if (!wait) assert.equal(s.x, edge);
        const mark = s.x;
        impacts++;
        let last = Traveller.pose(m, 0);
        let airborne = last.legs.every(l => !l.planted);
        for (let j = 1; j <= hz/2; j++) {
          Traveller.move(m, s, 1/hz, wait ? 0 : face, !wait, wait ? mark : hi, wait ? mark : lo, speed);
          assert.equal(s.x, mark);
          const p = Traveller.pose(m, 0);
          if (airborne) air = Math.max(air, j / hz);
          airborne = airborne && p.legs.every(l => !l.planted);
          if (m.state !== "idle") idle = Math.max(idle, j / hz);
          for (const [k, l] of p.legs.entries()) {
            const prev = last.legs[k];
            if (prev.planted && l.planted)
              slipAtEdge = Math.max(slipAtEdge, Math.abs(l.anchor - prev.anchor));
            ankleJump = Math.max(ankleJump, Math.hypot(l.x-prev.x, l.y-prev.y)*hz);
            kneeJump = Math.max(kneeJump, Math.hypot(l.kx-prev.kx, l.ky-prev.ky)*hz);
          }
          last = p;
        }
        assert.equal(m.state, "idle");
      }
    }
  }
}
console.log("Boundary test", impacts, air, idle, ankleJump, kneeJump, slipAtEdge);
assert.ok(air <= 0.101 && idle < 0.245 && slipAtEdge < 1e-6);
assert.ok(ankleJump < 700 && kneeJump < 430);

// Replay the same input against steady and uneven presentation clocks.
// Compare both the screen position and the actual distance travelled.
function trackPath(area, frames) {
  const [lo, hi] = Chapter.bounds(area);
  const s = { x: (lo + hi) / 2 - 210 }, m = Traveller.create();
  let camera = Chapter.cam(area, s.x), target = camera;
  const samples = [];
  for (const [dir, run, ticks] of [[1,false,120], [1,true,240], [0,false,48],
      [-1,true,240], [-1,false,120], [0,false,120]]) {
    for (let i=0; i<ticks; i+=24) {
      for (const count of frames) {
        const dt = count / 120;
        Traveller.move(m, s, dt, dir, run, hi, lo);
        const next = Chapter.cam(area, s.x);
        camera = Chapter.followCamera(camera, target, next, dt, false);
        target = next;
        assert.ok(Number.isFinite(camera) && camera >= -1e-6);
      }
      samples.push([s.x, s.x - camera]);
    }
  }
  return samples;
}
let drift = 0, difference = 0;
for (const area of regions) {
  const reference = trackPath(area, Array(24).fill(1));
  for (const pattern of [[8,8,8], [6,6,6,6], [4,4,4,4,4,4], [1,2,8,1,7,5], Array(12).fill(2)]) {
    const samples = trackPath(area, pattern);
    for (const [i, [x, screen]] of samples.entries()) {
      difference = Math.max(difference, Math.abs(reference[i][0]-x));
      drift = Math.max(drift, Math.abs(reference[i][1]-screen));
    }
  }
}
console.log("Camera drift", drift, "travel difference", difference);
assert.ok(drift < 0.7 && difference < 1e-6);
for (const visiting of [true, false]) {
  assert.equal(Chapter.followCamera(95, 88, 90, 0, visiting), 95);
  const end = Chapter.followCamera(95, 88, 90, 0.08, visiting);
  const middle = Chapter.followCamera(95, 88, 88.5, 0.02, visiting);
  assert.ok(Math.abs(end-Chapter.followCamera(middle,88.5,90,0.06,visiting)) < 1e-8);
  assert.ok(end > 90 && end < 95);
}

// Enter while sprinting from either side. Let the coat, arms and bag
// finish moving even while the camera is travelling into a close-up.
let arrivals=0, peak=0, peakStep=0, largest=0, dead=0, residual=0, over=0;
const stops = [...Journey.stops.map(spot=>({...spot,area:"road"})), ...Chapter.stops];
for (const spot of stops) {
  const [first,last]=Chapter.bounds(spot.area);
  for (const hz of [30, 60, 120]) for (const direction of [-1,1]) {
    for (const offset of [-70,-24,0,14,70]) {
      const s={area:spot.area,x:Chapter.clamp(spot.area,spot.x+offset)},m=Traveller.create();
      m.face=direction;
      const target=s.x;
      s.x=Chapter.clamp(spot.area, target-direction*225);
      for (let i=0;i<160 && direction*(target-s.x)>0;i++)
        Traveller.move(m,s,1/120,direction,true,last,first);
      s.x=target;
      const v=Journey.begin(spot);
      let n=0;
      while (v.stage==="approach" && n++ < hz*4) {
        Journey.update(v,m,s,1/hz,()=>{});
        if(s.x<first || s.x>last)over++;
      }
      if(v.stage==="approach"){dead++;continue}
      arrivals++;
      peak=Math.max(peak,n/hz);
      let p=Traveller.visitPose(m,0,0);
      largest=Math.max(largest,Math.abs(p.arm),Math.abs(p.lean),Math.abs(p.load),Math.abs(p.cloth));
      const mark=s.x;
      for(let i=0;i<hz;i++) {
        Journey.update(v,m,s,1/hz,()=>{});
        assert.equal(s.x,mark);
        const q=Traveller.visitPose(m,i/hz,v.depth);
        for(const key of ["arm","elbow","lean","load","cloth"])
          peakStep=Math.max(peakStep,Math.abs(q[key]-p[key])*hz);
        p=q;
      }
      const q=Traveller.pose(m,0);
      residual=Math.max(residual,Math.abs(q.arm),Math.abs(q.lean),Math.abs(q.load),Math.abs(q.cloth));
    }
  }
}
console.log("visits", arrivals, peak, largest, residual, dead, over, peakStep);
assert.ok(arrivals===stops.length*30 && peak < 1.5 && !dead && !over);
assert.ok(largest>0.1 && residual===0 && peakStep < 12);
for (const sign of [-1,1]) {
  const m=Traveller.create(), s={x:400};
  m.gaze=sign;
  const v=Journey.begin(Chapter.nearest({area:"road",x:400}));
  Journey.update(v,m,s,1/60,()=>{});
  assert.equal(v.stage,"enter");
  for (let i=0;i<12;i++) Journey.update(v,m,s,1/60,()=>{});
  assert.ok(Math.abs(m.gaze)<1e-6);
  v.stage="leave";
  while(v.progress>0) Journey.update(v,m,s,1/60,()=>{});
  assert.equal(s.x,400);
  assert.deepEqual(Traveller.visitPose(m,2,0),Traveller.pose(m,2));
}

// A slow area load keeps the source mark. A failed trip should be safe
// to reverse with no residual speed once the 320 ms fade has completed.
let approachesHeld=0;
for(const gate of Chapter.gates) for(const hz of [15,30,60,120]) {
  for(const face of [-1,1]) {
    const [first,last]=Chapter.bounds(gate.area);
    const m=Traveller.create(), s={x:1000};
    m.face=face;
    Traveller.move(m,s,.8,face,true,3920);
    s.x=gate.x;
    for(let i=0;i<Math.ceil(.32*hz);i++){
      Traveller.stopAtMark(m,s,1/hz);
      assert.equal(s.x,gate.x);
    }
    assert.equal(m.state,"idle");
    assert.ok(Traveller.pose(m,0).legs.every(l=>l.planted));
    const away=gate.x<(first+last)/2?1:-1;
    Traveller.move(m,s,.5,away,false,last,first);
    assert.ok((s.x-gate.x)*away>30);
    approachesHeld++;
  }
}
console.log("PASS",approachesHeld,"settled gate approaches and returns");

// The travelling sign and the original action share coordinates, never progress.
const episodes=["fishPaper","fishWood","fishChime","fishLight"];
const stands=["bloom","sketch","halt","lanterns"];
for (let mask=0;mask<32;mask++) {
  const history=["meet",...episodes].filter((id,i)=>mask&(1<<i));
  const state={moments:[],area:"road",x:883};
  Chapter.restore(state,{version:4,story:history,together:true,fishInk:["plum"]});
  let n=0;
  if (mask&1) while (n<4 && history.includes(episodes[n])) n++;
  assert.equal(Fish.count(state),n);
  assert.equal(state.fishInk,"tide");
  assert.deepEqual([...state.story].filter(k=>episodes.includes(k)),episodes.slice(0,n));
  for (const [i,id] of stands.entries()) {
    const open=!!(mask&1) && i<=n;
    Guide.select(state,id,"sign");
    assert.equal(state.guideAction,open&&!i?"sign":undefined);
    const stop=Guide.resolve(id,state);
    assert.equal(!!Fish.offer(state,stop),open);
    if (!open) continue;
    state.thread.done=Seven.order.slice(0,15);
    Guide.select(state,id,"sign");
    assert.equal(state.guideAction,"sign");
    state.thread.done=["S1"];
    assert.equal(Fish.offer(state,stop).seq,episodes[i]);
    assert.equal(Guide.finish(state,id,"note"),false);
    assert.equal(Guide.finish(state,id,"sign"),true);
  }
}
console.log("PASS 32 sign histories, saved tint validation and shared destinations");

for(const [limit,n] of [1,5,10,15].entries()) {
  for (const [i,from] of Shores.ports.entries()) {
    const s={thread:{done:Seven.order.slice(0,n)},area:from.area};
    for (const [j,to] of Shores.ports.entries())
      assert.equal(Seven.route(s,to.area),j>limit?"locked":Math.abs(i-j)>1?"change":"go");
    assert.equal(Seven.open(s,"peak"),false);
  }
}
console.log("PASS 64 shore combinations and early summit locks");
