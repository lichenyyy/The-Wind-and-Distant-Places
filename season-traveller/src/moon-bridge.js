"use strict";
// The reflection uses the moon painted above the market. Draw horizontal
// slices of that same disc. The bow reaches the top and bottom at different
// times, then the trailing crests pull both sides back together.
const MoonBridge=(()=>{
  const {sin,cos,PI}=Math, ease=Journey.ease;
  function pool(g,x,y,r,color) {
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,color.slice(0,7)+"00");
    g.fillStyle=light;
    g.fillRect(x-r,y-r,2*r,2*r);
  }
  function reflection(g,image,t,bow,small) {
    pool(g,0,0,175,"#ffd57e6b");
    const step=small?8:3;
    for(let y=-77;y<77;y+=step){
      const edge=Math.sqrt(1-(y/78)**2);
      const progress=(bow-.34)-Math.abs(y)*.00085;
      const shift=ease(progress/.19)*(1-ease((progress-.23)/.4));
      const ripple=sin(y*1.62+t*2.86)+.55*cos(y*.42-1.68*t);
      const offset=3*ripple+shift*11*sin(.32*y-4*t);
      const gap=shift*(51+15*ripple)*edge;
      const width=94*edge;
      for(const side of [-1,1]) {
        const x=offset+side*gap+(side<0?-width:0);
        if(image)g.drawImage(image,1355+(side<0?-33*edge:0),54+y*.415,33*edge,step*.415,
          x,y,width,step+.4);
        else {
          g.fillStyle="#ffe2a1";
          g.fillRect(x,y,width,step+.4);
        }
      }
      if(ripple>.4) {
        g.fillStyle="#814a4e60";
        g.fillRect(offset-width-gap,y,width*2+gap*2,.85);
      }
    }
  }
  function boat(g,t,u,small) {
    const x=(u-.5)*768;
    g.save();
    g.translate(x,4*sin(2.3*t)+16*(u-.5));
    if(small)g.globalAlpha=ease(u/.16)*ease((1-u)/.16);
    for(let j=0;j<7;j++){
      const wave=(j/7+t*.29)%1;
      g.lineWidth=2-wave;
      g.strokeStyle="rgba(255,229,176,"+.85*(1-wave)+")";
      g.beginPath();g.ellipse(-101-84*wave,27,96+121*wave,5+21*wave,.019,0,PI*2);g.stroke();
    }
    const mast=-32;
    for(let i=0;i<24;i++){
      const a=sin(i*1.77+t*3.4);
      g.fillStyle=i%2?"#ffaa52b0":"#ffe192a6";
      g.fillRect(mast-15+a*14,33+4*i,25+11*a,2.5);
    }
    g.rotate(.025*sin(1.62*t));
    g.fillStyle="#311f34";
    g.fill(new Path2D("M-184 -10 Q-71 11 14 -18 Q-2 14 -26 23 Q-107 32 -161 21 Z"));
    g.strokeStyle="#cf8245";g.lineWidth=3;
    g.stroke(new Path2D("M-183 -8 Q-68 13 13 -16 M-166 11 Q-74 24 -9 4"));
    g.fillStyle="#462736";g.fillRect(mast-3,-86,6,80);
    g.fillStyle="#1c2439";
    g.fill(new Path2D("M-157 -4 Q-151 -61 -114 -64 H-81 Q-56 -57 -50 -4Z"));
    g.strokeStyle="#954b31";g.lineWidth=4;
    g.stroke(new Path2D("M-146 -6 Q-139 -50 -110 -62 M-115 -6 Q-111 -50 -86 -60 M-88 -6 Q-80 -42 -72 -54"));
    pool(g,mast,-57,85,"#ff952cb5");
    g.fillStyle="#ff7332";
    g.beginPath();g.roundRect(mast-14,-78,28,41,11);g.fill();
    g.fillStyle="#ffdf77";g.fillRect(mast-9,-75,18,34);
    g.fillStyle="#fffbbe";g.fillRect(mast-4,-73,8,30);
    g.fillStyle="#612734";
    for(const y of [-81,-39])g.fillRect(mast-10,y,20,6);
    g.lineWidth=4;g.strokeStyle="#522b29";
    g.beginPath();g.moveTo(-129,-21);
    g.lineTo(-192-27*cos(t*2),35+7*sin(t*2));g.stroke();
    g.restore();
  }
  function passing(g,art,cam,t) {
    if(cam>1470 || cam+1280<1200)return;
    g.save();
    g.translate(1346-cam,402);
    g.scale(.148,.138);
    const u=(t*.088+.12)%1;
    reflection(g,art.fair,t,u,true);
    boat(g,t,u,true);
    g.restore();
  }
  function river({g,art,box,oval,f,kind,t,pos,still}) {
    const wake=kind==="moonWake";
    // Hold the two halves until the player looks up. Continue from the
    // exact position of the last drag, even at the edge of the target.
    const age=f.phase-(f.crossing??f.phase);
    const start=f.bow??pos;
    const middle=start+(.695-start)*ease(age/1.2);
    const bow=kind==="bridgeLight"?(still?.64:.44+.25*ease(f.age/1.45)):
      kind==="roundMoon"?(still?1.68:.69+.99*ease(f.age/2.51)):
      kind==="moonBoat"?pos:still?(wake?.695:1.68):
      wake?middle:middle+(1.68-middle)*ease(f.age/2.75);
    if(art.fair)g.drawImage(art.fair,-580,-143,2160,720);
    const water=g.createLinearGradient(0,232,0,540);
    water.addColorStop(0,"#22366200");water.addColorStop(.12,"#233867");
    water.addColorStop(.52,"#234977");water.addColorStop(1,"#0d223d");
    box(0,232,1280,488,0,water);
    for(let i=0;i<420;i++){
      const y=(i*67.71)%290,x=(i*384.41)%1290;
      const a=sin(2*t+i*6.23);
      const lit=Math.abs(sin(x*.023))<.22;
      oval(x+7*a,253+y,3+7*(1+sin(i*12.1)),1+.7*a,
        lit?(i%2?"#ffbb668a":"#ffdc9787"):(i%2?"#558ac599":"#132d558b"),.04*a);
    }
    g.save();
    g.translate(640,352);
    reflection(g,art.fair,t,bow,false);
    if(bow<1.68)boat(g,t,bow,false);
    g.restore();
    // Bounce the lanterns on the banks in narrow, wind-ruffled streaks.
    for(const [x,span] of [[68,175],[210,126],[317,82],[1018,102],[1152,137],[1254,176]]) {
      pool(g,x,280,span,"#f08b2f41");
      for(let j=0;j<49;j++){
        const k=j/49, wobble=sin(4*t+2*j+x);
        const y=261+k*span;
        const dx=19*sin(j*3.74)+9*wobble;
        g.globalAlpha=(1-k)*(.62+.32*wobble);
        oval(x+dx,y,10+8*cos(j*4.1+t),1.8,j%3?"#ef9755":"#fff2b1");
      }
      g.globalAlpha=1;
    }
  }
  function hands({g,art,f,kind,layer,hand,t,pos,still,box}) {
    const reach=kind==="moonReach"?ease((pos-.18)/.525):1;
    box(0,0,1280,720,0,"#07133355");
    const breath=sin(t*2.2);
    pool(g,636,250,440,"#ffbc5355");
    // Match the cuffs from the snowy rail. The hand shot replaces the
    // portraits, whose fingers are still wrapped around the backpack straps.
    layer(640,316+2.7*breath,.86,-.12,()=>{
      hand(-117,-121,false,.98,-.34,false,true);
      const squeeze=still || kind==="moonReach"?0:sin(PI*ease(f.age/1.35));
      hand(-261+376*reach,-14-63*reach+5*squeeze,true,.86,.14+.39*reach+.012*squeeze,false,true);
    });
  }
  function pair({g,art,f,b,t,kind,pos,layer,oval,still}) {
    const ask=kind==="moonAsk", watch=kind==="moonWatch";
    const together=watch?ease((pos-.18)/.38):ask?0:1;
    const nod=still?0:sin(PI*ease(f.age/1.46));
    const he=b.who==="时屿", she=b.who==="寻枝";
    const down=ask?0:together;
    const gap=ask?305:394-163*together;
    const breath=2.3*sin(2.13*t);
    const speaking=still?0:ease((1.3-f.age)/.35)*Math.max(0,.55*sin(16*f.age)+.45*sin(23*f.age));
    pool(g,669,228,590,"#ffb65542");
    if(art["view-shiyu"])layer(ask?915:650,78-breath+7*nod*he,.79,(ask?-.04:.063)*down-.041*nod,()=>{
      if(!ask)g.scale(-1,1);
      g.translate(-206,0);
      g.drawImage(art["view-shiyu"],0,0,396,1008);
      Traveller.profileExpression(g,ask?.7*nod:.8*down,ask?.25:.76,still?0:Traveller.blink(t,true));
      if(he)oval(96,230,9,4*speaking,"#894433",-.1);
    });
    if(art.dawn)layer(640-gap,122+breath+6*nod*she,.76,.095*down+.034*nod,()=>{
      g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
      const blink=still?0:Traveller.blink(t);
      Traveller.eyelid(g,blink,98,176,2.03);
      Traveller.eyelid(g,blink,137,174,1.03);
      if(she)oval(119,228,10,3.6*speaking,"#914839",.08);
      pool(g,82,206,29,"#e26a4940");
    });
  }
  function paint(kit) {
    if(kit.f.item?.id!=="R7")return;
    if(["moonBoat","moonWake","moonStill"].includes(kit.kind))river(kit);
    else if(kit.kind==="moonReach" || (kit.kind==="moonRest" && kit.v.moon===0))hands(kit);
    else pair(kit);
  }
  return {paint,passing,river};
})();
StoryArt.painters.push(MoonBridge.paint);
