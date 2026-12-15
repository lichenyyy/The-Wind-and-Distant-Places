import {TAU,sin,cos,sqrt,hypot,min,max,abs,pow,exp,clamp,mix,smooth,rng,noise,land,shore} from './land.js'
import {Batch,blend,rgb,chunks} from './geometry.js'

function hills(x,z){
 let r=hypot(x,z)
 let ring=smooth(95,181,r)*(1-smooth(200,292,r))
 let ridges=19+32*noise(x*.015,z*.015)+12*noise(x*.036,z*.036)+3.8*noise(x*.102,z*.102)
 let shape=14+15*sin(atan(x,z)*4+.6)+16*cos(atan(x,z)*7.1)
 let valley=smooth(42,156,abs(x+12))*smooth(-60,-140,z)
 return mix(land(x,z),max(5,6+ring*(ridges*.56+shape*.58+valley*22)),smooth(86,125,r))
}
const atan=(x,z)=>Math.atan2(x,-z)
const summits=[[42,-359,132,1.05],[118,-341,103,.92],[-57,-337,88,1.15],[-134,-322,107,1.14],[-200,-316,92,.93],[270,-326,129,1.04],[325,-145,96,1.02],[318,117,118,1.12],[104,352,115,1.07],[-130,336,81,.9],[-315,134,127,1.07],[-363,-91,98,1.35]]
function alpine(x,z){
 let r=hypot(x,z)
 let X=x+noise(x*.021,z*.023)*13+noise(x*.077,z*.077)*3.4
 let Z=z+noise(x*.017,z*.02)*7
 let peak=36+17*noise(X*.014,Z*.015)
 for(let [u,v,h,s] of summits){
  let dist=hypot((X-u)*.90,(Z-v)*.77)
  peak=max(peak,h-dist*s)
 }
 let t=0,f=.020,a=18
 for(let j=0;j<5;j++){
  t+=a*(.34-abs(noise(x*f+14,z*f*.7)))
  a*=.56;f*=2.16
 }
 return (peak+1.23*t)*smooth(196,303,r)+10
}
const N=[0,1,0]
function grid(scene,b,mat,n,k,point,norm=true){
 for(let i=0;i<=k;i++)for(let j=0;j<=n;j++){
  const a=point(j/n,i/k)
  let p=b.v(a.slice(0,3),N,a[3],0,0,a[4]||0)
  if(i<k&&j<n)b.i.push(p,p+n+1,p+1,p+1,p+n+1,p+n+2)
 }
 return b.mesh(scene,mat,norm)
}
export function landscape(scene,mats,shadow){
 const r=rng(797),edges=new Map()
 for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){
  const count=44
  grid(scene,new Batch(),mats.ground,count,count,(s,t)=>{
   let x=(s+i)*32,z=(t+j)*32
   return [x,land(x,z),z,0xffffff]
  })
 }
 for(let j=0;j<16;j++){
  let ring=(s,t,lo,hi,fn,forest)=>{
   let a=TAU*(j+1-s)/16,d=mix(lo,hi,t),x=sin(a)*d,z=-cos(a)*d
   let y=fn(x,z)
   let color=forest?blend(0x245a49,0x749756,.46+.42*noise(x*.042,z*.042)+.14*noise(x*.151,z*.151)):blend(0x495770,0x8390a2,.56+noise(x*.12,z*.12)*.33)
   if(d<98)y-=2.7*(1-smooth(83,98,d))
   return [x,y,z,color]
  }
  grid(scene,new Batch(),mats.range,55,76,(s,t)=>ring(s,t,198,448,alpine,false))
  grid(scene,new Batch(),mats.range,28,45,(s,t)=>ring(s,t,83,234,hills,true))
 }
 // Adjacent independently culled sectors must agree on the lighting at a ridge.
 for(const mesh of scene.children){
  if(mesh.material!==mats.range&&mesh.material!==mats.ground)continue
  const {position:p,normal:n}=mesh.geometry.attributes
  const width=mesh.material===mats.ground?45:(p.count===56*77?56:29)
  for(let k=0;k<p.count;k++){
   if(k>=width&&k<p.count-width&&k%width!==0&&(k+1)%width!==0)continue
   const id=[p.getX(k),p.getY(k),p.getZ(k)].map(v=>Math.round(v*250)).join('_')
   if(!edges.has(id))edges.set(id,[])
   edges.get(id).push([n,k])
  }
 }
 for(const group of edges.values()){
  if(group.length<2)continue
  let x=0,y=0,z=0
  for(const [n,k] of group){x+=n.getX(k);y+=n.getY(k);z+=n.getZ(k)}
  const len=hypot(x,y,z)||1
  for(const [n,k] of group)n.setXYZ(k,x/len,y/len,z/len)
 }
 let forest=chunks(scene,mats.card,55)
 for(let i=0;i<14400;i++){
  let a=r()*TAU,d=84+r()*127,x=sin(a)*d,z=cos(a)*d
  if(noise(x*.037,z*.037)+r()*.97<.26)continue
  let y=hills(x,z),h=(4+r()*6)*(1-.45*smooth(108,198,d))
  forest.get(x,z).card(x,y-.84,z,h*.67,h,blend(0x184740,0x54805a,r()),r()<.5?4:5)
 }
 forest.finish()
 const water=grid(scene,new Batch(),mats.water,78,75,(u,v)=>{
   let x=u*86-21,z=v*82-45
   return [x,0,z,0xffffff,-land(x,z)]
 },false)
 water.renderOrder=2
 return water
}

