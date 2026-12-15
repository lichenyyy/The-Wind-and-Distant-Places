import * as T from 'three'
import {TAU,sin,cos,hypot,min,max,abs,clamp,mix,smooth} from './land.js'
import {joinery} from './joinery.js'
import {lens} from './lens.js'
import {loadSurfaces} from './surfaces.js'
import {skyMap,trailPainter,noiseMap,foliage} from './paint.js'
import * as S from './shaders.js'
import {rgb,blend} from './geometry.js'
import {landscape} from './terrain.js'
import {village} from './town.js'
import {plant} from './nature.js'

export function createRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 renderer.info.autoReset=false
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=debug&&/SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.075,880),mirrorCam=camera.clone()
 const lightCam=new T.OrthographicCamera(-100,100,100,-100,2,344)
 const shadowSize=software?1536:3072
 const lamp=new T.WebGLRenderTarget(shadowSize,shadowSize)
 lamp.depthTexture=new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType)
 lamp.depthTexture.compareFunction=T.LessEqualCompare
 lamp.depthTexture.minFilter=lamp.depthTexture.magFilter=T.LinearFilter
 const reflection=new T.WebGLRenderTarget(640,384)
 const painter=trailPainter()
 const u={},put=(key,v)=>u[key]={value:v}
 let params={time:0,night:0,dusk:0,rain:0,mist:0,cloud:0,style:0,reflPass:0,sunVP:new T.Matrix4(),sun:new T.Vector3(),orb:new T.Vector3(),zenith:[],horizon:[],ambient:[],direct:[],fogColor:[],field:noiseMap(),atlas:foliage(),details:joinery(),trail:painter.map,clouds:null,mirror:reflection.texture,shadowTex:lamp.depthTexture}
 for(let key in params)put(key,params[key])
 const film=lens(u,!software)
 const shader=(vertexShader,fragmentShader,defines={},extra={})=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide,defines,...extra})
 const mats={
  ground:shader(S.meshV,S.meshF,{GROUND:1}),range:shader(S.meshV,S.meshF,{RANGE:1}),
  solid:shader(S.meshV,S.meshF,{SOLID:1}),card:shader(S.meshV,S.meshF,{CARDS:1}),
  depth:shader(S.meshV,S.depthF,{}, {colorWrite:false}),leafDepth:shader(S.meshV,S.depthF,{CARDS:1},{colorWrite:false}),
  water:shader(S.waterV,S.waterF,{}, {transparent:true,depthWrite:true})
 }
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),shader(S.skyV,S.skyF,{},{depthWrite:false,side:T.BackSide}))
 sky.frustumCulled=false;sky.renderOrder=1;scene.add(sky)
 let water,quality=1,stamp='',previous='',lastReflect=-100
 // CPU WebGL fallback. Reuse colour and depth for a stationary view.
 // Water, sky, drifting petals and wildlife still render over the cached 3D surfaces.
 const frozen=software?new T.WebGLRenderTarget(1,1):null
 const layers=new T.Scene()
 if(frozen){
  frozen.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const mat=new T.ShaderMaterial({
   uniforms:{base:{value:frozen.texture},depth:{value:frozen.depthTexture}},
   vertexShader:'varying vec2 tc; void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 tc;uniform sampler2D base,depth;void main(){gl_FragColor=texture2D(base,tc);gl_FragDepth=texture2D(depth,tc).r;}'
  })
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  sheet.frustumCulled=false;layers.add(sheet)
 }
 let reduced=false
 let painted='',paintTime=-100,fence=null
 function available(){
  if(!software||!fence)return true
  if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false
  gl.deleteSync(fence);fence=null;return true
 }
 async function init(onProgress){
  ;[u.clouds.value]=await Promise.all([skyMap(),loadSurfaces(u)])
  await onProgress(29)
  water=landscape(scene,mats,painter.shadow)
  await onProgress(54)
  village(scene,mats,painter.shadow,painter.light)
  await onProgress(69)
  plant(scene,mats,painter.shadow)
  await onProgress(91)
  resize()
 }
 function resize(level=quality,width=innerWidth,height=innerHeight,picture=false,fast=false){
  reduced=fast
  quality=Number(level)
  const limit=fast?640:picture?2500:(software?[800,1480,1900]:[1024,1650,2280])[quality]
  const scale=min(limit/max(width,height),picture?2:max(1,devicePixelRatio)*[.81,1,1.24][quality])
  renderer.setSize(Math.round(width*scale),Math.round(height*scale),false)
  film.resize(canvas.width,canvas.height,fast?0:quality)
  reflection.setSize(Math.max(320,Math.round(width*scale*.68)),Math.max(200,Math.round(height*scale*.68)))
  painted=''
  if(frozen)frozen.setSize(canvas.width,canvas.height)
  camera.aspect=width/height;camera.updateProjectionMatrix();previous=''
 }
 const vec=(c)=>new T.Vector3(...rgb(c))
 function light(h,wx){
  const angle=TAU*(h-6)/24,s=sin(angle)
  const night=1-smooth(-.29,.048,s),dusk=1-smooth(-.03,.58,abs(s-.06)),cloud=wx.cloud,mist=wx.mist,rain=wx.rain
  u.mist.value=mist;u.rain.value=rain;u.cloud.value=cloud;u.dusk.value=dusk;u.night.value=night
  const toned=(day,warm,dark,gray)=>{
   let a=blend(day,warm,dusk)
   return vec(blend(blend(a,gray,cloud*.91),dark,night))
  }
  u.zenith.value=toned(0x136ecc,0x485d9c,0x061334,0x7996af)
  u.horizon.value=toned(0xfff6da,0xffc893,0x506797,0xe0eef4)
  u.fogColor.value=toned(0x8dc5ee,0xe4a391,0x1b3b78,0xb2c7d2)
  u.ambient.value=toned(0x839ccb,0x957a9b,0x324679,0xc6d3e1)
  u.direct.value=toned(0xecce9f,0xff9c48,0x37518a,0x252b2c)
  const a=cos(angle)
  u.sun.value.set(-a*.97,max(.155,abs(s)*.77),.27+.25*s).normalize()
  u.orb.value.copy(u.sun.value)
  let key=Math.round(h*(software?6:15))
  if(stamp!==key||stamp===''){stamp=key;renderShadow()}
 }
 function renderShadow(){
  lightCam.position.copy(u.sun.value).multiplyScalar(166)
  lightCam.lookAt(0,0,0);lightCam.updateMatrixWorld()
  u.sunVP.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
  let restore=[]
  for(const m of scene.children){
   restore.push([m,m.material,m.visible])
   m.visible=(m.material===mats.solid||m.material===mats.card)&&!m.userData.dist
   if(m.visible)m.material=m.material===mats.card?mats.leafDepth:mats.depth
  }
  renderer.setRenderTarget(lamp);renderer.render(scene,lightCam);renderer.setRenderTarget(null)
  for(const [m,ma,v] of restore){m.material=ma;m.visible=v}
  previous=''
 }
 function draw(view,h,wx,t,style=0,still=false,moving=false){
  if(software&&!still&&quality!==2&&moving!==reduced)resize(quality,innerWidth,innerHeight,false,moving)
  renderer.info.reset()
  u.time.value=t;u.style.value=style
  const {x,y,z,yaw,pitch,fov}=view
  camera.position.set(x,y,z);camera.rotation.set(pitch,-yaw,0,'YXZ')
  camera.fov=fov;camera.updateProjectionMatrix()
  light(h,wx)
  const key=[x.toFixed(4),y.toFixed(4),z.toFixed(4),yaw.toFixed(5),pitch.toFixed(5),fov,style].join()
  const airStamp=[key,stamp,wx.cloud.toFixed(2),wx.mist.toFixed(2)].join()
  const useCache=software&&!still
  const updateCache=useCache&&(painted!==airStamp||t-paintTime>3.6)
  const dx=22-x,dz=-4-z
  const lakeVisible=dx*sin(yaw)-dz*cos(yaw)>-42||fov>84
  if(lakeVisible&&(still||key!==previous||t-lastReflect>(software?3.6:1.2))){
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
    m.visible=s.center.distanceTo(camera.position)<(m.userData.dist*(reduced?.5:[.72,1,1.32][quality])+s.radius)
   }
   if(m.userData.air)m.visible=true
  }
  if(useCache){
   if(updateCache){
    water.visible=sky.visible=false
    for(const m of scene.children)if(m.userData.air)m.visible=false
    renderer.setRenderTarget(frozen);renderer.render(scene,camera);renderer.setRenderTarget(null)
    painted=airStamp;paintTime=t
   }
   renderer.setRenderTarget(film.target)
   renderer.render(layers,camera);renderer.autoClear=false
   let flags=[]
   for(const m of scene.children){
    flags.push(m.visible)
    m.visible=m===water||m===sky||!!m.userData.air
   }
   renderer.render(scene,camera);renderer.autoClear=true
   scene.children.forEach((m,i)=>m.visible=flags[i])
   sky.visible=water.visible=true
   film.develop(renderer,camera)
   if(fence)gl.deleteSync(fence)
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()
  }else{
   renderer.setRenderTarget(film.target)
   renderer.render(scene,camera)
   film.develop(renderer,camera)
  }
 }
 return {scene,camera,renderer,mats,init,resize,draw,u,software,available}
}
