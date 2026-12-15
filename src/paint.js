import * as T from 'three'
import {TAU,sin,cos,pow,max,min,floor,abs,rng,paths,clamp} from './land.js'
import sky from '../assets/sky.webp'

const make=(w,h=w)=>{
 const a=document.createElement('canvas');a.width=w;a.height=h
 return a.getContext('2d',{willReadFrequently:false})
}
export function texture(ctx,repeat=true){
 const t=new T.CanvasTexture(ctx.canvas)
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4;return t
}
export async function skyMap(){
 const t=await new T.TextureLoader().loadAsync(sky);t.wrapS=T.RepeatWrapping;return t
}
// A seamless multi-scale field for the ground, distant strata and small water waves.
export function noiseMap(){
 const size=512,rand=rng(683)
 let im=new Uint8Array(size*size*4)
 for(let channel=0;channel<3;channel++){
  let ctx=make(size);ctx.fillStyle='black';ctx.fillRect(0,0,size,size);ctx.globalCompositeOperation='lighter'
  const levels=[[8,16,32,64,128,256],[32,64,128,256],[128,256,512]][channel]
  let weights=[[.32,.25,.17,.115,.087,.058],[.43,.29,.17,.11],[.47,.31,.22]][channel]
  for(let i=0;i<levels.length;i++){
   let n=levels[i],a=make(n+2),b=a.createImageData(n+2,n+2)
   for(let j=0;j<n*n;j++){
    let f=rand()*255,idx=((j%n+1)+(floor(j/n)+1)*(n+2))*4
    b.data[idx]=f;b.data[idx+3]=255
   }
   a.putImageData(b,0,0)
   a.drawImage(a.canvas,n,1,1,n,0,1,1,n);a.drawImage(a.canvas,1,1,1,n,n+1,1,1,n)
   a.drawImage(a.canvas,0,n,n+2,1,0,0,n+2,1);a.drawImage(a.canvas,0,1,n+2,1,0,n+1,n+2,1)
   ctx.globalAlpha=weights[i];let g=size/n;ctx.drawImage(a.canvas,-g,-g,size+g*2,size+g*2)
  }
  let p=ctx.getImageData(0,0,size,size).data
  for(let j=0;j<im.length;j+=4){im[j+channel]=p[j];im[j+3]=rand()*255}
 }
 const t=new T.DataTexture(im,size,size);t.wrapS=t.wrapT=T.RepeatWrapping
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true;return t
}
export function trailPainter(){
 const size=2048,ctx=make(size),k=size/200
 // R = road coverage, B = ambient occlusion, G = reserved.
 ctx.fillStyle='#0000ff';ctx.fillRect(0,0,size,size)
 ctx.setTransform(k,0,0,-k,size/2,size/2)
 ctx.lineCap=ctx.lineJoin='round'
 for(let i=9;i>=0;i--){
  let edge=(i-4)*.114,red=floor(255*(1-i/10))
  ctx.strokeStyle=ctx.fillStyle='rgb('+red+',0,255)'
  for(let {pts,w} of paths){
   ctx.beginPath();ctx.lineWidth=2*(w+edge);ctx.moveTo(...pts[0]);for(let p of pts)ctx.lineTo(...p);ctx.stroke()
  }
  ctx.beginPath();ctx.ellipse(-29,-8.5,(7.4+edge)/.88,7.4+edge,0,0,TAU);ctx.fill()
 }
 let map=texture(ctx,false)
 function shadow(x,z,r,density=.48,ry=r){
  ctx.save();ctx.translate(x,z);ctx.scale(r,ry);ctx.globalCompositeOperation='multiply'
  const g=ctx.createRadialGradient(0,0,.06,0,0,1)
  g.addColorStop(0,'rgba(255,255,0,'+density+')');g.addColorStop(1,'#ffff0000')
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function light(x,z,r,energy){
  ctx.save();ctx.globalCompositeOperation='lighter'
  const g=ctx.createRadialGradient(x,z,0,x,z,r)
  g.addColorStop(0,'rgba(0,255,0,'+energy+')')
  g.addColorStop(.57,'rgba(0,255,0,'+energy*.35+')');g.addColorStop(1,'#00ff0000')
  ctx.fillStyle=g;ctx.fillRect(x-r,z-r,2*r,2*r);ctx.restore()
 }
 return {map,shadow,light}
}
// Painted cut-out sprays. Blossoms have a darker throat, irregular sprays, and
// buds that break the silhouette. Card lighting and movement happen in 3D.
export function foliage(){
 const size=2048,ctx=make(size),rand=rng(2874),R=()=>rand()-.5
 const ellipse=(x,y,a,b,angle,color)=>{
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,TAU);ctx.fill()
 }
 function line(x,y,X,Y,width,color){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function tile(i){
  ctx.setTransform(1,0,0,1,i%4*512,(3-floor(i/4))*512)
 }
 function gray(x){let n=clamp(floor(x),0,255);return 'rgb('+n+','+n+','+n+')'}
 function sprig(i){
  tile(i)
  const pink=i<2,open=i%2
  // Fan out along small arcs, leaving holes between the sprays. The looser
  // second tile is used at branch tips and for pendant clusters.
  for(let j=0;j<(open?8:16);j++){
   const a=TAU*j*.381966,dx=cos(a)*(114+rand()*83),dy=sin(a)*(74+rand()*77)
   const start=rand()*TAU
   let px=249,py=278
   for(let step=0;step<=7;step++){
    const t=step/7
    const x=251+dx*t+sin(start+4*t)*14,y=271+dy*t-39*sin(t*2.9)+R()*16
    line(px,py,x,y,3.6-t*2.5,pink?'#87595c':'#6d703c')
    px=x;py=y
    if(step<1&&open)continue
    const tone=197+(263-y)*.26+R()*52
    for(let k=0;k<(pink?23:28);k++){
     const theta=rand()*TAU,w=(1-.74*t*t)*Math.sqrt(rand())
     const X=x+cos(theta)*w*51,Y=y+sin(theta)*w*45
     const r=5+rand()*10,v=clamp(floor(tone+R()*53+(y-Y)*.71),111,255)
     if(pink){
      const hue=rand(),color=hue<.039?'#b04859':hue<.071?'#ad974e':'rgb('+min(255,v*1.18)+','+floor(v*.955)+','+v+')'
      if(k%3===1){
       for(let z=0;z<5;z++){
        const angle=z*1.257+theta
        ellipse(X+cos(angle)*r*.57,Y+sin(angle)*r*.57,r*.63,r*.46,angle,color)
       }
       ellipse(X,Y,r*.24,r*.22,0,'#c45063')
       ellipse(X+2,Y-1,1.1,1,0,'#ffe9a8')
      }else ellipse(X,Y,r,r*.55,theta,color)
     }else ellipse(X,Y,r*1.31,r*.46,theta+.45,gray(v))
    }
   }
  }
 }
 for(let i=0;i<3;i++)sprig(i)
 // Long ribbons of new willow leaves.
 tile(3)
 for(let j=0;j<39;j++){
  const x=255+R()*373,h=132+rand()*302,y=24+rand()*40,a=R()*2
  let X=x,Y=y
  for(let k=1;k<=27;k++){
   let t=k/27,q=x+a*35*sin(t*2.4),v=y+h*t
   line(X,Y,q,v,3.8-t*2.4,gray(153))
   ellipse(q+(k%2?6:-6),v,11+rand()*9,4+rand()*3,k%2?.87:2.2,gray(221+R()*87-41*t))
   X=q;Y=v
  }
 }
 for(let t of [4,5,7]){
  tile(t)
  let width=t===4?204:t===5?158:108
  line(256,490,256,50,12,'#56423a')
  for(let j=42;j>=0;j--){
   let v=j/43,y=19+v*406,w=(t===7?pow(sin(v*3.1),.62):pow(v,.82))*width+7
   for(let side of [-1,1]){
    let len=w*(.48+rand()*.54),a=R()*46
    for(let i=0;i<32;i++){
     let u=i/32,X=256+len*u*side,Y=y+u*(a+48)-22*u*u,k=(1-u*.66)*min(1,v*6+.22)
     let f=166+rand()*35+(i-16)*2+side*-18
     line(X,Y,X+side*rand()*17*k,Y+(8+rand()*36)*k,4+rand()*7*k,gray(f*.66))
     line(X,Y,X+side*(3+rand()*17)*k,Y-(10+rand()*14)*k,3+rand()*8*k,gray(f))
    }
   }
  }
 }
 tile(6)
 for(let j=0;j<64;j++){
  let a=TAU*rand(),r=Math.sqrt(rand())*175,x=256+r*cos(a),y=300+r*sin(a)*.77
  for(let k=0;k<50;k++)ellipse(x+R()*75,y+R()*70,5+rand()*12,3+rand()*6,rand()*TAU,gray(192+R()*110+(256-y)*.26))
 }
 for(let t=8;t<=12;t++){
  tile(t)
  for(let i=0;i<(t===8?94:44);i++){
   let x=65+rand()*382,y=509-rand()*97,h=(34+rand()*346)*(.97-abs(x-256)*.0013),bend=R()*114+31
   let value=128+rand()*113;ctx.fillStyle=t===8?gray(value):'rgb('+value*.5+','+value*.74+','+value*.18+')'
   ctx.beginPath();ctx.moveTo(x-4,y);ctx.quadraticCurveTo(x-5,y-h*.5,x+bend,y-h)
   ctx.quadraticCurveTo(x+7,y-h*.5,x+6,y);ctx.fill()
  }
  if(t===8)continue
  for(let j=0;j<(t===12?6:11);j++){
   let x=76+rand()*360,y=95+rand()*245,bend=R()*115
   line(x+bend,464,x,y,4,'#76913e')
   if(t===12){
    for(let k=0;k<14;k++)ellipse(x+R()*24,y+k*6.5,8+k*.4,6,-.3,k%3?'#c1baff':'#8265d5')
   }else{
    let s=8+rand()*11
    for(let k=0;k<8;k++)ellipse(x+cos(k*.785)*s,y+sin(k*.785)*s,s*.9,s*.46,k*.785,['#fffefa','#ffd63e','#ff8e9d'][t-9])
    ellipse(x,y,s*.63,s*.57,0,t===10?'#975325':'#ec9e23')
   }
  }
 }
 tile(13)
 ellipse(256,256,246,246,0,'#49372c');ellipse(256,256,231,231,0,'#f7e4b5')
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 52px serif';ctx.fillStyle='#3b2932'
 for(let i=0;i<12;i++){let a=i*.5236;ctx.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i],256+sin(a)*181,256-cos(a)*181)}
 line(256,256,360,162,14,'#443530');line(256,256,173,203,23,'#443530');ellipse(256,256,17,17,0,'#433331')
 tile(14)
 ctx.fillStyle='#63412e';ctx.fillRect(0,0,512,512);ctx.lineWidth=11;ctx.strokeStyle='#ddb77e';ctx.strokeRect(13,20,486,472)
 ctx.save();ctx.scale(1,3);ctx.fillStyle='#fff3d9';ctx.font='bold 88px Georgia,serif';ctx.fillText('CAFÉ',256,90);ctx.restore()
 tile(15)
 ctx.fillStyle='#775039';ctx.fillRect(0,0,512,512)
 ctx.save();ctx.scale(1,2.8);ctx.fillStyle='#ffeacd';ctx.font='bold 72px serif';ctx.fillText('←  VILLE',256,55);ctx.fillText('LAC  →',256,138);ctx.restore()
 let t=texture(ctx,false);t.anisotropy=1;return t
}

