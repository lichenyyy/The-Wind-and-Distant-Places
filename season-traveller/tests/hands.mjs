import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const code=["traveller","journey","company","ice"].map(name=>
  readFileSync(new URL("../src/"+name+".js",import.meta.url),"utf8")).join("\n");
const {Traveller,Company,Ice}=runInNewContext(code+"\n;({Traveller,Company,Ice})",{
  Path2D:class{},Chapter:{bounds:()=>[90,2070]},StoryArt:{painters:[]}
});

// The same wrist in buffer space under a mirrored, scaled, rotated shoulder.
for(const scale of [-1.5,-.71,.3,1,1.5])for(const turn of [-.21,0,.43]){
  const a=scale*Math.cos(turn),b=scale*Math.sin(turn),c=-Math.sin(turn),d=Math.cos(turn);
  const g={getTransform:()=>({a,b,c,d,e:92,f:237})};
  for(const x of [-27,-7,0,8,27]){
    const y=21,point={px:a*x+c*y+92,py:b*x+d*y+237};
    const {upper,lower}=Traveller.reach(g,point,19.8,20,1,.12,-.37);
    assert.ok(Math.abs(-19.8*Math.sin(upper)-20*Math.sin(upper+lower)-x)<1e-8);
    assert.ok(Math.abs(19.8*Math.cos(upper)+20*Math.cos(upper+lower)-y)<1e-8);
  }
}
for(const fps of [13,15,24,30,60,120]){
  const s={x:750,area:"winter",thread:{done:["W2","W4"],choices:{}},
    together:true,holding:false,wait:{x:705,area:"winter"}};
  const m=Traveller.create(), solo=Traveller.create(), ref={x:s.x};
  Company.join(s);
  assert.ok(!Company.offer(s,m));
  s.thread.choices.lean=1;
  assert.ok(!Company.offer(s,m));
  s.thread.choices.lean=0;
  assert.ok(Company.offer(s,m));
  s.holding=true;
  let clock=0;
  function walk(dir,run=false){
    const dt=1/fps;
    Traveller.move(m,s,dt,dir,run,2070,90);
    Traveller.move(solo,ref,dt,dir,run,2070,90);
    Company.update(s,null,dt,m);
    Company.hands(s,m,dt);
    assert.equal(s.x,ref.x);
    assert.equal(m.phase,solo.phase);
    return Company.grip(s,m,clock+=dt);
  }
  for(const [dir,len] of [[0,1],[1,2],[0,.6],[-1,3],[1,2],[0,1]]){
    for(let n=0;n<fps*len;n++){
      const hand=walk(dir);
      assert.ok(s.holding);
      if(m.turn || Company.motion.turn)assert.equal(hand,undefined);
      if(hand && hand.reach===1){
        assert.equal(hand.side,Math.sign(s.x-s.wait.x));
        assert.ok(hand.x>Math.min(s.x,s.wait.x) && hand.x<Math.max(s.x,s.wait.x));
      }
      if(n/fps>=1.25 || !dir && n/fps>.5){
        assert.equal(hand?.reach,1);
        assert.equal(hand.lower,s.x===750?0:1);
        if(dir)assert.equal(m.speed,170);
      }
    }
  }
  for(let i=0;i<fps;i++)walk(1,true);
  assert.ok(!s.holding && !Company.grip(s,m,clock) && !Company.offer(s,m));
  assert.equal(m.speed,330);
}
console.log("PASS mirrored wrist, initial choice, stop, walk, pivots, free run at 13/15/24/30/60/120 Hz");

// Reverse again while he is still pivoting. Matching speeds alone would
// leave an 81 px gap with no way to take the offered hand.
for(const side of [-1,1]){
  const s={x:745,area:"winter",thread:{done:["W2","W4"],choices:{lean:0}},
    together:true,holding:true,wait:{x:745-45*side,area:"winter"}};
  const m=Traveller.create();
  m.face=side;
  Company.join(s);
  let farthest=0;
  for(const [direction,count] of [[1,7],[-1,27],[1,9],[-1,42]]){
    for(let i=0;i<count;i++){
      Traveller.move(m,s,.05,side*direction,false,2070,90);
      Company.update(s,null,.05,m);
      Company.hands(s,m,.05);
      farthest=Math.max(farthest,Math.abs(s.x-s.wait.x));
      assert.ok(s.holding);
    }
  }
  assert.ok(farthest>70);
  assert.equal(m.speed,170);
  assert.equal(Company.grip(s,m,4)?.reach,1);
}
console.log("PASS both rapid reversals and catch-up without stopping");

const rect={left:17,top:93,width:640,height:360};
for(const [shape,points] of [
  [0,[[722,302],[510,324]]], [2,[[391,272],[392,275]]],
  [1,Array.from({length:500},(_,i)=>[610+62*Math.cos(i/80),221+48*Math.sin(i/80)])]
]){
  const f={};
  let result;
  points.forEach(([x,y],i)=>{
    const type=!i?"pointerdown":i===points.length-1?"pointerup":"pointermove";
    Ice.stroke(f,{type,pointerId:4,clientX:x/2+17,clientY:y/2+93},rect,q=>{result=q;});
    if(type!=="pointerup")assert.equal(result,undefined);
  });
  assert.equal(result,shape);
  assert.ok(!f.sketch || f.sketch.length<=256);
}
console.log("PASS scaled rail, reversed stroke, tap and loop");

// Reproducible extended run. Include both ends of the path, where changing
// sides is harder because there is no room to keep walking past each other.
if(process.env.WIND_STRESS==="1"){
  let cases=0;
  for(const fps of [13,20,30,60])for(const start of [745,126,1989])
    for(const offset of [-45,45])for(let variant=0;variant<8;variant++){
      const s={x:start,area:"winter",thread:{done:["W2","W4"],choices:{lean:0}},
        together:true,holding:true,wait:{x:start+offset,area:"winter"}};
      const m=Traveller.create();
      Company.join(s);
      let seed=771235+variant, time=0;
      const random=()=>(seed=seed*16807%2147483647)/2147483647;
      for(let shot=0;shot<10;shot++){
        const dir=shot===9?0:random()>.5?-1:1;
        const frames=fps*(shot===9?2:random()*.91);
        for(let i=0;i<frames;i++){
          Traveller.move(m,s,1/fps,dir,false,2070,90);
          Company.update(s,null,1/fps,m);
          Company.hands(s,m,1/fps);
          const hand=Company.grip(s,m,time+=1/fps);
          assert.ok(s.holding,`dropped in case ${cases}, shot ${shot}`);
          if(hand)assert.ok(Number.isFinite(hand.y) && !m.turn && !Company.motion.turn);
        }
      }
      assert.equal(Company.grip(s,m,time)?.reach,1);
      cases++;
    }
  console.log("PASS",cases,"walks with repeated turns");
}
