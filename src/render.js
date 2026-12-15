import * as T from 'three'
import {TAU,sin,cos,hypot,min,max,abs,clamp,mix,smooth} from './land.js'
import {skyMap,trailPainter,stoneMap,noiseMap,foliage} from './paint.js'
import * as S from './shaders.js'
import {rgb,blend} from './geometry.js'
import {landscape} from './terrain.js'
import {village} from './town.js'
import {plant} from './nature.js'

export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 renderer.info.autoReset=false
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=debug&&/SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.075,880),mirrorCam=camera.clone()
 const lightCam=new T.OrthographicCamera(-100,100,100,-100,2,344)
 const shadowSize=software?2048:3072
 const lamp=new T.WebGLRenderTarget(shadowSize,shadowSize)
 lamp.depthTexture=new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType)
 lamp.depthTexture.compareFunction=T.LessEqualCompare
 lamp.depthTexture.minFilter=lamp.depthTexture.magFilter=T.LinearFilter
 const reflection=new T.WebGLRenderTarget(640,384)
 const painter=trailPainter()
 const u={},put=(key,v)=>u[key]={value:v}
 let params={time:0,night:0,dusk:0,rain:0,mist:0,cloud:0,style:0,reflPass:0,sunVP:new T.Matrix4(),sun:new T.Vector3(),orb:new T.Vector3(),zenith:[],horizon:[],ambient:[],direct:[],fogColor:[],field:noiseMap(),atlas:foliage(),stones:stoneMap(),trail:painter.map,clouds:null,mirror:reflection.texture,shadowTex:lamp.depthTexture}
 for(let key in params)put(key,params[key])
 const shader=(vertexShader,fragmentShader,defines={},extra={})=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide,defines,...extra})
 const mats={
  ground:shader(S.meshV,S.meshF,{GROUND:1}),range:shader(S.meshV,S.meshF,{RANGE:1}),
  solid:shader(S.meshV,S.meshF,{SOLID:1}),card:shader(S.meshV,S.meshF,{CARDS:1}),
  depth:shader(S.meshV,S.depthF,{}, {colorWrite:false}),leafDepth:shader(S.meshV,S.depthF,{CARDS:1},{colorWrite:false}),
  water:shader(S.waterV,S.waterF,{}, {transparent:true,depthWrite:false})
 }
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),shader(S.skyV,S.skyF,{},{depthWrite:false,side:T.BackSide}))
 sky.frustumCulled=false;sky.renderOrder=1;scene.add(sky)
 let water,env,quality=1,stamp='',frames=0,previous='',lastReflect=-100
 async function init(onProgress){
  u.clouds.value=await skyMap()
  await onProgress(29)
  water=landscape(scene,mats,painter.shadow)
  await onProgress(54)
  village(scene,mats,painter.shadow)
  await onProgress(69)
  plant(scene,mats,painter.shadow)
  await onProgress(91)
  resize()
 }
 function resize(level=quality,width=innerWidth,height=innerHeight,picture=false){
  quality=Number(level)
  const limit=picture?2500:([1024,1650,2280][quality])
  const scale=min(limit/max(width,height),picture?2:max(1,devicePixelRatio)*[.81,1,1.24][quality])
  renderer.setSize(Math.round(width*scale),Math.round(height*scale),false)
  reflection.setSize(Math.max(320,Math.round(width*scale*.52)),Math.max(200,Math.round(height*scale*.52)))
  camera.aspect=width/height;camera.updateProjectionMatrix();previous=''
 }
 const vec=(c)=>new T.Vector3(...rgb(c))
 function light(h,wx){
  const angle=TAU*(h-6)/24,s=sin(angle)
  const night=1-smooth(-.29,.048,s),dusk=1-smooth(-.025,.42,abs(s-.045)),cloud=wx.cloud,mist=wx.mist,rain=wx.rain
  u.mist.value=mist;u.rain.value=rain;u.cloud.value=cloud;u.dusk.value=dusk;u.night.value=night
  const toned=(day,warm,dark,gray)=>{
   let a=blend(day,warm,dusk)
   return vec(blend(blend(a,gray,cloud*.91),dark,night))
  }
  u.zenith.value=toned(0x137bcb,0x605499,0x0a1330,0x7996af)
  u.horizon.value=toned(0xd9f5ff,0xffb577,0x495987,0xe0eef4)
  u.fogColor.value=toned(0x74b0ea,0xf3a28a,0x2d4777,0xb2c7d2)
  u.ambient.value=toned(0x99aed1,0xad8496,0x374671,0xc6d3e1)
  u.direct.value=toned(0xb6a487,0xec9555,0x394777,0x252b2c)
  const a=cos(angle)
  u.sun.value.set(-a*.89,max(.24,abs(s)*.84),s*.34+.26).normalize()
  u.orb.value.set(-a*.8,abs(s)*.93+.028,-.55+s*.84).normalize()
  let key=Math.round(h*15)
  if(stamp!==key||stamp===''){stamp=key;renderShadow()}
 }
 function renderShadow(){
  lightCam.position.copy(u.sun.value).multiplyScalar(166)
  lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld()
  u.sunVP.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
  let restore=[]
  for(const m of scene.children){
   restore.push([m,m.material,m.visible])
   m.visible=m.material===mats.solid||m.material===mats.card&&!m.userData.dist
   if(m.visible)m.material=m.material===mats.card?mats.leafDepth:mats.depth
  }
  renderer.setRenderTarget(lamp);renderer.render(scene,lightCam);renderer.setRenderTarget(null)
  for(const [m,ma,v] of restore){m.material=ma;m.visible=v}
  previous=''
 }
 function draw(view,h,wx,t,style=0,still=false){
  renderer.info.reset()
  u.time.value=t;u.style.value=style
  const {x,y,z,yaw,pitch,fov}=view
  camera.position.set(x,y,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
  camera.fov=fov;camera.updateProjectionMatrix()
  light(h,wx)
  const key=[x,y,z,yaw,pitch,fov,style].join()
  if(still||key!==previous||t-lastReflect>1.2){
   mirrorCam.copy(camera);mirrorCam.position.y=-y;mirrorCam.rotation.set(-pitch,-yaw,0,'YXZ')
   water.visible=false;u.reflPass.value=1
   for(const m of scene.children)if(m.userData.dist||m.userData.air)m.visible=false
   renderer.setRenderTarget(reflection);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null)
   lastReflect=t;previous=key
   u.reflPass.value=0;water.visible=true
  }
  for(const m of scene.children){
   if(m.userData.dist){
    let s=m.geometry.boundingSphere
    m.visible=s.center.distanceTo(camera.position)<(m.userData.dist*[.72,1,1.32][quality]+s.radius)
   }
   if(m.userData.air)m.visible=true
  }
  renderer.render(scene,camera);frames++
 }
 return {scene,camera,renderer,mats,init,resize,draw,u,software}
}
