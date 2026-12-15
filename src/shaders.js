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
 float tau=(.00249+.004*rain+.009*mist)*dist*(.29+.71*exp(-h*.017));
 float low=.34*(mist+.33*dusk+.18)*(1.-exp(-.015*dist))*exp(-h*.067);
 vec3 fog=mix(fogColor,horizon,clamp(.47-h*.004,0.,1.));
 vec3 c=mix(col,fog,1.-exp(-tau-low));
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
 float f=1.-exp(-3.7*h);
 vec3 col=mix(horizon,zenith,f);
 float cosine=max(dot(v,orb),0.);
 vec3 glow=mix(vec3(1.,.96,.8),vec3(1.,.53,.24),dusk);
 col+=glow*(pow(cosine,12.)*.12+pow(cosine,90.)*.29+pow(cosine,550.)*.39)*(1.-.8*night);
 float theta=atan(v.x,-v.z)/6.2831853+.5;
 vec2 p=vec2(theta+.04+time*.00048,asin(h)/1.26);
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
 vec3 cl=texture2D(clouds,p).rgb;
 vec3 back=texture2D(clouds,p*vec2(1.,.82)+vec2(.49-time*.00081,.03)).rgb;
 cl=mix(cl,back,(1.-cl.r)*.36);
 float a=cl.r*(1.-smoothstep(.85,1.,p.y));
 float light=smoothstep(.01,.94,(cl.g+.18*cl.b)/max(cl.r,.03));
 vec3 lo=mix(vec3(.71,.81,.93),vec3(.63,.49,.64),dusk);
 vec3 hi=mix(vec3(1.12,1.09,1.055),vec3(1.17,.82,.55),dusk);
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
 #ifdef CARDS
  vec2 a=uv-.5;
  bool bottom=kind>3.5;
  bool shrub=kind>5.5&&kind<6.5;
  float angle=normal.z;
  a=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*a;
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
  if(bottom)up=vec3(0.,1.,0.);
  float wind=sin(p.x*.84+p.z*.69+time*1.47)+.51*sin(p.x*1.27-p.z*.34+time*2.21);
  float shift=wind*(bottom?.044*uv.y:.029);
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
uniform sampler2D atlas;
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
 #endif
 gl_FragColor=vec4(1.);
}`
export const meshF=common+card+`
varying vec4 shadowPos;
varying vec3 vColor,vN;
varying vec2 tc;
varying float id;
uniform sampler2DShadow shadowTex;
uniform sampler2D trail,stones;
float shadow(float bias){
 vec3 p=shadowPos.xyz*.5+.5;
 float edge=max(abs(p.x-.5),abs(p.y-.5));
 if(edge>.499||p.z>1.)return 1.;
 p.z-=bias;
 vec2 b=vec2(.52,-.52)/3072.;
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
  float sh=shadow(.0016);
  float lit=.39+.61*sh;
  if(id<1.5){
   albedo*=vec3(1.07,1.03,1.03);
   lit=.21+.59*sh;
  }
  if(id>7.5){
   albedo*=mix(.82,1.11,tc.y);
   lit=sh;
  }
  vec3 c=albedo*(ambient+direct*lit*.87);
  if(id<1.5)c+=vec3(.057,.009,.03)*(1.-night);
  gl_FragColor=vec4(air(c,d),1.);
 #else
  #ifdef GROUND
   vec2 u=wp.xz*.051;
   vec3 f=texture2D(field,u).rgb,g=texture2D(field,u*3.48).rgb;
   vec3 road=texture2D(trail,wp.xz*.005+.5+(g.rg-.5)*.0031).rgb;
   float grit=(f.b-.5)*.21+(g.g-.5)*.18+(g.b-.5)*.15;
   float pools=smoothstep(.25,.78,f.r+(f.g-.5)*.43);
   vec3 grass=mix(vec3(.254,.536,.207),vec3(.757,.805,.33),pools)+grit;
   float town=1.-smoothstep(12.,21.,length((wp.xz+vec2(29.,8.))*vec2(1.05,.86)));
   vec3 pave=texture2D(stones,wp.xz*.216).rgb;
   vec3 path=mix(vec3(.765,.602,.415),vec3(1.,.889,.684),pools)+grit*.96;
   path=mix(path,pave*1.135+grit*.59,town);
   float edge=smoothstep(.25,.69,road.r+(f.b-.5)*.33);
   albedo=mix(grass,path,edge);
   albedo=mix(vec3(.77,.699,.51)+grit,albedo,smoothstep(.21,.95,wp.y+f.g*.36));
   albedo=mix(vec3(.198,.57,.56)+grit,albedo,smoothstep(-1.4,.1,wp.y));
   albedo*=.44+.56*road.b;
   extra+=vec3(.48,.233,.062)*road.g*smoothstep(0.,.7,night+dusk*.18);
  #endif
  #ifdef RANGE
   vec2 u=vec2(wp.x+wp.z*.64,wp.y+wp.z*.42)*.025;
   vec3 g=texture2D(field,u).rgb;
   albedo*=.83+g.x*.21+g.y*.13;
   float snow=smoothstep(.46,.72,n.y+(wp.y-85.)*.006+(g.x-.5)*.58+(g.y-.5)*.36)*smoothstep(173.,255.,length(wp.xz));
   albedo=mix(albedo,vec3(1.02,1.062,1.095),snow);
  #endif
  #ifdef SOLID
   vec3 f=texture2D(field,vec2(wp.x+wp.z,wp.y+wp.z*.35)*.144).rgb;
   if(id>2.5&&id<3.5){
    vec2 p=vec2(wp.x+wp.z,wp.y)*vec2(1.1,.082);
    albedo*=.81+.21*texture2D(field,p).g+f.x*.17;
   }else if(id>3.5&&id<4.5){
    albedo*=.925+.106*f.x+.052*f.y;
   }else if(id>4.5&&id<5.5){
    vec2 p=tc*vec2(3.85,3.16);
    p.x+=mod(floor(p.y),2.)*.5;vec2 tileUV=fract(p);
    float f1=1.-smoothstep(.395,.50,abs(tileUV.x-.5));
    float f2=smoothstep(.014,.142,tileUV.y);
    float var1=texture2D(field,floor(p)*.038).g;
    float pat=.64+.14*f1+.12*f2+.23*var1+.054*sin(tileUV.x*6.28);
    albedo*=mix(pat,1.,smoothstep(17.,45.,d));
   }else if(id>5.5&&id<7.5){
    float w=smoothstep(.0,.47,night+.19*dusk);
    if(id<6.5){
     albedo*=1.12-.41*tc.y+.48*f.r;
     self=w;extra=vec3(1.34,.81,.357)*w*(1.-.264*tc.y);
    }else{self=.77;extra=vec3(1.,.86,.58)*(.74+w*.65);}
   }else if(id>7.5&&id<8.5){
    albedo*=.72+f.x*.38+f.g*.17;
   }else if(id>12.5){
    vec4 t=tile(tc,id);if(t.a<.37)discard;
    albedo*=t.rgb;extra=t.rgb*.21;
   }
  #endif
  float dt=dot(n,sun);
  if(id>9.5&&id<10.5)dt=max(.67,dt);
  #ifdef RANGE
   float sh=1.;
  #else
   float sh=shadow(.00048+.00044*(1.-max(0.,dt)));
  #endif
  float diffuse=clamp(dt*1.16,0.,1.)*sh;
  vec3 light=ambient*(.88+.12*n.y)+direct*diffuse;
  #ifdef RANGE
   light=mix(ambient*.62+direct*diffuse*1.06,light,.13);
  #endif
  vec3 c=albedo*light*(1.-self)+extra;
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
 vec2 st=wp.xz*vec2(.019,.058);
 vec3 a=texture2D(field,st+time*vec2(.006,.015)).rgb;
 vec3 b=texture2D(field,st*1.71-time*vec2(.01,.018)).rgb;
 float wave=(a.r+b.r-.99)*.57+(a.g+b.g-.97)*.36+(a.b-.5)*.11;
 vec2 screen=clip.xy/clip.w*vec2(.5,-.5)+.5;
 vec2 ri=vec2((a.g-b.g)*.018,wave*.067)*smoothstep(.01,1.2,depth);
 vec3 mirrored=texture2D(mirror,clamp(screen+ri,.001,.999)).rgb;
 float facing=clamp(dir.y,.0,1.);
 float fresnel=.21+.68*pow(1.-facing,3.);
 float foam=1.-smoothstep(.02,.14,abs(depth-.17-wave*.38));
 float crest=smoothstep(.18,.375,wave+(a.b-.5)*.14);
 vec3 bed=mix(vec3(.28,.876,.782),vec3(.018,.452,.588),smoothstep(.0,6.8,depth));
 bed*=.93+.19*a.r+.19*wave;
 vec3 col=air(bed*(ambient+direct*.73),d);
 col=mix(col,mirrored*vec3(.92,1.,1.025),fresnel);
 col+=vec3(.60,.81,.82)*(foam*.47+crest*.68)*(1.-night);
 float sparkle=smoothstep(.72,.905,a.g*.52+b.g*.48+.13*a.b);
 col+=vec3(1.,.99,.84)*sparkle*(1.-night)*1.31;
 float sunline=pow(max(dot(normalize(dir.xz),-normalize(sun.xz)),0.),53.);
 col+=vec3(1.,.78,.47)*sunline*max(.02,crest+wave)*dusk;
 gl_FragColor=vec4(col,mix(.26,.992,smoothstep(0.,1.8,depth)));
}`

