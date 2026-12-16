"use strict";
// Coordinates are in the original 1280 × 720 stage, measured from the road's left edge.
const Spring = (() => {
  const layers = ['sky','cloud','peaks','shore','lake','sail','verge','hydrangeas','cosmos','bough','veil','crown','rope','seat','lane','shops','stop','traveller'];
  const trees = [
    // tree, trunk x, height, mirrored, root plane, fraction of width to trunk
    ['veil',-110,392,false,556,.46],
    ['bough',84,632,false,577,.247],
    ['veil',911,414,false,560,.46],
    ['crown',1212,348,true,551,.48],
    ['bough',1368,535,false,573,.247],
    ['veil',2284,477,true,564,.46],
    ['crown',3156,546,false,566,.48],
    ['veil',4018,526,true,561,.46]
  ];
  const bank = [
    ['hydrangeas',50,569,490,75], ['verge',402,558,564,50],
    ['verge',738,555,562,68,true],['hydrangeas',904,567,313,51,true],
    ['verge',1177,560,610,72],['hydrangeas',1334,566,410,59],
    ['verge',1588,551,402,52],['verge',1820,551,415,31,true],
    ['verge',2112,554,430,39],['hydrangeas',2254,564,405,69,true],
    ['verge',2393,569,335,49],['verge',3113,568,356,54],
    ['verge',3977,564,469,68,true]
  ];
  // Near foliage is composed in its own, faster coordinate system.
  const garden = [
    ['hydrangeas',-36,769,761,169],['cosmos',406,760,692,103],
    ['verge',773,753,638,82],['cosmos',1155,759,770,147,true],
    ['hydrangeas',1468,778,588,137,true],['cosmos',1715,754,542,99],
    ['verge',2080,758,652,97],['cosmos',2588,752,835,147],
    ['hydrangeas',3010,764,597,136],['verge',3443,741,625,76,true],
    ['cosmos',3899,750,732,121,true],['hydrangeas',4318,770,728,155],
    ['cosmos',4764,768,675,154]
  ];
  const steps=[4,5,6,3,7,8,9,2], sprint=[10,11,12,13,14,15,16,17];
  const particles=Array.from({length:64},(_,i)=>({x:(i*331.3)%1540,y:(i*73.9)%750,r:1.5+(i*7%10)*.34,p:i*1.7}));
  const glints=Array.from({length:68},(_,i)=>({x:(i*267.63)%1580,y:410+((i*73.9)%132),p:i*2.8}));
  const W=1280,H=720;
  let g,art;
  function stamp(name,x,base,w,h,flip=false) {
    const im=art[name];
    if(!im||x+w/2<0||x-w/2>W)return;
    if(flip){
      g.save();g.translate(x,base);g.scale(-1,1);
      g.drawImage(im,-w/2,-h,w,h);g.restore();
    }else g.drawImage(im,x-w/2,base-h,w,h);
  }
  function shadow(x,y,rx,ry,alpha=.35) {
    if(x+rx<0||x-rx>W)return;
    g.save();g.translate(x,y);g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba(42,29,56,'+alpha+')');grad.addColorStop(1,'rgba(42,29,56,0)');
    g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
  }
  function distant(cam,t,high) {
    // Fixed overscan on both ends prevents the sky and peaks wrapping on a pan.
    stamp('sky',720-cam*.045,409,1450,410);
    stamp('cloud',1110-cam*.105+Math.sin(t*.043)*70,197,620,164);
    stamp('cloud',197-cam*.105+Math.sin(t*.05)*44,183,585,145,true);
    stamp('peaks',555-cam*.075,430,1910,347,true);
    const hills= -cam*.265, width=1660, line=392;
    stamp('lake',1041-cam*.293,577,2090,187,true);
    g.save();g.translate(0,line*2);g.scale(1,-1);g.globalAlpha=.22;
    stamp('shore',hills+width/2,line,width,68);
    stamp('shore',hills+width*1.5-1,line,width,68,true);
    g.restore();
    stamp('shore',hills+width/2,line+2,width,190);
    stamp('shore',hills+width*1.5-1,line+2,width,190,true);
    const haze=g.createLinearGradient(0,249,0,425);
    haze.addColorStop(0,'#d1edff00');haze.addColorStop(.81,'#d1edff35');haze.addColorStop(1,'#e4ffff00');
    g.fillStyle=haze;g.fillRect(0,249,W,176);
    stamp('sail',624-cam*.32+24*Math.sin(t*.046),432+Math.sin(t*1.3),35,32,true);
    stamp('sail',1330-cam*.37-41*Math.sin(t*.035),477+Math.sin(t*1.1),88,82);
    g.fillStyle='#fffdeb';
    for(let i=0;i<(high?68:36);i++){
      const f=glints[i],a=Math.sin(f.p+t*1.93);
      if(a<.3)continue;
      const x=(f.x+1580-cam*.34+t*2)%1580-120;
      g.globalAlpha=(a-.3)*.88;
      g.fillRect(x,f.y,3+8*a,1.2);
      if(i%6===0)g.fillRect(x+4,f.y-2,1.4,5);
    }
    g.globalAlpha=1;
  }
  function path(cam) {
    // The two ends of the ground tile are blended offline. Snap only its joins.
    const startY=540,period=1000;
    g.fillStyle='#e9c490';g.fillRect(0,startY,W,H-startY);
    if(art.lane) for(let x=-(cam%period);x<W;x+=period){
      g.drawImage(art.lane,x,startY,period+.7,193);
    }
    for(const [name,trunk,h,flip,base,anchor] of trees) {
      const im=art[name];if(!im)continue;
      const w=h*im.naturalWidth/im.naturalHeight,x=trunk-cam;
      shadow(x+44,base-8,166,19,.48);
      stamp(name,x+(flip?-1:1)*w*(.5-anchor),base,w,h,flip);
    }
    shadow(2760-cam,560,550,31,.64);
    shadow(3590-cam,565,589,33,.7);
    stamp('shops',2731-cam,567,870,413);
    stamp('stop',3554-cam,569,909,371);
    stamp('rope',631-cam,552,390,70,true);
    stamp('rope',1933-cam,554,429,70);
    for(const [name,x,base,w,h,flip] of bank)stamp(name,x-cam,base,w,h,flip);
    for(const x of [274,1720]){
      shadow(x+9-cam,571,102,13);
      stamp('seat',x-cam,576,152,85);
    }
    for(const x of [825,2167,3126]){
      shadow(x+12-cam,577,44,8);
      stamp('lamp',x-cam,577,44,184);
    }
    stamp('planter',3032-cam,580,65,47);
    // Irregular leaves at the base of the trees soften the back edge of the path.
    for(const x of [110,930,1332,2253,3157,3990]){
      stamp('verge',x-cam,580,269,35,true);
    }
  }
  function avatar(x,face,motion,running,t,idleTime) {
    const im=art.traveller;if(!im)return;
    const step=Math.floor(motion)%8;
    const frame=motion?(running?sprint:steps)[step]:(idleTime%15>11.6?1:0);
    const size=130,feet=616;
    shadow(x+18,feet,57,8,.28);shadow(x,feet,29,5,.5);
    g.save();g.translate(x,feet);g.scale(face,1);
    const breath=motion?0:Math.sin(t*2.8)*.85;
    g.drawImage(im,frame%6*240,Math.floor(frame/6)*230,240,230,-size*120/230,-size*226/230-breath,size*240/230,size+breath);
    g.restore();
  }
  function petals(cam,t,high) {
    for(let i=0;i<(high?64:34);i++){
      const p=particles[i],x=((p.x+t*16+Math.sin(t*.55+p.p)*47-cam*(.38+i%4*.25))%1540+1540)%1540-120,
        y=(p.y+t*(17+i%8))%750-15;
      if(x<-10||x>W+10)continue;
      g.save();g.translate(x,y);g.rotate(t*.69+p.p);
      g.scale(p.r,p.r*(.26+.6*Math.abs(Math.sin(t*1.5+p.p))));
      g.fillStyle=i%3===0?'#fff7f2e0':i%3===1?'#ff9daecc':'#ffcbdced';
      g.beginPath();g.moveTo(-1.4,0);g.bezierCurveTo(-.6,-.85,.7,-1.2,1.21,-.3);g.lineTo(.84,0);g.lineTo(1.27,.28);g.bezierCurveTo(.5,1.15,-.7,.88,-1.4,0);g.fill();g.restore();
    }
  }
  function draw(ctx,images,cam,t,s,face,motion,running,idleTime) {
    g=ctx;art=images;
    const scale=g.canvas.width/W;
    g.setTransform(scale,0,0,scale,0,0);
    const high=s.quality==='high';
    g.fillStyle='#bde3f4';g.fillRect(0,0,W,H);
    distant(cam,t,high);
    path(cam);
    avatar(s.x-cam,face,motion,running,t,idleTime);
    for(const [name,x,base,w,h,flip] of garden)stamp(name,x-cam*1.23+Math.sin(t*1.31+x)*1.6,base,w,h,flip);
    petals(cam,t,high);
  }
  return {draw,layers};
})();
