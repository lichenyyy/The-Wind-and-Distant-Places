"use strict";
// The beach stays on the walking map. Only the decision and the close-up
// are durable. The tide and tracks belong to this visit, never to a save.
const Sandbar = (() => {
  let time=0, start=null, turned=false;
  const active=s=>s.area==="shoal" && s.together &&
    s.thread.active==="H5-water" && s.thread.beat>0;
  const walking=s=>active(s) && s.thread.beat===1;
  const leading=s=>s.area==="shoal" && s.together &&
    s.thread.sections?.includes("H5-water") && !s.thread.done.includes("H5");
  function step(s,m,dt) {
    if(!walking(s)) {
      start=null; time=0; turned=false;
    } else {
      start??=s.x;
      time+=dt;
      if(time>.48 && Math.abs(s.x-start)>30 && m.face*(s.wait.x-s.x)>0) turned=true;
    }
  }
  function paint(g,s,cam,t) {
    if(s.area!=="shoal" || s.print)return;
    const wet=walking(s)&&!s.thread.choices.wet;
    g.save();
    g.translate(-cam,0);
    if(wet) {
      const sea=g.createLinearGradient(0,579,0,700);
      sea.addColorStop(0,"#90eee314");sea.addColorStop(1,"#276f9373");
      g.fillStyle=sea;g.strokeStyle="#e6fcff85";g.lineWidth=1.4;
      for(let i=0;i<2;i++) {
        g.beginPath();
        for(let x=0;x<2200;x+=10)
          g.lineTo(x,588+7*i+7*Math.sin(x/66+t*1.3)+1.6*Math.sin(x/15-t));
        g.stroke();
        if(!i){g.lineTo(2200,720);g.lineTo(0,720);g.fill();}
      }
    }
    g.restore();
  }
  function shoes(g,t,m) {
    g.save();
    g.rotate(.12*Math.sin(3*t)+.24*m.amount*Math.sin(m.phase*6.28));
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*6, y=17+3*(i%2)+4*(i>1);
      g.strokeStyle="#efd29d";g.lineWidth=1.3;
      g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
      g.save();g.translate(x,y);g.rotate(-.45+.29*i);
      g.fillStyle=i<2?"#ad6542":"#314850";g.strokeStyle="#382e31";
      g.beginPath();g.roundRect(-4,-4,8,15,3);g.fill();g.stroke();
      g.fillStyle="#ffda98";g.fillRect(-3.5,7.6,7,1.6);g.restore();
    }
    g.restore();
  }
  function foot(g,near) {
    g.fillStyle=near?"#ffca96":"#d49271";
    g.strokeStyle="#925547";g.lineWidth=.7;
    g.beginPath();g.moveTo(-3,-5);g.lineTo(3,-5);g.quadraticCurveTo(5,0,12,0);
    g.quadraticCurveTo(17,4,9,4);g.lineTo(-2,4);g.quadraticCurveTo(-6,3,-3,-5);
    g.fill();g.stroke();
  }
  function sound(beat,choices,before,after){
    if(beat.art!=="shoes")return;
    if(!beat.land){
      if(before<.56 && after>=.56)SpringSound.footstep("shoal",320,0,false);
    } else if(!choices.chase) {
      for(const [side,at] of [.18,.46].entries()){
        if(before<at && after>=at)SpringSound.footstep("shoal",260,side,false);
      }
    }
  }
  // Same six beats as the original journey. All poses are sampled from the
  // current beat, so loading at the wave or changing a choice cannot replay a drop.
  function closeup({g,b,v,f,t,still,oval,line,layer,hand}) {
    const tie=!!b.trail, land=!!b.land, wait=land && v.chase===1;
    const progress=(start,duration)=>still?1:Journey.ease((f.age-start)/duration);
    const surge=wait?progress(0,.9):0;
    const retreat=wait?progress(.84,.62):0;
    const chase=land && !wait;
    const first=chase?progress(.02,.27):0, second=chase?progress(.29,.29):0;
    const bob=8*(Math.sin(first*Math.PI)+Math.sin(second*Math.PI));
    const edge=x=>666-.36*x+12*Math.sin(x/107+t*1.7)+4*Math.cos(x/37-t)
      +(-66*surge+245*retreat)*Math.exp(-(((x-765)/342)**2));

    // The last wave reaches diagonally across the sand. Only the lower trail
    // disappears under the wash when they take the shortcut.
    const sand=g.createLinearGradient(0,135,0,590);
    sand.addColorStop(0,"#73566500");
    sand.addColorStop(.32,"#b9977ad9");
    sand.addColorStop(.71,"#dab17e");
    sand.addColorStop(1,"#956751");
    g.fillStyle=sand;
    g.fillRect(0,135,1280,585);
    for(let i=0;i<370;i++) {
      const x=(i*523)%1280,y=280+(i*i*13+i*29)%305;
      g.fillStyle=i%3?"#62364230":"#fff4bf77";
      g.fillRect(x,y,1+i%4,1.4);
    }
    const choosing=!tie && b.art==="sand";
    for(let i=0;i<14;i++)for(let j=0;j<2;j++){
      const x=30+86*i+22*j-46*(first+second);
      const y=546-.24*x+16*(i%2)+26*Math.sin(i*.57)
        +(j?1:-1)*(44-66*Math.exp(-((i-7)**2)/2.6))-(choosing&&v.wet?92:0);
      layer(x,y,j?.85:1,-.27,()=>{
        if(i%2)g.scale(1,-1);
        oval(-10,0,10,6,"#73473984");
        oval(6,1,13,8,"#73473995");
        for(let k=0;k<5;k++)oval(21-Math.abs(k-2),-7+3.5*k,3-.32*k,2,"#754639aa");
      });
    }
    const water=g.createLinearGradient(650,600,870,248);
    water.addColorStop(0,"#5ddbc644");
    water.addColorStop(.3,"#349ea4c9");
    water.addColorStop(1,"#154471ee");
    for(const offset of [-14,0,24]){
      g.beginPath();
      for(let x=0;x<=1280;x+=8)g.lineTo(x,edge(x)+offset+2*Math.sin(x*.12+t));
      if(!offset){
        g.lineTo(1280,720);g.lineTo(0,720);g.closePath();
        g.fillStyle=water;g.fill();
      } else {
        g.strokeStyle="#e8fff1a1";g.lineWidth=1.6;g.stroke();
      }
    }
    for(let i=0;i<126;i++){
      const x=i*163%1280,y=edge(x)+(i%4?5*Math.sin(i*33):i%96);
      oval(x,y,2+i%11,1+i%3,"#fffbd589",-.34);
    }
    for(let i=0;i<20;i++) {
      const x=i*353%1270,y=68+i*97%217+9*Math.sin(t+i);
      oval(x,y,9,9,"#ffe97a1f");oval(x,y,2,2,"#fff2aa");
    }
    if(choosing)return;

    // The origin of each boot is its top eyelet, also the pivot of the lace.
    function boot(x,y,angle,blue,flip=false) {
      layer(x,y,blue?1.12:1,angle,()=>{
        if(flip)g.scale(-1,1);
        const leather=g.createLinearGradient(0,-27,8,50);
        leather.addColorStop(0,blue?"#73989c":"#ffbf70");
        leather.addColorStop(.46,blue?"#395975":"#bb5934");
        leather.addColorStop(1,blue?"#1c3049":"#652b24");
        const ink=blue?"#17293a":"#51282b";
        function shape(path,fill,stroke=ink,width=2) {
          const p=new Path2D(path);
          if(fill){g.fillStyle=fill;g.fill(p);}
          g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);
        }
        shape("M-43 32 Q12 40 101 29 L101 41 Q71 57 -3 46 L-6 50 L-42 47Z","#562f2a");
        shape("M-42 -20 Q-14 -35 11 -21 Q14 7 61 8 Q103 7 100 33 Q67 49 -44 36 Q-47 24 -42 -20Z",leather);
        shape("M-42 -20 Q-21 -32 11 -21 Q-14 -7 -42 -20Z","#382327","#ffce87",3);
        shape("M-40 -9 Q-19 -2 4 -9 Q8 22 51 22 Q69 22 75 36",null,"#ffc88694",2);
        shape("M-42 33 Q58 45 100 30",null,"#f7d296",5);
        shape("M-38 33 Q64 43 99 30",null,"#9a654a",1);
        shape("M60 12 Q76 10 88 18",null,"#ffefc681",3);
        for(let i=0;i<4;i++){
          const a=3*i*i,y=6*i;
          oval(a,y,4,4,ink);oval(a,y,2.8,2.8,"#edae59");
          if(i)line("#ffe5ae",3,a,y,a+9,y-14);
        }
        g.setLineDash([3,4]);
        shape("M-34 -5 L-29 21 Q-7 18 -1 32 M58 11 Q69 18 67 32",null,"#ffe3aaad",1.7);
        g.setLineDash([]);
      });
    }
    function lace(ax,ay,bx,by,sag=0) {
      g.beginPath();g.moveTo(ax,ay);
      g.quadraticCurveTo((ax+bx)/2+sag,(ay+by)/2+Math.abs(sag),bx,by);
      g.lineWidth=6;g.strokeStyle="#582e28";g.stroke();
      g.lineWidth=3.7;g.strokeStyle="#ffe8ab";g.stroke();
    }
    const cross=tie?progress(0,.55):1;
    const tighten=tie?progress(.5,.6):1;
    const lift=tie?progress(.98,.46):1;
    const knotX=470+32*cross, knotY=240-39*lift-bob;
    const leftX=knotX-73*(1-cross)-35*tighten;
    const leftY=knotY-29*(1-cross)-26*tighten;
    const rightX=knotX+153-155*cross+86*tighten;
    const rightY=knotY+18*(1-cross)-22*tighten;
    const swing=still?0:Math.sin(t*2.8)*7;
    const heldY=knotY+115+10*(1-tighten);
    const loose=tie?0:land?1:progress(.07,.52);
    const dip=land||tie?0:Math.sin(Math.PI*progress(.55,.42));
    const catchUp=chase?progress(.56,.7):0;
    const drift=chase?progress(0,.61):0;
    const sx=777+95*loose+106*drift-76*catchUp-123*surge;
    const sy=278+110*loose+19*dip-142*catchUp+54*surge+(still?0:4*Math.sin(t*4)*(1-retreat));
    if(loose>.9){
      oval(sx+36,sy+51+142*catchUp,94,12,"#081b3966");
      for(let i=0;i<3;i++){
        const r=progress(.45+i*.09,.58);
        if(i>0 && r===1)continue;
        g.beginPath();g.ellipse(sx+33,sy+47+142*catchUp,82+r*53,10+13*r,-.05,0,Math.PI*2);
        g.strokeStyle="rgba(232,255,255,"+(.54*(1-retreat)*(1-.75*catchUp))+")";
        g.lineWidth=2;g.stroke();
      }
    }
    // He has looped his pair over the same wrist. One free end slips.
    const slip=land?1:tie?0:progress(.18,.65);
    lace(leftX-94,leftY-18,681+swing,265-bob,17);
    boot(681+swing,265-bob,1.04,true);
    const endX=leftX-88+(sx-104-leftX+88)*loose;
    lace(endX,leftY-18+(sy+45-leftY+18)*slip,sx,sy,-32-20*slip);
    boot(sx,sy,1.13*(1-loose)+.12*Math.sin(t*3)*(1-retreat)+.67*catchUp,true);
    if(dip>.001)for(let i=-5;i<=5;i++){
      oval(sx+38+i*22*dip,438-(42+29*Math.cos(i*12)+i*i*3)*dip,2,6,"#cdfafa",i*.11);
    }
    for(const side of [-1,1]){
      const ax=knotX+side*61+swing,ay=heldY+side*9;
      const tipX=side<0?leftX:rightX, tipY=side<0?leftY:rightY;
      lace(ax,ay,tipX+(knotX-tipX)*cross,tipY+(knotY-tipY)*cross,side*25*(1-tighten));
      boot(ax,ay,side*.99+swing*.007,false,side<0);
    }
    // Left and right fingers cross, pull out two loops, then lift the handle.
    if(cross>0){
      lace(leftX+(knotX-leftX)*cross,leftY+(knotY-leftY)*cross,leftX,leftY,-14*cross*(1-tighten));
      lace(rightX+(knotX-rightX)*cross,rightY+(knotY-rightY)*cross,rightX,rightY,26*cross*(1-tighten));
    }
    for(const sign of [-1,1]){
      const w=39*tighten;
      if(w>0){
        g.beginPath();g.ellipse(knotX+sign*w,knotY-10,w,12,-sign*.26,0,Math.PI*2);
        g.strokeStyle="#763d29";g.lineWidth=7;g.stroke();
        g.strokeStyle="#ffdb92";g.lineWidth=4;g.stroke();
      }
    }
    oval(knotX,knotY,11*cross,8*cross,"#a8562e");
    oval(knotX,knotY-3,9*cross,5*cross,"#ffe0a1");
    hand(leftX,leftY,true,.95,1.12);
    const release=tie?0:land?1:progress(0,.48);
    if(release<1)layer(rightX+765*release,rightY-105*release,1,-1.10,()=>{
      // Continue the folded cuff past the atlas edge during the crossover.
      g.fillStyle="#234353";
      g.fillRect(122,647,271,248);
      hand(0,0,false,1.18);
    });
    if(chase) {
      for(const [i,stride] of [first,second].entries()){
        if(stride===0)continue;
        const x=623+125*i-45*second,y=488-28*i;
        oval(x,y,28,9,"#78463580",-.25);
        oval(x+21,y-4,11,10,"#78463580",-.25);
        const splash=Math.sin(Math.PI*stride);
        for(let j=-3;j<=3;j++)oval(x+14*j,y-(38+17*Math.cos(j*8))*splash,2*splash,5*splash,"#dbfdff",j*.25);
      }
      const reach=progress(.1,.56);
      hand(sx+384*(1-reach),sy-60*(1-reach),false,.93,-1.12);
      if(catchUp>0 && !still)for(let i=0;i<6;i++){
        const p=(t*2+i*.16)%1;
        oval(sx+13+6*i,sy+124+p*88,2,5,"#bfffffc9");
      }
    }
  }
  return {active,walking,leading,step,paint,shoes,foot,closeup,sound,
    get noticed(){return turned||time>4;},get turned(){return turned;}};
})();
