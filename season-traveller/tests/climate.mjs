// Run without a DOM. Record drawing calls, including both head transforms.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const files = ["tale", "traveller", "journey", "shores", "company", "weather", "skies"];
const code = files.map(n =>
  readFileSync(new URL("../src/" + n + ".js", import.meta.url), "utf8")
).join("\n");
const { Traveller, Company, Shores, Weather, Skies } = runInNewContext(
  code + "\n;({Traveller, Company, Shores, Weather, Skies})",
  { SpringSound: { footstep() {} }, Path2D: class { moveTo() {} lineTo() {} bezierCurveTo() {}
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

// Measure the painted eye and hat with the same affine transforms as Canvas.
function painter(sample) {
  let mat = [1,0,0,1,0,0];
  const stack = [];
  function transform(a,b,c,d,x,y) {
    const [A,B,C,D,X,Y]=mat;
    mat=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*x+C*y+X,B*x+D*y+Y];
  }
  const point=(x,y)=>[mat[0]*x+mat[2]*y+mat[4],mat[1]*x+mat[3]*y+mat[5]];
  const g = {
    save() {stack.push(mat);},
    restore() {mat=stack.pop();},
    scale(x,y) {transform(x,0,0,y,0,0);},
    translate(x,y) {transform(1,0,0,1,x,y);},
    rotate(r) {const a=Math.cos(r), b=Math.sin(r); transform(a,b,-b,a,0,0);},
    drawImage(im,u,v,w,h,x,y,dw,dh) { sample(point,x,y,dw,dh); },
    createLinearGradient(){return {addColorStop(){}};},
    roundRect(){},setLineDash(){},fillRect(){},beginPath(){},fill(){},stroke(){},moveTo(){},lineTo(){},clip(){},
    quadraticCurveTo(){},bezierCurveTo(){},closePath(){},ellipse(){},arc(){},
  };
  return {g,stack};
}
function gazeTrace(run, hz, face) {
  const frames = [];
  const {g,stack}=painter((point,x,y)=>{
    if (x===168 && y===6) frames.push([...point(297.2,94.1),...point(267,12)]);
  });
  const m=Traveller.create(), s={x:1500,area:"road"};
  m.face=face;
  for(let i=0;i<3*hz;i++) {
    Traveller.move(m,s,1/hz,face,run,3920);
    Traveller.draw(g,{naturalWidth:1752,naturalHeight:1472},0,m,i/hz,()=>{},null,false,true,s);
    assert.equal(stack.length,0);
  }
  assert.equal(frames.length,3*hz);
  let speed=0, acceleration=0, height=0;
  const loop=frames.slice(hz);
  for (let i=2;i<loop.length;i++) {
    const [a,b,c]=[loop[i-2],loop[i-1],loop[i]];
    speed=Math.max(speed,Math.abs(c[1]-b[1])*hz);
    acceleration=Math.max(acceleration,Math.abs(c[1]-2*b[1]+a[1])*hz*hz);
    height=Math.max(height,616-c[3]);
  }
  const spread=k=>Math.max(...loop.map(f=>f[k]))-Math.min(...loop.map(f=>f[k]));
  return [spread(1),spread(3), speed,acceleration,height,spread(0)];
}
for (const fast of [false,true]) for (const hz of [30,60,120]) {
  const values=gazeTrace(fast,hz,1), mirrored=gazeTrace(fast,hz,-1);
  const [eye,hat,speed,acceleration,height,width]=values;
  assert.ok(values.every((n,i)=>Math.abs(n-mirrored[i])<1e-5));
  assert.ok(height < 130 && width < 2.5);
  assert.ok(eye > (fast?3:1) && eye < (fast?4:1.3));
  assert.ok(hat < (fast?3.7:1.2));
  assert.ok(speed < (fast?47:12) && acceleration < (fast?1150:230));
  console.log("Sight",fast,hz,...values.map(n=>n.toFixed(3)));
}

// Check the transformed sprite corners at walk, run, turn and rest.
function envelope(partner,face,run) {
  let bounds, maximum=0, frames=0;
  const {g,stack}=painter((point,x,y,dw,dh)=>{
    for (const i of [x,x+dw]) for (const j of [y,y+dh]) {
      const [px,py]=point(i,j);
      maximum=Math.max(maximum,bounds.left-px,px-bounds.right,bounds.top-py,py-bounds.bottom);
    }
    frames++;
  });
  const s={x:1500,area:"winter",together:true,wait:{x:1450,area:"winter"},
    story:["meet"],thread:{partner:"walking"},clean:true};
  Company.join(s);
  const m=partner?Company.motion:Traveller.create();
  m.face=face;
  for(let i=0;i<480;i++) {
    const dir = i < 120 ? face : i < 180 ? 0 : i < 240 ? face : i<410 ? -face : 0;
    Traveller.move(m,s,1/120,dir,run,3920,80,partner?398:330);
    bounds=Traveller.silhouette(m,partner);
    g.save();
    if(partner) {
      g.translate(0,-Company.walkingGround(s.wait.x-s.x));
      Company.draw(g,{crew:{naturalHeight:2044}},s.wait.x,i/120,s,null,()=>{});
    } else {
      g.translate(0,-616);
      Traveller.draw(g,{naturalWidth:1752,naturalHeight:1472},0,m,i/120,()=>{},null,false,true,s);
    }
    g.restore();
    assert.equal(stack.length,0);
  }
  assert.ok(frames>480 && maximum < 1e-6);
}
for(const p of [false,true])for(const run of [false,true])for(const face of [-1,1])envelope(p,face,run);
console.log("PASS 3840 mirrored protagonist and companion frames within portrait bounds");

// Sample the actual spray and ground marks at common presentation times.
// Repeated renders and changes in frame rate must not re-roll the particles.
function trackTrace(area,hz,fast,face,still=false) {
  const s={area,x:face>0?300:1700,wait:{area,x:250},together:false,skies:false};
  const motion=Traveller.create(), frames=[];
  motion.face=face;
  Company.join(s);
  const g={
    save(){},restore(){},rotate(){},scale(){},fill(){},beginPath(){},stroke(){},
    translate(x,y){frames.push(x,y);},
    ellipse(x,y,w,h,angle){frames.push(x,y,w,h,angle);},
  };
  Weather.step({...s,area:""},null,null,0);
  for(let i=1;i<=3*hz;i++){
    const t=i/hz;
    Traveller.move(motion,s,1/hz,face,fast,2070,90);
    Weather.step(s,motion,null,t,still);
    const {legs}=Traveller.pose(motion,t);
    for (const [k,foot] of legs.entries()) {
      const x=Traveller.footprint(motion,k);
      assert.equal(x!==null,foot.planted);
      if (foot.planted) assert.ok(Math.abs(foot.anchor-x)<1e-6);
    }
    if (i % (hz/5)===0) Weather.tracks(g,area,t,370,still);
  }
  const count=frames.length;
  Weather.step(s,null,null,14,still);
  Weather.tracks(g,area,14,370,still);
  assert.equal(frames.length,count);
  return frames;
}
for (const area of ["road","shoal","autumn","winter"]) {
  const quiet=trackTrace(area,30,true,1,true);
  assert.equal(quiet.length>0,area==="winter" || area==="shoal");
  for (const fast of [false,true]) for (const face of [-1,1]) {
    const ref=trackTrace(area,120,fast,face);
    assert.ok(ref.length>100);
    for (const hz of [15,20,30,60]) {
      const observed=trackTrace(area,hz,fast,face);
      assert.equal(observed.length,ref.length,area+" "+hz+" "+observed.length+" "+ref.length);
      assert.ok(observed.every((x,i)=>Math.abs(x-ref[i])<1e-6),area+" "+hz);
    }
  }
}
console.log("PASS four seasons of footfalls at 15/20/30/60/120 Hz");

// Protect both travellers through the same world, visit and portrait lenses.
let concealed=0, edges=0, far=0, strokes=0;
for (const area of areas) {
  const s={area,x:750,together:true,wait:{x:700,area},story:["meet"],thread:{partner:"walking"}};
  const m=Traveller.create();
  Company.join(s);
  const group=Weather.faces(s,m,200,null);
  assert.equal(group.length,2);
  assert.equal(group[0].y,area==="creek"?543:507);
  assert.equal(Weather.faces({...s,print:true},m,200,null),null);
  for (const k of [1,1.5,2.55]) for (const zoom of [1,2,3]) {
    const crop={x:92,y:61,zoom}, scale=1.5*zoom;
    const matrix={a:k*scale,e:(47-crop.x)*scale,f:(-98-crop.y)*scale};
    const projected=Weather.project(group,matrix,scale,crop);
    for (const [i,p] of projected.entries()) {
      const source=group[i];
      assert.ok(Math.abs(p.x-(source.x*k+47))<1e-6);
      assert.ok(Math.abs(p.y-(source.y*k-98))<1e-6);
      assert.equal(Weather.visibility(projected,p.x,p.y),0);
      for (const distance of [19,24,37,51,56]) {
        const a=Weather.visibility(projected,p.x,p.y+distance*k);
        const b=Weather.visibility(group,source.x,source.y+distance);
        assert.ok(Math.abs(a-b)<1e-6);
      }
    }
  }
  const screen={canvas:{width:1280}, globalAlpha:1,save(){},restore(){},setTransform(){},
    beginPath(){},moveTo(x,y){this.last=[x,y];},lineTo(x,y){
      if(area==="road" || area==="summer") {
        const [a,b]=this.last;
        assert.ok(Weather.visibility(group,(x+a)/2,(y+b)/2)>.009);
        strokes++;
      }
    },stroke(){},rotate(){},scale(){},fill(){},
    check(x,y){
      const a=Weather.visibility(group,x,y);
      if (a===0) {concealed++;assert.equal(this.globalAlpha,0);}
      else if (a<1) {edges++;assert.ok(this.globalAlpha<a);}
      else {far++;assert.ok(this.globalAlpha>.5);}
    },
    translate(x,y){this.check(x,y);},ellipse(x,y){this.check(x,y);},
  };
  for (let i=0;i<80;i++) Skies.foreground(screen,area,i/12,200,1,true,null,group);
}
console.log("Weather protection",concealed,edges,far,strokes);
assert.ok(concealed>20 && edges>100 && far>10000 && strokes>10000);
