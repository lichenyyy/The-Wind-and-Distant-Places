import {createRenderer} from './render.js'
import {places,canWalk,hypot,clamp,mix,exp,min,max,abs,cos,sin,TAU} from './land.js'
import {Walker,attachControls} from './player.js'
import {animateValley} from './life.js'
import {Soundscape} from './sound.js'
import {all,$,decorate,chart,heading,formatTime,icon,toast} from './ui.js'

const canvas=$('#game'),player=new Walker(),sound=new Soundscape()
const weather=[
 ['晴朗','sun',0,0,0],['多云','cloud',.82,.08,0],['薄雾','fog',.24,.93,0],['细雨','rain',1,.4,1]
]
const filters=['原色','暖阳','浅蓝','银盐']
let game,animate,panel='',selected=0,hour=9.5,wx=0,environment={cloud:0,rain:0,mist:0}
let clean=false,cycle=true,filter=0,elapsed=0,ready=false,last=0,lastDraw=0,redraw=true
let arrivalIndex=0,fadeTimer=0,still=null,settings
function load(){
 try{return JSON.parse(localStorage.getItem('valley-settings-v1'))||{}}catch{return {}}
}
function save(){
 try{localStorage.setItem('valley-settings-v1',JSON.stringify({
  quality:+$('#quality').value,volume:sound.volume,music:sound.music,bob:player.bob,sensitivity:player.sensitivity
 }))}catch{}
}
function sync(){
 document.body.classList.toggle('menu',!!panel)
 document.body.classList.toggle('clean',clean)
 $('#hud').hidden=player.free
 $('#photohud').hidden=!player.free
 $('#unhide').hidden=!clean||!!panel
 $('#dim').hidden=!panel
 for(let p of all('.panel'))p.hidden=p.id!==panel
 $('#zoom').textContent=Math.round(player.view.fov)+'°'
 $('#filter').textContent=filters[filter]
 $('#quality').value=settings.quality??1
 $('#sensitivity').value=player.sensitivity;$('#bob').checked=player.bob
 $('#audio').checked=sound.enabled;$('#volume').value=sound.volume;$('#music').value=sound.music
 let mute=$('[data-action=sound]')
 icon(mute,sound.enabled?'sound':'muted')
 mute.dataset.label=sound.enabled?'关闭声音':'开启声音'
 mute.setAttribute('aria-label',mute.dataset.label)
 $('#cycle').checked=cycle;$('#hour').value=hour;$('#timeofday').textContent=formatTime(hour)
 for(let b of all('[data-weather]'))b.classList.toggle('selected',+b.dataset.weather===wx)
 hud()
}
function hud(){
 const [label,symbol]=weather[wx],v=player.view
 const time=formatTime(hour)
 if($('#clock').textContent!==time)$('#clock').textContent=time
 if($('#weather').textContent!==label)$('#weather').textContent=label
 icon($('#skyicon'),!wx&&(hour>18.55||hour<5.8)?'moon':symbol)
 heading(v.yaw)
 const seat=player.seated||player.nearest()
 $('#seat').hidden=!seat
 if(seat)$('#seat span').textContent=player.seated?'起身':'坐下休息'
 if(!panel&&!player.free&&!player.seated){
  let i=places.findIndex(p=>hypot(p.x-v.x,p.z-v.z)<6.4)
  if(i!==-1&&i!==arrivalIndex){
   arrivalIndex=i
   let el=$('#arrival');el.hidden=true;void el.offsetWidth
   el.textContent=places[i].name;el.hidden=false
  }
 }
}
function choose(i){
 selected=i;let p=places[i]
 $('#chosen h3').textContent=p.name;$('#chosen p').textContent=p.desc
 all('#markers button').forEach((b,j)=>b.classList.toggle('selected',i===j))
}
function show(id=''){
 panel=id;player.paused=!!id;player.motionTime=performance.now();player.release();redraw=true
 if(document.pointerLockElement)document.exitPointerLock()
 if(panel==='map'){
  const v=player.free?player.beforePhoto:player.view
  chart(v,choose)
  const distance=p=>hypot(p.x-v.x,p.z-v.z)
  choose(places.indexOf(places.slice().sort((a,b)=>distance(a)-distance(b))[0]))
 }
 if(panel)clean=false
 sync()
 if(panel)$('#'+panel).scrollTop=0
}
function readWeather(){
 const [,,cloud,mist,rain]=weather[wx]
 return {cloud,rain,mist}
}
function updateSky(){
 environment=readWeather()
 sync();redraw=true
}
function unlockAudio(enabled){
 if(enabled)sound.open();else sound.set(false)
 if(enabled&&!sound.enabled)toast('此浏览器未能启用音频')
 sync()
}
function travel(p){
 $('#flash').animate([{opacity:0},{opacity:.92,offset:.36},{opacity:0}],{duration:660})
 setTimeout(()=>{player.go(p===places[0]&&innerWidth/innerHeight<.8?{...p,yaw:-.24}:p);show();wake()},170)
}
function zoom(step){
 if(!player.free||panel)return
 player.view.fov=clamp(player.view.fov+step,22,90);sync()
}
function snap(){
 if(!player.free||panel)return
 const v=player.view
 try{
  // Render the original 3D canvas at a higher resolution, independently of the HUD.
  game.resize(+$('#quality').value,innerWidth,innerHeight,true)
  game.draw(v,hour,environment,elapsed,filter,true)
  const url=canvas.toDataURL('image/png')
  if(url.length<100)throw Error('capture')
  $('#print').src=url;$('#download').href=url
  $('#download').download='风与远方-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png'
  $('#flash').animate([{opacity:.88},{opacity:0}],{duration:340})
  show('postcard')
 }catch{toast('当前设备无法导出大图，可按 H 隐藏界面后截屏')}
 finally{game.resize(+$('#quality').value);redraw=true}
}
async function action(name){
 if(!ready)return
 if(name==='escape'){
  if(panel){show();return}
  if(clean){clean=false;sync();return}
  name=player.free?'photo':'pause'
 }
 switch(name){
 case 'pause':show(panel?'':'pause');break
 case 'close':show();break
 case 'map':show(panel==='map'?'':'map');break
 case 'sky':show(panel==='sky'?'':'sky');break
 case 'travel':travel(places[selected]);break
 case 'photo':player.photo(!player.free);clean=false;show();break
 case 'sound':unlockAudio(!sound.enabled);break
 case 'hide':if(!panel){clean=!clean;sync()}break
 case 'grid':{
  const lines=$('#thirds');lines.hidden=!lines.hidden
  $('[data-action=grid]').classList.toggle('selected',!lines.hidden);break
 }
 case 'seat':player.sit();hud();break
 case 'snap':snap();break
 case 'in':zoom(-4);break
 case 'out':zoom(4);break
 case 'filter':filter=(filter+1)%filters.length;sync();break
 case 'fullscreen':
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}
  catch{toast('此窗口不支持全屏，可使用浏览器全屏功能')}
  break
 case 'lock':
  if(!panel&&!matchMedia('(pointer:coarse)').matches){
   try{await canvas.requestPointerLock()}catch{toast('按住鼠标拖动即可环顾')}
  }
 }
 redraw=true
}
function wake(){
 if(!ready)return
 if(sound.enabled&&sound.ac?.state==='suspended')sound.open()
 if(!fadeTimer)fadeTimer=setTimeout(()=>$('#hints').classList.add('faded'),3200)
}
function bind(){
 attachControls(canvas,player,action,wake)
 for(let b of all('[data-action]'))b.addEventListener('click',()=>{action(b.dataset.action);b.blur()})
 $('#dim').addEventListener('click',ev=>{if(ev.target===$('#dim'))show()})
 for(const b of all('[data-weather]'))b.onclick=()=>{wx=+b.dataset.weather;updateSky()}
 for(const b of all('[data-time]'))b.onclick=()=>{hour=+b.dataset.time;updateSky()}
 $('#hour').oninput=e=>{hour=+e.target.value;$('#timeofday').textContent=formatTime(hour);redraw=true}
 $('#cycle').onchange=e=>cycle=e.target.checked
 $('#bob').onchange=e=>{player.bob=e.target.checked;save()}
 $('#sensitivity').oninput=e=>{player.sensitivity=+e.target.value;save()}
 $('#quality').onchange=e=>{
  settings.quality=+e.target.value;game.resize(settings.quality);save();redraw=true
 }
 $('#audio').onchange=e=>unlockAudio(e.target.checked)
 for(let key of ['volume','music'])$('#'+key).oninput=e=>{sound[key]=+e.target.value;unlockAudio(true);save()}
 addEventListener('resize',()=>{game.resize();redraw=true})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){player.release();if(sound.enabled)sound.ac.suspend().catch(()=>{})}
  else{last=performance.now();if(sound.enabled)sound.ac.resume().catch(()=>{})}
 })
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)toast('按 Esc 释放鼠标')})
 addEventListener('contextmenu',e=>{if(e.target===canvas)e.preventDefault()})
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('图形设备连接中断，请重新载入页面。')})
}
function frame(t){
 if(!ready)return
 requestAnimationFrame(frame)
 if(document.hidden)return
 const dt=clamp((t-last)/1000,0,.25);last=t
 if(!panel){
  elapsed+=dt
  player.advanceTo(performance.now())
  if(cycle&&!player.free)hour=(hour+dt/90)%24
  const target=readWeather()
  for(let k in target)environment[k]=mix(environment[k],target[k],1-exp(-dt*2.3))
  animate(elapsed);hud()
  sound.update(player,environment,hour<5.6||hour>18.55)
 }else if(!redraw)return
 if(!redraw&&t-lastDraw<(game.software?100:1000/75)||!game.available())return
 game.draw(player.view,hour,environment,elapsed,player.free?filter:0,false,player.speed>.08||player.free&&player.keys.size>0||abs(player.aim.yaw-player.view.yaw)>.003||abs(player.aim.pitch-player.view.pitch)>.003)
 redraw=false;lastDraw=t
}
function fail(message){
 ready=false
 const load=$('#loading');load.hidden=false;load.style.opacity=1
 $('#loader').textContent=message
}
async function start(){
 decorate()
 if(/^https?:$/.test(location.protocol))$('.guide').hidden=false
 const progress=v=>new Promise(r=>{$('#loader i').style.width=v+'%';requestAnimationFrame(()=>setTimeout(r,0))})
 await progress(9)
 game=createRenderer(canvas)
 settings=load()
 settings.quality??=matchMedia('(pointer:coarse)').matches?0:1
 player.sensitivity=settings.sensitivity??1;player.bob=settings.bob??true
 sound.volume=settings.volume??.65;sound.music=settings.music??.31
 await game.init(progress)
 game.resize(settings.quality)
 animate=animateValley(game);animate(0)
 if(innerWidth/innerHeight<.8)player.go({...places[0],yaw:-.24})
 bind();sync()
 game.draw(player.view,hour,environment,0)
 await progress(100)
 last=player.motionTime=performance.now();ready=true
 if(game.software)setInterval(()=>{if(!document.hidden)player.advanceTo(performance.now())},27)
 $('#loading').style.opacity=0;$('#loading').style.pointerEvents='none'
 setTimeout(()=>$('#loading').hidden=true,720)
 requestAnimationFrame(frame)
}
start().catch(e=>{
 console.error(e)
 fail('无法载入山谷。请使用支持 WebGL 2 的浏览器，开启图形加速后刷新页面。')
})

