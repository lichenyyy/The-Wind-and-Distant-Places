// Bake a spring spilling past a broken rock lip. Time parameterised drop
// gives a horizontal launch and a curved, accelerating descent.
import {rng, TAU} from '../../src/land.js'
export function cascade() {
 const random=rng(7159),{sin,cos}=Math
 const pos=[],rgb=[],uv=[],tris=[]
 function vertex(x,y,h,c,u,v){
  pos.push(x,-y,h)
  rgb.push(...c)
  uv.push(u,v)
 }
 function ribbon(n,at){
  let k=pos.length/3
  for(let i=0;i<=n;i++){
   for(let side of [-1,1])at(i/n,side)
   if(i<n)tris.push(k,k+1,k+2,k+2,k+1,k+3)
   k+=2
  }
 }
 // Gaps between the shoulder streams let the rocks read through.
 for(let j=0;j<32;j++){
  let main=j<12, y0=main?-17.15+.192*j:-17.39+2.83*random()
  let x0=77.19+.086*cos(6*y0), h0=4.725+.055*sin(7*y0)
  let spread=main?.114:.014+.038*random()
  let speed=1.35+.26*sin(5*y0)+(main?0:.67*random())
  let color=main?[.51,.83,.89]:[.91,.98,1]
  ribbon(18,(t,side)=>{
   let u=side*spread*(1+.31*sin(8*t+j)+.47*t*t)
   vertex(x0-speed*t+.023*sin(15*t+j+side),y0+u+.086*t*sin(6*y0)+.036*sin(15*t+j),
     h0-5.03*t*t,color,(side+1)*.5,t)
  })
 }
 // Small arcs of spray and curved broken foam lines, close to the surface.
 for(let j=0;j<122;j++){
  const x=75.51+random()*.37, y=-17.4+random()*2.8, a=random()*TAU
  const r=.21+random()*.61, height=.041+random()**2*.27
  ribbon(7,(t,side)=>{
   let d=.3+t*.7,w=side*(.008+.025*(1-t))
   vertex(x+d*cos(a)*r+w*sin(a),y+d*sin(a)*r-w*cos(a),
    4*t*(1-t)*height-.026,[.88,.97,1],(side+1)*.5,t)
  })
 }
 for(let j=0;j<62;j++){
  const a=random()*TAU,r=.61+random()*1.36,offset=random()*.05
  ribbon(8,(t,side)=>{
   const p=a+t*.76,d=r+side*.037*sin(t*Math.PI)+.036*sin(15*p)
   vertex(75.68+d*cos(p),-16+d*sin(p)*1.2,.02+offset,[.81,.95,1],(side+1)*.5,t)
  })
 }
 return {material:'Fall',pos,rgb,uv,tris,nanite:false}
}
