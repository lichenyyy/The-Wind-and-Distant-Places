import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const sources = ["tale","traveller","journey","shores","rubbings","relay","lantern","birds","finds","wildlife","wind","fish","seven","chapter","guide","company","atlas","circuit","skies","weather","shore-life","moments","paths","sandbar","neighbors","spring"];
const code = sources.map(n =>
  readFileSync(new URL("../src/" + n + ".js", import.meta.url), "utf8")
).join("\n");
const { Spring, Weather, Skies, Chapter, Company, Journey, Traveller, Wildlife, Sandbar } = runInNewContext(
  code + "\n;({Spring,Weather,Skies,Chapter,Company,Journey,Traveller,Wildlife,Sandbar})",
  {
    Path2D: class { moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} },
    SpringSound:{footstep(){}},
    document:{createElement:()=>({getContext:()=>context(96,96)})},
  },
);

// Simulate the Canvas command stream, without decoding the paintings.
let commands=0, images=0, frames=0, closeCommands=0, closeShots=0;
function context(w,h) {
  const stack=[];
  let matrix=[1,0,0,1,0,0];
  const noop=(...args)=>{
    for(const value of args)
      if(typeof value==="number" && !Number.isFinite(value)) throw Error("invalid coordinate");
    commands++;
  };
  function transform(a,b,c,d,x,y) {
    const [A,B,C,D,X,Y]=matrix;
    matrix=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*x+C*y+X,B*x+D*y+Y];
    noop(...matrix);
  }
  const gradient={addColorStop:noop};
  const g={
    canvas:{width:w,height:h},globalAlpha:1,
    save(){stack.push([matrix,this.globalAlpha]);},
    restore(){assert.ok(stack.length);[matrix,this.globalAlpha]=stack.pop();},
    scale(x,y){transform(x,0,0,y,0,0);},translate(x,y){transform(1,0,0,1,x,y);},
    rotate(r){const a=Math.cos(r),b=Math.sin(r);transform(a,b,-b,a,0,0);},
    resetTransform(){matrix=[1,0,0,1,0,0];},
    setTransform(...m){matrix=m;noop(...matrix);},transform,
    getTransform(){const [a,b,c,d,e,f]=matrix;return {a,b,c,d,e,f};},
    createRadialGradient(...args){noop(...args);return gradient;},
    createLinearGradient(...args){noop(...args);return gradient;},
    drawImage(image,...args){assert.ok(image);noop(...args);images++;},
    measureText(str){return {width:str.length*12};},
    fillText:noop,fill:noop,lineTo:noop,moveTo:noop,beginPath:noop,closePath:noop,
    bezierCurveTo:noop,quadraticCurveTo:noop,stroke:noop,rect:noop,clip:noop,
    ellipse:noop,arc:noop,roundRect:noop,setLineDash:noop,strokeRect:noop,
    fillRect:noop,clearRect:noop,
    verify(){assert.equal(stack.length,0);noop(...matrix);},
  };
  return g;
}
const art=Object.fromEntries([...Spring.layers,...Object.keys(Chapter.areas),
  "residents","couriers","edges","wildlife"].map(name=>[name,{naturalWidth:2160,naturalHeight:1470}]));
art.poses={naturalWidth:1752,naturalHeight:1472};
art.crew={naturalWidth:1500,naturalHeight:2044};
let phase=0;
for (const area of Object.keys(Chapter.areas)) {
  for (const high of [true,false]) {
    const [lo,hi]=Chapter.bounds(area);
    const s={area,x:(lo+hi)/2-180,quality:high?"high":"low",story:["meet"],thread:{partner:"walking"},
      moments:[], posted:[], cards:[], toys:[], flying:[], visits:[], together:true,
      wait:{area,x:(lo+hi)/2-230},skyAmount:1,skies:true,found:[area]};
    const m=Traveller.create();
    Company.join(s);
    const ctx=high?context(1920,1080):context(1280,720);
    const draw=(visit,crop)=>{
      const old=commands;
      const layer=images;
      s.clean=!!crop;
      const cam=Chapter.cam(area,s.x);
      const faces=Spring.draw(ctx,art,cam,phase,s,m,visit,null,crop);
      assert.equal(faces.length,2);
      Skies.foreground(ctx,area,phase,cam,s.skyAmount,true,crop,faces);
      assert.ok(images-layer>=10,area);
      const matrix=ctx.getTransform();
      const view=Weather.viewport(matrix,ctx.canvas.width,ctx.canvas.height);
      const point=(x,y)=>[x*matrix.a+matrix.e,y*matrix.d+matrix.f];
      for(const [x,y] of [[view.left,view.top],[view.right,view.bottom]]) {
        const [px,py]=point(x,y);
        assert.ok(Math.min(Math.abs(px),Math.abs(px-ctx.canvas.width))<1e-6);
        assert.ok(Math.min(Math.abs(py),Math.abs(py-ctx.canvas.height))<1e-6);
        assert.ok(!Weather.outside(view,x,y,0));
      }
      assert.ok(Weather.outside(view,view.right+33,view.top,32));
      ctx.verify();frames++;
      if(crop){closeShots++;closeCommands+=commands-old;}
    };
    for(let i=0;i<60;i++){
      phase+=1/30;
      Traveller.move(m,s,1/30,i<40?1:-1,i>=14,hi,lo);
      Company.update(s,null,1/30,m);
      Weather.step(s,m,Company.motion,phase);
      if(i%6===0) {
        draw(null,null);
        draw(null,{x:345,y:399,zoom:3});
      }
    }
    const spot=Chapter.stops.find(p=>p.area===area&&p.id!=="letter");
    if(!spot)continue;
    s.x=spot.x;s.wait.x=spot.x-50;
    Company.join(s);
    for(const amount of [.25,.5,1]) {
      const v={...Journey.begin(spot),stage:"enter",pose:amount,time:1,clock:0,depth:amount,zoom:amount};
      draw(v,{x:390,y:275,zoom:2});
    }
  }
}
console.log("Scene draw",frames,images,commands,closeShots,closeCommands);
assert.equal(frames,920);
assert.equal(closeShots,520);
assert.ok(closeCommands<390000);

// No drift from the whistle mark, even when the player faces away or
// sprints past the animal. The photo lens samples the pose without stepping.
let encounters=0;
for (const animal of Wildlife.byId.values()) {
  const {area,x,id}=animal;
  const [lo,hi]=Chapter.bounds(area);
  const mark=x-203;
  for(const hz of [15,30,60,120]) for(const face of [-1,1]) {
    for(const offset of [-100,0,100]) for(const fast of [false,true]) {
      const m=Traveller.create(), s={area,x:mark+offset-face*166,wait:{area,x:mark-50},
        together:true,alertAnimal:id,clean:true,story:["meet"],thread:{partner:"walking"},
        quality:"high",moments:[],flying:[],skyAmount:0};
      m.face=face;
      for (let i=0;i<hz;i++) Traveller.move(m,s,1/hz,face,fast,hi,lo);
      s.x=mark+offset;
      assert.equal(Chapter.nearest(s)?.id,id);
      s.wait.x=s.x-face*50;
      Company.join(s);
      const original=s.wait.x;
      const ctx=context(1920,1080);
      for(let i=0;i<hz*2;i++) {
        Traveller.watch(m,s,1/hz,x);
        Company.update(s,null,1/hz,m,animal);
        assert.equal(s.wait.x,original);
        assert.ok(Company.motion.attention<=m.attention);
        assert.equal(s.x,mark+offset);
        if(i===0 || i===hz) {
          const before=JSON.stringify(m);
          Spring.draw(ctx,art,Chapter.cam(area,s.x),i/hz,s,m);
          assert.equal(JSON.stringify(m),before);
          ctx.verify();
        }
      }
      assert.equal(m.face,1);
      assert.equal(m.attention,1);
      assert.equal(Company.motion.face,Math.sign(x-s.wait.x));
      assert.equal(Company.motion.attention,1);
      assert.equal(m.state,"idle");
      assert.ok(Traveller.pose(m,0).legs.every(l=>l.planted));
      for(let i=0;i<hz*.25;i++) {
        Traveller.move(m,s,1/hz,1,false,hi,lo);
        Company.update(s,null,1/hz,m);
      }
      assert.equal(Company.motion.attention,0);
      assert.equal(m.attention,0);
      assert.ok(s.x>mark+offset);
      encounters++;
    }
  }
}
assert.equal(encounters,192);
console.log("PASS",encounters,"whistle stops, turns, portraits and departures");

// Approach in formation, whistle in mid-stride, then ask the companion
// to remain where they are. No automatic turn or step may move that mark.
let pairs=0;
for (const animal of Wildlife.byId.values()) {
  const {area,x}=animal;
  for (const hz of [15,30,60,120]) for (const face of [-1,1]) {
    const s={area,x:x-203-face*295,together:true};
    s.wait={area,x:s.x-face*50};
    const m=Traveller.create();
    m.face=face;
    Company.join(s);
    for (let i=0;i<hz;i++) {
      Traveller.move(m,s,1/hz,face,true,2070,90);
      Company.update(s,null,1/hz,m);
    }
    const mark=s.x;
    assert.equal(Chapter.nearest(s)?.id,animal.id);
    for(let i=0;i<3*hz;i++) {
      Traveller.watch(m,s,1/hz,x);
      Company.update(s,null,1/hz,m,animal);
      assert.equal(s.x,mark);
      assert.ok(Math.abs(s.x-s.wait.x)<90);
    }
    assert.ok(Math.abs(Math.abs(s.x-s.wait.x)-50)<3.1);
    assert.equal(Company.motion.attention,1);
    assert.equal(Company.motion.face,1);
    const waiting=s.wait.x;
    s.together=false;
    for(let i=0;i<hz;i++) Company.update(s,null,1/hz,m,animal);
    assert.equal(s.wait.x,waiting);
    assert.equal(Company.motion.attention,0);
    pairs++;
  }
}
console.log("PASS",pairs,"running pairs and wait marks");

// A short look back on either side of the sandbar must not make him retreat.
for (const hz of [13,30,60,120]) for (const face of [1,-1]) {
  const s={area:"shoal",x:1110,together:true,wait:{area:"shoal",x:1110-face*50},
    thread:{active:"H5-water",beat:1,done:["H4"]}};
  const m=Traveller.create();
  m.face=face;
  Company.join(s);
  const walk=(dir,seconds)=>{
    for(let i=0;i<Math.round(seconds*hz);i++){
      Traveller.move(m,s,1/hz,dir,false,2070,90);
      Company.update(s,null,1/hz,m);
      Sandbar.step(s,m,1/hz);
    }
  };
  walk(0,.6);
  assert.equal(s.wait.x,1110-face*50);
  walk(face,1.5);
  walk(0,.8);
  const mark=s.wait.x;
  walk(-face,.36);
  walk(0,1);
  assert.ok(Sandbar.turned && Math.abs(s.wait.x-mark)<1);
  assert.ok((s.x-s.wait.x)*face>35, [hz,face,s.x,s.wait.x]);
  assert.equal(m.face,-face);
  assert.equal(Company.motion.face,face);
  assert.equal(Company.motion.speed,0);
  s.together=false;
  walk(0,.2);
  assert.ok(!Sandbar.turned && !Sandbar.walking(s));
}
console.log("PASS H5 look back and hold, both directions at four frame rates");
