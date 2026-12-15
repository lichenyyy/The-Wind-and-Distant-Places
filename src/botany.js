import {TAU,sin,cos,hypot,sqrt,min,max,mix,smooth} from './land.js'
import {blend,rgb,plus,mul,unit,cross} from './geometry.js'

const sub=(p,q)=>p.map((x,i)=>x-q[i])
const step=(p,a,l,h)=>plus(p,[cos(a)*l,h,sin(a)*l])
// Sweep one continuous ring along a cubic centreline. Transport the frame
// instead of choosing axes at every joint, so the bark follows a twisting limb.
export function limb(batch,points,radii,sides,col,steps=2,material=2){
 const rings=[],last=points.length-1
 for(let i=0;i<last;i++)for(let k=0;k<steps;k++){
  const t=k/steps,a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(last,i+2)]
  rings.push({p:b.map((x,j)=>x+.5*t*(c[j]-a[j]+t*(2*a[j]-5*x+4*c[j]-d[j]+t*(3*x-3*c[j]+d[j]-a[j])))),r:mix(radii[i],radii[i+1],t)})
 }
 rings.push({p:points[last],r:radii[last]})
 let e,v=0
 for(let i=0;i<rings.length;i++){
  const {p,r}=rings[i],before=rings[max(0,i-1)],after=rings[min(i+1,rings.length-1)]
  const axis=unit(sub(after.p,before.p))
  if(!e)e=Math.abs(axis[0])>.87?[0,1,0]:[1,0,0]
  const f=unit(cross(axis,e));e=cross(f,axis)
  v+=hypot(...sub(p,before.p))*.82
  for(let j=0;j<=sides;j++){
   const a=TAU*j/sides,side=plus(mul(e,cos(a)),mul(f,sin(a)))
   const swell=1+.074*sin(a*3+v*1.23)+.067*cos(a*5+v)
   const at=batch.v(plus(p,mul(side,r*swell)),side,col,j/sides,v,material)
   if(i&&j)batch.i.push(at-sides-2,at-sides-1,at,at-sides-2,at,at-1)
  }
 }
}

export function tree(b,cards,origin,s,species,close,random){
 const pink=species==='cherry',willow=species==='willow',maple=species==='maple'
 const rand=random,R=()=>rand()-.5
 const arch=origin[0]===-5.44
 const world=p=>{
  // Lift the long limb arching over the first bend, framing the belfry.
  const lift=arch?smooth(.52,3.3,p[0]):0
  return plus(origin,mul([p[0]-lift*.89,p[1]+lift*2.77,p[2]],s))
 }
 const a=rand()*TAU
 const wood=pink?blend(0x4e3436,0x87574a,rand()):blend(0x554033,0x887044,rand())
 const petal=pink?blend(0xffb9cb,0xfff3ef,rand()*.96):maple?blend(0xd87b3f,0xf6bb46,rand()):willow?0xc2d465:blend(0x6da84c,0xc3cd42,rand())
 const shade=pink?0xd3809a:maple?0x8e3b2d:willow?0x477e3c:0x185439
 const branch=(ps,rs,k,steps=3)=>limb(b,ps.map(world),rs.map(r=>r*s),k,wood,close?steps:(k>3?2:1))
 const reach=(.86+rand()*.35)*(willow?1.3:1),up=(.87+rand()*.25)*(close?1.07:1)
 const base=[0,-.46,0],knee=step(base,a,.16,1.21)
 const fork=step(knee,a+.57,.21+rand()*.27,.83*up)
 const shoulder=step(fork,a+2.22,.26+rand()*.46,1.39*up)
 const head=step(shoulder,a+1.45,.6,1.26*up)
 branch([base,[0,.18,0],knee,fork,shoulder,head],[.555,.386,.323,.282,.178,.066],close?11:7)
 if(close)for(let j=0;j<6;j++){
  const u=a+j*1.048+R()*.41
  branch([knee,step([0,0,0],u,.41,.155),step([0,0,0],u,.92+rand()*.6,-.32)],[.13,.197,.035],6)
 }
 // Independent flowering racemes and cascades. Tips share the endpoints of
 // the wood rather than a spherical crown surrounding all the branches.
 function tuft(p,angle,r,lit,amount){
  for(let k=0;k<amount;k++){
   const dist=sqrt(rand()),phase=k*2.4
   const dx=cos(phase)*dist*r,dz=sin(phase)*dist*r
   let tilt=(1-dist)*.53-.22+R()*.95
   let length=(close?.91:1.45)*r*(.8+rand()*.73)
   let breadth=length*(.54+rand()*.37)
   if(willow){
    breadth=.68+rand()*2.69
    tilt-=breadth*.42;length*=.81
   }
   const brightness=lit+.37*tilt+.21*R()-.088*dx+.07*dz
   const color=blend(shade,petal,smooth(.08,.93,brightness))
   const tip=plus(p,[dx,tilt*r,dz])
   const cell=willow?3:pink?(k%4===0?1:0):2
   cards.card(...world(tip),length*s,breadth*s,color,cell,willow?R()*.33:R()*.95+cos(angle)*.25)
  }
 }
 const count=close?8:6
 for(let j=0;j<count;j++){
  const a1=a+2.399*j+R()*.58,wide=j<4
  const root=j<2?fork:j<5?shoulder:head
  const len=(wide?3.05:1.88)*reach*(.69+rand()*.51)
  const gain=(wide?1.046:1.37)*up
  const mid=step(root,a1+.31,len*.31,gain*(.49+rand()*.47))
  const elbow=step(mid,a1-.26,len*.41,.19+R()*.57)
  const end=step(elbow,a1+.26,len*.29,(willow?.42:.81)+rand()*.56)
  const thick=(wide?.144:.094)*(.81+rand()*.36)
  branch([root,mid,elbow,end],[thick,thick*.69,thick*.37,.012],close?7:5)
  const irradiance=(wide?.54:.79)+R()*.27
  tuft(end,a1,wide?1.24:1.41,irradiance,close?18:9)
  for(let m=0;m<(close?4:2);m++){
   const sign=m%2===0?1:-1,angle=a1+(m<2?.93:1.32)*sign+R()*.56
   const start=m<2?elbow:mid
   const sprout=step(start,angle-.36,.39+rand()*.52,.29+rand()*.44)
   const tip=step(sprout,angle+.22,.38+rand()*.68,willow?-.29:.14+rand()*.73)
   branch([start,sprout,tip],[m<2?.053:.073,.027,.006],close?4:3,2)
   tuft(tip,angle,.77+rand()*.42,irradiance-.022,close?9:5)
   if(close){
    const twig=step(sprout,angle-1.3*sign,.61,.71*rand()-.19)
    branch([sprout,step(twig,angle+3,.31,-.18),twig],[.023,.011,.004],3,1)
    tuft(twig,angle,.465,irradiance-.19,5)
    if(pink){
     for(let n=0;n<3;n++){
      const droop=step(tip,angle+R()*1.9,.61*rand(),-.21-.47*rand())
      cards.card(...world(droop),s*(.42+rand()*.61),.72*s,blend(0xf58da6,0xffdddf,rand()),1,R()*1.44)
     }
    }
   }
  }
 }
 tuft(step(head,a,.26,1.55),a,1.77,.89,close?27:12)
}

// A domed, asymmetrical stone with a shaded, rough foot and a bleached cap.
export function boulder(b,x,y,z,r,rand){
 const n=r>.46?10:6,w=r*(.67+.88*rand()),h=r*(.39+.68*rand()),a=TAU*rand()
 const color=blend(0x515954,0xada594,rand())
 const radii=Array.from({length:n},()=>.83+rand()*.33)
 for(let k=0;k<4;k++)for(let j=0;j<n;j++){
  const angle=a+j*TAU/n,u=cos(angle),v=sin(angle),f=[.78,1,.79,.39][k]*radii[j]
  const p=[x+u*r*f+h*k*.052,y+h*([-.91,.06,.51,.76][k]+rand()*.23),z+v*w*f]
  const i=b.v(p,unit([u,[-.45,.09,.74,3.3][k],v]),rgb(color,.68+k*.156),j/n,k/4,9)
  if(k){
   const next=j===n-1?i-n+1:i+1
   b.i.push(i-n,i,next,next,next-n,i-n)
  }
  if(k===3&&j>1)b.i.push(i-j,i,i-1)
 }
}
