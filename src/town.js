import {land,shore,block,benches,docks,PI,TAU,sin,cos,atan2,hypot,abs,min,max,rng,noise} from './land.js'
import {Batch,chunks,blend,rgb} from './geometry.js'
const timber=0x704533,trim=0xf8e4bc,slate=0x385363,iron=0x2d3d40,white=0xfff4d7
const walls=[0xffdda0,0xfff2ca,0xefaa79,0xeedbbd,0xefc478,0xe69a72,0xffecd3,0xe7d6ac,0xffe7c2]
const roofs=[0xc96138,0x9c4331,0x9b4630,0xb35537,0x556a71,0xd1713b]
const shutters=[0x397871,0x587244,0x98513a,0x3d686e]
export const lamps=[]
export function village(scene,mats,shadow,light=()=>{}){
 const rand=rng(176),choose=a=>a[Math.floor(rand()*a.length)]
 const town=chunks(scene,mats.solid,25)
 let b
 function place(x,z,y=land(x,z),a=0){
  b=town.get(x,z);b.frame(x,y,z,a)
 }
 const box=(...args)=>b.box(...args),tube=(...args)=>b.tube(...args)
 function panel(x,y,z,w,h,k,c=0xffffff){
  let p=b.tr
  b.quad(p(x-w*.5,y-h*.5,z),p(x+w*.5,y-h*.5,z),p(x+w*.5,y+h*.5,z),p(x-w*.5,y+h*.5,z),c,k)
 }
 function roof(w,d,h,r,col,wall,beam=true){
  let p=b.tr,A=w/2,C=d/2,U=A+.59,V=C+.48,Y=h+r
  for(let sign of [-1,1]){
   let a=sign*U
   let q=[p(a,h-.3,V),p(a,h-.3,-V),p(0,Y,-V),p(0,Y,V)]
   if(sign<0)q=[q[1],q[0],q[3],q[2]]
   b.quad(...q,col,5,V*2,hypot(U,r))
   box(a,h-.32,0,.19,.21,V*2,timber,3)
   let L=sign*C
   b.tri(p(-A*sign,h,L),p(A*sign,h,L),p(0,Y,L),wall,4)
   box(0,h,L,w+.12,.19,.21,timber,3)
   for(let u of [-1,1])tube([u*U,h-.35,sign*V],[0,Y,sign*V],.12,.12,timber,6,3)
   if(beam){
    box(0,h+r*.44,L,.17,r*.92,.24,timber,3)
    for(let j of [-1,1])tube([j*A*.66,h,L+sign*.04],[0,h+r*.66,L+sign*.04],.096,.09,timber,5,3)
   }
  }
  tube([0,Y, -V-.06],[0,Y,V+.06],.15,.15,rgb(col,.76),8,3,true)
 }
 function windowAt(u,y,Z,sh,full,boxFlowers){
  const w=1.03,h=1.48
  box(u,y,Z,w+.24,h+.24,.14,trim,4)
  box(u,y,Z+.08,w,h,.105,0x453432)
  panel(u,y,Z+.136,w-.13,h-.13,6,choose([0x436175,0x558399,0x395562]))
  box(u,y,Z+.146,.055,h,.06,trim);box(u,y+.18,Z+.15,w,.052,.06,trim)
  box(u,y-.82,Z+.09,1.45,.13,.34,trim)
  if(full)for(let side of [-1,1]){
   box(u+side*.81,y,Z+.11,.42,h,.095,sh,3)
   for(let j of [-1,1])box(u+side*.81,y+j*.54,Z+.159,.46,.083,.055,rgb(sh,.65))
  }
  if(boxFlowers){
   box(u,y-.72,Z+.29,1.27,.23,.35,timber,3)
   box(u,y-.56,Z+.32,1.16,.16,.32,0x49723c)
   for(let j=0;j<8;j++){
    let x=u+(rand()-.5)*1.15
    tube([x,y-.51,Z+.41],[x+.05,y-.45+rand()*.145,Z+.47],.092,.081,choose([0xf34453,0xffb173,0xff8197,white]),5,0,true)
   }
  }
 }
 function home(x,z,w,d,floors,angle=0,cafe=false){
  let y=land(x,z)-.19,h=floors*2.93+.45,wall=choose(walls),top=choose(roofs),sh=choose(shutters),half=rand()<.56
  if(cafe){wall=0xffe6bc;top=0xb5442f;sh=0x357471}
  light(x+sin(angle)*d*.52,z+cos(angle)*d*.52,4.85,.52)
  place(x,z,y,angle);block(x,z,w+.45,d+.45,angle);shadow(x,z,w*.94,.84,d*.94)
  box(0,(h-2.7)*.5,0,w,h+2.7,d,wall,4)
  box(0,-.69,0,w+.16,2.37,d+.14,0x948171,8)
  for(let j=1;j<floors;j++)box(0,j*2.93+.24,0,w+.19,.19,d+.2,half?timber:trim,3)
  for(let side of [-1,1])for(let end of [-1,1])box(w*.5*side,h*.5,d*.5*end,.21,h,.21,half?timber:trim,3)
  roof(w,d,h,w*.41,top,wall,half)
  let chimneyX=-w*.24,z0=d*(rand()-.5)*.63
  box(chimneyX,h+w*.25,z0,.65,w*.51,.7,0xb9866c,8)
  box(chimneyX,h+w*.50,z0,.82,.22,.84,0x64463d)
  for(let j=0;j<4;j++){
   place(x,z,y,angle+j*PI/2)
   let width=(j%2)?d:w,Z=(j%2?w:d)*.5,columns=width>6.9?3:2
   for(let floor=0;floor<floors;floor++){
    for(let i=0;i<columns;i++){
     let u=width*((i+.5)/columns-.5)
     if(!floor&&!j&&i===1){
      box(u,1.4,Z,1.63,2.8,.26,trim)
      box(u,1.37,Z+.15,1.3,2.61,.2,timber,3)
      panel(u,1.95,Z+.26,.88,.8,6,0x507477)
      box(u,.24,Z+.34,1.75,.21,.6,0xbbab94,8)
      box(u+.41,1.29,Z+.3,.09,.19,.1,0xe3b360)
     }else windowAt(u,1.83+2.93*floor,Z,sh,j!==2,(!j||j===1)&&floor>0&&rand()<.82)
    }
   }
   if(!j&&cafe){
    for(let i=0;i<14;i++){
     let a=-w*.48+i*w*.96/14,l=w*.96/14
     let p=b.tr,color=i%2?0xfff3ce:0xc94a34
     b.quad(p(a,2.6,Z+1.64),p(a+l,2.6,Z+1.64),p(a+l,3.29,Z),p(a,3.29,Z),color)
     box(a+l*.5,2.51,Z+1.65,l,.205,.066,color)
    }
    box(0,3.82,Z+.1,2.76,.86,.15,timber)
    panel(0,3.82,Z+.185,2.74,.86,14)
   }
  }
 }
 function church(){
  let x=-31,z=-18,y=land(x,z)-.11
  place(x,z-6,y);box(0,3.62,0,9.64,9.8,10.32,0xffefd6,4)
  roof(9.64,10.32,8.5,3.79,slate,0xffeccd,false);block(x,z-6,9.7,10.32)
  place(x,z,y);block(x,z,5.56,5.55);shadow(x,z,7,.91,10)
  box(0,7.74,0,5.24,17,5.24,0xffefd5,4)
  for(let i of [-1,1])for(let j of [-1,1])box(i*2.53,7.92,j*2.53,.38,16.35,.38,0xd0ac84,8)
  for(let h of [1,9.1,13.42,16.24])box(0,h,0,5.73,.28,5.73,0xc19d75)
  for(let i=0;i<4;i++){
   place(x,z,y,i*PI/2)
   panel(0,11.26,2.645,3.34,3.34,13)
   for(let j of [-.88,0,.88]){
    box(j,14.91,2.637,.6,1.76,.06,0x3e3532)
    for(let k=0;k<5;k++)box(j,14.28+k*.29,2.71,.6,.079,.09,0x8c6653)
   }
   box(0,6.6,2.64,.63,2.42,.08,0x475063,6)
   let p=b.tr
   b.quad(p(-3.25,16.48,3.25),p(3.25,16.48,3.25),p(1.79,18.2,1.79),p(-1.79,18.2,1.79),0x355763,5,6,2)
   b.tri(p(-1.8,18.19,1.8),p(1.8,18.19,1.8),p(0,26.6,0),0x325261,4)
  }
  place(x,z,y);box(0,16.42,0,6.51,.21,6.51,timber)
  box(0,18.2,0,3.77,.21,3.77,0x749397)
  tube([0,26,0],[0,28,0],.095,.059,0xdba049,8)
  tube([0,26,0],[0,26.46,0],.3,.22,0xfac469,10,true)
  box(0,27.51,0,1.16,.108,.115,0xffcd73)
  box(0,1.9,2.79,2.8,3.8,.31,timber,3)
  for(let j of [-1,1]){box(.649*j,1.91,2.96,1.21,3.57,.093,0x70422f,3);box(.72*j,2.59,3,.72,1.35,.07,0x384f53,6);box(.19*j,1.54,3.05,.095,.46,.14,0xd79e54)}
  for(let j=0;j<3;j++)box(0,.25-.14*j,3+j*.39,3.44+j*.39,.31,.45,0xcebfad,8)
 }
 church()
 light(-31,-14,5,.79)
 const houses=[
 [-30.5,-.7,7.7,6.7,2,PI,true],[-39.77,-2.8,5.92,6.5,2,.09],[-39.69,-16,5.75,6.1,3,.04],
 [-22.4,-16.22,5.21,5.67,2,.05],[-21.85,-25.33,5.63,5.94,2,.17],[-16.9,-33.85,5.93,6.06,2,.24],
 [-29.84,9.69,7.08,5.8,2,1.29],[-39.9,16.7,5.67,5.56,2,1.4],[-42,9.9,5.55,5.38,2,.22],
 [-50.42,1.39,7.1,6.89,2,1.48],[-49.7,-8,6.3,6.8,3,1.43],[-51,-18.6,8.4,6.1,2,1.06],
 [-41.1,-26,6.22,6.3,2,.07],[-34,-36.6,7.7,6.7,3,.51],[-25.31,-38.38,6.52,6.2,2,.13],
 [-6.4,-43,7.4,6.67,2,.35],[4,-48,8.3,6.1,2,-.25],[-58,-9,7,8.3,2,1.77],
 [-56,12,7.14,6.3,2,.82],[-45,-38,6.7,7.3,2,.52],[39,-65,8.42,5.9,1,.12],
 [51,-49,8.3,6.5,2,-.21],[21,-62,7.4,6.8,1,.77],[-55,32,7.1,6.8,1,-.32]
 ]
 for(let h of houses)home(...h)
 // Carved basin at the centre of the square.
 place(-28.6,-8.31)
 block(-28.6,-8.31,3.56,3.56,0,true);shadow(-28.6,-8.31,3)
 for(let [y,h,r,s] of [[0,.33,1.88,1.74],[.33,.27,1.65,1.83],[.6,.12,1.88,1.88],[.65,1.22,.43,.24],[1.86,.34,.37,.93],[2.2,.1,.94,.94],[2.27,.73,.26,.11]]){
  tube([0,y,0],[0,y+h,0],r,s,0xd6c0a3,18,8,true)
 }
 tube([0,.71,0],[0,.74,0],1.68,1.68,0x55bed0,24,0,true)
 for(let q=0;q<8;q++){
  let a=q*TAU/8
  for(let i=0;i<8;i++){
   let pt=t=>[cos(a)*(.85+.45*t),2.31+.38*t-1.98*t*t,sin(a)*(.85+.45*t)]
   tube(pt(i/8),pt((i+1)/8),.022,.042,0xa8eaff,4)
  }
 }
 for(let [x,z] of [[-33.65,-6.41],[-27.2,-5.53],[-31.62,-6.21]]){
   place(x,z);tube([0,.04,0],[0,.85,0],.17,.08,iron);tube([0,.85,0],[0,.94,0],.63,.63,timber,14,3,true)
   block(x,z,1.36,1.36,0,true)
 }
 function lamp(x,z){
  lamps.push([x,land(x,z)+3.64,z]);light(x,z,6,.84)
  place(x,z);block(x,z,.4);shadow(x,z,.83)
  tube([0,-.24,0],[0,.48,0],.19,.14,iron)
  tube([0,.46,0],[0,3.26,0],.097,.057,iron,8)
  for(let y of [.45,2.92,3.18])tube([0,y,0],[0,y+.095,0],.122,.117,0x9d774c)
  box(0,3.26,0,.46,.08,.46,iron);box(0,3.59,0,.37,.6,.37,0xffdf8a,7)
  for(let i of [-1,1])for(let j of [-1,1])box(i*.195,3.59,j*.195,.04,.64,.04,iron)
  box(0,3.93,0,.59,.07,.59,iron);tube([0,3.96,0],[0,4.22,0],.36,.042,iron,8)
  tube([0,4.1,0],[0,4.34,0],.063,.036,0x906436)
 }
 for(let pos of [[-19.7,11],[-23.7,7],[-17.9,-5],[-19,-20],[-24,-12.7],[-37.34,-11.92],[-36.8,5],[-10.55,36],[6.4,33.5],[45,39],[-7.1,49.8]])lamp(...pos)
 function seat(x,z,angle){
  let y=land(x,z)
  place(x,z,y,angle);block(x,z,2.19,.78,angle);shadow(x,z,1.7)
  benches.push({x,z,y,yaw:PI-angle})
  for(let a of [-.83,.83]){
   for(let end of [-.22,.22])box(a,.15,end,.094,.75,.09,iron)
   box(a,.76,-.24,.08,.75,.08,iron)
   box(a,.68,0,.09,.069,.57,iron)
  }
  for(let j=0;j<4;j++)box(0,.5,.235-j*.153,2.13,.09,.134,0xae633a,3)
  for(let j=0;j<3;j++)box(0,.782+j*.166,-.222,2.15,.14,.083,0xad6841,3)
 }
 seat(7.7,49.1,PI+.38);seat(-18.1,1.6,1.25);seat(62.5,39.4,-2.19)
 seat(24,36.25,-2.96);seat(-44,39.35,1.33);seat(14,-47.82,-.2);seat(59,16,-1.66)
 function sign(x,z,a){
  place(x,z,land(x,z),a);block(x,z,.26)
  box(0,.93,0,.121,2.37,.155,timber,3)
  box(0,1.63,.149,1.54,.692,.14,0x825636,3)
  panel(0,1.63,.226,1.5,.661,15)
 }
 sign(-5.38,40.65,.38);sign(7.9,37.2,-1.15);sign(-18.5,9.3,1.15)
 function fence(arr){
  let prev
  for(let j=1;j<arr.length;j++){
   let [x,z]=arr[j-1],[X,Z]=arr[j],N=Math.ceil(hypot(x-X,z-Z)/2.25)
   for(let k=j===1?0:1;k<=N;k++){
    let a=x+(X-x)*k/N,c=z+(Z-z)*k/N,y=land(a,c)
    place(a,c,y);box(0,.425,0,.163,1.34,.167,0x8e5633,3)
    box(0,1.09,0,.183,.077,.184,0xbb8051,3);shadow(a,c,.56)
    if(prev){
     const [X,Y,Z]=prev
     for(let h of [.43,.873])tube([0,h,0],[X-a,Y+h-y,Z-c],.082,.078,0x9d663f,6,3)
     block((a+X)*.5,(c+Z)*.5,hypot(X-a,Z-c),.164,-atan2(Z-c,X-a))
    }
    prev=[a,y,c]
   }
  }
 }
 fence([[3.2,45.1],[2.6,42.8],[.8,39.5],[-2.3,36.4],[-5.2,34.8]])
 fence([[-11.3,28],[-13.5,22],[-17,15.3]])
 fence([[-3.6,49],[-4,45.5],[-7.7,39.2],[-10,37]])
 fence([[18,32.6],[24,32.25],[30,31.6],[36,29]])
 fence([[52,39.7],[57,38.31],[61.2,37]])
 fence([[31,-56],[37,-56],[42,-55],[46,-53]])
 function pier(x,z,z2){
  const h=.83,w=2.72,d=abs(z-z2),Z=(z+z2)/2
  place(x,Z,h);docks.push({x,z:Z,w,d,y:h})
  for(let j=0;j<Math.ceil(d/.29);j++)box(0,-.086,-d*.5+.145+j*.29,w,.173,.279,blend(0xab744d,0xdb9f66,rand()),3)
  for(let i of [-1,1]){
   box(i*.94,-.28,0,.17,.27,d,timber,3)
   for(let j=0;j<=4;j++){
    let u=i*1.31,v=(j/4-.5)*(d-.25)
    tube([u,-4,v],[u,.54,v],.136,.132,timber,9,3,true);block(x+u,Z+v,.27)
    tube([u,.25,v],[u,.34,v],.148,.148,0xd6b78a,9)
   }
  }
 }
 pier(10,31,19);pier(25,-40,-32)
 function yacht(x,z,a,s){
  place(x,z,.04,a)
  const p=(x,y,z)=>b.tr(x*s,y*s,z*s)
  let last
  for(let j=-8;j<=8;j++){
   let u=j/8,w=.78*(1-pow2(u))+.018,c=u*2.64
   let pts=[p(c,.49+u*u*.28,w),p(c,-.1,w*.72),p(c,-.1,-w*.72),p(c,.49+u*u*.28,-w)]
   if(last){
    for(let k of [0,2])b.quad(last[k],pts[k],pts[k+1],last[k+1],0xffe5ba)
    b.quad(pts[0],pts[3],last[3],last[0],0x8e5435)
   }
   last=pts
  }
  tube([0,.41*s,0],[0,6.36*s,0],.055,.037,0x855336)
  b.tri(p(-.09,5.96,0),p(-.09,.96,.08),p(-2.39,.96,0),0xffffea,10)
  b.tri(p(.11,5.5,0),p(.17,1,.11),p(2.12,1.14,0),0xfff2cc,10)
  b.tri(p(0,6.36,0),p(.95,6.16,.01),p(0,6,0),0xe74e35)
 }
 function pow2(x){return x*x}
 yacht(15,-4,.44,1.03);yacht(37,-12,-.28,.7);yacht(-9,-13,.63,.54)
 town.finish()
}
