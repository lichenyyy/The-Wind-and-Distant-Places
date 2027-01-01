import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {join} from "node:path";
const [a,b]=process.argv.slice(2);
if(!a||!b)throw Error("node tests/compare-seven.mjs <development output> <offline output>");
function load(root,name) {
  const raw=JSON.parse(readFileSync(join(root,"seven",name+".json"),"utf8"));
  const game=raw.progress??raw;
  // Each new journey gets its own recovery key, even on the same machine.
  delete game.thread.backup;
  return game;
}
for(const variant of [0,1]){
  const chapters=["spring","sandbar","summer","fair","autumn","tea","ice","bridge","travel","winter","final"];
  for(const chapter of chapters){
    const name=chapter+variant, dev=load(a,name), offline=load(b,name);
    for(const key of ["area","story","cards","pictures","poems","moments","finds","thread"])
      assert.deepEqual(dev[key],offline[key],name+" differs in "+key);
    assert.ok(Math.abs(dev.x-offline.x)<.01,name+" differs in position");
    if(chapter==="fair"){
      assert.equal(dev.area,"fair");
      assert.equal(dev.thread.notebook.holder,"shiyu");
      assert.equal(dev.thread.choices.nut,undefined);
    }
    if(chapter==="autumn"){
      assert.equal(dev.thread.choices.nut,2*variant);
      assert.equal(dev.thread.choices.beside,variant);
      assert.equal(dev.thread.letter.status,"sealed");
      assert.ok(dev.thread.face && dev.thread.letter.photo===dev.thread.face);
    }
    if(chapter==="tea"){
      assert.equal(dev.area,"winter");
      assert.equal(dev.thread.choices.approach,undefined);
      assert.equal(dev.thread.done.at(-1),"A5");
    }
    if(chapter==="bridge"){
      assert.equal(dev.area,"fair");
      assert.equal(dev.thread.dates.includes("R7"),false);
    }
    if(["travel","winter","final"].includes(chapter)){
      assert.equal(dev.thread.choices.moon,variant);
      assert.equal(dev.thread.choices.lean,variant);
      assert.ok(dev.thread.dates.includes("R7"));
    }
    console.log("PASS",name,dev.area);
  }
}
