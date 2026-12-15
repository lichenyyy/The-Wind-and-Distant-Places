import {createRenderer} from './render.js'
import {places,land,blocked,canWalk,walkY} from './land.js'
const game=createRenderer(document.querySelector('#game'))
async function start(){
 await game.init(async v=>console.log('load',v,performance.now()))
 window.go=(index=0,h=9.5,opts={})=>{
  let p={...places[index],...opts}
  let v={y:walkY(p.x,p.z)+1.62,fov:64,...p}
  game.draw(v,h,{cloud:0,rain:0,mist:0},0,0,true)
  console.log('frame',JSON.stringify(v),JSON.stringify(game.renderer.info.render),performance.now())
 }
 console.log('places',JSON.stringify(places.map(p=>[p.name,canWalk(p.x,p.z),walkY(p.x,p.z)])))
 window.go();window.ready=1
}
start()
