import {places,canWalk,land,walkY,benches,mix,clamp,exp,sin,cos,abs,hypot,PI,max,min} from './land.js'

export class Walker {
 constructor(){
  this.keys=new Set()
  this.joy={x:0,z:0}
  this.paused=false;this.sensitivity=1;this.bob=true
  this.free=false;this.seated=false
  this.motionTime=0;this.foot=0;this.speed=0;this.go(places[0])
 }
 go(p){
  this.release();this.seated=false;this.free=false
  this.view={x:p.x,z:p.z,y:walkY(p.x,p.z)+1.62,yaw:p.yaw,pitch:p.pitch,fov:p.fov||64}
  this.aim={yaw:p.yaw,pitch:p.pitch}
  this.base=this.view.y;this.stride=0
 }
 release(){
  this.joy={x:0,z:0};this.keys.clear();this.vx=0;this.vz=0;this.speed=0
 }
 look(dx,dy){
  if(this.paused)return
  const k=this.sensitivity*.003*this.view.fov/64
  this.aim.yaw+=dx*k;this.aim.pitch=clamp(this.aim.pitch-dy*k,-1.49,1.49)
 }
 nearest(){
  if(this.free||this.seated)return null
  const {x,z}=this.view
  let near=null,d=2.95
  for(const b of benches){
   const l=hypot(x-b.x,z-b.z)
   if(l<d){near=b;d=l}
  }
  return near
 }
 sit(){
  if(this.paused||this.free)return
  if(this.seated){this.go(this.beforeSeat);return}
  const near=this.nearest()
  if(!near)return
  this.beforeSeat={...this.view};this.release()
  this.seated=true;this.view={...near,y:near.y+1.35,fov:61,pitch:-.05}
  this.aim={yaw:near.yaw,pitch:-.05}
 }
 photo(active){
  if(active===this.free)return
  this.release()
  if(active)this.beforePhoto={...this.view}
  else this.view={...this.beforePhoto}
  this.aim={yaw:this.view.yaw,pitch:this.view.pitch}
  this.free=active
 }
 step(dt){
  if(this.paused)return
  let v=this.view,k=this.keys,held=(key)=>k.has(key)?1:0
  let dx=held('KeyD')-held('KeyA')+this.joy.x,dz=held('KeyW')-held('KeyS')-this.joy.z
  this.aim.yaw+=(held('ArrowRight')-held('ArrowLeft'))*1.43*dt
  this.aim.pitch=clamp(this.aim.pitch+(held('ArrowUp')-held('ArrowDown'))*dt,-1.49,1.49)
  const a=1-exp(-26*dt)
  v.yaw=mix(v.yaw,this.aim.yaw,a);v.pitch=mix(v.pitch,this.aim.pitch,a)
  if(this.seated&&!this.free){
   if(abs(dx)+abs(dz)>.2)this.sit()
   return
  }
  const run=held('ShiftLeft')||held('ShiftRight')||this.joy.run
  let speed=(this.free?(run?12:4.25):run?5.48:2.56)/max(1,hypot(dx,dz))
  let sn=sin(v.yaw),cs=cos(v.yaw),drag=1-exp(-dt*14)
  this.vx=mix(this.vx,speed*(cs*dx+sn*dz),drag);this.vz=mix(this.vz,speed*(sn*dx-cs*dz),drag)
  if(abs(this.vx)+abs(this.vz)<.003)this.vx=this.vz=0
  let x0=v.x,z0=v.z
  if(this.free){
   const u=v.x+this.vx*dt,w=v.z+this.vz*dt
   if(hypot(u,w)<88){v.x=u;v.z=w}
   else {let r=87.99/hypot(u,w);v.x=u*r;v.z=w*r}
   v.y=clamp(v.y+dt*(held('KeyE')-held('KeyQ'))*(run?8.3:3.74),max(.32,land(v.x,v.z)+.37),58)
  }else{
   const x=v.x+this.vx*dt,z=v.z+this.vz*dt
   if(x!==v.x&&canWalk(x,v.z))v.x=x
   if(z!==v.z&&canWalk(v.x,z))v.z=z
   this.base=mix(this.base,walkY(v.x,v.z)+1.62,1-exp(-dt*18))
   let length=hypot(v.x-x0,v.z-z0)
   this.stride+=length*(run?2.87:4.11)
   this.foot+=length
   this.speed=length/max(.0001,dt)
   const bob=this.bob?sin(this.stride)*.021*min(1,this.speed*.35):0
   v.y=this.base+bob
  }
 }
 advanceTo(now){
  // A low frame rate must not cause a short key press to disappear between frames.
  if(now<=this.motionTime)return
  const dt=this.motionTime?min(.65,(now-this.motionTime)/1000):0
  this.motionTime=now
  if(!this.paused&&dt>0)this.advance(dt)
 }
 advance(dt){
  // Keep individual moves much smaller than the narrowest fence, even at low FPS.
  const n=max(1,Math.ceil(dt*80))
  for(let i=0;i<n;i++)this.step(dt/n)
 }
}
export function attachControls(canvas,player,onAction,wake){
 const moving=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']
 const bindings={KeyC:'photo',KeyM:'map',KeyP:'pause',Escape:'escape',KeyH:'hide',KeyE:'seat',Space:'snap',Enter:'snap',KeyF:'fullscreen',KeyT:'sky'}
 let drag=null
 addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey)return
  let code=event.code
  if(event.target instanceof HTMLInputElement&&code!=='Escape'&&event.target.type==='range'&&code.startsWith('Arrow'))return
  if(!event.repeat)wake()
  if(moving.includes(code)&&!player.paused){event.preventDefault();player.advanceTo(performance.now());player.keys.add(code)}
  if(!event.repeat&&bindings[code]&&!(code==='KeyE'&&player.free)){
   event.preventDefault();onAction(bindings[code])
  }
 })
 addEventListener('keyup',event=>{player.advanceTo(performance.now());player.keys.delete(event.code)})
 addEventListener('blur',()=>{drag=null;player.release()})
 canvas.addEventListener('pointerdown',ev=>{
  if(player.paused||drag)return
  wake();canvas.setPointerCapture(ev.pointerId)
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY}
  canvas.classList.add('drag')
 })
 addEventListener('pointermove',ev=>{
  if(document.pointerLockElement===canvas){player.look(ev.movementX,ev.movementY);return}
  if(!drag||drag.id!==ev.pointerId)return
  const touch=ev.pointerType==='touch',factor=touch?1.44:1.05
  player.look((ev.clientX-drag.x)*factor,(ev.clientY-drag.y)*factor)
  drag.x=ev.clientX;drag.y=ev.clientY
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.classList.remove('drag')})
 canvas.addEventListener('dblclick',()=>onAction('lock'))
 canvas.addEventListener('wheel',ev=>{
  if(player.free){ev.preventDefault();onAction(ev.deltaY>0?'out':'in')}
 },{passive:false})
 let stick=document.querySelector('#stick'),knob=stick.firstElementChild
 function steer(event){
  if(!stick.hasPointerCapture(event.pointerId))return
  player.advanceTo(performance.now())
  const r=stick.getBoundingClientRect(),x=event.clientX-r.x-r.width/2,z=event.clientY-r.y-r.height/2,n=hypot(x,z),f=max(36,n)
  player.joy={x:x/f,z:z/f,run:n>56}
  knob.style.transform='translate('+x/f*32+'px,'+z/f*32+'px)'
 }
 stick.onpointerdown=e=>{wake();stick.setPointerCapture(e.pointerId);steer(e)}
 stick.onpointermove=steer
 stick.onlostpointercapture=()=>{player.joy={x:0,z:0};knob.style.transform='none'}
 for(let btn of document.querySelectorAll('[data-hold]')){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);player.keys.add(btn.dataset.hold)}
  btn.onlostpointercapture=()=>player.keys.delete(btn.dataset.hold)
 }
}
