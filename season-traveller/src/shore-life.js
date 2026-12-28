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
  function vapour(g,t) {
    for (let i=0;i<25;i++) {
      const u=(i*.618034+t*.142)%1;
      const x=615+(i*397)%1050+36*u+24*sin(t*.53+i);
      const y=535-138*u-31*(i%2);
      puff(g,x,y,39+90*u,.14*sin(u*PI));
    }
  }
  // The hot spring drifts less than two world pixels per update. Cache only
  // its soft vapour. Moving the camera still moves the layer on every frame.
  let steamLayer,steamFrame;
  function pool(g,t,onScreen) {
    if (onScreen(1703)) cascade(g,1703,391,-56,117,t);
    const supported=typeof OffscreenCanvas!=="undefined";
    if (supported && steamLayer===undefined) {
      try {
        steamLayer=new OffscreenCanvas(468,120).getContext("2d");
      } catch { steamLayer=null; }
    }
    if (supported && steamLayer && !steamLayer.isContextLost?.()) {
      const frame=Math.floor(t*20);
      if (frame!==steamFrame) {
        steamLayer.setTransform(1/3,0,0,1/3,-150,-76);
        steamLayer.clearRect(450,228,1404,360);
        vapour(steamLayer,frame/20);
        steamFrame=frame;
      }
      g.globalAlpha=1;
      g.drawImage(steamLayer.canvas,450,228,1404,360);
    } else {
      steamFrame=undefined;
      vapour(g,t);
    }
    g.globalCompositeOperation="lighter";
    for (const [x,y] of [[274,161],[541,264],[1996,363]])
      if (onScreen(x)) puff(g,x,y,66,.33+.09*sin(x+t*2));
  }
  function butterflies(g,t) {
    for (let i=0;i<7;i++) {
      const a=t*(1+i*.031)+i*53;
      g.save();
      g.translate(314+i*236+92*sin(a)+16*sin(2.3*a),326+67*cos(1.32*a)+9*sin(4*a));
      g.rotate(.3+.48*sin(2*a));
      const wing=.16+.84*Math.abs(sin(a*12));
      g.scale(wing,1);
      for (const side of [-1,1]) {
        g.fillStyle=i%2?"#fff6ad":"#fff7e8";
        g.strokeStyle="#845034";g.lineWidth=.8;
        g.beginPath();g.ellipse(5*side,-3,4,7,.74*side,0,2*PI);g.fill();g.stroke();
        g.beginPath();g.ellipse(4*side,3,3,4,-.31*side,0,2*PI);g.fill();g.stroke();
      }
      g.fillStyle="#633830";g.fillRect(-.9,-3,1.8,8);
      g.restore();
    }
  }
  function shoal(g,t) {
    // Fish weave around two outcrops, turning as their horizontal speed falls.
    for (let i=0;i<15;i++) {
      const a=t*.52+i*.13;
      const x=1075+313*sin(a)+48*sin(i*3);
      const y=406+38*sin(a*2)+22*cos(i*5+t*.6);
      g.save();
      g.translate(x,y);
      g.scale(Math.tanh(6*cos(a))*(.8+.27*sin(i*36)),.84);
      g.rotate(.12*sin(t*6+i*.72));
      g.globalAlpha=.72;
      g.fillStyle=i%4===0?"#ffc758":"#09607a";
      g.beginPath();
      g.ellipse(0,0,10,4,.04,0,2*PI);
      const tail=-14+2*cos(12*t+i);
      g.moveTo(-7,0);g.lineTo(tail,-4);g.lineTo(tail,4);g.closePath();g.fill();
      g.fillStyle="#dffff9";g.fillRect(4,-2,1.7,1.7);
      g.restore();
    }
  }
  function harvestNight(g,t) {
    chimney(g,237,282,t,true,0);
    for(let i=0;i<9;i++) {
      const u=(t*.046+i*.618)%1;
      const x=1150+((i*83)%300)-90*u+12*sin(7*u+i), y=328-249*u;
      const a=sin(u*PI);
      g.save();
      g.translate(x,y);g.rotate(.12*cos(2*t+i));
      g.globalAlpha=a;
      g.fillStyle="#ff8e49";g.fillRect(-4,-6,8,11);
      g.fillStyle="#fff1a9";g.fillRect(-3,-3,6,7);
      puff(g,0,0,11,a*.52);
      g.restore();
    }
    g.globalCompositeOperation="lighter";
    puff(g,270,449,64,.35+.09*sin(11*t)+.13*cos(8*t));
    for (const [x,y] of [[511,85],[706,102],[910,52],[1588,63],[1807,104],[2012,115]])
      puff(g,x,y,72,.19+.07*sin(t*2+x));
  }
  function ice(g,t) {
    for(let i=0;i<16;i++){
      const u=(i*.618+t*.18)%1;
      puff(g,1085+i*21+37*u,468-u*48,44+39*u,.22*sin(PI*u));
    }
    g.globalCompositeOperation="lighter";
    for (const [x,y] of [[818,313],[1079,186],[1165,124],[1264,367],[1479,145],[1583,248],[1735,107],[1801,229],[1901,131]]) {
      const a=Math.max(0,cos(t*1.7+x))**12;
      if (a<.04) continue;
      puff(g,x,y,24,a*.54);
      g.fillStyle="#e8fbff";g.globalAlpha=a;
      g.fillRect(x-.9,y-12*a,1.8,24*a);g.fillRect(x-7*a,y-.75,14*a,1.5);
    }
  }
  // A moving reflection breaks into narrow bands. Each band shifts by
  // a different amount, but its origin always stays under the source.
  function shimmer(g,x,y,w,h,t,color,opacity) {
    g.fillStyle=color;
    for (let i=0;i<9;i++) {
      const a=i*2.32+t*2.1;
      const wave=sin(a);
      const d=i/9;
      const width=w*(.3+.7*(.5+.5*cos(a*1.6)))*(.65+.6*d);
      g.globalAlpha=opacity*(1-d*.8)*(.75+.25*wave);
      g.fillRect(x-width*.5+wave*(2+5*d),y+h*d+.7*cos(a),width,1.1);
    }
  }
  // A late passenger launch crosses only the open channel. Its wake
  // unwinds behind the stern and the lamp fades at the distant quays.
  function nightBoat(g,t) {
    const u=((t+9)%41)/41;
    const x=1090+344*u, y=432-28*Journey.ease((u-.23)/.34)+sin(t*1.5)*.6;
    const a=Journey.ease(u*8)*Journey.ease((1-u)*8);
    if (!a) return;
    g.save();
    g.translate(x,y);
    shimmer(g,4,2,10,15,t,"#ffc570",a*.95);
    g.globalAlpha=a;
    const wake=g.createLinearGradient(-38,0,-5,0);
    wake.addColorStop(0,"#d5ebff00"); wake.addColorStop(1,"#f1eaffbe");
    g.fillStyle=wake;
    g.beginPath();g.moveTo(-38,4);g.lineTo(9,-1);g.lineTo(-31,1);
    g.lineTo(-36,0);g.lineTo(-7,-1);g.lineTo(-23,2);g.fill();
    g.rotate(.025*sin(1.7*t));
    g.fillStyle="#1f2644";
    g.fillRect(-7,-8,14,6);g.fillRect(-9,-9,17,1.6);g.fillRect(-4,-13,1,5);
    g.beginPath();g.moveTo(-13,-3);g.lineTo(15,-4);g.lineTo(9,1);g.lineTo(-9,1);g.fill();
    g.fillStyle="#ffe9a5";
    for(let j=-5;j<7;j+=4)g.fillRect(j,-7,2.5,3);
    g.fillRect(10,-5,1.7,1.7);
    g.globalCompositeOperation="lighter";
    puff(g,3,-5,11,.49*a);
    puff(g,11,-5,3,.85*a);
    g.restore();
  }
  function shoreLight(g,area,t,onScreen) {
    g.save();
    if (area==="summer") {
      // Two moored yachts and the white face of the lighthouse.
      for (const [x,y,w,h] of [[774,421,25,41],[1266,454,40,22],[1650,425,21,41]]) {
        if (!onScreen(x)) continue;
        shimmer(g,x,y,w,h,t+x,"#fdfae6",.61);
      }
      if (onScreen(1266)) {
        g.globalCompositeOperation="lighter";
        const flash=Math.max(0,cos(t*.85))**28;
        puff(g,1266,259,26,.11+.35*flash);
        puff(g,1266,259,7,.21+.7*flash);
      }
    } else if (area==="autumn" && onScreen(1553)) {
      // The reflection widens towards the edge of the wheat.
      shimmer(g,1553,350,37,34,t,"#fff5c1",.82);
      shimmer(g,1554,384,65,22,t+.63,"#ffe190",.69);
      g.globalCompositeOperation="lighter";
      puff(g,1550,375,36,.11+.03*cos(t*1.5));
    } else if (area==="winter") {
      for (const [x,y] of [[1048,418],[1240,382],[1366,396],[1458,410]]) {
        if (onScreen(x)) shimmer(g,x,y,11,19,t*.8+x,"#ffbf8c",.54);
      }
      nightBoat(g,t);
    }
    g.restore();
  }
  function scene(g,area,t,cam,wide,light=0,steam=0) {
    g.save();
    g.translate(-cam,0);
    const onScreen=x=>wide || (x>cam-230 && x<cam+1530);
    if (area==="summer" || area==="autumn" || area==="winter") shoreLight(g,area,t,onScreen);
    switch(area) {
      case "glasshouse": butterflies(g,t); break;
      case "reef": shoal(g,t); break;
      case "fair": harvestNight(g,t); break;
      case "falls": ice(g,t); break;
      case "creek":
        if (onScreen(444)) cascade(g,432,389,17,68,t);
        if (onScreen(1819)) puff(g,1835,303,50,.22+.11*cos(2*t));
        break;
      case "grotto": cave(g,t); break;
      case "terrace":
        g.globalCompositeOperation="lighter";
        puff(g,1410,171,100,.23+.045*cos(t));
        break;
      case "onsen": pool(g,t,onScreen); break;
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
