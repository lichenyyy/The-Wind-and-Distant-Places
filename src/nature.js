import {TAU,sin,cos,pow,abs,hypot,sqrt,min,max,floor,rng,noise,smooth,shore,land,path,block,blocked,places} from './land.js'
import {tree,boulder} from './botany.js'
import {chunks,blend} from './geometry.js'
export const cherries=[]
export function plant(scene,mats,shadow){
 const tips=rng(737),rand=rng(25050),R=()=>rand()-.5,wood=chunks(scene,mats.solid,26),leaves=chunks(scene,mats.card,23),low=chunks(scene,mats.card,13,34)
 const close=chunks(scene,mats.solid,13,27),grass=rng(5329)
 const away=(x,z)=>!places.some(p=>hypot(p.x-x,p.z-z)<2.35)
 // Maintain an open sweep from the bench towards the clock tower.
 const overlook=(x,z)=>(x>29&&x<67&&z<44&&z>12&&x+z<105&&x-z<36)||
   (z< -37&&z> -61&&Math.abs(x-30+(z+59)*.39)<5+(z+59)*.57)
 function blossom(x,z,s=1,pink=true,hero=false){
  const y=land(x,z)
  if(pink)cherries.push([x,y,z,s])
  block(x,z,s*.77,s*.77,0,true)
  shadow(x,z,4.2*s,.57);shadow(x,z,1.01*s,.93)
  const species=pink?'cherry':shore(x,z)<7?'willow':tips()<.156?'maple':'beech'
  tree(wood.get(x,z),leaves.get(x,z),[x,y,z],s,species,hero,tips)
 }
 const near=[[-5.44,45.15,1.18],[5.53,44.6,1.12],[-9.2,42,1.03],[-12.6,39.34,1.05],[-14.61,34.55,.96],[-17.8,29.53,1.04],[-21.3,24.8,.98],[-24.8,18.8,.9],[-3.96,54.2,1.16],[7.6,53.6,1.15],[13,49.7,.92],[-12.2,45.8,1.11],[-22,34,.85],[17,34.8,.77],[28.3,39.2,.93],[-16.7,6.6,.58],[-22.8,-10.15,.51],[-37,-12.6,.69]]
 for(let p of near)blossom(...p,true,true)
 for(let [x,z,s] of [[-11,9,.77],[39,-31,1.07],[55,6,.86],[4,-34,.9],[33,26,.88],[-9,18,.76],[51,-25,.75]]){
  if(shore(x,z)>.47&&!blocked(x,z,.9)&&path(x,z)>.81)blossom(x,z,s,false,true)
 }
 for(let j=0;j<440;j++){
  let x=-26+R()*56,z=42+R()*34
  if(x>-15&&z<57||hypot(x,z)>77||abs(path(x,z))<1.72||path(x,z)<0||!away(x,z)||blocked(x,z,3.38))continue
  blossom(x,z,.67+rand()*.5,rand()<.91,x<-26&&z>37&&rand()<.43)
 }
 for(let j=0;j<233;j++){
  let x=R()*144,z=R()*135
  if(overlook(x,z)||shore(x,z)<2.5||path(x,z)<2||blocked(x,z,3.93)||!away(x,z)||(abs(x)<14&&z>25&&z<58))continue
  if(x<-16&&z<20&&z>-35&&x>-46||abs(x+.47*(49-z))<4.5&&z>5)continue
  blossom(x,z,.65+rand()*.52,rand()<.24)
 }
 function pine(x,z,h){
  let y=land(x,z)
  if(hypot(x,z)<82){
   block(x,z,.43,.43,0,true);shadow(x,z,h*.22)
   wood.get(x,z).tube([x,y-.31,z],[x,y+h*.77,z],h*.027,h*.008,0x644739,6,3)
  }
  const pine=blend(0x144536,0x688e45,rand())
  let f=leaves.get(x,z)
  f.card(x,y-.33,z,h*(.63+.34*rand()),h,pine,rand()<.5?4:5)
  if(path(x,z)<6&&hypot(x,z)<79){
   for(let j=0;j<26;j++){
    const a=j*2.4,r=h*(1-j/33)*(.125+tips()*.041)
    const Y=y+(j*.024+.217)*h
    const X=x+r*cos(a),Z=z+r*sin(a)
    wood.get(x,z).tube([x,Y,z],[X,Y+.06,Z],h*.005,.012,0x56423b,3,3)
    f.card(X,Y+.1,Z,r*2.12,r,pine,2,cos(a)*.32)
   }
  }
 }
 for(let j=0;j<2550;j++){
  let x=R()*194,z=R()*194,d=hypot(x,z)
  if(overlook(x,z)||d>101||d<53||shore(x,z)<2.5||noise(x*.061,z*.061)+rand()<.41||path(x,z)<1.9||!away(x,z)||blocked(x,z,1.5))continue
  if(d<65&&abs(x)<30&&z>0||x<0&&z>30&&d<69)continue
  pine(x,z,4.5+rand()*9.5)
 }
 for(let j=0;j<3750;j++){
  let x=R()*147,z=R()*139
  if(path(x,z)<.27||shore(x,z)<.16||noise(x*.14,z*.14)<.18||blocked(x,z,.51)||!away(x,z))continue
  let w=.71+rand()*2.27,y=land(x,z)
  leaves.get(x,z).card(x,y-.16,z,w,w*(.51+rand()*.43),blend(0x285937,0xa2b747,rand()),6)
  shadow(x,z,w*.46,.62)
 }
 // Ground cover grows in drifts. Keep the centres of the paths readable.
 for(let j=0;j<68500;j++){
  let x=R()*151,z=R()*145
  if(j<11700){x=R()*30-4;z=43+R()*28}
  if(shore(x,z)<.84)continue
  let near=path(x,z)
  if(near<-.22)continue
  let v=noise(x*.31+130,z*.31),f=rand()
  if(j>=11700&&v+rand()*.6<-.12)continue
  let y=land(x,z),plant=8
  let w=.36+rand()*.71
  if(f<.12+v*.155&&near>.014){
   let a=noise(x*.18,z*.17)
   plant=a>.33?12:a<-.26?10:f<.046?11:9
  }
  let c=plant===8?blend(0x60913a,0xd3cf67,rand()*.71+v*.23):0xfff7ec
  let height=w*(plant===8?.79:1.12)*(.58+rand()*.56)
  low.get(x,z).card(x,y-.112,z,w,height,c,plant)
  // Curved blade tips break up the contours of ground-level sprites.
  if(near<1.89&&grass()<.71){
   const blade=close.get(x,z)
   for(let k=0;k<6;k++){
    const X=x+(grass()-.5)*.75,Z=z+(grass()-.5)*.75,Y=land(X,Z)-.062
    const a=TAU*grass(),u=cos(a),v=sin(a),h=.121+grass()*.253,l=.024+grass()*.14
    const n=[u*.61,.82,v*.61],color=blend(0x698a2b,0xc4ce54,grass())
    const idx=blade.v([X-.018*v,Y,Z+.018*u],n,0x506b27,0,0,11)
    blade.v([X+.018*v,Y,Z-.018*u],n,0x506b27,0,0,11)
    blade.v([X+.018*v+l*u*.24,Y+.6*h,Z-.018*u+l*v*.24],n,color,1,.51,11)
    blade.v([X-.018*v+l*u*.24,Y+.6*h,Z+.018*u+l*v*.24],n,color,0,.51,11)
    blade.v([X+l*u,Y+h,Z+l*v],n,blend(color,0xfff39a,.3),.5,1,11)
    blade.i.push(idx,idx+1,idx+2,idx,idx+2,idx+3,idx+3,idx+2,idx+4)
   }
  }
 }
 // Drift lines of stones, reeds and rushes, including the shallow lake bed.
 for(let j=0;j<2150;j++){
  const a=TAU*rand(),x=22+cos(a)*(37+R()*13),z=-4+sin(a)*(34+R()*13)
  const y=land(x,z),p=shore(x,z)
  if(p>2.12||y<-1.38||path(x,z)<.65||abs(x-10)<2.5||abs(x-25)<2)continue
  const bank=noise(x*.21,z*.21)
  if(bank<-.12&&y>-.35){
   for(let k=0;k<5;k++){
    const X=x+R()*1.7,Z=z+R()*1.5,Y=land(X,Z)
    const h=.57+rand()*.72
    leaves.get(x,z).card(X,Y-.03,Z,.52+rand()*.52,h,blend(0x5f852f,0xc9c354,rand()),8)
    if(k<2){
     const stalk=wood.get(X,Z)
     stalk.tube([X,Y,Z],[X+.12,Y+h,Z],.015,.01,0xbba353,3)
     stalk.tube([X+.12,Y+h,Z],[X+.14,Y+h+.16,Z],.03,.016,0x81522c,4)
    }
   }
  }else if(rand()<.63){
   const radius=.087+pow(rand(),2.3)*(.72+max(0,bank)*1.12)
   boulder(wood.get(x,z),x,y-radius*.18,z,radius,tips)
   shadow(x,z,radius*1.82,.94)
  }
 }
 for(let i=0;i<2450;i++){
  const x=R()*117,z=R()*123,d=path(x,z)
  if(d<-.49||d>.75||shore(x,z)<.4||hypot(x+29,z+9)<19)continue
  for(let j=0;j<4;j++){
   const X=x+R()*.62,Z=z+R()*.6
   boulder(close.get(x,z),X,land(X,Z),Z,.023+pow(rand(),2)*.127,tips)
  }
 }
 // Fallen petals are actual tiny facets following the height of the trail.
 for(let j=0;j<22700;j++){
  let [X,Y,Z]=cherries[floor(rand()*cherries.length)]
  if(j<3350){X=-3;Z=44}
  else if(j<5210){X=-34;Z=38}
  let x=X+R()*11,z=Z+R()*11,y=land(x,z)+.033,s=.022+rand()*.034
  if(y<0)continue
  let g=close.get(x,z),a=rand()*TAU
  let u=s*cos(a),v=s*sin(a)
  g.quad([x-u,y,z-v],[x-.55*v,y+.006,z+.55*u],[x+u,y,z+v],[x+.55*v,y+.003,z-.55*u],blend(0xff99b2,0xffeff5,rand()),10)
 }
 wood.finish();leaves.finish();low.finish();close.finish()
}
