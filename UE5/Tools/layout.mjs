// Export authored geometry and planning data, never a browser snapshot.
// Metres in x (east), z (south), y (up). Output FBX uses X, -Z, Y.
// UE positions are measured in centimetres along east, south, up.
import {mkdirSync,writeFileSync} from 'node:fs'
import {Scene} from 'three'
import {village,lamps} from '../../src/town.js'
import {landscape} from '../../src/terrain.js'
import {tree} from '../../src/botany.js'
import {Batch,blend,rgb} from '../../src/geometry.js'
import {paths,blocks,benches,docks,block,blocked,land,shore,path,rng,noise,smooth,TAU} from '../../src/land.js'
import {fileURLToPath} from 'node:url'

const stage=process.argv[2]
if(!stage)throw Error('Pass a temporary output directory')
const out=fileURLToPath(new URL('../SourceArt/Data/',import.meta.url))
mkdirSync(stage,{recursive:true})
const save=(file,data)=>writeFileSync(file,JSON.stringify(data,(_,n)=>typeof n==='number'?Math.round(n*10000)/10000:n)+'\n')
const {hypot,abs,sin,cos,max,min,floor,atan2}=Math
const thin=rng(6062),random=rng(460212),choose=a=>a[floor(random()*a.length)]
const scene=new Scene(),mats={solid:{},card:{},water:{},ground:{},range:{}}
const noop=()=>{}
village(scene,mats,noop,noop)
const clusters={},barriers=[],seats=[],lights=[],sites=[],meshes={}
const xyz=(x,z,h)=>[x*100,z*100,h*100]
function place(name,x,z,h,scale=1,yaw=random()*360,stretch=1){
 ;(clusters[name]??=[]).push([...xyz(x,z,h),yaw,scale,scale,scale*stretch])
}
function collision(x,z,h,w,d,height,yaw=0){
 barriers.push([...xyz(x,z,h),w*50,d*50,height*50,yaw])
}
for(const b of blocks){
 const h=b.w>2?15:b.w>1.6?2:.98
 collision(b.x,b.z,land(b.x,b.z)+h*.5-.18,b.w*2,b.d*2,h+.36,-atan2(b.s,b.c)*360/TAU)
}
for(const d of docks)collision(d.x,d.z,d.y-.18,d.w,d.d,.36)
for(const b of benches)seats.push([...xyz(b.x,b.z,b.y+1.23),b.yaw*360/TAU-90])
for(const [x,y,z] of lamps)lights.push(xyz(x,z,y))

// A spring feeds the lake under the east trail. Blend the two abutments to
// the original path rather than laying a flat bridge above a continuous bank.
const bridgeX=z=>62.21+(z+16)*.285
const basin=(x,z)=>hypot((x-71.56)/1.05,z+16)-5.31+.51*noise(x*.37,z*.41)
function altitude(x,z){
 let h=land(x,z)
 if(x>48&&z<0&&z>-34){
  const dz=abs(z+16+.23*sin(x*.77))
  const along=smooth(49,55,x)*smooth(73,68,x)
  const wet=max(smooth(3.84,1.48,dz)*along,smooth(2.44,-1.35,basin(x,z)))
  const bank=smooth(4.3,1.64,abs(x-bridgeX(z)))*smooth(9,4,dz)
  h=h*(1-bank)+2.55*bank
  h=min(h,h*(1-wet)+(-1.48+.28*noise(x,z))*wet)
 }
 return h
}
const shape=505,field=Buffer.alloc(shape*shape*2)
for(let j=0;j<shape;j++)for(let i=0;i<shape;i++){
 const h=altitude(i*.5-126,j*.5-126)
 field.writeUInt16LE(Math.round(32768+h*320),(j*shape+i)*2)
}
writeFileSync(out+'Valley.r16',field)
// Road, paving and beach as continuous weight channels. Extra resolution
// preserves path shoulders between the 50 cm collision samples.
const res=2048,mask=Buffer.alloc(res*res*3)
for(let j=0;j<res;j++)for(let i=0;i<res;i++){
 const x=(i+.5)/res*252-126,z=(j+.5)/res*252-126,k=(j*res+i)*3
 const trail=path(x,z)+noise(x*2,z*2)*.17
 mask[k]=255*smooth(.42,-.52,trail)
 mask[k+1]=255*smooth(22,12,hypot((x+29)*1.05,(z+8)*.86))
 mask[k+2]=255*smooth(1.2,.25,altitude(x,z)+.23*noise(x,z))
}
writeFileSync(stage+'/GroundMask.ppm',Buffer.concat([Buffer.from('P6\n2048 2048\n255\n'),mask]))
save(out+'paths.json',paths)
function site(key,x,z,yaw,pitch,fov=86,eye=altitude(x,z)+1.62){
 sites.push({key,location:xyz(x,z,eye),yaw,pitch,fov})
}
site('Spawn',-22.9,-1.29,-120,24,98)
site('BlossomLane',.48,48,-99,-3.6,89)
site('Grove',-38,41,-52,-3,83)
site('Lake',10,26,-102,2,88,2.45)
site('Square',-23.4,-5.68,-132,21,86)
site('Ridge',62,42,-144,-8.1,90)
site('Overlook',55,52,-148.45,-20,88,42)
site('ForestPool',66.96,-21.36,30,-22,87)
site('Bridge',53,-10,-32,6,74,1.14)
site('Roofs',-56,27,-33,-18,77,26)
const matName=['Paint','Paint','Bark','Timber','Plaster','Tile','Glass','Lamp','Stone','Granite','Canvas','Herb','Spray','Signs','Signs','Signs']
function target(name,material,opts={}){
 if(!meshes[name])meshes[name]={material,pos:[],uv:[],rgb:[],tris:[],...opts}
 return meshes[name]
}
function atlas(u,v,k){
 return [(k%4+.012+u*.976)*.25,(floor(k/4)+.012+v*.976)*.25]
}
function capture(mesh,region){
 const {attributes:a,index}=mesh.geometry,{position:p,normal:n,tint,kind,uv}=a
 let maps={}
 for(let tri=0;tri<index.count;tri+=3){
  let j=index.array[tri],k=Math.round(kind.getX(j)),m=matName[k]||'Joinery'
  if(k===5&&tint.getZ(j)>tint.getX(j))m='Slate'
  if(k>=16&&k<=19||k===31)m='Window'
  if(region==='Mountains')m='Alpine'
  if(region==='Stream')m='Fall'
  const name=region+m
  const dst=target(name,m,{nanite:m==='Alpine'||region==='Town'&&['Stone','Timber'].includes(m)})
  const lookup=maps[name]??=new Map()
  for(let q=0;q<3;q++){
   const ix=index.array[tri+q]
   if(!lookup.has(ix)){
    const x=p.getX(ix),y=p.getY(ix),z=p.getZ(ix)
    const X=n.getX(ix),Y=n.getY(ix),Z=n.getZ(ix)
    let u=uv.getX(ix),v=uv.getY(ix)
    let color=[tint.getX(ix),tint.getY(ix),tint.getZ(ix)]
    if(m==='Alpine'){
     const snow=k?0:smooth(.3,.7,Y+(y-87)*.007+noise(x*.23,z*.26)*.19)
     color=blend(color,0xf4f9ff,snow)
     u=(x+z*.61)/12;v=(y+z*.27)/12
    }else if(k>=13)[u,v]=atlas(u,v,k>=16?k-16:k)
    else if(k===5){u*=.29;v*=.252;if(m==='Tile')[u,v]=[v,1-u]}
    else if(k!==2){
     u=(abs(X)>.71?z:x)*.38;v=(abs(Y)>.73?z:y)*.38
    }
    lookup.set(ix,dst.pos.length/3)
    dst.pos.push(x,-z,y);dst.uv.push(u,v);dst.rgb.push(...color)
   }
   dst.tris.push(lookup.get(ix))
  }
 }
}
for(const m of scene.children)if(m.material===mats.solid)capture(m,'Town')
const ridge=new Scene()
landscape(ridge,mats,noop)
for(const m of ridge.children){
 if(m.material===mats.range)capture(m,'Mountains')
 if(m.material!==mats.card)continue
 const {position:p,normal:n}=m.geometry.attributes
 for(let i=0;i<p.count;i+=4){
  const x=p.getX(i),z=p.getZ(i),h=n.getY(i)
  if(hypot(x,z)>115&&random()<.35)continue
  place('DistantFir',x,z,p.getY(i)+.18,h/8)
 }
}
// Vault, dressed spandrels, parapet stones and a continuous tread.
const span=new Batch(),P=(u,v,h)=>[62.21+.285*v+u,h,-16+v]
const arch=v=>.11+1.858*Math.sqrt(max(0,1-(v/3.91)**2))
for(let k=0;k<38;k++){
 const v=-4.72+9.44*k/38,w=v+9.44/38
 span.quad(P(-1.95,v,2.65),P(-1.95,w,2.65),P(1.95,w,2.65),P(1.95,v,2.65),0xcdbb97,8)
 span.quad(P(-1.95,v,arch(v)),P(1.95,v,arch(v)),P(1.95,w,arch(w)),P(-1.95,w,arch(w)),0x9c8a74,8)
 for(let s of [-1,1]){
  const q=1.95*s
  span.quad(P(q,v,arch(v)),P(q,w,arch(w)),P(q,w,2.65),P(q,v,2.65),0xbca681,8)
  span.quad(P(q*1.015,v,arch(v)),P(q*1.015,w-.016,arch(w)),P(q*1.015,w-.016,arch(w)+.34),P(q*1.015,v,arch(v)+.34),0xf0dbc4,8)
 }
}
span.frame(62.21,0,-16,Math.atan(.285))
for(let s of [-1,1]){
 for(let i=0;i<14;i++){
  const t=(i-6.5)*.69
  span.box(1.72*s,2.922,t,.364,.55,.69,0xb7a184,8)
  span.box(1.72*s,3.26,t,.47,.149,.686,0xe7cda9,8)
 }
 for(let d of [-1,1])span.box(1.72*s,2.774,4.73*d,.622,1.538,.629,0xc6b196,8)
 for(let v of [-4.17,4.17]){
  span.box(s*1.792,1.34,v,.56,2.84,.716,0xa58d73,8)
  span.box(s*1.792,2.45,v,.684,.221,.886,0xe7cfb6,8)
  span.box(s*1.792,2.75,v,.591,.163,.779,0xe4d5b9,8)
 }
 span.box(1.857*s,2.584,0,.273,.201,9.79,0x9e8663,8)
 collision(62.21+s*1.69,-16-s*.48,3.01,.38,9.7,.87,-15.91)
}
collision(62.21,-16,2.502,3.76,10.1,.30,-15.91)
capture(span.mesh(new Scene(),mats.solid),'Bridge')
// Water mesh covers submerged terrain only inside this closed basin.
const water=target('Lake','Water')
for(let j=0;j<=88;j++)for(let i=0;i<=104;i++){
 const x=i-22,z=j-48,h=altitude(x,z)
 water.pos.push(x,-z,0);water.uv.push(x*.126,-z*.126)
 water.rgb.push(...blend(0x57c6b6,0x0f6275,smooth(-.12,-6,h)))
 if(j<88&&i<104){const k=j*105+i;water.tris.push(k,k+105,k+1,k+1,k+105,k+106)}
}
const fall=new Batch()
for(let j=0;j<9;j++){
 const z=-17.2+.274*j,h=4.86+.147*noise(j,2)
 const at=(u,t)=>[77.14-1.46*t,h*(1-t*t)-.15,z+u]
 for(let k=0;k<10;k++)fall.quad(at(0,k/10),at(.28,k/10),at(.28,(k+1)/10),at(0,(k+1)/10),0xb7f0f3,12)
}
capture(fall.mesh(new Scene(),mats.solid),'Stream')
for(let j=-4;j<5;j++)place(choose(['Moss3','Boulder1','Moss1']),77.83,-16+j*.92,3,1.3,random()*18,3.01)

// Crossed, pitched sprays replace camera-aligned cards. Keep the canopy
// volume from several viewing angles, including steep photo angles.
function spray(name,x,y,z,w,h,color,index,tilt=0,planes=2){
 const m=target(name,'Flowers')
 const a=random()*TAU
 // Keep twig silhouettes but reduce overlap in the deep canopy.
 if(planes===1&&thin()<(name==='WillowCrown'?.42:.34)){random();return}
 for(let t=0;t<planes;t++){
  const b=a+t*Math.PI/planes,phase=(random()-.5)*tilt
  const start=m.pos.length/3
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   let U=(u-.5)*w,V=(v-.5)*h,L=V*sin(phase)
   m.pos.push(x+cos(b)*U+sin(b)*L,-z+sin(b)*U-cos(b)*L,y+V*cos(phase))
   m.uv.push(...atlas(u,v,index));m.rgb.push(...rgb(color,.79+.21*v))
  }
  m.tris.push(start,start+1,start+2,start,start+2,start+3)
 }
}
for(let [name,species] of [['Akebono','cherry'],['Yoshino','cherry'],['Maple','maple'],['Beech','beech'],['Willow','willow']]){
 const wood=new Batch()
 tree(wood,{card:(x,y,z,w,h,c,k)=>spray(name+'Crown',x,y,z,w*.886,h*.978,c,k,2.78,1)},[0,0,0],1,species,true,random)
 capture(wood.mesh(new Scene(),mats.solid),name)
}
spray('DistantFir',0,4,0,5.18,8,0x396b51,4,0,2)
spray('Juniper',0,.691,0,2.14,1.67,0x72a044,6,.51,3)
spray('Lupin',0,.28,0,.66,.68,0xf8f7ea,12,.56,3)
spray('Anemone',0,.22,0,.64,.54,0xf4f7ff,9,.4,3)
spray('Tuft',0,.19,0,.6,.48,0x92b341,8,.51,3)
const fir=new Batch()
fir.tube([0,-.3,0],[0,8.7,0],.26,.021,0x775344,9,2)
capture(fir.mesh(new Scene(),mats.solid),'Fir')
for(let i=0;i<21;i++){
 const a=i*2.4,l=1.45*(1-i*.041)
 spray('FirCrown',cos(a)*l,1.88+i*.311,sin(a)*l,l*2.35+.47,l*1.628+.45,blend(0x1d4f39,0x77a056,i/22),2,1.37,3)
}
spray('FirCrown',0,4.52,0,5.72,9.14,0x33603d,5,0,3)
const trunks=[]
function plant(name,x,z,s){
 let y=altitude(x,z),yaw=random()*360
 if(y<.6||path(x,z)<.83||blocked(x,z,.73)||trunks.some(([X,Z])=>hypot(x-X,z-Z)<2.95))return
 // Thin trees on the inside of the switchback. Keep the sampling seed of
 // neighbouring groves independent of pruning along this one sightline.
 if(hypot(x+38,z-41)<3.5||hypot(x+34,z-40.1)<.79||hypot(x+37.8,z-34.9)<.91){
  trunks.push([x,z,'gap',0]);block(x,z,.69*s,.69*s,0,true);return
 }
 const px=x===-6.42?x-1.66:x
 y=altitude(px,z)
 for(let part of ['Bark','Crown'])place(name+part,px,z,y,s,yaw)
 trunks.push([px,z,name,s])
 if(hypot(x,z)<82)collision(px,z,y+1.34,.59*s,.59*s,3)
 block(x,z,.69*s,.69*s,0,true)
}
const cherry=()=>choose(['Yoshino','Akebono'])
for(const [x,z,s] of [[-6.42,45.3,1.15],[5.93,44,1.11],[-9.2,42,1.03],[-12,39,1.08],[-15,34,.92],[-18,29,1],[-21.3,24,.93],[-24.8,18,.85],[-16.7,6.6,.58],[-22.8,-10.15,.51],[-37,-12.6,.69]])plant(cherry(),x,z,s)
for(let i=0;i<330;i++){
 const x=-17-random()*39,z=18+random()*38
 plant(random()<.88?cherry():'Maple',x,z,.691+random()*.537)
}
for(const [x,z] of [[-8,18],[41,-30],[55,7],[6,-33],[32,27],[-11,8],[73,-23]])plant('Willow',x,z,.853)
const sight=(x,z)=>(x>28&&x<67&&z>12&&z<44&&x+z<105&&x-z<36)||
 (z<-37&&z>-61&&abs(x-30+(z+59)*.39)<5+(z+59)*.57)||(x<12&&x>-17&&z>5&&z<52)
for(let k=0;k<4200;k++){
 const x=random()*196-98,z=random()*196-98,r=hypot(x,z),h=altitude(x,z)
 if(h<1.02||h>25||sight(x,z)||r>105||(r<54&&x<0)||abs(z+16)<6.9&&x>54||path(x,z)<1.63)continue
 const slope=hypot(altitude(x+.77,z)-h,altitude(x,z+.77)-h)
 if(slope>1.25||noise(x*.054,z*.065)+random()*.89<.317)continue
 if(r>77){place('DistantFir',x,z,h-.54,.65+random()*.83);continue}
 plant(h>8||r>58&&random()<.75?'Fir':choose(['Beech','Beech','Maple','Yoshino']),x,z,.65+.633*random())
}
for(let j=0;j<27900;j++){
 const x=random()*162-81,z=random()*156-78,d=path(x,z),h=altitude(x,z)
 if(d<.18||h<-.33||hypot(x,z)>82||abs(z+16)<5&&abs(x-62)<3.5||blocked(x,z,.36))continue
 const patch=noise(x*.174,z*.181),slope=hypot(h-altitude(x+.64,z),h-altitude(x,z+.64))
 if(h<.93||slope>.64){
  if(random()<.286&&patch>-.24)place(choose(['Boulder1','Moss1','Moss2','Moss3']),x,z,h-.04,.136+random()**2*.74)
  continue
 }
 if(patch+random()*.73<.157)continue
 const f=random(),cover=noise(x*.063,z*.067)
 let name='Tuft'
 if(f<.087&&d>1.23)name=cover>.18?'Juniper':choose(['Fern1','Fern2'])
 else if(f<.234&&h>1.26)name=cover>.16?'Lupin':cover<-.33?'Anemone':choose(['Daisy1','Daisy2','Daisy3'])
 else if(f<.341)name=choose(['Grass1','Grass2'])
 place(name,x,z,h-.049,(.71+random()*.626)*(name.startsWith('Daisy')?3.75:name==='Grass1'?1.93:1))
}
// Eroded banks. Protect the bridge tread, the watercourse and the view
// through the arch by deriving the shoreline from the same height field.
for(let i=0;i<680;i++){
 const x=53+random()*27,z=-24+random()*16,h=altitude(x,z)
 if(h<-.45||h>5.7||path(x,z)<.5||abs(x-bridgeX(z))<1.95)continue
 const bank=abs(basin(x,z))<2.21||abs(abs(z+16)-2.63)<1.44&&x<67
 if(!bank)continue
 if(i%3===1)place(choose(['Moss1','Moss3','Boulder1']),x,z,h-.12,.22+random()*.72)
 else place(choose(['Tuft','Lupin','Fern1','Juniper']),x,z,h-.084,.55+random()*.66)
}
for(const [name,data] of Object.entries(meshes))save(stage+'/'+name+'.json',data)
save(out+'scene.json',{clusters,barriers,seats,lights,sites,trunks:trunks.filter(t=>t[3]>0)})
console.log('Source geometry',Object.keys(meshes).length,'species and groups',Object.keys(clusters).length,
 'instances',Object.values(clusters).flat().length,'stems',trunks.filter(t=>t[3]>0).length,'colliders',barriers.length)
