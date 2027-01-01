// The market walk must never change a planted step, even with an offset
// viewport, a running start, or a stop just before the moon bridge.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const source=["traveller","journey","company","night-market"].map(name=>
  readFileSync(new URL("../src/"+name+".js",import.meta.url),"utf8")).join("\n");
const {Traveller,Company,NightMarket}=runInNewContext(source+"\n;({Traveller,Company,NightMarket})",{
  Path2D:class{},Chapter:{bounds:()=>[90,2070]},StoryArt:{painters:[]}
});
for(const fps of [13,20,30,60,120]){
  for(const dir of [1,-1]){
    const x=dir===1?425:1180;
    const s={area:"fair",x,wait:{area:"fair",x:x-dir*48},together:true,
      thread:{done:["A3"],choices:{nut:2},sections:["A4-bag"],dates:[]}};
    const ref={x},m=Traveller.create(),other=Traveller.create();
    m.face=other.face=dir;
    Company.join(s);
    const dt=1/fps;
    const g={getTransform:()=>({a:1.5,b:0,c:0,d:1.5,e:64,f:37})};
    let offer=0,taste=0;
    function tick(turn,fast=false){
      Traveller.move(m,s,dt,turn,fast,2070,90);
      Traveller.move(other,ref,dt,turn,fast,2070,90);
      Company.update(s,null,dt,m);
      const cam=Math.max(0,s.x-640);
      const parcel=NightMarket.share(g,s,cam,m);
      assert.ok(parcel && Number.isFinite(parcel.his.px) && Number.isFinite(parcel.hers.py));
      assert.ok(parcel.taste*parcel.offer<1e-12);
      assert.ok(parcel.offer>=0&&parcel.offer<=1);
      if(m.speed>250 || m.turn)assert.ok(parcel.offer===0 && parcel.taste===0);
      const moved=NightMarket.share(g,s,cam+35,m);
      assert.ok(Math.abs(moved.his.px-parcel.his.px+52.5)<1e-8);
      assert.equal(s.x,ref.x);
      assert.equal(m.phase,other.phase);
      assert.equal(m.speed,other.speed);
      offer=Math.max(offer,parcel.offer);
      taste=Math.max(taste,parcel.taste);
      return parcel;
    }
    for(let i=0;i<fps*4;i++)tick(dir);
    assert.ok(offer>.76&&taste>.76,[fps,dir,offer,taste].join(","));
    for(let i=0;i<fps;i++)tick(0);
    assert.equal(tick(0).offer,0);
    for(let i=0;i<fps*1.5;i++)tick(-dir,true);
    for(const patch of [{print:true},{clean:true},{together:false},{thread:{sections:[]}}])
      assert.equal(NightMarket.share(g,{...s,...patch},0,m),undefined);
    s.thread.dates=["R7"];
    s.thread.done.push("A4","A5","W1","W2","W3","W4");
    s.thread.sections=[];
    s.x=1220;s.wait.x=1220+dir*45;
    Company.join(s);
    const idle=Traveller.create();
    idle.face=dir;
    for(let i=0;i<fps*2.5;i++)Company.update(s,null,dt,idle);
    assert.equal(Company.motion.face,dir);
    assert.ok(!Company.motion.turn);
  }
  console.log("PASS",fps,"Hz, both directions, parcel, camera, run, return gaze");
}
