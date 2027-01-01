// Model invariants independent of the animation clock. Real input tests are
// in seven.py. Keep story time and field travel out of the replay catalogue.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const files=["tale","traveller","journey","shores","rubbings","relay","lantern","birds","finds","wildlife","wind","fish","seven","episodes","autumn","winter","finale","chapter","guide","company","atlas","circuit","luggage"];
const code=files.map(n=>fs.readFileSync(new URL("../src/"+n+".js",import.meta.url),"utf8")).join("\n");
const {Seven,Tale,Chapter,Luggage,Guide,Finale,Letters}=vm.runInNewContext(code+
  "\n;({Seven,Tale,Chapter,Luggage,Guide,Finale,Letters})",{Path2D:class{}});
const journey=(a={})=>{
  const s={x:a.x??400,cards:[],moments:[],posted:[],...a};
  Chapter.restore(s,a);
  return s;
};
const restore=(n,day,extra={})=>journey({version:5,area:"road",together:true,story:["meet","summit"],
  thread:{day,done:Seven.order.slice(0,n),...extra}});
const firstBoot=journey();
const resumedBoot=journey(JSON.parse(JSON.stringify(firstBoot)));
Tale.depart(firstBoot.thread);
Tale.depart(resumedBoot.thread);
assert.deepEqual(firstBoot.thread,resumedBoot.thread);
assert.equal(firstBoot.holding,false);
for (const version of [3,4]) {
  const old=journey({version,area:"peak",story:["meet","beacon","fishWood"],found:["peak"]});
  assert.equal(old.area,"road");
  assert.equal(old.thread.done.length,version===3?0:1);
  assert.ok(old.found.includes("peak") && !old.story.includes("fishWood"));
}
const broken=restore(0,7,{done:["S1","S2","A5","W6"],choices:{window:-1},face:"not-an-image",active:"F4",beat:99});
assert.equal(broken.thread.done.join(),"S1,S2");
assert.equal(broken.thread.beat,0);
assert.equal(broken.thread.face,undefined);
assert.equal(broken.thread.choices.window,undefined);
for(let n=1;n<=21;n++){
  const s=restore(n,n<3?1:n<5?2:n<8?3:n<10?4:n<15?5:n<20?6:7);
  const next=Seven.current(s);
  assert.equal(next.id.split("-")[0],Seven.order[n]);
  assert.ok(Seven.open(s,Guide.resolve(next.spot,s).area));
  assert.ok(next.make({...s.thread.choices},s).some(b=>b.action));
  assert.equal(s.thread.notebook.holder,n>=13?"shiyu":"xunzhi");
  const restored=Luggage.parse(Luggage.serialize(s),journey);
  assert.equal(Seven.current(restored).id,next.id);
  assert.equal(restored.thread.day,s.thread.day);
}
const six=restore(20,6);
assert.equal(six.thread.tomorrow,7);
assert.equal(Seven.open(six,"peak"),false);
for(const from of ["winter","onsen"]){
  const s=restore(20,7);
  s.area=from;
  const gate=Chapter.gates.find(p=>p.area===from&&p.to==="peak");
  assert.ok(Seven.landing(s,gate).y<Guide.resolve("cairn",s).x);
}
for(let i=0;i<12;i++){
  const s=restore(12,5,{choices:{first:i,preview:i}});
  const scene=Seven.stories.get("A3").make(s.thread.choices,s).filter(b=>!b.omit?.(s.thread.choices));
  const cards=scene.filter(b=>b.art==="card"&&!b.action).map(b=>b.number??i);
  assert.deepEqual([...cards],[...new Set([i,3,11])]);
  assert.ok(Letters[i][1]);
  const memory=Seven.stories.get("F3").make({first:i});
  assert.equal(new Set(memory.map(b=>b.part)).size,9);
  assert.equal(memory.filter(b=>b.wind).length,new Set([0,3,i]).size);
}
const last=Seven.stories.get("F4").make({});
assert.equal(last.at(-2).line,Finale.vow);
assert.ok(last.at(-1).credits && !last.at(-1).line);
assert.equal(last.filter(b=>b.expire).length,1);
const solo=journey({version:4,area:"peak",story:["meet"],thread:{
  day:7,wind:"silent",partner:"alone",finished:true,view:"xunzhi"}});
assert.ok(Tale.solo(solo.thread)&&!Tale.canJoin(solo)&&!Seven.current(solo));
console.log("PASS legacy/partial saves, 21 sequential checkpoints, both mountain gates, all twelve first cards, final line, solo");
// v5 originally recorded the index, including the two beats on either side
// of the hand choice. Inserted actions have their own, disjoint numbers.
for(const [id,original] of [
  ["A4-bag",["queue","sack","sack","lastNut"]],
  ["A4",["bridgeLight","seventh","askPalm","compare","again","glance","glance","glance","glance"]]
]){
  for(const nut of [0,1,2]){
    const choices={nut,first:6,hand:1,beside:1};
    const scene=Seven.stories.get(id).make(choices);
    const stops=new Map(scene.map(b=>[b.checkpoint,b]));
    assert.equal(stops.size,scene.length);
    original.forEach((art,i)=>assert.equal(stops.get(i).art,art));
    const route=scene.filter(b=>!b.omit?.(choices));
    for(const b of route){
      const s=restore(13,5,{choices,active:id,beat:b.checkpoint,sections:id==="A4"?["A4-bag"]:[]});
      assert.equal(Seven.current(s).id,id);
      assert.equal(s.thread.active,id);
      assert.equal(stops.get(s.thread.beat),b);
      assert.equal(s.thread.choices.nut,nut);
      assert.ok(!Seven.open(s,"winter"));
    }
    if(id==="A4")assert.equal(route.some(b=>b.art==="splitNut"),nut===2);
  }
}
const mail=Seven.stories.get("A5").make({});
const checkpoints=new Map(mail.map((b,i)=>[b.checkpoint??i,b]));
assert.equal(checkpoints.size,mail.length);
for(let i=0;i<14;i++){
  const s=restore(14,5,{active:"A5",beat:i,choices:{wheel:1,photo:0}});
  assert.equal(s.thread.active,"A5");
  assert.equal(s.thread.beat,i);
  assert.ok(checkpoints.has(i)&&!Seven.open(s,"winter"));
}
assert.equal(checkpoints.get(4).key,"photo");
assert.equal(checkpoints.get(12).marks,1);
assert.equal(checkpoints.get(13).marks,2);
console.log("PASS A4 and A5 checkpoints, chestnut choices and both marks");
for(const first of [0,10]){
  const scene=Seven.stories.get("W1").make({first});
  const stops=new Map(scene.map((b,i)=>[b.checkpoint??i,b]));
  assert.equal(stops.size,scene.length);
  const h=Number(first===10);
  assert.equal(stops.get(1).key,"approach");
  assert.equal(stops.get(2).art,"walkBack");
  assert.equal(stops.get(3).who,h?"寻枝":"时屿");
  assert.equal(stops.get(4+h).key,"wave");
  for(let n=0;n<3;n++){
    const beat=stops.get(5+n+h);
    assert.equal(beat.swap,n);
    assert.equal(Math.sign(beat.target-beat.start),n===1?-1:1);
  }
  assert.equal(stops.get(10+h).who,"白岑");
}
console.log("PASS tea-stall checkpoint ids with and without the eleventh card");
