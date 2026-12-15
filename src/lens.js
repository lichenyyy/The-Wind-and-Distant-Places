import * as T from 'three'

// Composite directly in the game's display palette. Keep nearby surfaces and
// distant silhouettes sharp. Only bright colours spill into neighbouring pixels.
export function lens(sceneUniforms,hardware){
 const target=new T.WebGLRenderTarget(1,1,{
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 })
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const {night,dusk,mist,cloud,sunVP,shadowTex,direct}=sceneUniforms
 const unproject={value:new T.Matrix4()},pixel={value:new T.Vector2()},full={value:1}
 const mat=new T.ShaderMaterial({
  uniforms:{src:{value:target.texture},depth:{value:target.depthTexture},pixel,night,dusk,mist,cloud,full,unproject,sunVP,shadowTex,direct},
  depthWrite:false,depthTest:false,
  vertexShader:`
  varying vec2 st;
  void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader:`
  varying vec2 st;
  uniform float night,dusk,mist,cloud,full;
  uniform mat4 unproject,sunVP;
  uniform vec3 direct;
  uniform vec2 pixel;
  uniform sampler2D src,depth;
  uniform sampler2DShadow shadowTex;
  float viewZ(vec2 uv){
   float z=texture2D(depth,uv).r;
   return .075/(1.-z*(1.-.075/880.));
  }
  float contact(float z,vec2 a,float r){
   // Opposite taps cancel constant slopes even on a steep road.
   vec2 dz=(z-vec2(viewZ(st+a),viewZ(st-a)))/r;
   vec2 arc=clamp(dz,-1.,1.)*(1.-smoothstep(1.,3.5,abs(dz)));
   return max(0.,arc.x+arc.y-.055);
  }
  float lightPath(float z){
   vec4 p=unproject*vec4(st*2.-1.,0.,1.);
   vec3 dir=normalize(p.xyz/p.w-cameraPosition);
   vec3 start=(sunVP*vec4(cameraPosition,1.)).xyz*.5+.5;
   float dist=min(27.,z);
   vec3 delta=mat3(sunVP)*dir*(.5*dist/10.);
   float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   vec3 q=start+seed*delta;
   float through=0.;
   for(int i=0;i<10;++i){
    through+=texture(shadowTex,q);
    q+=delta;
   }
   return through*.1*dist/27.;
  }
  float luma(vec3 c){return dot(c,vec3(.265,.63,.105));}
  void main(){
   float z=viewZ(st);
   vec3 col=textureLod(src,st,0.).rgb;
   if(full>.5){
    vec3 a=textureLod(src,st+pixel*vec2(-.65,-.65),0.).rgb;
    vec3 b=textureLod(src,st+pixel*vec2(.65,-.65),0.).rgb;
    vec3 c=textureLod(src,st+pixel*vec2(-.65,.65),0.).rgb;
    vec3 d=textureLod(src,st+pixel*vec2(.65,.65),0.).rgb;
    vec2 edge=vec2(luma(c+d-a-b),luma(a+c-b-d));
    float strength=length(edge);
    if(strength>.09){
     vec2 f=edge*pixel*.68/strength;
     vec3 aa=.5*(textureLod(src,st+f,0.).rgb+textureLod(src,st-f,0.).rgb);
     col=mix(col,aa,.62*smoothstep(.09,.59,strength));
    }
    if(z<74.){
     vec2 radius=pixel*clamp(.29/(z*pixel.y),2.,20.);
     float occ=contact(z,radius*vec2(.29,.12),.109)+contact(z,radius*vec2(-.12,.29),.109)
      +contact(z,radius*vec2(.84,-.47),.375)+contact(z,radius*vec2(.47,.84),.375);
     col*=1.-vec3(.129,.113,.096)*min(occ,2.9)*(1.-smoothstep(39.,74.,z));
    }
    if(night<.97){
     float shaft=lightPath(z);
     col+=direct*vec3(1.,.93,.83)*shaft*(.057+.095*dusk+.13*mist)*(1.-night);
    }
    vec3 halo=textureLod(src,st,3.04).rgb;
    vec3 broad=textureLod(src,st,4.62).rgb;
    float l=smoothstep(.72,.98,luma(halo))+night*smoothstep(.33,.89,halo.r);
    col+=l*(.048*halo+.045*broad);
    float defocus=(1.-smoothstep(.3,1.24,z))*.76+.105*smoothstep(148.,340.,z);
    col=mix(col,textureLod(src,st,1.34).rgb,defocus);
   }
   // A gentle toe and a warm shoulder. No global saturation multiplier.
   col+=col*(1.-col)*(col-.5)*.27;
   col+=vec3(.012,.027,.053)*pow(max(0.,1.-luma(col)*1.75),2.)*(1.-night);
   vec2 r=st-.5;
   col*=1.-.145*dot(r,r);
   gl_FragColor=vec4(col,1.);
  }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 quad.frustumCulled=false
 return {
  target,
  resize(w,h,quality){
   const samples=hardware&&quality===2?4:0
   if(target.samples!==samples){target.dispose();target.samples=samples}
   target.setSize(w,h)
   pixel.value.set(1/w,1/h)
   full.value=quality>0?1:0
  },
  develop(renderer,camera){
   unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
   renderer.setRenderTarget(null)
   renderer.render(quad,camera)
  }
 }
}
