import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from "node:vm";
const api=vm.runInNewContext(["journey","tale","traveller","shores","seven","episodes","winter","snow-date"].map(i=>readFileSync(new URL("../src/"+i+".js",import.meta.url),"utf8")).join("\n")+"\n;({Seven,SnowDate})",{Path2D:class{},StoryArt:{painters:[]}});
const {Seven,SnowDate}=api;
for (const id of ["W1","W2"]){
  for (const fps of [13,20,30,60,120]){
    for (const approach of [0,1,2]){
      const values={approach,first:10};
      const scene=Seven.stories.get(id).make(values);
      const ids=scene.map((b,i)=>b.checkpoint??i);
      assert.equal(new Set(ids).size,scene.length);
      for(const beat of scene.filter(b=>b.dateMotion)){
        const f={beat,values,position:beat.start,dateStep:{at:0,follow:0}};
        SnowDate.step(f,0,false);
        assert.equal(f.dateStep.at,0);
        f.position=beat.target;
        let last=0, peak=0;
        for(let i=0;i<3*fps;i++){
          SnowDate.step(f,1/fps,false);
          const {at,follow}=f.dateStep;
          assert.ok(at>=last && at<=1 && follow<=at);
          peak=Math.max(peak,at-last);
          last=at;
        }
        assert.equal(last,1);
        assert.ok(peak<=1.38/fps);
        assert.ok(f.dateStep.follow>.99);
        f.position=beat.start;
        for(let i=0;i<2*fps;i++)SnowDate.step(f,1/fps,false);
        assert.equal(f.dateStep.at,0);
        f.position=beat.target;
        SnowDate.step(f,0,true);
        assert.equal(f.dateStep.follow,1);
        assert.equal(f.dateStep.at,1);
      }
    }
    console.log("PASS",id,fps,"Hz, walk, run, forward, reverse, follow and reduced motion");
  }
}
