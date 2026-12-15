// All distances are in metres. North is -Z. Water surface is at y=0.
export const {sin,cos,abs,pow,max,min,floor,hypot,sqrt,PI,exp,atan2}=Math, TAU=2*PI
export const clamp=(n,a=0,b=1)=>min(b,max(a,n)), mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function rng(n){return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}
let random=rng(776), vals=Float32Array.from({length:65536},()=>random()*2-1)
export function noise(x,z){
 let i=floor(x),j=floor(z),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8
 let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
 return mix(mix(vals[c+a],vals[c+b],u),mix(vals[d+a],vals[d+b],u),v)
}
export function shore(x,z){
 let a=(x-22)/37,b=(z+4)/34
 // Three rocky promontories, eddies of gravel at water level. Keep both landing sites.
 const spit=6*mound((x-41)/6,(z+30)/7)+5.8*mound((x-53)/7,(z-8)/7)
   +4.8*mound((x-5)/6,(z+32)/7)+2.5*mound((x+9)/5,(z-12)/5)
 return (sqrt(a*a+b*b)-1)*35+spit+noise(x*.064,z*.064)*1.94
   +noise(x*.144,z*.144)*.94+noise(x*.34,z*.34)*.46+noise(x*.72,z*.72)*.18
}
const mound=(a,b)=>exp(-a*a-b*b)
export function land(x,z){
 let r=shore(x,z)
 let t=clamp(r/(7.5+1.95*noise(.09*x,.095*z)))
 let hill=11.5*mound((x-6)/27,(z-55)/19)+15*mound((x-64)/19,(z-40)/21)
   +12*mound((x+58)/22,(z-28)/28)+6*mound((x+42)/23,(z+49)/17)
   +6.4*mound((x-36)/29,(z+61)/14)+5.6*mound((x+35)/18,(z+41)/12)
   +4.7*mound((x-5)/18,(z+52)/10)+3.8*mound((x-68)/9,(z+17)/19)
   +1.95*mound((x-41)/4,(z+31)/4)+2.4*mound((x-54)/4,(z-8)/4)
 let outer=smooth(60,119,hypot(x*.97,z))*max(2,10+6.5*noise(.036*x,.036*z)+3*noise(.079*x,.08*z))
 let und=(noise(x*.093,z*.093)*.58+noise(x*.248,z*.248)*.153+noise(x*.62,z*.62)*.053)
 let town=smooth(13,24,hypot(x+29,z+9))
 return 2.45*(1-(1-t)**2)+smooth(1,16,r)*(hill+outer+und*(.08+.92*town))+.13*noise(x*.65,z*.65)*smooth(6,0,abs(r))+min(0,r)*.56
}
// Smooth trails and their branches. Shared by the terrain painter, map and scatter code.
const routes=[
 [2.05,[[18,73],[8,66],[2,55],[0,49],[-.55,44],[-3.8,38],[-11,32],[-14.8,24],[-21,14],[-21.8,5],[-24.5,-4.5],[-25,-9]]],
 [1.28,[[-11,32],[-5,32],[4,34],[14,36.5],[19,38],[31,35],[44,28],[57,21],[64,8],[64,-8],[58,-27],[49,-34],[35,-42],[20,-45],[6,-42],[-7,-34],[-13,-28],[-17,-22],[-18,-16],[-20,-8],[-20,1],[-21.8,5]]],
 [1.03,[[12,36],[11,32],[10,27]]],
 [1.28,[[0,49],[7,47],[19,46],[35,42],[45,42],[54,46],[64,45],[67,37],[63,30],[57,21]]],
 [1.15,[[-14.8,24],[-22,27],[-30,31],[-37,40],[-46,47],[-57,48],[-64,38],[-60,25],[-52,20],[-42,22],[-31,20],[-25,15],[-21,14]]],
 [2.1,[[-52,20],[-50,12],[-49,8],[-44,5],[-44.68,-4.8],[-42,-9.5],[-35,-10],[-29,-11.7],[-23,-9],[-16.8,-7]]],
 [1.3,[[-42,-9.5],[-44,-15],[-45,-21],[-47,-28],[-51,-32]]],
 [1.25,[[-36,21],[-35,11],[-35.4,4.4],[-35,-3],[-35,-10]]],
 [1.17,[[-44,5],[-36,4.4],[-29,4],[-21.8,5]]],
 [1.2,[[20,-45],[22,-50],[26,-56],[37,-59],[52,-56],[58,-48],[55,-40],[49,-34]]],
 [1.2,[[-51,-32],[-53,-42],[-46,-48],[-31,-47],[-20,-46],[-14,-42],[-11,-38],[-9,-32]]]
]
export const paths=routes.map(([w,list])=>{
 const pts=[]
 for(let i=0;i<list.length-1;i++){
   const p=list[max(0,i-1)],a=list[i],b=list[i+1],q=list[min(i+2,list.length-1)]
   const count=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/1.2)
   for(let j=0;j<count;j++){
    const t=j/count
    pts.push(a.map((A,k)=>A+.5*t*((b[k]-p[k])+t*((2*p[k]-5*A+4*b[k]-q[k])+t*(3*A-3*b[k]+q[k]-p[k])))))
   }
 }
 return {w,pts:[...pts,list.at(-1)]}
})
const grid=new Map(),hash=(x,z)=>floor(x/5)+floor(z/5)*256
for(const {w,pts} of paths)for(let i=1;i<pts.length;i++){
 let [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z
 let k=hash(x,z),s=[x,z,dx,dz,1/(dx*dx+dz*dz),w]
 for(let j=-2;j<=2;j++)for(let u=-2;u<=2;u++){
   let id=k+j+u*256;if(!grid.has(id))grid.set(id,[])
   grid.get(id).push(s)
 }
}
export function path(x,z){
 let d=min(hypot((x+29)*.88,z+8.5)-7.4,hypot(x+22,z-6)-2.9),l=grid.get(hash(x,z))
 if(l)for(let i=0;i<l.length;++i){
   const p=l[i],a=x-p[0],b=z-p[1],c=p[2],e=p[3],t=clamp((a*c+b*e)*p[4]),u=a-c*t,v=b-e*t
   d=min(d,sqrt(u*u+v*v)-p[5])
 }
 return d
}
export const places=[
 {id:'gate',name:'樱花坡道',x:.48,z:48,yaw:-.16,pitch:-.062,desc:'循着花瓣下坡，左边是小镇，右边通往湖岸。'},
 {id:'pier',name:'澄镜湖',x:10,z:26,yaw:-.21,pitch:.045,desc:'栈桥伸入浅水。往北看，白帆和雪峰都落在湖里。'},
 {id:'town',name:'钟楼广场',x:-22.9,z:-1.29,yaw:-.532,pitch:.434,fov:78,desc:'钟声越过瓦屋和露台，一直传到对岸。'},
 {id:'grove',name:'花见林',x:-38,z:41,yaw:.67,pitch:-.04,desc:'沿石子小路穿过樱林，晴天能听到山雀对唱。'},
 {id:'hill',name:'望雪岭',x:62,z:42,yaw:-.93,pitch:-.135,desc:'往西能望见整个小镇。日落时，湖面会染上金色。'},
 {id:'north',name:'北岸牧场',x:30,z:-59,yaw:-2.78,pitch:-.09,desc:'隔着草甸和湖水，回望来时的那一片粉色。'}
]
export const blocks=[],benches=[],docks=[]
export function block(x,z,w,d=w,angle=0,round=false){
 blocks.push({x,z,w:w*.5,d:d*.5,c:cos(angle),s:sin(angle),round})
}
export function obstacle(x,z,b,pad){
 let a=x-b.x,e=z-b.z
 if(abs(a)>b.w+b.d+pad||abs(e)>b.w+b.d+pad)return false
 if(b.round)return a*a+e*e<(b.w+pad)**2
 return abs(a*b.c-e*b.s)<b.w+pad&&abs(a*b.s+e*b.c)<b.d+pad
}
export const blocked=(x,z,pad=.31)=>blocks.some(b=>obstacle(x,z,b,pad))
export function dockHeight(x,z){
 for(const b of docks)if(abs(b.x-x)<b.w*.5+.1&&abs(b.z-z)<b.d*.5+.1)return b.y
 return -10
}
export const walkY=(x,z)=>max(land(x,z),dockHeight(x,z))
export function canWalk(x,z){
 if((x/81)**2+(z/79)**2>1||walkY(x,z)<.015)return false
 return !blocked(x,z)
}

