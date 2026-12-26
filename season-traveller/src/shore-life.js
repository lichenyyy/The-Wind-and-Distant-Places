"use strict";
// Coordinates live in the original 2160 x 720 paintings. This layer is behind
// people and signs, and also appears in the unobstructed first-person view.
const ShoreLife = (() => {
  const {sin,cos,PI} = Math;
  let mist;
  function puff(g,x,y,r,alpha) {
    if (!mist) {
      mist=document.createElement("canvas");
      mist.width=mist.height=96;
      const ctx=mist.getContext("2d");
      const fade=ctx.createRadialGradient(48,48,0,48,48,48);
      fade.addColorStop(0,"#fffff7");
      fade.addColorStop(.45,"#fffaf8a3");
      fade.addColorStop(1,"#e1efff00");
      ctx.fillStyle=fade;
      ctx.fillRect(0,0,96,96);
    }
    g.globalAlpha=alpha;
    g.drawImage(mist,x-r,y-r,r*2,r*2);
  }
  function chimney(g,x,y,t,winter,steam) {
    const plume=winter ? 96 : 157;
    for (let i=0;i<19;i++) {
      const u=(i/19+t*.29)%1;
      const px=x-u*u*plume*.88+sin(7*u+t*1.8)*u*18;
      const py=y-plume*(1.53*u-.53*u*u);
      const radius=(winter?8:12)+(winter?26:42)*u;
      puff(g,px,py,radius,(winter ? .19 : .14)*sin(PI*u)**.58);
    }
    if (steam>0 && steam<2.6) {
      for(let i=0;i<16;i++) {
        const u=(steam-i*.048)/1.85;
        if (u>0 && u<1) puff(g,x-75*u*u+sin(i*1.7)*u*35,y-126*u,12+u*45,.33*(1-u));
      }
    }
  }
  function flock(g,t,autumn) {
    // Separate shoulder and primary feather angles. The wingtips lag on
    // the upstroke, then straighten during each glide.
    const speed=autumn?56:87, size=autumn?5.5:8;
    const route=(t*speed+520)%1500;
    const opacity=Journey.ease(route/205)*Journey.ease((1500-route)/260);
    if (opacity<.01) return;
    g.save();
    g.globalAlpha=opacity;
    g.translate(autumn?1760-route:506+route,autumn?93+route*.026:205-60*sin(route*.0025));
    g.scale(autumn?-1:1,1);
    for(let i=0;i<(autumn?9:5);i++){
      const row=Math.ceil(i/2);
      const side=i%2?1:-1;
      const phase=t*(autumn?9:12)-i*.81;
      const stroke=Journey.ease((sin(t*.97+i*.42)+.53)*1.42);
      const elbow=sin(phase)*stroke;
      const tip=sin(phase-.8)*stroke;
      g.save();
      g.translate(-row*(autumn?38:55)+side*row*8,side*row*(autumn?13:26)+
        6*sin(t*1.3+i*2)-1.4*elbow);
      g.rotate(.09*sin(t+i));
      const k=size*(1+.16*sin(i*53));
      g.scale(k,k);
      g.fillStyle=autumn?"#524042":"#fffcdf";
      g.strokeStyle=autumn?"#594049":"#4c6185";
      g.lineWidth=.082;
      for(const facing of [-1,1]){
        g.save();
        g.scale(facing,1);
        const a=-.56+elbow*.64,b=a+.16+tip*.68;
        g.beginPath();
        g.moveTo(-.03,.1);
        g.quadraticCurveTo(.33,a-.12,.68,a);
        g.quadraticCurveTo(1.24,a+.18*tip,1.78,b);
        g.quadraticCurveTo(1.34,b+.12,.77,a+.26);
        g.quadraticCurveTo(.41,a+.22,.12,.21);
        g.closePath();g.fill();g.stroke();
        g.restore();
      }
      g.beginPath();
      g.ellipse(.09,.13,.31,.136,-.09,0,7);
      g.fill();g.stroke();
      g.restore();
    }
    g.restore();
  }
  function meteor(g,t) {
    const age=(t+.3)%11.7;
    if (age>1.55) return;
    const k=age/1.55;
    const alternate=Math.floor((t+.3)/11.7)%2;
    g.save();
    g.translate(1402-485*k,37+alternate*48+146*k);
    g.rotate(-.292);
    const length=Math.min(1,age*3)*227;
    const tail=g.createLinearGradient(0,0,length+.001,0);
    tail.addColorStop(0,"#fffffc");
    tail.addColorStop(.29,"#cdecffad");
    tail.addColorStop(1,"#a9efff00");
    const a=sin(PI*k);
    g.globalAlpha=a;g.fillStyle=tail;
    g.beginPath();g.moveTo(0,-1.15);g.lineTo(length,0);g.lineTo(0,1.15);g.fill();
    g.globalCompositeOperation="lighter";
    puff(g,0,0,12,a*.56);
    puff(g,0,0,4,a);
    g.restore();
  }
  function beam(g,x,y,t,brightness) {
    const angle=t*.91;
    const reach=cos(angle);
    const len=Math.abs(reach)*531;
    if (len<1 || brightness<=0) return;
    g.save();
    g.globalCompositeOperation="lighter";
    g.translate(x,y);
    if (reach<0) g.scale(-1,1);
    g.rotate(.095*sin(angle));
    const light=g.createLinearGradient(0,0,len,0);
    light.addColorStop(0,"#ffd070e0");
    light.addColorStop(.35,"#ffdf8682");
    light.addColorStop(1,"#ffcc7400");
    g.fillStyle=light;g.globalAlpha=brightness*.58;
    g.beginPath();g.moveTo(0,-5);g.lineTo(len,-42);g.lineTo(len,42);g.lineTo(0,5);g.fill();
    puff(g,0,0,30,brightness*(.46+.54*Math.max(0,sin(angle))**10));
    g.restore();
  }
  function splash(g,t) {
    g.fillStyle="#fff6de";
    for (let i=0;i<48;i++) {
      const u=(i*.618+t*1.62)%1;
      const height=12+(1+sin(i*82))*9;
      const x=468+sin(i*47)*(18+44*u);
      const y=513-height*4*u*(1-u);
      g.globalAlpha=.83*(1-u);
      g.beginPath();g.ellipse(x,y,1.35,2.15,sin(i*32),0,7);g.fill();
    }
  }
  function rings(g,x,y,t,max) {
    const u=t%1;
    g.strokeStyle="#fffbd3";
    for (const i of [0,.21]) {
      const r=(u-i)*max;
      if (r<=0) continue;
      g.globalAlpha=.68*(1-u);
      g.beginPath();g.ellipse(x,y,r,r*.18,0,0,7);g.stroke();
    }
  }
  function cascade(g,x,y,dx,dy,t) {
    g.fillStyle="#f4ffff";
    for (let i=0;i<28;i++) {
      const u=(t*1.6+i*.618034)%1;
      g.globalAlpha=.4+.28*sin(t*4+i*32);
      g.fillRect(x+dx*u+dx*.21*sin(i*43)*u,y+dy*u*u,1.5,1+u*6);
    }
    rings(g,x+dx,y+dy,t*1.67,Math.abs(dx)*1.54);
  }
  function cave(g,t) {
    g.fillStyle="#ecffff";
    for (const [x,y,base,delay] of [[1613,265,473,0],[1530,105,446,.62],[1886,122,421,.29]]) {
      const phase=(t*.43+delay)%1;
      if (phase<.32) {
        const u=phase/.32;
        g.globalAlpha=.83;
        g.beginPath();g.ellipse(x,y+(base-y)*u*u,1.4,1+3*u,0,0,7);g.fill();
      } else rings(g,x,base,(phase-.32)/.68,51);
    }
    g.globalCompositeOperation="lighter";
    puff(g,128,355,63,.36+.1*sin(t*3.6));
    for (let i=0;i<6;i++) puff(g,950+i*94,40+23*cos(i+t),61,.12+.08*sin(t+i));
  }
  function pool(g,t) {
    cascade(g,1703,391,-56,117,t);
    for (let i=0;i<25;i++) {
      const u=(i*.618034+t*.142)%1;
      const x=615+(i*397)%1050+36*u+24*sin(t*.53+i);
      const y=535-138*u-31*(i%2);
      puff(g,x,y,39+90*u,.14*sin(u*PI));
    }
    g.globalCompositeOperation="lighter";
    for (const [x,y] of [[274,161],[541,264],[1996,363]]) puff(g,x,y,66,.33+.09*sin(x+t*2));
  }
  function scene(g,area,t,cam,wide,light=0,steam=0) {
    g.save();
    g.translate(-cam,0);
    const onScreen=x=>wide || (x>cam-230 && x<cam+1530);
    switch(area) {
      case "creek":
        if (onScreen(444)) cascade(g,432,389,17,68,t);
        if (onScreen(1819)) puff(g,1835,303,50,.22+.11*cos(2*t));
        break;
      case "grotto": cave(g,t); break;
      case "terrace":
        g.globalCompositeOperation="lighter";
        puff(g,1410,171,100,.23+.045*cos(t));
        break;
      case "onsen": pool(g,t); break;
      case "ferry":
        flock(g,t,false);
        if (onScreen(1886)) chimney(g,1886,248,t,false,steam);
        break;
      case "summer":
        if (onScreen(1913)) {
          const flash=Math.max(0,cos(t*2.53))**9;
          g.globalCompositeOperation="lighter";
          puff(g,1902+sin(t*2.53)*16,162,18,.12+.64*flash);
          puff(g,1902+sin(t*2.53)*16,162,5,flash);
        }
        break;
      case "shoal":
        meteor(g,t);
        beam(g,1697,246,t,.52);
        break;
      case "autumn": flock(g,t,true); break;
      case "mill": if(onScreen(460)) splash(g,t); break;
      case "winter":
        if (onScreen(199)) chimney(g,199,77,t,true,0);
        break;
      case "peak": beam(g,2056,195,t,light); break;
    }
    g.restore();
  }
  return {scene};
})();
