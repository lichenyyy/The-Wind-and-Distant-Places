import * as T from 'three'
import {rng,sin,cos,TAU} from './land.js'
import {cherries} from './nature.js'
import {lamps} from './town.js'
// Small independent meshes keep animation off the static terrain buffers.
export function animateValley(game){
 const {scene,u}=game,rand=rng(762)
 function drift(count,rain){
  const shape=new T.InstancedBufferGeometry()
  const sides=rain?[[0,0],[.007,-.18],[-.006,-.18]]:[[0,-1],[.5,-.41],[.72,.27],[.47,.82],[.14,.89],[0,.61],[-.18,.94],[-.52,.79],[-.71,.18],[-.53,-.45]]
  shape.setAttribute('position',new T.Float32BufferAttribute(sides.flatMap(([x,y])=>[x,y,0]),3))
  shape.setIndex(rain?[0,1,2]:[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,8,0,8,9])
  const seeds=[]
  for(let i=0;i<count;i++){
   let a=cherries[i%cherries.length]
   if(!rain&&i<count*.21)a=cherries[i%4]
   if(rain)seeds.push(rand(),rand(),rand(),rand())
   else seeds.push(a[0]+(rand()-.5)*8,a[1],a[2]+(rand()-.5)*7,rand())
  }
  shape.instanceCount=count;shape.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  let m=new T.Mesh(shape,new T.ShaderMaterial({uniforms:u,defines:rain?{RAIN:1}:{},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
   attribute vec4 seed;
   uniform float time,night,rain;
   varying vec4 shade;
   void main(){
    vec3 p;
    vec2 offset;
    float t=time,s=seed.w;
    #ifdef RAIN
     vec3 a=fract(seed.xyz+vec3(t*.041,-t*(.91+s*.2),.0));
     p=cameraPosition+vec3((a.x-.5)*26.,a.y*15.-5.,(a.z-.5)*26.);
     shade=vec4(vec3(.85,.93,1.)*(1.-.53*night),rain*.51);
     offset=position.xy;offset.x-=position.y*.114;
    #else
     float h=fract(t*(.077+.044*s)+s*121.13);
     p=seed.xyz+vec3(-.41+h*4.+sin(s*253.+t*1.1)*.68,6.84-h*7.13+sin(t*1.7+s*164.)*.27,cos(t+s*398.)*.86);
     float len=distance(p,cameraPosition);
     float a=s*87.+t*(1.62+s*1.77);
     offset=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(position.x,position.y*(.14+.87*abs(cos(a*1.16))))*min(.009+s*.019,len*.0082);
     float alpha=smoothstep(.87,2.24,len)*(1.-smoothstep(23.,39.,len))*smoothstep(.0,.08,h)*(1.-smoothstep(.9,1.,h));
     shade=vec4(mix(vec3(1.,.51,.66),vec3(1.1,.93,.96),s)*(1.-.68*night),alpha*.96);
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    mv.xy+=offset;
    gl_Position=projectionMatrix*mv;
   }`,
   fragmentShader:`varying vec4 shade;void main(){gl_FragColor=shade;}`
  }))
  m.frustumCulled=false;m.userData.air=true;m.renderOrder=4;scene.add(m)
 }
 drift(2160,false);drift(2270,true)
 // A warm halo is depth tested so that masonry can hide a street lamp.
 const glows=new T.InstancedBufferGeometry()
 glows.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 glows.setIndex([0,1,2,0,2,3]);glows.instanceCount=lamps.length
 glows.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(lamps.flat()),3))
 const halo=new T.Mesh(glows,new T.ShaderMaterial({uniforms:u,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 at;varying vec2 a;
  void main(){a=position.xy;vec4 p=viewMatrix*vec4(at,1.);p.z+=.32;p.xy+=a*1.18;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float night,dusk;varying vec2 a;
  void main(){float falloff=pow(max(0.,1.-length(a)),3.);
  gl_FragColor=vec4(1.,.55,.17,falloff*min(1.,night+.39*dusk));}`}))
 halo.frustumCulled=false;halo.userData.air=true;halo.renderOrder=3;scene.add(halo)
 const flock=new T.BufferGeometry(),pos=[]
 for(let i=0;i<9;i++){
  for(let j=0;j<2;j++){
   pos.push(0,0,.22,0,0,-.18,1,0,0)
  }
 }
 const points=new T.Float32BufferAttribute(pos,3);points.setUsage(T.DynamicDrawUsage);flock.setAttribute('position',points)
 let birds=new T.Mesh(flock,new T.MeshBasicMaterial({color:0x344960,side:T.DoubleSide}))
 birds.frustumCulled=false;birds.userData.air=true;scene.add(birds)
 return t=>{
  for(let i=0;i<9;i++){
   let a=t*.092+i*.063-1.1,r=24+sin(i*1.23)*9
   let x=17+cos(a)*r,z=-16+sin(a)*r,y=23+i*.88+sin(t*.42+i)*1.3
   for(let j of [-1,1]){
    let k=i*6+(j===1?3:0)
    let flap=.14+.31*sin(t*5.31+i)*(.5+.5*sin(t*1.32+i))
    points.setXYZ(k,x+.275*sin(a),y,z-.275*cos(a))
    points.setXYZ(k+1,x-.232*sin(a),y-.041,z+.232*cos(a))
    points.setXYZ(k+2,x+.61*j*cos(a),y+flap,z+.61*j*sin(a))
   }
  }
  points.needsUpdate=true
 }
}
