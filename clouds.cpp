// Precompute the optical density and sunlight of a ring of drifting cumulus.
#include <cmath>
#include <cstdio>
#include <random>
#include <algorithm>
using namespace std;
const int W=4096,H=800;
float field[128][128][128];
inline float smooth(float x){x=clamp(x,0.f,1.f);return x*x*(3-2*x);}
inline float mix(float a,float b,float t){return a+(b-a)*t;}
inline float noise(float x,float y,float z){
 int a=floorf(x),b=floorf(y),c=floorf(z);
 float u=smooth(x-a),v=smooth(y-b),w=smooth(z-c);
 auto bil=[&](int k){
 auto line=[&](int j){auto p=field[k&127][j&127];return mix(p[a&127],p[(a+1)&127],u);};
 return mix(line(b),line(b+1),v);};
 return mix(bil(c),bil(c+1),w);
}
float density(float x,float y,float z,bool coarse){
 float h=y-2.1f+noise(x*.24f,19,z*.24f)*.48f;
 if(h<-.45f||h>5.f)return 0;
 float w=noise(x*.36f,7.32,z*.30f)*.86f+noise(x*.21f,2,z*.21f)*.45f;
 float m=w+noise(x*.51f,y*.48f,z*.51f)*.54f-.33f-.144f*h-max(0.f,.47f-h)*1.45f;
 if(m<-.59f)return 0;
 float a=.385f;
 for(int i=0;i<(coarse?2:6);++i){
  m+=noise(x,y,z)*a;a*=.576f;
  float tmp=x;x=1.67f*x+1.2f*z+1.2f;y=y*2.06f;z=z*1.67f-1.2f*tmp+14;
 }
 return smooth(m*4.7f);
}
unsigned char img[H][W][3];
int main(){
 mt19937 g(16);for(auto &a:field)for(auto &b:a)for(float &c:b)c=uniform_real_distribution<float>(-1,1)(g);
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++){
  float e=(H-1-j)*1.26f/H;
  for(int i=0;i<W;i++){
    float az=(i-W*.5)*2*3.14159265/W;
    float vx=cos(e)*sin(az),vy=sin(e),vz=-cos(e)*cos(az);
    float acc=0,light=0,shade=0;
    float t=max(3.f,1.44f/max(.001f,vy)),step=.043f;
    for(; t<36 && t*vy<7.8f && acc<.996f;t+=step){
      float x=t*vx,y=t*vy,z=t*vz;
      float d=density(x,y,z,0); if(d==0)continue;
      float sh=0;
      for(float k=.09f;k<2.2f;k*=1.82f)sh+=density(x-.72f*k,y+.76f*k,z+.26f*k,1)*k;
      float op=(1-acc)*(1-exp(-step*d*7.8f));
      light+=op*(.92*exp(-1.6*sh)+.08*smooth((y-2)/2));
      shade+=op*smooth((y-1.8)/2);
      acc+=op;
    }
    auto p=img[j][i];
    p[0]=acc*255;p[1]=light*255;p[2]=shade*255;
  }
 }
 printf("P6\n%d %d\n255\n",W,H);fwrite(img,1,sizeof(img),stdout);
}
