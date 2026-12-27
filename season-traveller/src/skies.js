"use strict";
// One optional weather layer per shore. Screen-space precipitation stays
// distinct from the distant sky and splashes anchored to the painted world.
const Skies = (() => {
  const {sin,cos,PI} = Math;
  const season=area=>Shores.ports.indexOf(Shores.port(area));
  const names=["太阳雨","海上阵雨","枫叶风","极光飞雪"];
  const title=area=>area==="grotto" ? "洞外听雨" : area==="glasshouse" ? "花窗听雨" : area==="falls" ? "山谷风雪" : names[season(area)];
  const wrap=(v,len)=>((v%len)+len)%len;
  const seeds=Array.from({length:330},(_,i)=>({
    x:(i*.754877666%1)*1472,
    y:(i*.569840296%1)*840,
    phase:2*PI*(i*.61803398875%1),
    depth:.35+(i*.324717957%1)*1.05,
  }));
  function rainbow(g) {
    const sky=g.createRadialGradient(1290,524,421,1290,524,467);
    for (const [i,color] of ["#965BFB00","#8363ff52","#4aebff61","#75ff9361",
        "#fffc7c74","#ffb4576d","#ff797568","#ff528000"].entries())
      sky.addColorStop(i/7,color);
    g.fillStyle=sky;
    for (let y=0;y<215;y+=3) {
      g.save();
      g.globalAlpha*=1-Journey.ease((y-105)/110);
      g.fillRect(832,y,914,3);
      g.restore();
    }
  }

  let curtain, curtainArea, curtainFrame;
  function aurora(g,area,t) {
    const frame=Math.floor(t*15);
    if (frame!==curtainFrame || area!==curtainArea) {
      paintCurtain(area,frame/15);
      curtainFrame=frame;
      curtainArea=area;
    }
    g.globalCompositeOperation="screen";
    g.drawImage(curtain,0,0,2160,208);
  }
  function paintCurtain(area,t) {
    // Paint two folded curtains at quarter resolution. Each column has a
    // narrow luminous lower edge and faint violet rays reaching upwards.
    if (!curtain) {
      curtain=document.createElement("canvas");
      curtain.width=540;curtain.height=52;
    }
    const brush=curtain.getContext("2d");
    brush.clearRect(0,0,540,52);
    const [start,end,base]=area==="winter"?[115,428,27]:
      area==="onsen"?[186,417,23]:[144,510,32];
    for(let j=0;j<2;j++){
      const glow=brush.createLinearGradient(0,-39,0,2);
      glow.addColorStop(0,"#cd68ff00");
      glow.addColorStop(.38,"#ad80fc62");
      glow.addColorStop(.79,"#4affe89f");
      glow.addColorStop(.94,"#9bffccee");
      glow.addColorStop(1,"#66ffe000");
      brush.fillStyle=glow;
      for(let i=start;i<end;i++){
        const u=(i-start)/(end-start);
        const wave=u*10-j*1.8+t*.32;
        const ray=sin(2.6*wave+u*4)+.45*cos(7*wave-j);
        const edge=base-9*j+8*sin(wave)+3*ray;
        brush.globalAlpha=sin(u*PI)**.65*(.63+.14*cos(i*4.41+t)+.13*sin(3*wave))*(j ? .58 : 1);
        brush.setTransform(1,0,.18,1,i,edge);
        brush.fillRect(0,-39,1.2,41);
      }
      brush.resetTransform();
    }
  }
  function ground(g,area,t) {
    const cave=area==="grotto";
    const n=cave?30:area==="ferry"?17:38;
    for(let i=0;i<n;i++) {
      const u=wrap(t*(1.13+(i%3)*.43)+i*.618,1);
      const x=cave?588+(i*271.31)%569:(i*283.56)%2160;
      const y=cave?354+(i*57.37)%125:569+(i*39.1)%93;
      const r=2+u*(cave?24:13);
      g.strokeStyle="rgba(231,254,255,"+(.59*(1-u)**2)+")";
      g.beginPath();g.ellipse(x,y,r,r*.24,0,0,2*PI);g.stroke();
      if(u<.35) {
        g.fillStyle="#ebfbffb0";
        const lift=7*sin(u/.35*PI);
        g.fillRect(x-r*.65,y-lift,1.4,2);
        g.fillRect(x+r*.7,y-lift*.62,1.7,1.7);
      }
    }
  }
  function landscape(g,area,t,cam,amount,baked=false) {
    if (!amount) return;
    g.save();
    g.translate(-cam,0);
    g.globalAlpha=amount;
    if (season(area)===3 && area!=="falls") aurora(g,area,t);
    if (!baked && area==="ferry") rainbow(g);
    if (area==="glasshouse") {
      // Rain runs down individual panes, leaving the walkers sheltered.
      g.save();
      g.beginPath();
      for (const x of [540,909,1272]) g.rect(x,138,333,301);
      g.clip();
      g.lineCap="round";
      g.strokeStyle="#ebfdffac";
      g.lineWidth=1.7;
      g.beginPath();
      for (let i=0;i<102;i++) {
        const {x,y,depth}=seeds[i];
        const u=wrap(y/840+t*(.19+.17*depth),1);
        const sy=121+350*u*u, sx=526+x*.76+2*sin(u*12+i);
        g.moveTo(sx,sy);g.lineTo(sx-1,sy-3-10*u);
      }
      g.stroke();
      g.restore();
    }
    if (area==="grotto") {
      g.save();
      rain(g,t,0,false,true);
      g.restore();
    }
    if (season(area)===1 || area==="ferry") ground(g,area,t);
    g.restore();
  }
  function rain(g,t,cam,heavy,cave,people=null,view=null) {
    if (cave) {
      // The roof shelters the walkers. Rain is visible through the mouth.
      g.beginPath();
      g.moveTo(535,327);g.lineTo(640,231);g.lineTo(822,166);
      g.lineTo(967,189);g.lineTo(1174,299);g.lineTo(1186,330);g.closePath();g.clip();
    }
    const n=cave?52:heavy?95:42;
    const gust=(heavy?-.23:-.09)+sin(t*.83)*.05;
    for(let k=0;k<3;k++){
      const len=(heavy?16:9)*(1+.5*k);
      g.lineWidth=.8+.36*k;
      g.strokeStyle=["#d7f6ff47","#d9f5ff62","#fffff582"][k];
      g.beginPath();
      for(let i=0;i<n;i++){
        const p=seeds[3*i+k];
        const speed=(heavy?700:545)*(1+.24*k)*(.92+.11*p.depth);
        const y=wrap(p.y+t*speed,840)-60;
        const x=wrap(p.x-cam*(.52+k*.39)+gust*y,1472)-81;
        if (Weather.outside(view,x,y,len+3)) continue;
        // Shorten streaks smoothly around a face without splitting the
        // three depth layers into hundreds of separate stroke operations.
        const visible=Weather.visibility(people,x+len*gust*.5,y+len*.5);
        if (visible<=.01) continue;
        const start=.5*len*(1-visible), end=len-start;
        g.moveTo(x+start*gust,y+start);
        g.lineTo(x+end*gust,y+end);
      }
      g.stroke();
    }
  }
  const maple=new Path2D("M0 9L-1 5L-6 6L-5 4L-11 0L-8 -1L-9 -5L-4 -3L-5 -10L-2 -7L0 -14L3 -7L5 -9L4 -2L9 -5L9 -1L12 0L6 3L7 6L1 5L1 9Z");
  function gale(g,t,cam,snow,amount,people,view) {
    const count=snow?172:39;
    const drift=132*t-45*cos(1.1*t);
    for(let i=0;i<count;i++){
      const p=seeds[i],d=p.depth,a=p.phase;
      const x=wrap(p.x+d*(drift-cam)+sin(a+t*2)*22,1472)-94;
      if (x< -36 || x>1316) continue;
      const y=wrap(p.y+t*d*(snow?98:56)+cos(a+t*1.69)*31,840)-60;
      if (Weather.outside(view,x,y,snow?8:32)) continue;
      g.globalAlpha=amount*(.52+.27*d)*Weather.visibility(people,x,y);
      if (snow) {
        g.fillStyle="#fbffff";
        g.beginPath();g.ellipse(x,y,3.8*d,2.13*d,.58,0,2*PI);g.fill();
      } else {
        g.save();
        g.translate(x,y);g.rotate(a+t*d*1.82);
        g.scale(d*1.12,d*sin(a+t*2.05));
        g.fillStyle=["#983119","#d44718","#f89f28","#eda326"][i%4];
        g.fill(maple);
        g.strokeStyle="#ffe29e9c";
        g.beginPath();g.moveTo(0,8);g.lineTo(0,-10);g.stroke();
        g.restore();
      }
    }
  }
  function tint(g,i,width) {
    const sky=g.createLinearGradient(0,0,0,720);
    sky.addColorStop(0,["#ffce6550","#11294f94","#c33e153b","#111b5e54"][i]);
    sky.addColorStop(.62,["#fff5d416","#40739649","#ffc14320","#3182aa22"][i]);
    sky.addColorStop(1,["#cf9e7e0e","#35618453","#bb483c26","#b5ebff50"][i]);
    g.fillStyle=sky;g.fillRect(0,0,width,720);
  }
  // While the sky is steady, reuse a single tinted background at its
  // native resolution. No characters, moving scenery or UI are baked in.
  let cached;
  function background(area,image,amount) {
    if (amount!==1 || !Shores.wide(area) || !image) {
      cached?.bitmap?.close();
      cached=null;
      return null;
    }
    if (cached?.area===area) return cached.bitmap;
    cached?.bitmap?.close();
    cached={area,bitmap:null};
    if (typeof OffscreenCanvas==="undefined") return null;
    try {
      const w=image.naturalWidth, h=image.naturalHeight;
      const layer=new OffscreenCanvas(w,h);
      const g=layer.getContext("2d",{alpha:false,willReadFrequently:true});
      if (!g || !layer.transferToImageBitmap) return null;
      g.drawImage(image,0,0);
      g.scale(w/Shores.width,h/720);
      if (area==="ferry") rainbow(g);
      tint(g,season(area),Shores.width);
      if (!g.isContextLost?.()) cached.bitmap=layer.transferToImageBitmap();
    } catch {
      // The uncached renderer remains available on low-memory devices.
    }
    return cached.bitmap;
  }
  function foreground(g,area,t,cam,amount,baked=false,crop=null,people=null) {
    if (!amount) return;
    const i=season(area);
    g.save();
    const scale = g.canvas.width / 1280 * (crop?.zoom ?? 1);
    g.setTransform(scale, 0, 0, scale, -(crop?.x ?? 0)*scale, -(crop?.y ?? 0)*scale);
    g.globalAlpha=amount;
    const view = crop && Weather.viewport(g.getTransform(),g.canvas.width,g.canvas.height);
    if (!baked) tint(g,i,1280);
    if (i<2 && area!=="grotto" && area!=="glasshouse") rain(g,t,cam,i===1,false,people,view);
    if (i>=2) gale(g,t,cam,i===3,amount,people,view);
    g.restore();
  }
  return {background,landscape,foreground,title};
})();
