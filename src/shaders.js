// Shaders use display-referred palette values. All surfaces share the same
// sky, atmospheric perspective and time-of-day controls.
export const common=`
uniform float time, night, dusk, rain, mist, cloud, style, reflPass;
uniform vec3 sun, ambient, direct, horizon, zenith, fogColor;
uniform sampler2D field;
varying vec3 wp;
vec3 finishColor(vec3 col){
 if(style<0.5)return col;
 float gray=dot(col,vec3(.299,.587,.114));
 if(style<1.5)return mix(vec3(gray),col,1.26)*vec3(1.05,1.01,.95)+vec3(.025,.003,0.);
 if(style<2.5)return mix(vec3(gray),col,.69)*vec3(.95,1.,1.09)+vec3(.055,.038,.02);
 if(style<3.5)return vec3(gray)*vec3(1.03,1.,.95)+.015;
 return col;
}
vec3 air(vec3 col,float dist){
 float h=max(0.,wp.y);
 float tau=(.0038+.004*rain+.009*mist)*dist*(.27+.73*exp(-h*.014));
 float low=(mist*.63+.35*dusk+.098)*(1.-exp(-.019*dist))*exp(-h*.07);
 vec3 fog=mix(fogColor,horizon,.52*exp(-h*.032));
 float facing=max(dot(normalize(wp-cameraPosition),sun),0.);
 fog+=direct*.33*pow(facing,6.);
 vec3 c=mix(col,fog,1.-exp(-tau-low));
 // Roll bright highlights towards cream rather than clipping the lit petals.
 vec3 lift=max(c-.83,0.);
 c=min(c,.83)+.19*(1.-exp(-lift*5.55));
 return finishColor(c);
}
`
export const skyV=`
varying vec3 wp;
void main(){
 wp=position;
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*wp,1.);
 gl_Position.z=gl_Position.w*.999995;
}`
export const skyF=common+`
uniform sampler2D clouds;
uniform vec3 orb;
void main(){
 vec3 v=normalize(wp);
 float h=max(.0,v.y);
 float f=1.-exp(-4.6*h);
 vec3 col=mix(horizon,zenith,f);
 float cosine=max(dot(v,orb),0.);
 vec3 glow=mix(vec3(1.,.96,.8),vec3(1.,.53,.24),dusk);
 col+=glow*(pow(cosine,12.)*.12+pow(cosine,90.)*.29+pow(cosine,550.)*.39)*(1.-.8*night);
 float theta=atan(v.x,-v.z)/6.2831853+.5;
 vec2 p=vec2(theta+.115+time*.00048,asin(h)/1.32);
 vec3 cirrus=texture2D(field,vec2(v.x*1.5,v.z*6.)/(h+.15)*.142+time*.00044).rgb;
 col+=.19*smoothstep(.64,.87,cirrus.r*.8+.2*cirrus.g)*(1.-night)*smoothstep(0.,.35,h);
 if(night>.01){
  vec2 star=vec2(theta*2400.,asin(h)*386.);
  vec2 id=floor(star);
  float s=fract(sin(dot(id,vec2(121.31,43.66)))*4444.);
  if(s>.992)col+=night*(.65+.24*sin(time*1.4+s*2537.))*smoothstep(.44,.025,length(fract(star)-.5))*smoothstep(.06,.38,h);
 }
 float radius=mix(.040,.031,night);
 col=mix(col,mix(vec3(1.8,1.48,1.02),vec3(1.,.98,.82),night),1.-smoothstep(radius-.001,radius+.001,length(v-orb)));
 vec3 floss=texture2D(field,vec2(theta*12.,p.y*1.85)+time*vec2(.004,.002)).rgb;
 p+=(floss.rg-.5)*vec2(.0023,.013);
 vec3 cl=texture2D(clouds,p).rgb;
 vec3 back=texture2D(clouds,p*vec2(1.,1.51)+vec2(.49-time*.00081,.03)).rgb;
 cl+=back*(1.-cl.r)*.491;
 float a=cl.r*(1.-smoothstep(.85,1.,p.y));
 float light=smoothstep(.055,1.13,(cl.g+.058*cl.b)/max(cl.r,.03));
 light=clamp(light+.12*(floss.g-.48),0.,1.);
 vec3 lo=mix(vec3(.59,.72,.892),vec3(.63,.49,.64),dusk);
 vec3 hi=mix(vec3(1.065,1.024,.995),vec3(1.17,.82,.55),dusk);
 vec3 puff=mix(lo,hi,light);
 puff=mix(puff,vec3(.13,.17,.305)+vec3(.12,.14,.16)*light,night);
 col=mix(col,puff,a*.985);
 col=mix(col,mix(horizon,vec3(.47,.56,.65)*(1.-.7*night),f)*(.78+cirrus.r*.39),cloud*.87);
 col=mix(horizon,col,smoothstep(-.02,.084,v.y));
 gl_FragColor=vec4(finishColor(col),1.);
}`
export const meshV=`
attribute vec3 tint;
attribute float kind;
uniform float time,reflPass;
uniform mat4 sunVP;
varying vec4 shadowPos;
varying vec3 wp,vN,vColor;
varying vec2 tc;
varying float id;
void main(){
 vec3 p=position;
 id=kind;
 vN=normal;tc=uv;vColor=tint;
 #ifdef SOLID
  if(kind>10.5&&kind<11.5)p.x+=uv.y*uv.y*.061*sin(p.x*1.4+p.z+time*2.);
 #endif
 #ifdef CARDS
  vec2 a=uv-.5;
  bool bottom=kind>3.5;
  bool shrub=kind>5.5&&kind<6.5;
  float angle=normal.z;
  a=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*a;
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
  if(bottom){
   up=vec3(0.,1.,0.);
   right=normalize(vec3(right.x,0.,right.z));
  }
  float wind=sin(p.x*.84+p.z*.69+time*1.47)+.51*sin(p.x*1.27-p.z*.34+time*2.21);
  float shift=wind*(bottom?.062*uv.y:.036+.024*uv.y);
  if(kind>3.5&&kind<7.9)shift*=1.44;
  p+=right*a.x*normal.x+up*(a.y+(bottom?.456:0.))*normal.y;
  p.x+=shift;
  vN=vec3(.0,1.,0.);
 #endif
 wp=p;
 shadowPos=sunVP*vec4(p,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const card=`
uniform sampler2D atlas,details;
vec4 detail(vec2 uv,float id){
 float key=floor(id+.1)-16.;
 return texture2D(details,(clamp(uv,.004,.996)+vec2(mod(key,4.),floor(key*.25)))*.25);
}
vec4 tile(vec2 p,float id){
 return texture2D(atlas,(clamp(p,.003,.997)+vec2(mod(id+.001,4.),floor((id+.01)*.25)))*.25);
}
`
export const depthF=card+`
varying vec2 tc;
varying float id;
void main(){
 #ifdef CARDS
  if(tile(tc,id).a<.41)discard;
 #else
  if(id>15.5&&detail(tc,id).a<.43)discard;
 #endif
 gl_FragColor=vec4(1.);
}`
export const meshF=common+card+`
varying vec4 shadowPos;
varying vec3 vColor,vN;
varying vec2 tc;
varying float id;
uniform sampler2DShadow shadowTex;
uniform sampler2D trail,paving,gravel,pebbles,cliff;
uniform sampler2D bark,wood,clay,slate,masonry,plaster;
float gray(vec3 rgb){return dot(rgb,vec3(.296,.59,.114));}
float cloudShade(){
 float c=texture2D(field,wp.xz*.0034+time*vec2(.00053,-.00008)).r;
 return 1.-.46*smoothstep(.49,.72,c)*smoothstep(22.,80.,length(wp.xz));
}
float shadow(float bias){
 vec3 p=shadowPos.xyz*.5+.5;
 float edge=max(abs(p.x-.5),abs(p.y-.5));
 if(edge>.499||p.z>1.)return 1.;
 p.z-=bias;
 vec2 b=vec2(.87,-.87)/vec2(textureSize(shadowTex,0));
 float f=texture(shadowTex,p+vec3(b.xx,0.))+texture(shadowTex,p+vec3(b.xy,0.))+texture(shadowTex,p+vec3(b.yx,0.))+texture(shadowTex,p+vec3(b.yy,0.));
 return mix(f*.25,1.,smoothstep(.44,.499,edge));
}
void main(){
 if(reflPass>.5&&wp.y<-.017)discard;
 float d=distance(cameraPosition,wp);
 vec3 albedo=vColor,n=normalize(vN);
 float self=0.;
 vec3 extra=vec3(0.);
 #ifdef CARDS
  vec4 tex=tile(tc,id);if(tex.a<.43)discard;
  albedo*=min(tex.rgb*1.08/max(tex.a,.46),vec3(1.16));
  float sh=shadow(.0016)*cloudShade();
  float lit=.34+.62*sh;
  if(id<1.5){
   albedo*=vec3(1.05,1.07,1.04);
   lit=.28+.61*sh;
  }
  if(id>7.5){
   albedo*=mix(.61,1.08,tc.y);
   lit=sh;
  }
  vec3 c=albedo*(ambient+direct*lit*.87);
  if(id<1.5){
   c+=vec3(.102,.026,.035)*(1.-night);
   float rim=pow(max(0.,dot(normalize(wp-cameraPosition),sun)),3.);
   c+=direct*rim*vec3(.46,.24,.165)*(.32+sh*.68);
  }
  gl_FragColor=vec4(air(c,d),1.);
 #else
  #ifdef GROUND
   vec2 u=wp.xz*.051;
   vec3 f=texture2D(field,u).rgb,g=texture2D(field,u*3.48).rgb;
   vec3 road=texture2D(trail,wp.xz*.005+.5+(g.rg-.5)*.0031).rgb;
   float grit=(f.b-.5)*.11+(g.g-.5)*.128+(g.b-.5)*.1;
   float pools=smoothstep(.22,.82,f.r+(f.g-.5)*.36);
   vec3 grass=mix(vec3(.248,.463,.245),vec3(.77,.808,.35),pools)+grit;
   float town=1.-smoothstep(12.,21.,length((wp.xz+vec2(29.,8.))*vec2(1.05,.86)));
   vec2 p=wp.xz+vec2(.05,.12)*f.rg;
   vec3 pave=texture2D(paving,p*.57).rgb;
   float gritRoad=gray(texture2D(gravel,wp.xz*vec2(.42,.33)).rgb)-.367;
   vec3 path=mix(vec3(.657,.49,.343),vec3(.93,.786,.587),pools)+grit*.62+gritRoad*1.32;
   path=mix(path,pave*1.113+.089+grit*.32,town);
   float edge=smoothstep(.19,.80,road.r+(f.b-.5)*.41);
   albedo=mix(grass,path,edge);
   float beach=smoothstep(.16,1.34,wp.y+f.g*.65);
   vec3 stone=texture2D(pebbles,wp.xz*.548).rgb;
   float pool=1.-smoothstep(-3.,0.,wp.y);
   vec3 rip=texture2D(field,wp.xz*.076+time*vec2(.007,-.009)).rgb;
   float lace=1.-smoothstep(.0,.061,abs(.5-rip.g*.43-rip.r*.57));
   stone=(stone*.83+vec3(.27,.235,.169)+grit)*(1.+.32*lace*step(wp.y,0.));
   stone=mix(stone,vec3(.025,.415,.373),pool*.95);
   albedo=mix(stone,albedo,beach);
   albedo*=.39+.61*road.b;
   extra+=vec3(.70,.354,.099)*road.g*smoothstep(0.,.7,night+dusk*.18);
  #endif
  #ifdef RANGE
   vec2 u=vec2(wp.x+wp.z*.64,wp.y+wp.z*.42)*.028;
   vec3 g=texture2D(field,u).rgb;
   float stone=gray(texture2D(cliff,u*.88).rgb);
   albedo*=.68+g.x*.28+g.y*.15+stone*.31;
   if(id<.5){
    float snow=smoothstep(.49,.8,n.y+(wp.y-91.)*.007+(g.x-.5)*.47+(stone-.435)*1.8+(g.y-.5)*.28);
    albedo=mix(albedo,vec3(1.09,1.15,1.24),snow);
   }else{
    albedo=mix(albedo,vec3(.33,.46,.49)*(.32+1.42*stone),1.-smoothstep(.34,.76,n.y));
   }
  #endif
  #ifdef SOLID
   vec2 face=abs(n.x)>.71?wp.zy:wp.xy;
   if(abs(n.y)>.73)face=wp.xz;
   vec3 f=texture2D(field,vec2(wp.x+wp.z,wp.y+wp.z*.35)*.144).rgb;
   if(id>1.5&&id<2.5){
    albedo*=.01+2.61*gray(texture2D(bark,tc).rgb);
   }else if(id>2.5&&id<3.5){
    albedo*=.46+2.02*gray(texture2D(wood,face*vec2(.54,.344)).rgb);
   }else if(id>3.5&&id<4.5){
    float wear=gray(texture2D(plaster,face*.225).rgb);
    albedo*=.799+.411*wear+.068*(f.x-.4);
   }else if(id>4.5&&id<5.5){
    vec2 p=tc*vec2(.29,.252);
    float terracotta=gray(texture2D(clay,p).rgb);
    float shingle=gray(texture2D(slate,p).rgb);
    albedo*=albedo.b>albedo.r?.19+shingle*1.54:.24+2.09*terracotta;
   }else if(id>5.5&&id<7.5){
    float w=smoothstep(.0,.47,night+.19*dusk);
    if(id<6.5){
     vec3 eye=normalize(wp-cameraPosition);
     float sky=reflect(eye,n).y;
     albedo*=.65+.3*f.g;
     albedo+=vec3(.29,.4,.47)*smoothstep(-.24,.17,sky+f.r*.23);
     albedo*=.94+.064*sin(tc.x*17.);
     self=w;extra=vec3(1.34,.81,.357)*w*(1.-.264*tc.y);
    }else{self=.77;extra=vec3(1.,.86,.58)*(.74+w*.65);}
   }else if(id>7.5&&id<8.5){
    albedo*=.04+2.05*gray(texture2D(masonry,face*.41).rgb);
   }else if(id>8.5&&id<9.5){
    albedo*=.172+1.95*gray(texture2D(cliff,face*.56).rgb);
   }else if(id>11.5&&id<12.5){
    vec2 ripple=vec2(wp.y+time*.88,wp.x+wp.z+time*.23);
    float crest=texture2D(field,ripple*.18).r;
    float glint=smoothstep(.484,.716,crest);
    albedo*=.68+.31*glint;
    extra=vec3(.41,.59,.68)*glint*(1.-.81*night);
   }else if(id>15.5){
    vec4 t=detail(tc,id);
    if(t.a<.39)discard;
    albedo*=t.rgb;
    if(id<19.5||id>30.5){
     vec3 view=reflect(normalize(wp-cameraPosition),n);
     float glass=smoothstep(.018,.11,t.b-t.r);
     float lamp=smoothstep(.0,.53,night+.32*dusk);
     float variation=.67+.33*sin(floor((wp.x+wp.z)*.17)*13.+floor(wp.y*.16)*5.);
     vec3 sheen=mix(vec3(.025,.037,.061),vec3(.388,.655,.746),smoothstep(-.2,.36,view.y+.21*f.r));
     vec3 candle=vec3(1.38,.81,.286)*(.96+.19*sin(tc.x*19.)+.31*(1.-tc.y))*variation;
     extra+=glass*mix(sheen*.59,candle,lamp);
     self=glass*lamp;
    }else if(id>27.5&&id<30.5)extra=t.rgb*(.12+.39*night);
   }else if(id>12.5){
    vec4 t=tile(tc,id);if(t.a<.37)discard;
    albedo*=t.rgb;extra=t.rgb*.21;
   }
  #endif
  float dt=dot(n,sun);
  if(id>9.5&&id<10.5)dt=max(.81,dt);
  #ifdef RANGE
   float sh=1.;
  #else
   float sh=shadow(.00048+.00044*(1.-max(0.,dt)));
  #endif
  float diffuse=clamp(dt*1.04+.045,0.,1.)*sh*cloudShade();
  vec3 light=ambient*(.838+.162*n.y)+direct*diffuse;
  #ifdef RANGE
   light=mix(ambient*.56+direct*diffuse*.95,light,.21);
   if(id>.5)light+=ambient*.14;
  #endif
  vec3 c=albedo*light*(1.-self)+extra;
  #ifdef RANGE
   // Narrow, wind-driven streaks of valley vapour pinned between ridges.
   vec2 p=vec2(atan(wp.x,-wp.z)*1.27324+time*.00088,wp.y*.020);
   vec3 cloudlet=texture2D(field,p).rgb;
   float ridge=smoothstep(.55,.74,cloudlet.r*.76+cloudlet.g*.24);
   float band=smoothstep(18.,41.,wp.y)*(1.-smoothstep(43.,73.,wp.y));
   c=mix(c,mix(horizon,ambient,.11),ridge*band*(.66+.34*mist));
  #endif
  gl_FragColor=vec4(air(c,d),1.);
 #endif
}`
export const waterV=`
varying vec3 wp;
varying vec4 clip;
varying float depth;
attribute float kind;
void main(){
 depth=kind;wp=position;
 clip=projectionMatrix*viewMatrix*vec4(position,1.);
 gl_Position=clip;
}`
export const waterF=common+`
uniform sampler2D mirror;
varying vec4 clip;
varying float depth;
void main(){
 vec3 dir=normalize(cameraPosition-wp);
 float d=distance(cameraPosition,wp);
 vec2 st=wp.xz*vec2(.015,.043);
 vec3 a=texture2D(field,st+time*vec2(.003,.011)).rgb-.5;
 vec3 b=texture2D(field,st*1.84-time*vec2(.007,.012)).rgb-.5;
 float wave=a.r*.48+b.r*.32+a.g*.26+b.g*.21+a.b*.045;
 float slope=(a.g-b.g)*.38+(a.r-b.r)*.54;
 vec2 screen=clip.xy/clip.w*vec2(.5,-.5)+.5;
 vec2 ri=vec2(slope*.024,wave*.069)*smoothstep(.0,.8,depth);
 vec3 mirrored=texture2D(mirror,clamp(screen+ri,.001,.999)).rgb;
 float facing=clamp(dir.y+.055*slope,0.,1.);
 float fresnel=.215+.656*pow(1.-facing,3.3);
 float foam=(1.-smoothstep(.015,.068,abs(depth-.084-wave*.29)))*(.41+a.r);
 vec3 bed=mix(vec3(.037,.716,.585),vec3(.013,.329,.399),smoothstep(.28,7.,depth+wave));
 bed*=.96+.133*a.r+.168*wave;
 vec3 col=air(bed*(ambient+direct*.58),d);
 col=mix(col,mirrored*vec3(.927,1.,.996),fresnel);
 float sunline=pow(max(dot(normalize(dir.xz),-normalize(sun.xz)),0.),20.);
 float gleam=1.-smoothstep(.013,.054,abs(wave-.122));
 float spark=smoothstep(.153,.28,a.g*.55+b.g*.45+a.b*.29+sunline*.089);
 col+=(vec3(.75,.87,.84)*(foam*.75+gleam*.078)+vec3(1.,.99,.93)*spark*.94)*(1.-.87*night)*(1.-cloud*.78);
 col+=vec3(1.,.72,.42)*sunline*(.095+gleam*.49+wave)*dusk;
 gl_FragColor=vec4(col,mix(.122,.992,smoothstep(-.1,2.36,depth)));
}`
