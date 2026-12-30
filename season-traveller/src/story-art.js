"use strict";
const StoryArt=(()=>{
  const painters=[Neighbors.paint];
  function draw(g,f,art,s,still) {
    const b=f.beat,kind=b.art,v=f.values,pos=f.position;
    const t=still?0:f.phase,u=still?1:Journey.ease(f.age/1.25);
    const x=256+768*pos;
    const ink="#684531",paper="#fff0c8",teal="#226064";
    g.save();
    g.scale(g.canvas.width/1280,g.canvas.height/720);
    g.textAlign="center";
    g.lineCap=g.lineJoin="round";
    function box(x,y,w,h,r,color) {
      g.fillStyle=color;
      g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
    }
    function oval(x,y,w,h,color,angle=0) {
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,angle,0,2*Math.PI);g.fill();
    }
    function line(color,width,...p) {
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(p[0],p[1]);
      for(let i=2;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
      g.stroke();
    }
    function text(str,x,y,size,color=ink) {
      g.fillStyle=color;g.font="bold "+size+"px 'Noto Serif CJK SC',serif";g.fillText(str,x,y);
    }
    function layer(x,y,k,angle,fn) {
      g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);fn();g.restore();
    }
    function hand(x,y,flip=false,k=.55,angle=0,point=false,extend=false) {
      if(!art.packing)return;
      layer(x,y,k,angle,()=>{
        if(flip) g.scale(-1,1);
        g.translate(point?-322:-902,point?-24:-152);
        if(extend&&!point){
          g.save();g.clip(OpeningArt.sleeve);
          g.translate(1001,721);g.transform(1,0,-.26,-7.2,0,0);
          g.drawImage(art.packing,1004,681,236,42,0,0,262,42);g.restore();
        }
        g.clip(point?OpeningArt.point:OpeningArt.pinch);
        g.drawImage(art.packing,0,0);
      });
    }
    function pair(gap=285,y=122,scale=.74,child=false) {
      const girl=b.who?.includes("寻枝"),boy=b.who?.includes("时屿");
      const smile=kind==="laugh"||kind==="together"||(b.smile && kind!=="look");
      const nod=Math.sin(u*Math.PI);
      const breathing=Math.sin(t*2)*2;
      // A syllable envelope settles well before the next quiet beat.
      const words=typeof b.line==="string"?b.line.length:12;
      const speaking=still?0:Math.min(1,f.age*9)*Math.min(1,Math.max(0,(words*.135+.25-f.age)*6));
      const mouth=speaking*Math.max(0,Math.sin(18*f.age)*.6+Math.sin(11*f.age)*.42);
      const listening=kind==="quiet"||kind==="look";
      const settle=still?0:Math.sin(Math.min(1,f.age/1.6)*Math.PI);
      layer(640-gap,y+breathing+(girl?nod*9:0),scale,((girl?.036:0)*nod),()=>{
        if(child && art.childhood) g.drawImage(art.childhood,80,0,550,1024,-250,0,430,800);
        else if(art.dawn) {
          g.drawImage(art.dawn,smile?724:0,0,724,724,-362,0,724,724);
          if(!smile&&!still){
            Traveller.eyelid(g,Traveller.blink(t),98,176,2.03);
            if(girl&&mouth>.04)oval(119,228,10,3.7*mouth,"#8b4335",.08);
          }
        }
      });
      const caught=kind==="look" && b.smile;
      const tilt=caught && !v.look ? -.10*(still?1:u) : boy?-.035*nod:listening?-.06*settle:0;
      layer(640+gap,y-(b.peak?0:29)-breathing+(boy?nod*14:0),scale,tilt,()=>{
        if(child && art.childhood) {
          g.scale(-1,1);g.drawImage(art.childhood,930,54,400,960,-170,0,320,768);
        } else if(art["view-shiyu"]) {
          g.drawImage(art["view-shiyu"],-206,0,396,1008);
          g.save();g.translate(-206,0);
          const gaze=kind==="look" ? (caught&&!v.look?u:1) : 0;
          Traveller.profileExpression(g,gaze,caught?u:0,still||caught?0:Traveller.blink(t,true));
          if(boy&&mouth>.04)oval(96,230,10,4*mouth,"#904431",-.13);
          g.restore();
          if(listening&&boy)oval(-70,197,27,12,"rgba(219,94,67,"+(.09+.12*settle)+")");
        }
      });
    }
    function sail(cx,cy,k=1) {
      layer(cx,cy,k,0,()=>{
        line("#875530",5,0,-104,0,0);
        g.fillStyle="#fff8db";g.beginPath();g.moveTo(-4,-99);g.lineTo(-72,-10);g.lineTo(-4,-12);g.fill();
        g.fillStyle="#f1bb79";g.beginPath();g.moveTo(6,-86);g.lineTo(49,-8);g.lineTo(6,-11);g.fill();
        line("#624133",13,-77,0,-55,16,43,16,67,0,-77,0);
      });
    }
    function snail(cx,cy,k=1) {
      layer(cx,cy,k,0,()=>{
        oval(0,0,72,14,"#b57b44");
        oval(52,-18,18,31,"#dbab63",.32);
        for(const i of [-1,1]) {
          line(ink,3,54,-31,60+i*14,-62+Math.sin(3*t)*4);
          oval(60+i*14,-62+Math.sin(3*t)*4,5,6,ink);
        }
        oval(-13,-35,43,41,"#854126");oval(-13,-36,39,37,"#d58549");
        g.beginPath();
        for(let i=0;i<14;i+=.1)g.lineTo(-14+2.45*i*Math.cos(i),-36+2.45*i*Math.sin(i));
        g.lineWidth=5;g.strokeStyle="#f6c37d";g.stroke();
      });
    }
    function bowl(color="#797e76",magic=false) {
      oval(640,396,246,98,"#39282255");
      box(404,297,472,145,70,color);oval(640,326,243,121,"#fcdfb5");
      oval(640,326,224,105,"#6fbbc9");
      for(const i of [-1,1]){
        line(ink,7,640+i*209,326,640+i*243,326);
        line(ink,7,640,326+i*94,640,326+i*121);
      }
      if(magic){
        if(kind==="ripple"){
          line("#b34b3c",10,490,353,565,321,640,313,715,321,790,353);
          line(ink,4,652,315,652,261);
          oval(652,264,53,16,"#ffca42");
        }
        const r=still?.8:Math.max(.05,1-Math.abs(1-Math.min(2,f.age*1.35)));
        g.beginPath();g.ellipse(640,326,205*r,93*r,0,0,Math.PI*2);
        g.strokeStyle="#fff9cd";g.lineWidth=5;g.stroke();
        if(still)for(const q of [-1,1])line("#fff9cd",6,640+148*q,291,640+123*q,322,640+148*q,353);
      }
    }
    function frame(cx,cy,leaf=false) {
      layer(cx,cy,1,-.045,()=>{
        g.strokeStyle=leaf?"#597942":"#dca365";g.lineWidth=28;
        g.strokeRect(-182,-119,364,238);
        g.strokeStyle="#fff0c6";g.lineWidth=3;g.strokeRect(-171,-108,342,216);
        hand(-184,84,true,.55,.25);hand(184,84,false,.55,-.25);
      });
    }
    const bg=art[b.back||s.area];
    if(bg && (s.area!=="road"||b.back) && !b.useWorld) {
      const width=720*bg.width/bg.height;
      g.drawImage(bg,Math.min(0,Math.max(1280-width,640-s.x)),0,width,720);
    } else g.drawImage(f.bg,0,0,1280,720);
    const shade=g.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,"#0d27376e");shade.addColorStop(.33,"#142e3114");shade.addColorStop(.64,"#132e4144");shade.addColorStop(1,"#081e30f9");
    g.fillStyle=shade;g.fillRect(0,0,1280,720);
    if(kind==="quiet" && /^F/.test(f.item?.id)) LastLight.faces({g,f,art,layer,oval,still});
    else if(kind==="pair"||kind==="quiet"||kind==="laugh") pair(kind==="quiet"?210:270);
    if(kind==="child") {
      box(0,0,1280,720,0,"#ffc26442");pair(175,126,.8,true);
      box(533,78,214,46,22,"#553d30cd");text("那年 · 六岁",640,110,24,paper);
    }
    if(kind==="summit") {
      const cx=b.options?640:x;
      const cy=b.options?266:404-210*pos;
      if(art["view-shiyu"])g.drawImage(art["view-shiyu"],b.options?574:552-199*u,v.mountain?202:128,160,405);
      frame(cx,cy);
    }
    if(["paper","window","leaf","together"].includes(kind)) {
      if(kind==="together") pair(128,158,.63);
      const cx=kind==="together"?490+150*u:b.target!=null?x:640;
      if(kind==="paper" && s.area==="creek") {
        oval(462,370,58,19,"#ffcc51");line(ink,5,462,387,462,439);
      } else if(kind!=="paper" && kind!=="together") {
        const sailChosen=kind!=="leaf"&&v.window;
        const center=b.target!=null?256+768*b.target:640;
        if(sailChosen) sail(center+Math.sin(t)*28,351,.98);
        else {
          oval(center,401,141,22,"#efdca4");
          g.beginPath();g.moveTo(center-131,400);g.quadraticCurveTo(center,221,center+131,400);
          g.lineWidth=14;g.strokeStyle="#75492c";g.stroke();
          snail(center+35*Math.sin(t*.65),310,.85);
        }
      }
      frame(cx,kind==="paper"?447-pos*252:315,kind==="leaf");
      if(kind==="together")hand(378+u*62,517,true,.42,.38,true);
    }
    if(kind==="cake"||kind==="slice") {
      const cut=640+((v.berry??1)-1)*83;
      oval(640,420,399,84,"#72523b");oval(640,400,357,71,"#fdf4de");
      for(const i of [-1,1]) {
        g.save();g.translate(kind==="slice"?i*42*u:0,0);
        g.beginPath();g.rect(i<0?290:cut,70,i<0?cut-290:1000-cut,430);g.clip();
        box(383,266,514,150,35,"#e4ac68");box(383,334,514,22,8,"#fff0d8");
        oval(640,270,258,77,"#fff5dc");
        for(let j=0;j<18;j++)oval(398+j*28.5,271+68*Math.sin(j*Math.PI/17),16,13,"#ffdab9");
        oval(640,245,48,45,"#cf4140");oval(640,210,37,11,"#567944",.3);
        for(let j=0;j<12;j++)oval(612+j%4*18,231+Math.floor(j/4)*15,2,4,"#ffe08e");
        g.restore();
      }
      if(kind==="cake"){line("#ded8c9",12,cut,190,cut,361);line(ink,17,cut,117,cut,195);}
    }
    if(kind==="bowl"||kind==="ripple") bowl("#787268",kind==="ripple");
    if(kind==="ticket"||kind==="pass") {
      const cx=b.target!=null?x:640;
      layer(cx,306,1,-.07,()=>{
        box(-246,-111,492,222,12,paper);
        line("#c68957",2,-222,-79,216,-79);
        text(kind==="pass"?"寻枝专用，坐前排":"四季湖渡船　春谷 → 夏屿",30,-32,29);
        if(kind==="pass") (v.window?sail:snail)(0,71,.77);
        else for(let j=0;j<5;j++) oval(-168+19*Math.sin(j*1.257),25+19*Math.cos(j*1.257),16,17,teal);
        hand(185,99,false,.56,-.27);
      });
    }
    const kit={g,f,art,s,b,kind,v,pos,t,u,x,ink,paper,teal,box,oval,line,text,layer,hand,pair,sail,snail,bowl,frame,still};
    for(const paint of painters) paint(kit);
    if(b.target!=null) {
      line("#163943bb",14,256,483,1024,483);
      line("#ffe097",10,256+768*b.target-73,483,256+768*b.target+73,483);
      oval(x,483,13,13,"#fff8eb");oval(x,483,6,6,teal);
    }
    g.restore();
  }
  return {draw,painters};
})();

// A negative silhouette cast on sailcloth. Wrists, jaw and ears move independently.
StoryArt.painters.push(({g,f,art,s,b,kind,v,pos,t,u,x,ink,paper,teal,box,oval,line,text,layer,hand,pair,sail,snail,bowl,frame,still})=>{
  const dusk="#222037",cream="#fff6d6";
  function dog(cx,cy,size,mouth,tilt=0) {
    layer(cx,cy,size,tilt,()=>{
      line(dusk,62,-129,199,-32,49,4,6,116,-2);
      line(dusk,34,-8,26,95,24+mouth);
      oval(0,0,65,53,dusk);oval(134,-11,18,16,dusk);
      oval(24,-17,8,7,paper);
      for (const i of [0,1]) {
        const lift=kind==="belch"?Math.max(0,2*u-1):.8;
        layer(-47+44*i,-30,1,-.18-lift*.38+i*.21+.09*Math.sin(4*t),()=>{
          line(dusk,26,-86,150,-47,77,0,9,-2,-51);
          line(dusk,23,-9,-20,-35,-39);
        });
      }
    });
  }
  if(["shadow","giant","socks","sailcloth","feast","belch","puppy","fingers","eyes"].includes(kind)){
    const glow=g.createRadialGradient(0,0,10,0,0,600);
    glow.addColorStop(0,"#fffddc");glow.addColorStop(1,"#ca7841");
    layer(640,280,1,kind==="socks"?-.105:0,()=>{
      box(-490,-201,980,417,6,glow);
      for(let i=0;i<=10;i++)line("#a275531a",5,-478+95*i,-191,-451+95*i,207);
      line(ink,12,-525,-203,525,-203);
      if(kind==="socks")for(let i=0;i<5;i++) {
        const h=b.drop?145+u*(40+i*14):152;
        line(i%2?"#49768a":cream,34,i*150-330,h,i*150-332,h+55,i*150-365,h+58);
      }
    });
    if(kind==="eyes"||kind==="fingers") {
      const a=kind==="eyes"?445:475+123*u;
      hand(a,316,true,.92,-.79,true);hand(698,312,false,.84,.82,true);
      for(const i of [0,1]){oval(788+33*i,430,12,17,cream);oval(783+33*i,431,6,10,dusk);}
      if(kind==="fingers"&&v.touch)dog(a-91,323,.68,10,.09*Math.sin(5*t));
    }
    if(kind==="giant")dog(580,280,.35+1.05*(b.target?pos:.86),30+12*Math.sin(7*t));
    if(kind==="shadow"||kind==="puppy"){
      const dx=b.target?(Math.abs(pos-.58)<.1?.58:pos):.55;
      layer(640,312,1,0,()=>{
        if(kind==="puppy"&&!b.turn)g.scale(-1,1);
        dog(768*(dx-.5),0,1,b.open||b.turn?42:8,.24*(dx-.5));
      });
      if(b.turn)text("开饭啦！",970,154,34);
    }
    if(kind==="feast"||kind==="belch") {
      const closing=kind==="belch";
      dog((b.target?x:778)-134,305,1,closing?3:58);
      const k=closing?Math.max(.18,1-u):1;
      layer(804-(closing?u*139:0),closing?320-112*u:320,k,-.18,()=>{
        if(v.dog){box(-43,-53,86,58,16,dusk);line(dusk,13,-66,0,66,0);}
        else {oval(0,0,40,40,closing?"#f9ac2d":"#cf8e43");oval(-8,-7,26,26,"#fff6c4");}
      });
    }
  }
  if(kind==="display"||kind==="reefFrame"){
    const cx=b.target?x:640;
    if(v.window)sail(640+45*Math.sin(t),375,1.3);
    else snail(620+57*(b.flip?u:0),375,1.14);
    if(kind==="display"){
      dog(cx-53,258,.43,23);
      if(v.dog) {box(cx-66,187,49,31,5,teal);line(teal,7,cx-80,216,cx-12,216);}
      else oval(cx+36,244+12*Math.sin(t*3),19,19,"#ffdc54");
      oval(cx+117,378,27,12,"#ef9694",-.58);
    } else if(!v.window) {box(662,218,111,58,3,paper);text(b.flip?"改道":"晚点",718,258,31);}
    frame(cx,308);
    return;
  }
  if(kind==="copper") {bowl("#965329",true);line("#efbd69",5,573,429,586,446,580,469);}
  if(kind==="rain"||kind==="steps"){
    box(0,0,1280,720,0,kind==="steps"?"#71cdcf88":"#19335565");
    const wet=kind==="rain"&&(b.target==null||pos<.55);
    if(wet)for(let i=1;i<120;i++){
      const y=(129*i+t*530)%700;
      line("#b8eafb9f",2,i*109%1280,y,i*109%1280-7,y+37);
    }
    for(let i=0;i<4;i++){
      g.beginPath();g.ellipse(610+i*23,406,77+i*51+(wet?17*Math.sin(t*4):0),12+12*i,0,0,7);
      g.strokeStyle="#ccefffa3";g.lineWidth=4;g.stroke();
    }
    if(b.flag&&v.peek)layer(640,376,1,(1-u)*.47,()=>{
      line(ink,6,0,0,0,-144);box(0,-144,92,49,1,"#df5532");
    });
    if(b.target!=null)hand(x,306,true,.86,-.26,true);
  }
  if(kind==="invite"){
    layer(640,291,1,-.055,()=>{
      box(-284,-150,568,300,8,paper);
      text("珊瑚浅湾　·　邀 请 券",0,-88,32);
      ["根据本地的气候","如果这位旅客没有别的安排"].forEach((l,i)=>{
        text(l,0,-19+i*55,25);line("#904a2b",3,-168,-26+i*55,183,-34+i*55);
      });
      text("寻枝，明天一起出来好吗？",0,101,28,teal);
      hand(230,129,false,.63,-.24);
    });
  }
  if(kind==="portrait"){
    const cx=640+((v.crop??1)-1)*102;
    box(0,0,1280,720,0,"#36647457");
    if(art.crew)layer(cx,99+(v.laugh&&!b.straight?35*(1-u):0),2.67,b.straight?0:.05*Math.sin(u*3),()=>{
      g.drawImage(art.crew,490,0,170,195,-88,0,170,195);
      if(!b.straight) {
        if(!v.laugh){
          g.beginPath();g.moveTo(-7,65);g.quadraticCurveTo(0,68,7,65);g.quadraticCurveTo(0,73,-7,65);
          g.fillStyle="#914933";g.fill();
          line("#fff1d9",1.1,-4,66.6,0,67.1,4,66.6);
        }
        if((v.laugh&&u<.5)||Math.sin(t*2.25)>.987)
          for(const i of [-1,1]){oval(10*i,50,5,3,"#e3ac81");line(ink,1,10*i-4,50,10*i,51,10*i+4,49);}
      }
    });
    if(!b.clean)for(const i of [-1,1])for(const j of [-1,1])
      line(cream,5,640+i*233,287+j*186,640+i*286,287+j*186,640+i*286,287+j*134);
  }
  if(kind==="sand"||kind==="shoes")Sandbar.closeup({g,b,v,f,t,still,oval,line,layer,hand});
  if(kind==="flies"||kind==="look"||b.poem==="summer") {
    box(0,0,1280,720,0,"#10293aad");
    const torch=kind==="flies" && b.key!=="look";
    if(torch) {
      // The single light above the reeds remains visible outside the beam.
      const beam=g.createRadialGradient(730,420,34,730,420,242);
      beam.addColorStop(0,"#fffed678");beam.addColorStop(.76,"#fff9c42e");beam.addColorStop(1,"#fff9c400");
      box(0,0,1280,720,0,beam);
      const x=397+14*Math.sin(t*1.3),y=446-97*u+6*Math.cos(2*t);
      Weather.spark(g,x,y,26,.8,true);
      oval(x,y,3,3,"#fff7a8");
      return;
    }
    const released=b.poem==="summer";
    if(released) {
      // Keep the same lights as the repeatable 引萤 scene on this shore.
      g.save();g.translate(0,-106);
      Moments.fireflies(g,still?3.15:Math.min(f.age,6.3),640);
      g.restore();
    }
    if(kind==="look" && !v.look){
      // Looking straight down, only water can be behind the reflection.
      const lake=art.shoal;
      if(lake)g.drawImage(lake,lake.width*.22,lake.height*.54,lake.width*.42,lake.height*.23,0,0,1280,720);
      box(0,0,1280,720,0,"#12234188");
      g.save();
      g.translate(0,593+3*Math.sin(t*1.8));g.scale(1,-.92);
      g.globalAlpha=.86;
      pair(203,79,.97);
      g.restore();
      box(0,0,1280,720,0,"#14416b38");
      for(let i=0;i<36;i++){
        const cx=i*307%1250+28*Math.sin(t+i),cy=i*67%434+63;
        oval(cx,cy,28+16*Math.sin(t+i*2),1.2,"#c4fcff7a");
      }
      for(let i=0;i<3;i++){
        const wave=(t*.34+i/3)%1;
        g.beginPath();g.ellipse(640,446,50+340*wave,14+36*wave,0,0,Math.PI*2);
        g.strokeStyle="rgba(184,244,255,"+(.54*(1-wave))+")";g.lineWidth=2;g.stroke();
      }
    } else if(kind==="look")pair(195,105,.88);
    if(b.key==="look"){
      pair(213,126,.81);
      const light=547+14*Math.sin(t*2);
      // Pivot his forearm about the near elbow. Trim the atlas at the
      // wrist so the rolled shirt cuff belongs to his own costume.
      if(art.packing)layer(729,459,.48,-.23-.21*u,()=>{
        g.translate(-322,-646);
        g.beginPath();g.rect(0,0,476,530);g.clip();g.clip(OpeningArt.point);
        g.drawImage(art.packing,0,0);
      });
      if(art.packing)layer(729,459,1,-.23-.21*u,()=>{
        const sleeve=g.createLinearGradient(-51,0,59,0);
        sleeve.addColorStop(0,"#bd906c");sleeve.addColorStop(.55,"#fce1b1");sleeve.addColorStop(1,"#bf885d");
        line("#926147",105,8,-25,10,35,38,108,76,142);
        line(sleeve,100,8,-25,10,35,38,108,76,142);
        line("#896050",31,-32,-55,7,-61,51,-57);
        line(sleeve,27,-32,-55,7,-61,51,-57);
        line("#ffebc6",3,-34,-64,7,-71,51,-67);
      });
      oval(light,141,23,23,"#ffe47642");oval(light,141,6,6,"#fff7a8");
    }
    for(let i=0;i<47;i++){
      const lift=released&&!still?Journey.ease((f.age-.019*i)/1.75):1;
      if(!lift)continue;
      const cx=(i*377)%1240+19*Math.sin(t+i);
      const cy=507+((i*103)%390-421)*lift+29*Math.sin(i+t*.7);
      if((kind==="look"||b.key==="look") && cx>406 && cx<873 && cy>142)continue;
      oval(cx,cy,14*lift,14*lift,"#e5ff7926");oval(cx,cy,3*lift,3*lift,"#fff993");
    }
  }
});
StoryArt.painters.push(({g,f,art,s,b,kind,v,pos,t,u,x,ink,paper,teal,box,oval,line,text,layer,hand,pair,sail,snail,bowl,frame,still})=>{
  const gold="#e4a645",red="#ac462e",skin="#f2bd91";
  function palm(cx,cy,k,flip,fill=skin) {
    layer(cx,cy,k,flip?.15:-.15,()=>{
      if(flip)g.scale(-1,1);
      line(fill,87,0,255,-8,32);
      oval(0,0,69,85,fill);
      line(fill,33,39,3,74,-24,92,-50);
      for(let i=0;i<4;i++)line(fill,29,-48+31*i,-34,-61+39*i,-133-[0,36,51,31][i]);
      line("#7a3e254c",3,54,-38,14,-3,6,44);
      line("#7a3e254c",3,-38,-27,1,-22,23,-32);
    });
  }
  function tick(cx,cy,k=1) {line(teal,5*k,cx-17*k,cy,cx-5*k,cy+14*k,cx+23*k,cy-19*k);}
  function envelope(cx,cy,seal) {
    box(cx-190,cy-104,380,208,6,"#fff8e3");
    line("#c99e74",3,cx-187,cy-100,cx,cy+29,cx+187,cy-100);
    if(seal){oval(cx,cy+12,28,28,red);text("屿",cx,cy+21,24,paper);}
  }
  if(["handover","received","card","windPage"].includes(kind)){
    const giving=["handover","received"].includes(kind);
    const taken=kind==="received";
    const cx=taken?631+171*u:giving?378+415*pos:640;
    if(giving)hand(940-100*u,350,false,.85,-.68,true);
    if(kind==="windPage"){
      pair(351,130,.66);
      if(b.cover&&!v.shield)hand(920,250,false,.64,-.24);
    }
    layer(cx,298,giving?.72:1,-.046+.03*Math.sin(t)+(b.wind?.12*Math.sin(u*Math.PI):0),()=>{
      box(-273,-155,546,327,17,"#944f36");
      for(let i=0;i<5;i++)box(-262+i*2,-151-i*2,519,304,8,i%2?"#c8a273":paper);
      const n=b.number??v[b.key]??v.first??v.preview??0;
      const [index,word,doodle]=Letters[n];
      if(!giving) {
        text("第 "+index+" 张　　　　寄往　＿＿＿＿＿＿",0,-107,25);
        line("#bf8c60",2,-219,-78,219,-78);
        text(doodle,0,108,23,red);
        if(b.key==="preview")text("写给时屿",0,50,26,teal);
        else for(let k=0;k<3;k++)text(word.slice(17*k,17*k+17),0,-34+40*k,24);
        if(n===2)snail(197,99,.39);
        if(n===6)palm(182,100,.17,false,teal);
      } else {text("给 时 屿",0,-9,47);text("一共十二张",0,67,26,red);}
      if(!taken || u<.63)hand(-235-(taken?u*266:0),86,true,.73,.24);
      if(giving||kind==="windPage")hand(256+(taken?0:90),83,false,.76,-.28);
    });
  }
  if(kind==="pot"){
    bowl("#a25c34",b.magic);
    for(let i=0;i<7;i++)oval(411+13*i,389+7*i,13,6,gold,.25);
    if(b.magic)layer(630,319,.89,.08*Math.sin(t),()=>{
      for(const j of [-38,38])line(red,13,-145,j,124,j);
      for(let i=-3;i<=2;i++)line(red,8,i*40,-35,i*40,35);
      for(const j of [-1,1])oval(115*j,68,35,12,ink);
    });
  }
  if(kind==="ladder"){
    pair(272,137,.65);
    for(const a of [566,715])line(red,25,a,88,a,550);
    for(let i=0;i<5;i++)line(red,16,566,138+i*86,715,138+i*86);
    const y=b.measure?224:258+158*(.6-pos)-(v.height===1?36:0);
    line(paper,15,454,y,847,b.measure?y-71:y+170*(pos-.32));
    for(let i=0;i<21;i++){const h=y+i*(b.measure?-71:170*(pos-.32))/20;line(ink,2,454+i*19,h+5,454+i*19,h-1);}
    oval(695,414,39,37,ink);for(const j of [-1,1]){oval(695+24*j,382,11,22,ink,j*.24);oval(695+16*j,411,5,5,gold);}
  }
  if(kind==="basket"){
    pair(358,97,.56,true);
    line(ink,6,143,216,x,244,1138,216);
    line(ink,5,x-110,332,x,244,x+110,332);
    box(x-114,322,228,113,37,"#b76a33");
    for(let i=0;i<6;i++)line(gold,4,x-95,334+i*16,x+95,334+i*16);
    box(x-79,294,158,85,3,paper);if(b.check)tick(x,332);else text("放学来不来？",x,347,22);
    hand(x+12,243,false,.46,-.5);
  }
  if(kind==="palm"||kind==="printHands"){
    const gap=b.trace?Math.abs(x-688)*.3:((v.beside||kind==="printHands")?141:27);
    palm(640-gap,335,1.05,true,b.fist?"#ecb082":"#f1b584");
    if(b.reply||b.fist||b.target&&!b.trace){
      const cx=b.target?x:640;
      text(b.reply?["呀","⇆","⌒","笨","寻之","栗","手","高","照","桌","嗨","　"][v.first]:"笨",600,354,58,red);
      if(!b.fist)hand(cx,332,true,.63,-.32,true);
      else for(let i=0;i<4;i++)line(skin,33,550+34*i,184,550+34*i,235+117*u);
    }else{
      palm(640+gap,359,.87,false,b.trace?"#fff6dbba":"#ffdab2");
      if(b.trace)palm(x,325,.56,true,"#28686fa0");
    }
  }
  if(kind==="nuts"){
    box(497,237,286,256,17,"#cc8042");
    for(let i=0;i<(b.last?1:8);i++){
      const cx=536+(i%4)*69;
      oval(cx,240+(i%3)*27,32,33,"#71331b");oval(cx,258+(i%3)*27,27,12,gold);
    }
    text("放 学 以 后",640,385,31,paper);
    hand(b.last&&v.nut===0?826:735,278,false,.67,-.2);
    if(b.split) {oval(533,217,55,25,gold);oval(725,217,32,23,gold);}
  }
  if(kind==="photo"){
    envelope(474,313,false);
    layer(789,267,1,.07,()=>{
      box(-185,-115,370,231,4,"#fffcf5");
      if((b.letter||!v.photo) && f.photo?.naturalWidth)g.drawImage(f.photo,-171,-102,342,192);
      else if(art.crew){box(-171,-102,342,192,2,"#88b7b8");g.drawImage(art.crew,490,0,170,194,-85,-101,170,192);}
      hand(139,101,false,.51,-.4);
    });
  }
  if(kind==="envelope") {envelope(640,307,b.sealed);hand(792,380,false,.58,-.32);}
  if(kind==="draft"){
    box(331,127,618,329,9,paper);
    for(let i=0;i<2;i++) {
      text("明天和我去约会，好吗",589,238+114*i,36-14*i);
      if(b.marks>i)tick(835,225+114*i);
    }
    hand(819,249+(b.marks?111:0),false,.65,-.34,true);
  }
  if(kind==="chairs"){
    oval(640,273,111,52,ink);
    for(const cx of [b.second?540:x,b.second?x:1001]) {
      box(cx-40,257,80,107,12,red);line(ink,14,cx-42,359,cx+42,359);
      for(const i of [-1,1])line(ink,8,cx+i*30,360,cx+i*33,430);
    }
  }
});
StoryArt.painters.push(({g,f,art,s,b,kind,v,pos,t,u,x,ink,paper,teal,box,oval,line,text,layer,hand,pair,sail,snail,bowl,frame,still})=>{
  const red="#a43c31",blue="#34668f",snow="#ecf8ff",amber="#ffd67a";
  const warm="#ffb46d3d";
  function mitten(cx,cy,right) {
    layer(cx,cy,1,right?.53:-.53,()=>{
      const color=(!!v.glove!==right)?blue:red;
      const thread=g.createLinearGradient(-56,0,56,0);
      thread.addColorStop(0,color);thread.addColorStop(.36,color===red?"#d65a41":"#5d99bc");
      thread.addColorStop(1,color);
      oval(0,0,55,78,"#392934");oval(0,0,53,76,thread);
      oval(right?-45:45,24,23,38,color,right?-.49:.49);
      for(let i=-5;i<=5;i++)for(let j=-8;j<7;j++) {
        if((i*9)**2/2500+(j*8)**2/4930<1)
          line("#ffd29133",1.7,i*9-3,j*8-1,i*9,j*8+3,i*9+3,j*8-1);
      }
      box(-56,52,112,39,9,"#a97658");box(-55,51,110,36,9,paper);
      for(let i=-6;i<=6;i++)line("#ca976a99",1.8,7.5*i,56,7.5*i,82);
      for(let i=-2;i<=2;i++)line(paper,3,i*14-6,8,i*14,-2,i*14+6,8);
    });
  }
  if(kind==="scarf") {
    const z=b.target?x:640;
    pair(Math.abs(z-850)*.43+104,138,.65);
    line(red,16,686,301,790,310,819,352,822,427);
    if(b.key==="wave"||!b.target)hand(963,174-50*Math.sin(4*t),false,.61,-.14,true);
    if(v.approach===1)line(ink,23,391,97,391,513);
  }
  if(kind==="cups"){
    oval(640,422,326,53,ink);
    for(const i of [-1,1]){
      const r=b.swap!=null?Math.PI*(b.swap+u):0;
      const cx=640+i*144*Math.cos(r),cy=341+i*68*Math.sin(r);
      oval(cx+73,cy,44,34,paper);oval(cx+73,cy,31,21,ink);
      box(cx-76,cy-47,152,118,31,i>0?paper:"#bfe7eb");
      oval(cx,cy-47,76,29,"#fffbe8");oval(cx,cy-45,69,23,"#ae5322");
      for(let j=0;j<3;j++)for(let k=0;k<11;k++)
        oval(cx+24*j-27+8*Math.sin(t+k*.38),cy-76-11*k,8+k,12,"#fffdee2a");
      if(b.swap==null)text((i===1)!==!!v.drink?"蜂蜜":"橘皮",cx,cy+32,24);
    }
  }
  if(kind==="glass"){
    bowl("#c5e9f1c9",b.borrow&&!v.private);
    if(b.borrow)(v.window?sail:snail)(640,358,.67);
  }
  if(kind==="street"||kind==="shadows"){
    const light=g.createRadialGradient(640,266,65,640,266,490);
    light.addColorStop(0,"#fff6c9");light.addColorStop(.74,"#ffb04d");light.addColorStop(1,"#7c2928");
    box(179,113,922,347,146,light);
    for(let i=0;i<=10;i++)line("#9a411c38",5,215+i*84,175,215+i*84,402);
    for(const y of [108,442])box(324,y,632,19,9,ink);
    if(kind==="shadows"){
      line(ink,17,290,419,456,375,670,362,922,387,986,422);
      for(const i of b.solo?[0]:[-1,1]) {
        const cx=(b.target?x:640)+i*(92-45*u);
        oval(cx,222,38,45,ink);oval(cx,312,48,75,ink);
        if(i<=0)oval(cx,197,72,11,ink,-.08);
      }
    }else if(b.window){
      (v.window?sail:snail)(510+(!v.private?180*u:90),368,1.38);
      if(!v.private){oval(862,260,61,20,"#ffe43c");line(ink,6,862,281,862,363);}
    }else {
      const cx=640+177*Math.sin(t*(v.spin?-1:1));
      const q=cx+(v.spin?-149:149);
      if(v.dog){box(q-57,193,117,60,11,teal);line(teal,15,q-77,249,q+76,249);}
      else oval(q,218,53,53,snow);
      layer(cx,303+8*Math.sin(t*5),1,0,()=>{
        oval(-23,0,66,32,ink);oval(34,-26,38,33,ink);oval(68,-19,27,14,ink);
        for(const i of [-1,1]){
          line(ink,18,37+i*14,-46,21+i*17,-79);
          line(ink,17,-27+i*35,16,-27+i*(41+19*Math.sin(6*t)),60);
        }
        oval(48,-37,6,6,paper);line(ink,15,-77,-7,-109,-31,-117,-54);
      });
    }
  }
  if(kind==="steam"||kind==="sugar"){
    if(kind==="steam"){
      box(x,0,1280-x,564,0,"#eef7fbd1");hand(x,229,false,.9,-.31,true);
    }
    oval(640,435,291,39,"#b9d8e5");
    for(let y=0;y<Math.min(4,b.level||1);y++){
      for(let i=0;i<4-y;i++){
        const cx=640+(i-(3-y)*.5)*72;
        box(cx-34,362-y*66,68,65,8,snow);line("#abcbd9",5,cx-28,421-y*66,cx+27,421-y*66);
      }
    }
    if(b.level>3)for(const i of [-1,1])oval(640+i*20,159,15,22,i===1?red:blue,.32);
    else if(b.level)hand(805,352-59*b.level,false,.45,-.12);
  }
  if(kind==="broom"||kind==="snow"){
    box(125,172,1030,271,44,snow);
    if(kind==="broom"){
      box(132,228,x-126,175,8,"#938472");
      for(let i=0;i<12;i++)oval(217+i*67,196+7*(i%2),8,5,ink);
      line(ink,16,x+102,76,x,314);box(x-73,306,146,80,10,"#ceb065");
      for(let i=0;i<12;i++)line(ink,2,x-61+i*11,344,x-64+i*11,398);
    }else{
      if(!v.draw){
        line(blue,10,466,254,672,254);
        if(b.finish){line(blue,9,672,254,672,383,466,383,466,254);line(blue,7,574,254,574,383);}
      }else if(v.draw===1){
        oval(611,313,83,73,blue);oval(611,313,73,63,snow);
        if(b.finish)for(const i of [-1,1])line(blue,13,603+i*22,246,564+i*25,205);
      }else{
        oval(615,299,21,21,blue);
        if(b.finish){line(blue,11,615,321,615,366,588,401);line(blue,9,615,366,647,401);oval(615,239,97,28,"#e2a424");}
      }
      hand(b.finish?800:684,289,false,.74,-.23,true);
    }
  }
  if(kind==="pinky"||kind==="joined"||kind==="lean"){
    if(kind==="lean"||v.lean&&kind==="joined"&&!b.peak)pair(188-80*u,142,.68);
    else if(b.peak){
      pair(114,173,.62);frame(640,297);
      if(v.mountain)hand(941,245,false,.52,-.15,true);
      mitten(414+62*u,465-33*u,false);mitten(848-49*u,439,true);
    }else{
      const k=b.small?.63:.92;
      box(0,0,1280,560,0,warm);
      hand(502+126*u,293,true,k,-.74,true);hand(778-126*u,298,false,k,.74,true);
    }
  }
  if(kind==="mitts"){
    if(b.wear){
      for(const i of [-1,1]){
        const p=Journey.ease((pos-(i>0?.27:.1))/.36);
        const cx=640+i*(198-74*p),cy=192+112*p;
        const coat=i===1?"#e4bd83":"#235465";
        line("#563a32",78,cx+45*i,565,cx,397);
        line(coat,71,cx+45*i,565,cx,397);
        line("#fdc38f",53,cx,392,cx,344);
        mitten(cx,cy,i>0);
      }
    }else{mitten(524,281,false);mitten(756,294,true);}
  }
  if(kind==="sun"){
    const r=b.rise?u:0;
    box(0,0,1280,720,0,"rgba(12,28,66,"+(.74-.68*r)+")");
    g.save();g.globalCompositeOperation="lighter";g.globalAlpha=.6*r;
    const glow=g.createRadialGradient(640,232,15,640,232,400);
    glow.addColorStop(0,"#ffdb8c");glow.addColorStop(1,"#e6762000");
    oval(640,232,400,400,glow);oval(640,309-90*r,35,35,amber);g.restore();
  }
  if(kind==="train"){
    box(261,150,758,288,34,"#aacecde6");text("我想约你去",555,301,52,teal);
    if(b.done||Math.abs(pos-.68)<.11)tickMark();
    function tickMark(){line(teal,12,766,292,798,317,849,244);}
    hand(b.done?837:x,304,false,.69,-.35,true);
  }
});

StoryArt.painters.push(({g,f,art,b,kind,v,pos,t,u,x,ink,paper,teal,box,oval,line,text,layer,hand,pair,sail,bowl,still})=>{
  const night="#101c31",gold="#ffd592";
  function snow(i){
    for(let k=0;k<i;k++)oval((k*197+t*43)%1280,(k*101+t*107)%600,2+k%4,3,"#fff9e598");
  }
  function childGirl(cx,cy) {
    if(art.childhood)g.drawImage(art.childhood,80,0,550,1024,cx-126,cy,250,465);
  }
  function girl(cx,cy){
    if(art.dawn)g.drawImage(art.dawn,0,0,724,724,cx-263,cy,526,526);
  }
  if(kind==="tower"){
    bowl("#736b68",b.magic||b.lit);
    if(b.magic||b.lit) {
      g.save();g.globalCompositeOperation="lighter";
      for(let i=0;i<4;i++){
        const r=i*Math.PI/2;
        line("#ffc46cba",6,640+214*Math.cos(r),326+100*Math.sin(r),640,326);
      }
      if(b.lit) {
        line(gold,44*u,640,323,640,0);
        oval(640,224,86+390*u,260,"#fbd8818a");
      }
      g.restore();
    }
    if(b.touch)hand(x,279,true,.62,-.32,true);
  }
  if(kind==="snowWalk"||kind==="fall"){
    const tilt=kind==="fall"?u:0;
    layer(640,294,1,-.42*tilt,()=>{
      box(-920,90,1840,411,9,"#b4d8e5");
      for(let i=0;i<16;i++)oval(i*41-494,197-i*2+21*(i%2),15,5,"#627e99");
      g.translate((kind==="fall"?188:x-640)-640,-412);
      pair(79+132*tilt,134+117*tilt,.56,true);
    });
    snow(130);
    if(tilt)box(0,0,1280,720,0,"rgba(12,20,39,"+tilt+")");
  }
  if(kind==="dark"||kind==="credits"){
    box(0,0,1280,720,0,night);
    if(kind==="credits"){
      g.save();g.globalAlpha=still?1:Math.min(u,Math.max(0,6.48-f.age));
      text("风 与 远 方",640,247,63,paper);text("四 季 旅 人",640,316,31,gold);
      line(gold,2,505,364,775,364);
      text("春谷　·　夏屿　·　秋穗原　·　冬灯岭",640,419,22,paper);
      text("The Wind and Distant Places",640,469,20,paper);
      g.restore();
    }
  }
  if(kind==="cupSnow"||kind==="lost"){
    box(0,0,1280,720,0,"#0d2345ba");
    const cx=b.target?x:640;
    if(kind==="cupSnow") {
      oval(cx,339,111,38,"#5897aa");
      if(b.magic) {
        g.beginPath();g.ellipse(cx,339,92-60*u,32-19*u,0,0,7);
        g.lineWidth=4;g.strokeStyle=paper;g.stroke();
      }
    }
    hand(cx-110,316,true,.63,-.32);hand(752+(kind==="lost"?104*u:0),316,false,.63,.32);
    snow(64);
  }
  if(kind==="search"){
    box(0,0,1280,720,0,"#0d1e3de8");
    oval(640,300,374,147,"#335372");
    for(let i=0;i<=b.side;i++)for(let j=0;j<14;j++){
      const a=1.57*(1-i)+.08*j;
      const q=640+407*Math.cos(a),y=287+167*Math.sin(a);
      oval(q,y,13,18,"#ffc96031");oval(q,y,4,7,gold);
      line(paper,2,466+j*26,233+i*32,461+j*26,250+i*32);
    }
  }
  if(kind==="departure"){
    const cx=b.gone?960+131*u:b.target?x:344;
    layer(cx,327,b.gone?.5:1,0,()=>{
      sail(0,0,2);
      for(const d of [-1,1]) {
        oval(62*d,-94,16,20,ink);
        line(ink,32,d*64,-64,d*64,-27);
      }
      line(teal,22,-53,-24,2,-27,32,-49+14*Math.sin(t));
      line("#c9835d",10,53,-59,27,-37);
    });
    if(!b.target)childGirl(274,196);
    for(let i=0;i<18;i++)line("#fff4c987",3,903,177+i*20,903,188+i*20);
  }
  if(kind==="shore")childGirl(b.target?x:609,123);
  if(kind==="breeze"||kind==="stationWind"){
    girl(437,122);
    layer(851,316,.99,b.fan?.21*Math.sin(4*Math.PI*u):0,()=>{
      box(-134,-88,268,176,7,paper);
      text(kind==="breeze"?"写给时屿":"湖光号　10:10",0,-7,29);
      if(b.reply)line(ink,4,77,89,89,50,135,36);
      if(b.fan)hand(92,69,false,.51,-.1);
    });
  }
});
