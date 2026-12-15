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
