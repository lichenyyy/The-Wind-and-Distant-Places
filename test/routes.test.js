import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {village} from '../src/town.js'
import {plant} from '../src/nature.js'
import {places,paths,benches,blocks,canWalk,walkY} from '../src/land.js'

const scene=new Scene()
village(scene,{},()=>{})
plant(scene,{},()=>{})
test('六个落脚点和两座码头',()=>{
 assert.equal(places.length,6)
 for(const p of places)assert.ok(canWalk(p.x,p.z),p.name)
 assert.equal(walkY(10,22),.83)
 assert.equal(walkY(25,-34),.83)
})
test('湖心、房屋、塔楼和主要障碍物能阻挡行人',()=>{
 for(const [x,z] of [[22,-4],[-30.5,-.7],[-31,-18],[-31,-24],[99,40]])assert.ok(!canWalk(x,z))
 assert.ok(benches.length>=6)
 assert.ok(blocks.length>250)
})
test('所有路段中心每 12 厘米取样',()=>{
 for(const [j,{pts}] of paths.entries())for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[u,v]=pts[i],n=Math.ceil(Math.hypot(x-u,z-v)/.12)
  for(let k=0;k<=n;k++)assert.ok(canWalk(x+(u-x)*k/n,z+(v-z)*k/n),'route '+j+' at '+[x,z])
 }
})
import {Walker} from '../src/player.js'
test('自由步行、跑步、视角和碰撞滑动',()=>{
 let w=new Walker()
 w.keys.add('KeyW');w.advance(.73)
 let d=Math.hypot(w.view.x-places[0].x,w.view.z-places[0].z)
 assert.ok(d>1.4&&d<2.1)
 w.go(places[0]);w.keys.add('KeyW');w.keys.add('ShiftLeft');w.advance(.73)
 assert.ok(places[0].z-w.view.z>d*1.8)
 w.look(200,1000);w.advance(.5)
 assert.ok(w.view.yaw>.2&&w.view.pitch<-.9&&w.view.pitch>=-1.5)
 w.go({...places[1],yaw:0});w.keys.add('KeyW');w.keys.add('ShiftLeft');w.advance(6)
 assert.ok(w.view.z>18.85&&w.view.z<19.1)
 w.go({x:-31,z:-13,yaw:0,pitch:0});w.keys.add('KeyW');w.advance(4)
 assert.ok(w.view.z>-15&&w.view.z<-14)
})
test('摄影与休息不改变行人原来的位置',()=>{
 let w=new Walker();let b=benches[0]
 w.go({x:b.x,z:b.z+1.82,yaw:0,pitch:0})
 const start={...w.view}
 w.sit();assert.equal(w.seated,true)
 w.photo(true);w.keys.add('KeyE');w.advance(1.4);assert.ok(w.view.y>b.y+3)
 w.photo(false);assert.equal(w.view.y,b.y+1.35)
 w.sit();assert.deepEqual(w.view,start)
 w.paused=true;w.keys.add('KeyW');w.advance(1.1);assert.deepEqual(w.view,start)
})
// Navigate the actual collision field without teleporting or passing through corners.
test('六处地标和所有长椅均可从坡道步行到达',()=>{
 const size=165,half=(size-1)/2,seen=new Uint8Array(size*size)
 const idx=(x,z)=>(z+half)*size+x+half
 const queue=[[0,48]]
 seen[idx(0,48)]=1
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i]
  for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const a=x+u,b=z+v,id=idx(a,b)
   if(seen[id])continue
   if(!canWalk(a,b)||!canWalk(x+u*.5,z+v*.5))continue
   seen[id]=1;queue.push([a,b])
  }
 }
 for(const p of places)assert.ok(seen[idx(Math.round(p.x),Math.round(p.z))],p.name)
 for(const b of benches)assert.ok(queue.some(([x,z])=>Math.hypot(x-b.x,z-b.z)<2.2))
})
test('运动按实际时间积分，快速经过一帧间隙仍然响应',()=>{
 const w=new Walker()
 w.advanceTo(1000)
 w.keys.add('KeyW');w.advanceTo(1330);w.keys.clear();w.advanceTo(1500)
 assert.ok(places[0].z-w.view.z>.7)
})
