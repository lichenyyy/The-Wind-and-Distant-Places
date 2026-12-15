import {PI,cos,sin,max,min,hypot,land,block} from './land.js'
import {rgb} from './geometry.js'

const oak=0x664032,dark=0x473235,cream=0xffe8bc,limestone=0xdfc39c,iron=0x29393b,terracotta=0xb45235
// A street is composed deliberately: width, roof line, facing, trim and trade.
const palette={
 chalet:[0xffe4b8,0x85422f,0x587a52],inn:[0xf8d49c,0x476479,0x30675e],
 villa:[0xe9a873,0xbd5434,0x396254],bakery:[0xf8c17a,0xc65a32,0x517066],
 lodge:[0xecd0a5,0x47566a,0x773d34],cafe:[0xfadfb0,0x9c4432,0x357272],
 arcades:[0xffde97,0xc36743,0x33615c],mill:[0xf4dbba,0x8c3529,0x547b80]
}
const sequence=['cafe','mill','villa','inn','villa','chalet','arcades','chalet','mill',
 'lodge','bakery','inn','chalet','arcades','mill','villa','chalet','lodge','mill','villa','chalet','mill','lodge','chalet']

export function buildHomes(houses,town,shadow,light,gardens,rand){
 for(let id=0;id<houses.length;id++){
  const [x,z,w,d,floors,angle]=houses[id]
  const type=sequence[id], [color,top,shutter]=palette[type]
  const chalet=type==='chalet'||type==='lodge',timber=chalet||type==='mill'||type==='inn'
  const hip=!timber,shop=['cafe','bakery','inn'].includes(type)
  const high=type==='inn'||type==='mill'||type==='lodge'
  const wall=rgb(color,.92+rand()*.1)
  const h=floors*(type==='villa'?3.21:2.96)+.43+(type==='inn'?.77:0)
  const rise=w*(hip?.29:high?.586:.369)
  const y=land(x,z)-.19
  const b=town.get(x,z).frame(x,y,z,angle)
  const box=(...args)=>b.box(...args),tube=(...args)=>b.tube(...args)
  const face=(i)=>b.frame(x,y,z,angle+i*PI*.5)
  function panel(u,Y,Z,W,H,k,tint=0xffffff){
   const p=b.tr
   b.quad(p(u-W*.5,Y-H*.5,Z),p(u+W*.5,Y-H*.5,Z),p(u+W*.5,Y+H*.5,Z),p(u-W*.5,Y+H*.5,Z),tint,k)
  }
  block(x,z,w+.45,d+.45,angle)
  shadow(x,z,w*.91,.91,d*.9)
  light(x+sin(angle)*d*.52,z+cos(angle)*d*.52,5.24,.63)
  box(0,(h-2.7)*.5,0,w,h+2.7,d,wall,4)
  box(0,-.83,0,w+.18,2.67,d+.18,0x9d8972,8)
  box(0,.51,0,w+.26,.15,d+.24,limestone)
  for(let j=1;j<floors;j++)box(0,j*(h-.43)/floors+.24,0,w+.21,.166,d+.21,timber?oak:cream,timber?3:4)
  for(let i of [-1,1])for(let j of [-1,1]){
   box(i*w/2,h*.5,j*d/2,.212,h,.212,timber?oak:cream,timber?3:8)
   if(hip)for(let q=0;q<h-1;q+=.86)box(i*(w/2-.08),.74+q,j*(d/2-.08),.47,.37,.47,limestone,8)
  }
  // The hipped roofs run across the street. Steeper trussed gables face it.
  if(hip){
   box(0,h-.15,0,w+.45,.24,d+.45,cream)
   box(0,h+.04,0,w+.7,.19,d+.7,oak)
   const ridge=w*.19
   for(let j of [0,2]){
    face(j)
    const p=b.tr,a=w*.5+.45,c=d*.5+.45
    const L=p(-a,h+.1,c),R=p(a,h+.1,c),G=p(ridge,h+rise,0),F=p(-ridge,h+rise,0)
    b.quad(L,R,G,F,top,5,w+.9,hypot(c,rise))
    const point=p(a,h+.1,-c)
    cap(b,R,point,G,top,c*2,a-ridge)
    tube([a,h+.11,c],[ridge,h+rise,0],.117,.106,rgb(top,.79),7)
    tube([-a,h+.11,c],[-ridge,h+rise,0],.117,.106,rgb(top,.79),7)
    if(type!=='villa'&&j===0)dormer(b,0,h,d*.5+.38,rise,top)
   }
   face(0)
   tube([-ridge,h+rise,0],[ridge,h+rise,0],.113,.113,rgb(top,.74),7)
  }else{
   const a=w*.5+(chalet?.94:.58),v=d*.5+(chalet?1.17:.57)
   for(let j of [0,2]){
    face(j)
    const p=b.tr
    b.quad(p(a,h-.28,v),p(a,h-.28,-v),p(0,h+rise,-v),p(0,h+rise,v),top,5,2*v,hypot(a,rise))
    box(a,h-.33,0,.2,.212,2*v,oak,3)
    b.tri(p(-w*.5,h,d*.5),p(w*.5,h,d*.5),p(0,h+rise,d*.5),wall,4)
    box(0,h,d*.5,w+.22,.21,.24,dark,3)
    for(let side of [-1,1]){
     tube([side*a,h-.32,v],[0,h+rise,v],.147,.15,oak,7,3)
     tube([side*a,h-.18,v+.038],[0,h+rise+.09,v+.038],.044,.054,cream,5)
     tube([side*a,h-.45,v],[0,h+rise-.14,v],.055,.054,dark,5)
     tube([side*.81,h+.08,d*.5+.04],[side*w*.329,h+rise*.34,d*.5+.04],.079,.084,oak,5,3)
     box(.798*side,h+rise*.342,d*.5,.148,rise*.664,.21,oak,3)
    }
    for(let q of [-.35,-.17,0,.17,.35]){
     box(q*w,h+rise*(1-Math.abs(q)*w/a)-.22,v-.39,.156,.191,.976,dark,3)
    }
    panel(0,h+rise*.335,d*.5+.019,1.23,min(1.52,rise*.555),high?17:16)
    box(0,h+.186,d*.5+.119,1.57,.113,.424,oak,3)
    if(high&&j===0)dormer(b,0,h,a,rise,top,1)
   }
   face(0)
   tube([0,h+rise,-v-.09],[0,h+rise,v+.09],.142,.142,rgb(top,.78),8,3,true)
  }
  const cx=-.269*w,cz=(rand()-.5)*d*.59,cy=h+rise*.79+.7
  box(cx,(h+cy)*.5,cz,.728,cy-h,.71,0xb8876e,8)
  for(let j of [0,.29])box(cx,cy-j,cz,.944,.126,.869,0x743e32,8)
  for(let j of [-.18,.18])tube([cx+j,cy,cz],[cx+j,cy+.337,cz],.141,.171,terracotta,8,8,true)
  // Windows are inset painted joinery, bordered by modelled stone,
  // working-depth sills, opening shutters and projecting planters.
  function planter(u,Y,Z,W){
   box(u,Y,Z+.14,W,.226,.31,terracotta,3)
   box(u,Y+.103,Z+.14,W+.083,.096,.359,0x773831)
   panel(u,Y+.276,Z+.331,W+.29,.646,rand()>.24?24:26)
   panel(u+.06,Y+.311,Z+.174,W+.19,.635,24)
  }
  for(let j=0;j<4;j++){
   face(j)
   const W=j%2?d:w,Z=(j%2?w:d)*.5,cols=W>6.9?3:2
   const front=j===0,show=front||j===1
   const balcony=front&&floors>1&&(chalet||type==='inn'||type==='villa'||type==='arcades')
   if(chalet&&floors>1)panel(0,(3.29+h)*.5,Z+.009,W,h-3.29,27)
   box(-W*.5+.16,h*.5,Z+.133,.084,h,.08,0x715848)
   for(let floor=0;floor<floors;floor++)for(let col=0;col<cols;col++){
    const u=W*((col+.5)/cols-.5),Y=1.828+(h-.43)/floors*floor
    if(!floor&&front&&col===1){
     box(u,1.531,Z+.09,1.594,2.79,.172,limestone,8)
     box(u,1.469,Z+.205,1.343,2.68,.167,shutter,3)
     panel(u,2.02,Z+.293,1.149,1.32,hip?17:16)
     for(let k of [-.283,.283])box(u+k,.892,Z+.298,.503,.726,.055,rgb(shutter,.729),3)
     box(u+.461,1.241,Z+.36,.092,.207,.118,0xe8aa49)
     box(u,.292,Z+.39,1.811,.19,.71,0xbda78c,8)
     box(u,.163,Z+.48,2.079,.174,.94,0xbda78c,8)
     continue
    }
    const shopfront=front&&!floor&&(shop||type==='arcades')
    const wide=shopfront?W/cols-.38:hip?1.31:1.215
    const H=shopfront?2.17:hip?1.872:1.576
    const curved=shopfront||type==='arcades'||(type==='villa'&&floor===1)
    if(!curved)box(u,Y,Z+.04,wide+.16,H+.19,.168,timber?oak:cream,3)
    panel(u,Y,Z+.134,wide,H,curved?17:chalet?18:16)
    box(u,Y-H*.5-.045,Z+.15,wide+.219,.122,.361,limestone,8)
    if(!shopfront&&j!==2)for(let sign of [-1,1]){
     const center=u+sign*(wide*.5+.263)
     if(W/cols>2.24){
      box(center,Y,Z+.096,.404,H,.135,rgb(shutter,.73),3)
      panel(center,Y,Z+.169,.414,H,20,rgb(shutter,1.32))
     }
    }
    if(show&&!shopfront&&rand()<.55&&!(floor&&balcony))planter(u,Y-H*.5+.056,Z+.125,wide)
   }
   if(balcony){
    const deep=chalet?1.04:.71,A=W*.436,B=Z+deep
    box(0,3.41,Z+deep*.47,A*2+.22,.201,deep*1.17,timber?oak:limestone,timber?3:8)
    box(0,4.29,B,A*2+.15,.115,.124,timber?oak:iron,3)
    for(let q of [-1,1]){
     box(q*A,3.899,B,.122,.99,.132,timber?oak:iron)
     box(q*A,4.29,Z+deep*.49,.079,.082,deep,oak)
     tube([q*A*.83,2.88,Z],[q*A*.83,3.36,B],.09,.077,oak,6)
    }
    for(let q=0;q<4;q++){
     const u=(q-1.5)*A*.5
     panel(u,3.898,B,.5*A,.82,timber?22:21)
     if(q!==2)planter(u,4.26,B-.18,A*.46)
    }
   }
   if((front||j===1)&&id%3!==0){
    const a=W*.5-.69
    panel(a,h-.985,Z+.221,1.79,2.539,25)
    panel(a-.17,1.619,Z+.226,1.53,2.86,25)
    let pt=b.tr(a,0,Z+.348)
    gardens.get(x,z).card(pt[0],land(pt[0],pt[2])-.079,pt[2],1.47,1.418,0x518538,6)
   }
   if(front&&shop){
    awning(b,W,Z,type==='inn'?0x2f6d68:0xc94332)
    // Suspend the sign from the outer edge so it clears upper windows.
    const signZ=Z+1.533
    for(let u of [-1.09,1.09])box(u,2.65,signZ,.058,.571,.071,iron)
    box(0,2.53,signZ,2.77,.667,.118,oak)
    panel(0,2.53,signZ+.062,2.73,.64,type==='inn'?29:type==='cafe'?28:30)
   }
  }
 }
}

function cap(b,A,B,C,col,w,h){
 const n=normal(A,B,C),i=b.v(A,n,col,0,0,5)
 b.v(B,n,col,w,0,5);b.v(C,n,col,w*.5,h,5);b.i.push(i,i+1,i+2)
}
function normal(A,B,C){
 const [x,y,z]=B.map((p,i)=>p-A[i]),[a,b,c]=C.map((p,i)=>p-A[i])
 const n=[y*c-z*b,z*a-x*c,x*b-y*a]
 return n.map(v=>v/hypot(...n))
}
function dormer(b,u,h,D,rise,col,side=0){
 const point=(x,y,z)=>side?b.tr(z,y,-x-u):b.tr(u+x,y,z)
 const Z=D*.77,Y=h+.114
 const w=.781,v=1.553,r=.674
 b.quad(point(-w,Y,Z),point(w,Y,Z),point(w,Y+v,Z),point(-w,Y+v,Z),cream,4)
 b.tri(point(-w,Y+v,Z),point(w,Y+v,Z),point(0,Y+v+r,Z),cream,4)
 b.quad(point(-.529,Y+.252,Z+.013),point(.529,Y+.252,Z+.013),point(.529,Y+v,Z+.013),point(-.529,Y+v,Z+.013),0xffffff,16)
 for(let sign of [1,-1]){
  let F=sign*w
  b.quad(point(F,Y,Z),point(F,Y,.19),point(F,Y+v,.19),point(F,Y+v,Z),limestone,4)
  const back=rise<v+r?.095:.428
  const q=[point(F*1.25,Y+v-.091,Z+.216),point(F*1.25,Y+v-.091,back),point(0,Y+v+r,back),point(0,Y+v+r,Z+.216)]
  if(sign<0)q.reverse()
  b.quad(...q,col,5,2.45,1.33)
 }
}
function awning(b,w,Z,colour){
 const p=b.tr,n=16,l=w*.907/n
 for(let i=0;i<n;i++){
  const a=(i-n*.5)*l,tint=i%2?0xfff0c3:colour
  const point=(x,t)=>p(x,2.823+.569*cos(t*PI*.5),Z+.08+1.36*sin(t*PI*.5))
  for(let k=0;k<5;k++)b.quad(point(a,(k+1)/5),point(a+l,(k+1)/5),point(a+l,k/5),point(a,k/5),tint)
  for(let k=0;k<6;k++){
   const edge=(t,high)=>p(a+t*l,high?2.833:2.729-.128*sin(PI*t),Z+1.44)
   b.quad(edge(k/6,0),edge((k+1)/6,0),edge((k+1)/6,1),edge(k/6,1),tint)
  }
 }
}
