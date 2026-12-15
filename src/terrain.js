import {TAU,sin,cos,sqrt,hypot,min,max,abs,pow,exp,clamp,mix,smooth,rng,noise,land,shore} from './land.js'
import {Batch,blend,rgb,chunks} from './geometry.js'

function hills(x,z){
 let r=hypot(x,z)
 const a=atan(x,z)
 const height=20+9*sin(4*a-.7)+6*sin(9*a+.82)+4*cos(13*a)
 const spine=140+21*sin(3*a)+8*cos(6*a)
 const roll=12*noise(x*.019,z*.019)+4*noise(x*.046,z*.046)+1.8*noise(x*.125,z*.11)
 const fold=1-smooth(0,68,abs(spine-r))
 return mix(land(x,z),max(3,6+fold*height+roll),smooth(85,126,r))
}
// Backlit, tree-line ridges between the near woods and high snow fields.
function divide(x,z){
 const a=atan(x,z),r=hypot(x,z)
 const w=219+11*cos(7*a+.4)+15*sin(3*a+2.)
 const edge=51+9*sin(6*a+1.7)+7*sin(3*a+.8)+5*cos(11*a)-11*exp(-((x-28)**2)/2900)
 const ridge=edge-abs(r-w)*.75+noise(x*.021,z*.021)*10
 return max(0,ridge+7*noise(x*.046,z*.044)+3.5*noise(x*.128,z*.128)+1.55*noise(x*.31,z*.33))*smooth(145,190,r)
}
const atan=(x,z)=>Math.atan2(x,-z)
const summits=[[42,-359,155,1.05],[118,-341,128,.92],[-57,-337,88,1.15],[-134,-322,127,1.14],[-200,-316,92,.93],[270,-326,129,1.04],[325,-145,96,1.02],[318,117,118,1.12],[104,352,115,1.07],[-130,336,81,.9],[-315,134,127,1.07],[-363,-91,98,1.35]]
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
 const mesh=b.mesh(scene,mat,norm)
 mesh.userData.stride=n+1
 return mesh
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
   let color=fn===divide?blend(0x214257,0x357369,.46+.5*noise(x*.043,z*.043)):forest?blend(0x1f5648,0x94ae5e,.46+.42*noise(x*.042,z*.042)+.14*noise(x*.151,z*.151)):blend(0x495770,0x8390a2,.56+noise(x*.12,z*.12)*.33)
   if(d<98)y-=2.7*(1-smooth(83,98,d))
   return [x,y,z,color,forest?1:0]
  }
  grid(scene,new Batch(),mats.range,52,65,(s,t)=>ring(s,t,198,419,alpine,false))
  grid(scene,new Batch(),mats.range,29,43,(s,t)=>ring(s,t,83,221,hills,true))
  grid(scene,new Batch(),mats.range,46,42,(s,t)=>ring(s,t,145,274,divide,true))
 }
 // Adjacent independently culled sectors must agree on the lighting at a ridge.
 for(const mesh of scene.children){
  if(mesh.material!==mats.range&&mesh.material!==mats.ground)continue
  const {position:p,normal:n}=mesh.geometry.attributes
  const width=mesh.userData.stride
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
  let y=hills(x,z),h=(3+r()*6)*(1-.45*smooth(108,198,d))
  const warm=noise(x*.035,z*.035)*.4+noise(x*.127,z*.12)*.2+r()*.57
  if(warm>.5&&d<155){
   forest.get(x,z).card(x,y-1,z,h*1.24,h*.83,blend(0x517a3a,0xa3ac4e,warm*.93),6)
  }else forest.get(x,z).card(x,y-.84,z,h*(.5+r()*.5),h,blend(0x103d35,0x5c8846,warm+.2),r()<.5?4:5)
 }
 forest.finish()
 const water=grid(scene,new Batch(),mats.water,132,127,(u,v)=>{
   let x=u*86-21,z=v*82-45
   return [x,0,z,0xffffff,-land(x,z)]
 },false)
 water.renderOrder=2
 return water
}

