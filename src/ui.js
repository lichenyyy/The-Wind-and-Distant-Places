import {places,land,paths,blocks,noise,clamp,PI,cos,sin,TAU} from './land.js'
import {cherries} from './nature.js'
export const $=s=>document.querySelector(s)
export const all=s=>Array.from(document.querySelectorAll(s))
const icons={
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 1v2.4 M12 20.6V23M1 12h2.4 M20.6 12H23 M4.2 4.2L6 6m12 12 1.8 1.8M4.2 19.8 6 18M18 6l1.8-1.8"/>',
 moon:'<path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z"/>',
 map:'<path d="m2.4 5.8 6-2.5 7.2 2.5 6-2.5v14.9l-6 2.5-7.2-2.5-6 2.5z M8.4 3.3v15M15.6 5.8v15"/>',
 camera:'<path d="M3.8 6.8h3.5l1.8-3h5.8l1.8 3h3.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3.8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="12.9" r="4"/>',
 pause:'<path d="M8.25 5.6v12.8m7.5-12.8v12.8" stroke-width="3.4"/>',
 muted:'<path d="M3 9h4l5-4.4v14.8L7 15H3zM16 10l5 5m-5 0 5-5"/>',
 sound:'<path d="M2 9h4l5-4.4v14.8L6 15H2zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
 mouse:'<rect x="5.2" y="1.7" width="13.6" height="20.6" rx="6.8"/><path d="M12 5.1v4"/>',
 grid:'<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M9 2v20m6 0V2M2 9h20m0 6H2"/>',
 back:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 eye:'<path d="M1.7 12Q12-4 22.3 12 12 28 1.7 12Z"/><circle cx="12" cy="12" r="3.4"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
 x:'<path d="m5 5 14 14M19 5 5 19"/>',up:'<path d="m5 12 7-7 7 7M12 5V20"/>',down:'<path d="m5 12 7 7 7-7M12 4V19"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 cloud:'<path d="M7 19h10a5 5 0 1 0-1-9.9 6.4 6.4 0 0 0-12.5 1A4.63 4.63 0 0 0 7 19Z"/>',
 fog:'<path d="M3 7h11m4 0h3M6 12h15M3 17h6m4 0h6"/>',
 rain:'<path d="M5 15a4 4 0 0 1-1-7 6 6 0 0 1 12-.2A4 4 0 0 1 19 15M9 14l-2 5m7-5-3 7m7-4-1 3"/>'
}
export function icon(elem,key){
 if(elem.dataset.drawn===key)return
 elem.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'
 elem.dataset.drawn=key
}
export function decorate(){
 for(let el of all('[data-icon]'))icon(el,el.dataset.icon)
 $('#bloom').innerHTML=Array.from({length:5},(_,i)=>'<path d="M0-2Q-9-9-4-16L0-13 4-16Q9-9 0-2" fill="'+(i%2?'#ffcfce':'#fff2ed')+'" transform="rotate('+i*72+')"/>').join('')+'<circle r="2" fill="#ffdaa0"/>'
}
let lastAngle=null
export function heading(yaw){
 let a=yaw*180/PI
 if(lastAngle!==null&&Math.abs(a-lastAngle)<.13)return
 lastAngle=a
 const marks=['N','NE','E','SE','S','SW','W','NW']
 let svg='<path d="M0 35h270" stroke="#fffcee66"/>'
 for(let i=Math.round(a/5)-11;i<=Math.round(a/5)+11;i++){
  let x=135+(i*5-a)*2.63
  svg+='<path d="M'+x+' 35v-'+(i%9===0?9:i%3===0?6:3)+'" stroke="#fffef2" stroke-opacity=".87"/>'
  if(i%9===0)svg+='<text x="'+x+'" y="19">'+marks[(i/9%8+8)%8]+'</text>'
 }
 $('#dial').innerHTML=svg
}
let drawn=false
export function chart(view,onChoose){
 const pct=n=>(50+n/1.72)+'%'
 const pin=$('#you')
 Object.assign(pin.style,{left:pct(view.x),top:pct(view.z),transform:'rotate('+view.yaw+'rad)'})
 if(drawn)return
 drawn=true
 const ctx=$('#chart canvas').getContext('2d')
 const k=680/172
 ctx.setTransform(k,0,0,k,340,340)
 for(let i=-172;i<172;i++)for(let j=-172;j<172;j++){
  let x=i/2,z=j/2,h=land(x,z),slope=land(x-1,z-1)-h
  let l=clamp(77-h*.63-slope*3+noise(x*.6,z*.6)*1.3,43,83)
  ctx.fillStyle=h<0?'hsl(189,36%,'+(59+17*Math.exp(h*.19)+noise(x*.154,z*.89)*1.7)+'%)':'hsl('+(78+h*.82)+',27%,'+l+'%)'
  ctx.fillRect(x,z,.71,.71)
 }
 for(let {w,pts} of paths){
  ctx.beginPath();ctx.moveTo(...pts[0]);for(let a of pts)ctx.lineTo(...a)
  ctx.lineWidth=w*1.42;ctx.strokeStyle='#fbecbc';ctx.lineCap='round';ctx.stroke()
 }
 for(let b of blocks){
  if(b.w<2)continue
  ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-Math.atan2(b.s,b.c))
  ctx.fillStyle='#ad6951';ctx.fillRect(-b.w,-b.d,b.w*2,b.d*2)
  ctx.fillStyle='#e2a075';ctx.fillRect(-b.w,-b.d,b.w*2,b.d);ctx.restore()
 }
 for(let [x,,z,s] of cherries){
  ctx.beginPath();ctx.arc(x,z,s*2.4,0,TAU);ctx.fillStyle='#f3acba';ctx.fill()
 }
 for(let [i,p] of places.entries()){
  let b=document.createElement('button')
  b.style.left=pct(p.x);b.style.top=pct(p.z+(p.z>0?10:-10));b.textContent=p.name
  b.addEventListener('click',()=>onChoose(i));$('#markers').appendChild(b)
 }
}
let timer
export function toast(s){
 const el=$('#toast');el.textContent=s;el.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,2300)
}
export function formatTime(hour){
 const m=Math.floor(hour*60+.0001)%1440
 return [Math.floor(m/60),m%60].map(n=>('0'+n).slice(-2)).join(':')
}
