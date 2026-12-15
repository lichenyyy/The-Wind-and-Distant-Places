import {TAU,cos,sin,rng} from './land.js'
import {texture} from './paint.js'

// Recessed details, coloured glass, pierced metalwork and climbing plants.
// Reuse the atlas for the small joinery on each side of the same building.
export function joinery(){
 const c=document.createElement('canvas')
 c.width=c.height=2048
 const g=c.getContext('2d'),r=rng(253)
 const reset=i=>g.setTransform(1,0,0,1,(i%4)*512,(3-Math.floor(i/4))*512)
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const line=(x,y,X,Y,k,col)=>{g.strokeStyle=col;g.lineWidth=k;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 const leaf=(x,y,w,h,a,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill()}
 const circle=(x,y,s,k,col)=>{g.strokeStyle=col;g.lineWidth=k;g.beginPath();g.arc(x,y,s,0,TAU);g.stroke()}
 const cream='#f5d99e',brown='#6a4230',ink='#282629'
 function arch(x,y,w,h,col){
  g.fillStyle=col
  g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w*.31)
  g.ellipse(x+w*.5,y+w*.31,w*.5,w*.31,0,Math.PI,TAU)
  g.lineTo(x+w,y+h);g.fill()
 }
 for(let j=0;j<4;j++){
  reset(j)
  const frame=j%2?'#524034':'#e4c99e',curve=j===1||j===3,draw=curve?arch:rect
  draw(0,2,512,509,'#624837')
  draw(4,5,504,506,cream)
  draw(21,18,470,487,'#796353')
  draw(32,24,448,475,frame)
  const sheen=g.createLinearGradient(0,0,52,510)
  sheen.addColorStop(0,'#161f29');sheen.addColorStop(.38,'#46617a');sheen.addColorStop(.6,'#355365');sheen.addColorStop(1,'#1c303a')
  draw(47,39,418,450,sheen)
  if(j!==3){
   for(let k=0;k<2;k++){
    g.save();if(k){g.translate(512,0);g.scale(-1,1)}
    g.beginPath();g.moveTo(48,165);g.lineTo(151,165);g.quadraticCurveTo(140,292,89,331);g.lineTo(121,480);g.lineTo(48,480)
    g.fillStyle='#e5bb8f62';g.fill()
    for(let q=0;q<4;q++)line(53+q*22,166,58+q*10,332,6,'#fff7c629')
    g.restore()
   }
  }
  if(curve)for(let k=1;k<6;k++){
   let a=k*Math.PI/6
   line(256,174,256+203*cos(a),174-130*sin(a),10,frame)
  }
  for(let y of j===2?[168,296,418]:[169,334]){
   rect(40,y,436,15,'#181613');rect(41,y-2,433,11,frame)
  }
  for(let x of j===2?[179,328]:[255]){
   rect(x-8,curve?165:37,22,455-(curve?130:0),'#1b2122');rect(x-8,curve?165:37,15,448-(curve?130:0),frame)
  }
  rect(30,485,452,18,frame)
  if(curve)rect(220,4,72,32,'#ecd2a3')
 }
 reset(4)
 rect(0,0,512,512,'#b7b6aa')
 rect(33,15,446,482,'#4f5151')
 for(let i=0;i<18;i++){
  rect(49,24+26*i,414,21,'#aaa9a0');rect(50,24+26*i,411,6,'#dfddcd')
 }
 for(let y of [66,411]){
  rect(0,y,512,36,'#d3d1c7');rect(0,y+5,278,17,'#212529')
  for(let x of [65,212])leaf(x,y+13,10,6,0,'#b88144')
 }
 // Railway-style scroll work, narrow timber balustrades.
 for(let j=5;j<=6;j++){
  reset(j)
  for(let y of [20,104,456])rect(0,y,512,22,j===5?ink:brown)
  for(let i=0;i<5;i++){
   const x=9+i*122
   if(j===5){
    rect(x-5,9,10,488,ink)
    for(let y of [180,389,283])circle(x+60,y,48,10,ink)
    for(let y of [71,282,457])leaf(x,y,12,16,0,'#9c7948')
   }else{
    rect(x-18,14,48,483,brown);rect(x-35,128,81,70,brown);rect(x-35,393,81,58,brown)
    for(let y of [187,399])leaf(x+5,y,40,59,0,brown)
    rect(x-7,169,8,251,'#ae7348')
   }
  }
 }
 reset(7)
 arch(6,0,500,512,'#dbc399');arch(25,14,462,498,'#5b463a');arch(50,32,412,480,'#2e2829')
 for(let i=0;i<13;i++){
  let y=98+i*30,x=58+Math.max(0,175-y)*.63
  rect(x,y,512-2*x,14,'#795644');rect(x,y,512-2*x,5,'#ab8562')
 }
 for(let tile of [8,9,10]){
  reset(tile)
  const colors=tile===10?['#fff8dc','#ffdd7e','#ff8869']:['#c8293b','#f24b56','#ff9588','#ffded9']
  for(let i=0;i<(tile===9?38:55);i++){
   let x=46+r()*420,h=tile===9?104+r()**1.7*348:124+r()*244
   let y=tile===9?-7:448
   for(let j=0;j<23;j++){
    const u=sin(j*.32+i)*3+r()*9-4.5
    line(x,y,x+u,y+(tile===9?1:-1)*h/22,3.6,'#40502d')
    x+=u;y+=(tile===9?1:-1)*h/22
    const light=r()+(450-y)*.001
    leaf(x+(j%2?14:-14),y,11+r()*18,7+r()*9,j%2?.62:-.62,light>.95?'#91a849':light>.68?'#557c32':light>.37?'#32512a':'#193923')
   }
   if(tile!==9||r()<.16)for(let j=0;j<10;j++){
    const X=x+r()*51-24,Y=y+r()*60-30,w=7+r()*12
    leaf(X,Y,w,w*1.32,r()*3,colors[Math.floor(r()*colors.length)])
    leaf(X,Y-5,w*.45,w*.32,1,'#ffca67')
   }
  }
 }
 reset(11)
 rect(0,0,512,512,'#844735')
 for(let i=0;i<20;i++){
  const y=i*26
  rect(0,y,512,6,'#4e3229');rect(0,y+6,512,3,'#b77b50')
  for(let j=0;j<20;j++)rect(512*r(),y+9+r()*14,9+r()*131,1.7,'#57291850')
 }
 for(let t=12;t<=14;t++){
  reset(t)
  rect(0,0,512,512,['#3f261d','#20493f','#76402d'][t-12])
  g.strokeStyle='#c39c5d';g.lineWidth=8;g.strokeRect(9,17,494,478)
  g.strokeStyle='#f7d9a0';g.lineWidth=2;g.strokeRect(17,39,478,434)
  g.textAlign='center';g.textBaseline='middle'
  g.save();g.scale(1,3.5);g.fillStyle='#ffdfa5';g.font='bold 54px Georgia,serif'
  g.fillText(['CAFÉ DU LAC','AUBERGE','BOULANGERIE'][t-12],256,75,445);g.restore()
  for(let x of [34,478])for(let y of [69,443])leaf(x,y,5,15,0,cream)
 }
 reset(15)
 leaf(256,256,250,250,0,cream);leaf(256,256,224,224,0,ink)
 for(let j=0;j<12;j++){
  let a=j*TAU/12,x=256+sin(a)*146,y=256+cos(a)*146
  leaf(x,y,49,69,-a,j%2?'#508394':'#b06b53')
  circle(x,y,51,12,brown)
 }
 circle(256,256,221,17,brown);circle(256,256,76,16,cream)
 return texture(g,false)
}
