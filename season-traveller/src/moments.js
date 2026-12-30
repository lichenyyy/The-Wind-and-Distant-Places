"use strict";
// Small, repeatable scenes at the four passport stops. The visit clock
// stops with the finder, the journal and the first-person camera.
const Moments=(()=>{
  const names={wake:"听潮",firefly:"引萤",harvest:"迎风",firstLight:"追光"};
  const {sin,cos,PI}=Math;
  const ease=Journey.ease;
  function label(v) {
    if (v?.stage==="stay" && !v.spot.person) return names[v.spot.id];
  }
  function light(g,x,y,r,inner,outer) {
    const halo=g.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,inner);halo.addColorStop(1,outer);
    g.fillStyle=halo;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function wake(g,t) {
    // The wave spreads from the ferry's stern and breaks against the pier.
    g.beginPath();
    g.moveTo(720,390);g.lineTo(1538,390);g.lineTo(1545,452);
    g.lineTo(1300,459);g.lineTo(720,432);g.closePath();g.clip();
    g.lineCap="round";
    for (let j=0;j<5;j++) {
      const u=(t-j*.37)/4.2;
      if (u<0 || u>1) continue;
      const x=1550-800*u;
      const alpha=sin(u*PI)**.57;
      for (let i=0;i<44;i++) {
        const f=i/43;
        const px=x+f*f*305+sin(i*47+u*24)*5;
        const py=395+f*62+sin(i*37+u*9)*2;
        g.globalAlpha=alpha*(.57+.27*cos(i*39+t*3));
        g.strokeStyle=i%3?"#fffcea":"#a9f9ff";
        g.lineWidth=1.5+2*f;
        g.beginPath();g.moveTo(px,py);
        g.lineTo(px+7+21*f+7*sin(i*61),py+1);g.stroke();
      }
    }
  }
  function fireflies(g,t,x) {
    g.globalCompositeOperation="lighter";
    const gather=ease(t/2.2),away=ease((t-4.3)/1.8);
    for (let i=0;i<24;i++) {
      const a=t*1.6+i*2.4;
      const side=i%2?1:-1;
      const range=108+i*7;
      const px=x+side*(range*(1.7-gather+away)+54*cos(a*.8));
      const py=545+sin(a)*36-gather*(24+i*5)-away*125;
      const pulse=.58+.42*sin(i*31+t*3);
      Weather.spark(g,px,py,10+i%6,pulse*ease(t/.6)*(1-away),true);
    }
    const u=1-gather+away;
    const px=x+13-186*u+sin(t*6)*27*u;
    const py=481+u*(53*cos(t*4)-100*away)+.4*sin(t*2.3);
    const shine=ease(t/.5)*(1-away);
    g.globalAlpha=shine*(.43+.09*sin(t*5));
    light(g,px,py,38,"#e9ff79b8","#97ff2800");
    Weather.spark(g,px,py,11,shine*.72,true);
    g.fillStyle="#ffffd0";g.beginPath();g.arc(px,py,2.8,0,PI*2);g.fill();
  }
  let wheat;
  function ear() {
    const c=document.createElement("canvas");
    c.width=64;c.height=126;
    const g=c.getContext("2d");
    g.scale(2,2);g.translate(16,58);
    for (let j=0;j<8;j++) {
      const dir=j%2?1:-1;
      g.fillStyle=dir<0?"#ffcc55":"#ffe797";
      g.strokeStyle="#a05e1e";
      g.beginPath();g.ellipse(dir*3,-4-j*4,3,7,dir*.5,0,2*PI);g.fill();g.stroke();
      g.strokeStyle="#f1b043";
      g.beginPath();g.moveTo(dir*6,-8-j*4);g.lineTo(dir*11,-24-j*4);g.stroke();
    }
    return c;
  }
  function harvest(g,t,x) {
    if (!wheat) wheat=ear();
    // A gust bends the near wheat in sequence from west to east.
    for (let i=0;i<36;i++) {
      const side=i<18?-1:1;
      const base=x+side*(210+i%18*24);
      const sway=ease((t-.25-(base-x)/760)/1.3)*(1-ease((t-3.2-(base-x)/760)/1.8));
      if (!sway) continue;
      const dx=65*sway+42*sin(i*13);
      const dy=109+36*sin(i*51)+13*cos(i*17+t*4);
      g.save();g.translate(base,747);
      g.globalAlpha=sway*.92;
      g.strokeStyle="#835223";g.lineWidth=2.5;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(5,-74,dx,-dy);g.stroke();
      g.translate(dx,-dy);g.rotate(.3+dx/120);
      g.drawImage(wheat,-16,-58,32,63);
      g.restore();
    }
    // Seeds break free of the long awns and settle under gravity.
    for (let i=0;i<38;i++) {
      const u=(t-i*.085)/2.9;
      if (u<0 || u>1) continue;
      const phase=i*47.5, height=176+85*sin(phase)+i%5*16;
      const px=x-390+115*cos(phase)+u*(730+80*sin(phase));
      const py=503+105*u-4*height*u*(1-u)+9*sin(phase+u*9);
      g.save();
      g.translate(px,py);
      g.rotate(.7*sin(phase+u*9)+3*u);
      g.globalAlpha=sin(u*PI)**.6;
      g.lineWidth=1.6;g.strokeStyle="#874120";
      g.fillStyle=i%2?"#ffd358":"#fff0a3";
      g.beginPath();g.ellipse(0,0,7.5,3.2,0,0,2*PI);g.fill();g.stroke();
      g.strokeStyle="#ffeb9b";
      g.beginPath();g.moveTo(-5,-.5);g.quadraticCurveTo(-13,-2,-21,1);g.stroke();
      g.restore();
    }
  }
  const hat=new Path2D("M-12 0L-7 -34L-19 -36L-11 -66L-13 -82L-19 -62L-22 -63L-17 -97L-7 -103L-8 -108Q-30 -111 -9 -114Q-8 -130 9 -118L12 -113Q31 -109 9 -108L7 -101L16 -96L19 -68L15 -66L11 -79L10 -64L19 -36L8 -33L12 0L6 0L0 -31L-5 0Z");
  const coat=new Path2D("M-12 0L-12 -60L-14 -91L-18 -63L-21 -65L-17 -105L-6 -110Q-12 -130 1 -131Q13 -131 7 -110L18 -104L21 -63L18 -62L13 -91L12 -61L12 0L6 0L0 -59L-5 0Z");
  let sunlight;
  function raysLayer() {
    const c=document.createElement("canvas");
    c.width=450;c.height=180;
    const g=c.getContext("2d");
    g.scale(.25,.25);g.translate(-200,0);
    g.globalCompositeOperation="lighter";
    g.globalAlpha=.71;
    light(g,1535,269,260,"#ffaf52bd","#ff835000");
    // Fade each side of the rays into the surrounding clouds.
    if (g.createConicGradient) {
      const rays=g.createConicGradient(1.88,1535,269);
      for (const [a,amount] of [[0,0],[.046,.22],[.066,.57],[.073,.34],[.09,.85],
          [.101,.73],[.116,.99],[.136,.53],[.144,.63],[.18,0],[1,0]])
        rays.addColorStop(a,"rgba(255,220,129,"+amount+")");
      g.globalAlpha=.22;
      g.fillStyle=rays;g.fillRect(0,265,2160,455);
    }
    return c;
  }
  function dawn(g,t,s) {
    const rise=ease(t/2.6),strength=rise*(1-ease((t-4.4)/1.8));
    if (!strength) return;
    if (!sunlight) sunlight=raysLayer();
    g.save();
    // Keep the crop beyond the settled camera's left and right edges.
    g.globalAlpha=strength;
    g.drawImage(sunlight,48,0,360,180,392,0,1440,720);
    g.restore();
    // Project the two different silhouettes down the snow, away from the sun.
    const cast=(x,y,shape)=>{
      g.save();
      g.translate(x,y);
      g.transform(1,0,(1535-x)/613*rise,-.52*rise,0,0);
      g.globalAlpha=.37*strength;
      g.fillStyle="#464180";g.fill(shape);
      g.restore();
    };
    cast(s.x,593,hat);
    if (s.together) cast(s.wait.x,Company.walkingGround(s.wait.x-s.x)-2,coat);
  }
  function paint(g,cam,s,v,front) {
    if (v?.moment==null || !label(v)) return;
    const id=v.spot.id;
    const t=s.still?3.15:Math.round((v.time-v.moment)*10000)/10000;
    if (t<0 || t>6.3 || front!==(id==="firefly" || id==="harvest")) return;
    g.save();g.translate(-cam,0);
    if(id==="wake") wake(g,t);
    if(id==="firstLight") dawn(g,t,s);
    if(id==="firefly") fireflies(g,t,s.x);
    if(id==="harvest") harvest(g,t,s.x);
    g.restore();
  }
  return {label,paint,fireflies};
})();
