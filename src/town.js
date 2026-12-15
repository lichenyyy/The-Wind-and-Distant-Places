import {land,shore,block,benches,docks,PI,TAU,sin,cos,atan2,hypot,abs,min,max,rng,noise} from './land.js'
import {limb} from './botany.js'
import {buildHomes} from './houses.js'
import {chunks,blend,rgb} from './geometry.js'
const timber=0x704533,trim=0xf8e4bc,slate=0x385363,iron=0x2d3d40,white=0xfff4d7
export const lamps=[]
export function village(scene,mats,shadow,light=()=>{}){
 const rand=rng(176)
 const town=chunks(scene,mats.solid,19),gardens=chunks(scene,mats.card,21)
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
 function church(){
  let x=-31,z=-18,y=land(x,z)-.11
  place(x,z-6,y);box(0,3.62,0,9.64,9.8,10.32,0xffefd6,4)
  roof(9.64,10.32,8.5,3.79,slate,0xffeccd,false);block(x,z-6,9.7,10.32)
  for(let side of [-1,1]){
   place(x,z-6,y,side*PI*.5)
   for(let j of [-3.25,0,3.25]){
    panel(j,4.934,4.836,1.74,4.59,17)
    box(j-1.378,3.684,4.92,.404,8.31,.561,0xdebc92,8)
   }
  }
  place(x,z,y);block(x,z,5.56,5.55);shadow(x,z,7,.91,10)
  box(0,7.74,0,5.24,17,5.24,0xffefd5,4)
  for(let i of [-1,1])for(let j of [-1,1])box(i*2.53,7.92,j*2.53,.38,16.35,.38,0xd0ac84,8)
  for(let h of [1,8.96,13.42,16.24]){
   box(0,h,0,5.72,.273,5.72,0xc19d75,8)
   box(0,h+.175,0,5.92,.091,5.92,trim)
   box(0,h-.19,0,5.62,.109,5.62,0x77573e)
  }
  for(let i=0;i<4;i++){
   place(x,z,y,i*PI/2)
   panel(0,11.26,2.666,3.59,3.59,13)
   for(let j of [-1.23,0,1.23])panel(j,14.91,2.67,1.08,2.18,23)
   for(let j of [-1,1]){
    box(j*1.69,6.86,2.675,.288,3.67,.226,0xd9b595,8)
    box(j*1.69,8.52,2.675,.469,.303,.404,trim,8)
    tube([1.793*j,18.17,1.793],[0,26.69,0],.096,.032,0x879e9a,5)
    tube([3.24*j,16.5,3.24],[1.793*j,18.22,1.793],.093,.078,0x879e9a,5)
    box(j*2.44,17.03,2.441,.455,1.141,.451,0xe1b98f,8)
    tube([j*2.44,17.58,2.44],[j*2.44,19.381,2.44],.49,.014,0x395760,6)
   }
   for(let q=-5;q<=5;q++)box(.46*q,8.521,2.725,.154,.29,.216,0xba9775)
   panel(0,6.757,2.667,2.61,2.61,31)
   for(let j=0;j<36;j++){
    const ring=(a,r)=>[r*cos(a),11.26+r*sin(a),2.704]
    tube(ring(j*TAU/36,1.818),ring((j+1)*TAU/36,1.818),.079,.078,0x704632,5)
   }
   let p=b.tr
   b.quad(p(-3.25,16.48,3.25),p(3.25,16.48,3.25),p(1.79,18.2,1.79),p(-1.79,18.2,1.79),0x355763,5,6,2)
   b.tri(p(-1.8,18.19,1.8),p(1.8,18.19,1.8),p(0,26.6,0),0x325261,4)
  }
  place(x,z,y);box(0,16.42,0,6.51,.21,6.51,timber)
  box(0,18.2,0,3.77,.21,3.77,0x749397)
  tube([0,26,0],[0,28,0],.095,.059,0xdba049,8)
  tube([0,26,0],[0,26.46,0],.3,.22,0xfac469,10,true)
  box(0,27.51,0,1.16,.108,.115,0xffcd73)
  // Recessed archivolt with radial voussoirs and a glazed fanlight.
  box(0,1.738,2.79,2.8,3.35,.31,timber,3)
  panel(0,3.362,2.842,2.816,2.86,17)
  for(let i=0;i<19;i++){
   let a=PI*i/19,e=a+.158
   const stone=(t,r,z)=>b.tr(cos(t)*r,3.384+sin(t)*r,z)
   for(let [r,s,z] of [[1.389,1.848,3.17],[1.818,1.938,3.24],[1.29,1.417,3.206]]){
    b.quad(stone(a,r,z),stone(a,s,z),stone(e,s,z),stone(e,r,z),i%3?0xdaba92:trim,8)
    b.quad(stone(e,s,z),stone(a,s,z),stone(a,s,2.59),stone(e,s,2.59),0x987863,8)
    b.quad(stone(a,r,z),stone(e,r,z),stone(e,r,2.59),stone(a,r,2.59),0x947562,8)
   }
  }
  for(let i of [-1,1]){
   tube([i*1.623,.29,2.916],[i*1.623,3.41,2.916],.289,.261,0xe0c199,12,8)
   for(let h of [.43,.68,3.19,3.371])box(i*1.63,h,2.952,.738,.185,.696,0xc69976,8)
   box(i*.65,1.818,2.96,1.207,3.035,.093,0x70422f,3)
   panel(.682*i,2.35,3.026,.8,1.477,17)
   for(let h of [.711,1.381])box(i*.67,h,3.053,1.051,.086,.06,iron)
   box(.19*i,1.576,3.077,.091,.436,.104,0xd79e54)
  }
  for(let j=0;j<3;j++)box(0,.25-.14*j,3+j*.39,3.44+j*.39,.31,.45,0xcebfad,8)
 }
 church()
 light(-31,-14,5,.79)
 const houses=[
 [-30.5,-.7,7.7,6.7,2,PI],[-39.77,-2.8,5.92,6.5,2,.09],[-39.69,-16,5.75,6.1,3,.04],
 [-22.4,-16.22,5.21,5.67,2,.05],[-21.85,-25.33,5.63,5.94,2,.17],[-16.9,-33.85,5.93,6.06,2,.24],
 [-29.84,9.69,7.08,5.8,2,1.29],[-39.9,16.7,5.67,5.56,2,1.4],[-42,9.9,5.55,5.38,2,.22],
 [-50.42,1.39,7.1,6.89,2,1.48],[-49.7,-8,6.3,6.8,3,1.43],[-51,-18.6,8.4,6.1,2,1.06],
 [-41.1,-26,6.22,6.3,2,.07],[-34,-36.6,7.7,6.7,3,.51],[-25.31,-38.38,6.52,6.2,2,.13],
 [-6.4,-43,7.4,6.67,3,.31],[4,-48,8.3,6.1,2,-.25],[-58,-9,7,8.3,2,1.77],
 [-56,12,7.14,6.3,2,.82],[-45,-38,6.7,7.3,2,.52],[39,-65,8.42,5.9,1,.12],
 [51,-49,8.3,6.5,2,-.21],[21,-62,7.4,6.8,1,.77],[-55,32,7.1,6.8,1,-.32]
 ]
 buildHomes(houses,town,shadow,light,gardens,rand)
 gardens.finish()
 // Carved basin at the centre of the square.
 place(-28.6,-8.31)
 block(-28.6,-8.31,3.56,3.56,0,true);shadow(-28.6,-8.31,3)
 const moulding=[[0,1.95],[.16,1.94],[.18,1.82],[.24,1.82],[.35,1.69],[.52,1.713],[.57,1.85],[.66,1.864],[.728,1.814],[.728,1.698],[.65,1.677]]
 const pedestal=[[.64,.527],[.771,.515],[.78,.42],[.92,.408],[1.066,.329],[1.163,.344],[1.192,.413],[1.271,.415],[1.39,.329],[1.741,.234],[1.851,.27],[1.926,.446],[2.136,.83],[2.234,.861],[2.256,.951],[2.348,.946],[2.373,.814],[2.281,.811]]
 function lathe(rings){
  const n=32
  for(let i=0;i<rings.length;i++){
   const [y,r]=rings[i],[Y,R]=rings[min(i+1,rings.length-1)]
   const m=hypot(R-r,Y-y)||1
   for(let j=0;j<=n;j++){
    const a=TAU*j/n,u=cos(a),v=sin(a)
    const index=b.v(b.tr(r*u,y,r*v),[u*(Y-y)/m,(r-R)/m,v*(Y-y)/m],rgb(0xe2c9a6,.88+sin(j*3.86)*.06),j/n,y,8)
    if(i&&j)b.i.push(index-n-2,index,index-1,index-n-2,index-n-1,index)
   }
  }
 }
 lathe(moulding);lathe(pedestal)
 lathe([[2.23,.269],[2.44,.23],[2.51,.261],[2.89,.136],[2.96,.218],[3.061,.177],[3.21,.008]])
 for(let [y,r] of [[.665,1.68],[2.308,.84]])tube([0,y-.035,0],[0,y,0],r,r,0x62bfbc,36,12,true)
 for(let q=0;q<12;q++){
  let a=q*TAU/12
  let pt=t=>b.tr(cos(a)*(.781+.62*t),2.322+.598*t-2.269*t*t,sin(a)*(.781+.62*t))
  let line=Array.from({length:9},(_,i)=>pt(i/8))
  limb(b,line,[.019,.027,.031,.029,.023,.019,.018,.017,.015],5,0xb5f9ff,1,12)
  for(let j=0;j<5;j++){
   const X=cos(a)*1.41+rand()*.155,Z=sin(a)*1.41+rand()*.137
   tube([X,.66,Z],[X+.052,.7+rand()*.128,Z-.03],.031,.008,0xd5fcff,4,12)
  }
 }
 for(let [x,z] of [[-33.65,-6.41],[-27.2,-5.53],[-31.62,-6.21]]){
   place(x,z);tube([0,.04,0],[0,.85,0],.17,.08,iron);tube([0,.85,0],[0,.94,0],.63,.63,timber,14,3,true)
   block(x,z,1.36,1.36,0,true)
   shadow(x,z,1.42,.76)
   tube([0,.938,0],[0,1.08,0],.091,.122,0xe2b980,10,8,true)
   panel(0,1.19,.011,.407,.402,24)
   for(let side of [-1,1]){
    const u=side*.784
    box(u,.47,0,.412,.071,.492,timber,3)
    for(let end of [-1,1]){
     tube([u+.17,.477,.18*end],[u+.234,-.026,.222*end],.028,.029,iron,5)
     tube([u-.17,.477,.18*end],[u-.234,-.026,.222*end],.028,.029,iron,5)
     tube([u+.176*side,.471,.18*end],[u+.266*side,.933,.18*end],.022,.024,iron,4)
    }
    for(let y of [.821,.941])box(u+.255*side,y,0,.071,.085,.444,0x9d5739,3)
   }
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
  for(let j=0;j<Math.ceil(d/.29);j++){
   const v=-d*.5+.145+j*.29
   box(0,-.086,v,w,.173,.279,blend(0x815637,0xc6915d,rand()),3)
   for(let i of [-.94,.94])tube([i,-.004,v],[i,.007,v],.022,.022,iron,6,0,true)
  }
  for(let i of [-1,1]){
   box(i*.94,-.28,0,.17,.27,d,timber,3)
   for(let j=0;j<=4;j++){
    let u=i*1.31,v=(j/4-.5)*(d-.25)
    tube([u,-4,v],[u,.54,v],.136,.132,timber,9,3,true);block(x+u,Z+v,.27)
    tube([u,.48,v],[u,.536,v],.141,.147,iron,12)
    for(let h of [.259,.297,.335,.372])tube([u,h,v],[u,h+.035,v],.149,.148,0xd6b78a,13)
    if(j>0){
     const span=(d-.25)/4
     const points=Array.from({length:7},(_,k)=>b.tr(u,.31-.21*sin(PI*k/6),v-span*k/6))
     limb(b,points,points.map(()=>.027),6,0xd4ad76,1,3)
    }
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
  for(let side of [-1,1]){
   const sail=(u,t)=>{
    const k=side<0?1:.824
    return p(side*(.078+u*(1-t)*2.23),1.091+k*4.961*t+.17*u*(1-t),.067+sin(PI*u)*(.44-.28*t))
   }
   for(let i=0;i<9;i++)for(let j=0;j<7;j++){
    const u=i/9,t=j/7
    const col=j===0?side<0?0xa74735:0x426c75:i===8?0xe4cba6:0xfff4d9
    b.quad(sail(u,t),sail(u+1/9,t),sail(u+1/9,t+1/7),sail(u,t+1/7),col,10)
   }
   tube([side*2.48*s,.687*s,0],[0,6.236*s,0],.014,.013,0x6c523e,4)
   tube([0,1.08*s,.09*s],[side*2.31*s,1.25*s,.09*s],.041,.04,0x714333,6)
   for(let k=-8;k<8;k++){
    const curve=u=>[u*2.642*s,(.493+u*u*.28)*s,side*(.78*(1-u*u)+.018)*s]
    tube(curve(k/8),curve((k+1)/8),.067,.064,timber,5)
   }
  }
  b.tri(p(0,6.36,0),p(.95,6.16,.01),p(0,6,0),0xe74e35)
 }
 function pow2(x){return x*x}
 yacht(15,-4,.44,1.03);yacht(37,-12,-.28,.7);yacht(-9,-13,.63,.54)
 town.finish()
}
