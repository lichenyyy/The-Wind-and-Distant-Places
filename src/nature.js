import {TAU,sin,cos,pow,abs,hypot,sqrt,min,max,floor,rng,noise,smooth,shore,land,path,block,blocked,places} from './land.js'
import {Batch,chunks,blend,rgb,plus,mul} from './geometry.js'
export const cherries=[]
export function plant(scene,mats,shadow){
 const tips=rng(737),rand=rng(25050),R=()=>rand()-.5,wood=chunks(scene,mats.solid,26),leaves=chunks(scene,mats.card,23),low=chunks(scene,mats.card,13,34)
 const away=(x,z)=>!places.some(p=>hypot(p.x-x,p.z-z)<2.35)
 function blossom(x,z,s=1,pink=true,hero=false){
  let y=land(x,z),origin=[x,y,z],a=rand()*TAU
  let b=wood.get(x,z),cards=leaves.get(x,z)
  if(pink)cherries.push([x,y,z,s])
  block(x,z,s*.77,s*.77,0,true);shadow(x,z,3.66*s,.55);shadow(x,z,.81*s,.8)
  let bark=pink?0x593639:0x695039
  function branch(p,q,r,t,k=7){
   b.tube(plus(origin,mul(p,s)),plus(origin,mul(q,s)),r*s,t*s,rgb(bark,.84+rand()*.32),k,3,r>.114)
  }
  let up=hero?1.16:1
  let base=[R()*.51,1.39*up,R()*.59],joint=plus(base,[.55*cos(a),1.06*up,.55*sin(a)])
  branch([0,-.55,0],base,.43,.32,10);branch(base,joint,.337,.283,9)
  if(hero)for(let i=0;i<6;i++)branch([0,.38,0],[cos(i)*1.28,-.21,sin(i)*1.28],.235,.05)
  const col=pink?blend(0xffbcd1,0xffe6ed,rand()):blend(0x72a749,0xb5c947,rand())
  function spray(c,r){
   let [X,Y,Z]=plus(origin,mul(c,s)),n=hero?46:15
   for(let j=0;j<n;j++){
    let ang=2.4*j,l=sqrt(rand())*r,dx=l*sin(ang),dz=l*cos(ang)
    let v=(1-l/r)*.79+R()*1.21,dy=r*v*.68
    let w=(hero?1.05:1.43)*(.68+rand()*.61)*r*s
    let bright=min(1.23,.83+v*.31+.16*rand()-.097*dx+.026*dz)
    let tint=blend(pink?0xc37997:0x22633e,col,smooth(.41,1.04,bright))
    let H=w*(.78+rand()*.28),cell=pink?(rand()<.67?0:1):2,tipAngle=R()*2.9
    if(j<(hero?37:12))cards.card(X+dx*s,Y+dy*s,Z+dz*s,w,H,rgb(tint,.94+.16*bright),cell,tipAngle)
   }
  }
  let count=hero?9:7
  for(let j=0;j<count;j++){
   let angle=a+j*2.4
   let l=(j<5?2.45:1.33)*(.74+.46*rand())
   let t=j===0?base:joint
   let end=[cos(angle)*l,(4.47+j*.25+R()*.67)*up,sin(angle)*l]
   let elbow=plus(t,[(end[0]-t[0])*.63+R()*.51,.65+rand()*.88,(end[2]-t[2])*.56])
   let mid=plus(elbow,[(end[0]-elbow[0])*.79,(end[1]-elbow[1])*.49,(end[2]-elbow[2])*.75])
   branch(t,elbow,.187,.119);branch(elbow,mid,.128,.068);branch(mid,end,.071,.023,5)
   for(let u=0;u<(hero?4:2);u++){
    let dir=angle+R()*3.9,tip=plus(mid,[cos(dir)*1.1,.36+rand()*.96,sin(dir)*1.1])
    let fork=plus(mid,[cos(dir)*.63,.22+rand()*.58,sin(dir)*.53])
    branch(mid,fork,.059,.034,4);branch(fork,tip,.037,.008,3)
    if(hero){
     for(let m=0;m<4;m++){
      const P=plus(origin,mul(plus(tip,[(tips()-.5)*.85,(tips()-.5)*.65,(tips()-.5)*.91]),s))
      let w=(.27+tips()*.56)*s
      cards.card(...P,w,w*.87,blend(0xff91aa,0xffe2e6,tips()),1,tips()*2.1)
     }
    }
    if(hero)branch(fork,plus(tip,[R()*.93,R()*.53,R()*.93]),.022,.007,3)
   }
   spray(end,1.04+rand()*.57)
  }
  spray([0,6.42*up,0],1.74)
 }
 const near=[[-5.7,45.5,1.23],[4.7,44.3,1.1],[-9.2,42,1.03],[-12.6,39.34,1.05],[-14.61,34.55,.96],[-17.8,29.53,1.04],[-21.3,24.8,.98],[-24.8,18.8,.9],[-3.96,54.2,1.16],[7.6,53.6,1.15],[13,49.7,.92],[-12.2,45.8,1.11],[-22,34,.85],[17,34.8,.77],[30.6,39.2,.96],[-16.7,6.6,.58],[-22.8,-10.15,.51],[-37,-12.6,.69]]
 for(let p of near)blossom(...p,true,true)
 for(let j=0;j<440;j++){
  let x=-26+R()*56,z=42+R()*34
  if(x>-15&&z<57||hypot(x,z)>77||abs(path(x,z))<1.72||path(x,z)<0||!away(x,z)||blocked(x,z,3.38))continue
  blossom(x,z,.67+rand()*.5,rand()<.91,x<-26&&z>37&&rand()<.43)
 }
 for(let j=0;j<233;j++){
  let x=R()*144,z=R()*135
  if(shore(x,z)<2.5||path(x,z)<2||blocked(x,z,3.56)||!away(x,z)||(abs(x)<14&&z>25&&z<58))continue
  if(x<-16&&z<20&&z>-35&&x>-46||abs(x+.47*(49-z))<4.5&&z>5)continue
  blossom(x,z,.65+rand()*.52,rand()<.33)
 }
 function pine(x,z,h){
  let y=land(x,z)
  if(hypot(x,z)<82){
   block(x,z,.43,.43,0,true);shadow(x,z,h*.22)
   wood.get(x,z).tube([x,y-.31,z],[x,y+h*.77,z],h*.027,h*.008,0x644739,6,3)
  }
  leaves.get(x,z).card(x,y-.33,z,h*(.48+.25*rand()),h,blend(0x194e43,0x709d52,rand()),rand()<.5?4:5)
 }
 for(let j=0;j<2550;j++){
  let x=R()*194,z=R()*194,d=hypot(x,z)
  if(d>101||d<53||shore(x,z)<2.5||noise(x*.061,z*.061)+rand()<.41||path(x,z)<1.9||!away(x,z)||blocked(x,z,1.5))continue
  if(d<65&&abs(x)<30&&z>0||x<0&&z>30&&d<69)continue
  pine(x,z,4.5+rand()*9.5)
 }
 for(let j=0;j<3750;j++){
  let x=R()*147,z=R()*139
  if(path(x,z)<.27||shore(x,z)<.16||noise(x*.14,z*.14)<.18||blocked(x,z,.51)||!away(x,z))continue
  let w=.82+rand()*2.43,y=land(x,z)
  leaves.get(x,z).card(x,y-.16,z,w,w*.79,blend(0x285937,0xa2b747,rand()),6)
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
  let w=.35+rand()*.8
  if(f<.12+v*.155&&near>.014){
   let a=noise(x*.18,z*.17)
   plant=a>.33?12:a<-.26?10:f<.046?11:9
  }
  let c=plant===8?blend(0x75a139,0xcdd957,rand()*.71+v*.23):0xfff7ec
  let height=w*(plant===8?.54:.79)*(.58+rand()*.56)
  low.get(x,z).card(x,y-.056,z,w,height,c,plant)
 }
 for(let j=0;j<721;j++){
  let a=TAU*rand(),x=22+cos(a)*(37+R()*8),z=-4+sin(a)*(34+R()*8),y=land(x,z)
  if(shore(x,z)>.95||y<-1.32||abs(x-10)<2.3||abs(x-25)<2)continue
  let radius=.08+pow(rand(),3)*.88
  const b=wood.get(x,z)
  b.tube([x,y-radius*.31,z],[x+.08,y+radius*.53,z+.05],radius,radius*.59,blend(0x6d7166,0xbeb7a3,rand()),6,8,true)
  shadow(x,z,radius*1.8,.78)
 }
 // Fallen petals are actual tiny facets following the height of the trail.
 for(let j=0;j<6200;j++){
  let [X,Y,Z]=cherries[floor(rand()*cherries.length)]
  if(j<1940){X=-3;Z=44}
  let x=X+R()*11,z=Z+R()*11,y=land(x,z)+.033,s=.019+rand()*.047
  if(y<0)continue
  let g=wood.get(x,z),a=rand()*TAU
  g.tri([x,y,z],[x+s*cos(a),y+.006,z+s*sin(a)],[x-s*sin(a),y,z+s*cos(a)],blend(0xffb1c3,0xffeff5,rand()))
 }
 wood.finish();leaves.finish();low.finish()
}
