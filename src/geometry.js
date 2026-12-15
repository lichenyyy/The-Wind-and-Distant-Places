import * as T from 'three'
import {PI,TAU,sin,cos,hypot,max,min,clamp} from './land.js'
export const rgb=(c,k=1)=>Array.isArray(c)?[c[0]*k,c[1]*k,c[2]*k]:[((c>>16)&255)/255*k,((c>>8)&255)/255*k,(c&255)/255*k]
export const blend=(a,b,t)=>{a=rgb(a);b=rgb(b);return a.map((n,i)=>n+(b[i]-n)*t)}
export const plus=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],mul=(p,t)=>[p[0]*t,p[1]*t,p[2]*t]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
export const unit=p=>mul(p,1/(hypot(...p)||1))
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const faceNormal=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)))
export class Batch{
 constructor(){
  this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];this.type=[];this.tr=(x,y,z)=>[x,y,z]
 }
 frame(x,y,z,angle=0){
  const c=cos(angle),s=sin(angle)
  this.tr=(u,v,w)=>[x+u*c+w*s,y+v,z+w*c-u*s]
  return this
 }
 v(p,n,c,u=0,v=0,k=0){
  this.p.push(...p);this.n.push(...n);this.c.push(...(Array.isArray(c)?c:rgb(c)));this.uv.push(u,v);this.type.push(k);return this.type.length-1
 }
 quad(a,b,c,d,col,k=0,w=1,h=1){
  const n=faceNormal(a,b,c),i=this.v(a,n,col,0,0,k)
  this.v(b,n,col,w,0,k);this.v(c,n,col,w,h,k);this.v(d,n,col,0,h,k)
  this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 tri(a,b,c,col,k=0){
  const n=faceNormal(a,b,c),i=this.v(a,n,col,0,0,k)
  this.v(b,n,col,1,0,k);this.v(c,n,col,.5,1,k)
  this.i.push(i,i+1,i+2)
 }
 box(x,y,z,w,h,d,col,k=0){
  let a=w*.5,b=h*.5,c=d*.5,P=this.tr
  let A=P(x-a,y-b,z+c),B=P(x+a,y-b,z+c),C=P(x+a,y+b,z+c),D=P(x-a,y+b,z+c)
  let E=P(x-a,y-b,z-c),F=P(x+a,y-b,z-c),G=P(x+a,y+b,z-c),H=P(x-a,y+b,z-c)
  this.quad(A,B,C,D,col,k,w,h);this.quad(F,E,H,G,col,k,w,h)
  this.quad(B,F,G,C,col,k,d,h);this.quad(E,A,D,H,col,k,d,h)
  this.quad(D,C,G,H,col,k,w,d);this.quad(E,F,B,A,col,k,w,d)
 }
 // Tapered beam or branch, optionally in a local building frame.
 tube(a,b,r,s,col,N=7,k=0,caps=false){
  const A=this.tr(...a),B=this.tr(...b),ax=unit(sub(B,A)),e=unit(cross(ax,Math.abs(ax[1])>.98?[1,0,0]:[0,1,0])),f=cross(ax,e)
  let first=this.type.length
  for(let j=0;j<=N;j++){
   const ang=TAU*j/N,n=plus(mul(e,cos(ang)),mul(f,sin(ang))),p=plus(A,mul(n,r)),q=plus(B,mul(n,s)),norm=unit(plus(n,mul(ax,(r-s)/hypot(...sub(A,B)))))
   const i=this.v(p,norm,col,j/N,0,k);this.v(q,norm,col,j/N,1,k)
   if(j<N)this.i.push(i,i+2,i+1,i+1,i+2,i+3)
   if(caps&&j>1)this.i.push(first,i,i-2,first+1,i-1,i+1)
  }
 }
 // Store billboard centre once per corner. Normal encodes width, height and rotation.
 card(x,y,z,w,h,color,tile,angle=0){
  let p=[x,y,z],n=[w,h,angle],i=this.v(p,n,color,0,0,tile)
  this.v(p,n,color,1,0,tile);this.v(p,n,color,1,1,tile);this.v(p,n,color,0,1,tile)
  this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 mesh(scene,mat,normals=false){
  if(!this.p.length)return
  const g=new T.BufferGeometry(),put=(key,a,n)=>g.setAttribute(key,new T.Float32BufferAttribute(a,n))
  put('position',this.p,3);put('normal',this.n,3);put('tint',this.c,3);put('uv',this.uv,2);put('kind',this.type,1)
  g.setIndex(this.i);if(normals)g.computeVertexNormals()
  g.computeBoundingSphere();g.boundingSphere.radius+=5
  const m=new T.Mesh(g,mat);scene.add(m)
  this.p=this.n=this.c=this.uv=this.type=this.i=null
  return m
 }
}
export function chunks(scene,mat,size,dist){
 const all=new Map()
 return {
  get(x,z){
   const id=Math.floor(x/size)+Math.floor(z/size)*4096
   if(!all.has(id))all.set(id,new Batch())
   return all.get(id)
  },
  finish(){
   for(const b of all.values()){
    let m=b.mesh(scene,mat);if(m&&dist)m.userData.dist=dist
   }
   all.clear()
  }
 }
}

