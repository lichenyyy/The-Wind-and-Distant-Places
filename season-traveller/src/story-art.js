"use strict";
const StoryArt=(()=>{
  const painters=[];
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
    function hand(x,y,flip=false,k=.55,angle=0,point=false) {
      if(!art.packing)return;
      layer(x,y,k,angle,()=>{
        if(flip) g.scale(-1,1);
        g.translate(point?-322:-902,point?-24:-152);
        g.clip(point?OpeningArt.point:OpeningArt.pinch);
        g.drawImage(art.packing,0,0);
      });
    }
    function pair(gap=285,y=122,scale=.74,child=false) {
      const girl=b.who?.includes("寻枝"),boy=b.who?.includes("时屿");
      const smile=kind==="laugh"||kind==="together"||b.smile;
      const nod=Math.sin(u*Math.PI);
      const breathing=Math.sin(t*2)*2;
      layer(640-gap,y+breathing+(girl?nod*9:0),scale,((girl?.036:0)*nod),()=>{
        if(child && art.childhood) g.drawImage(art.childhood,80,0,550,1024,-250,0,430,800);
        else if(art.dawn) g.drawImage(art.dawn,smile?724:0,0,724,724,-362,0,724,724);
      });
      layer(640+gap,y-29-breathing+(boy?nod*14:0),scale,boy?-.035*nod:0,()=>{
        if(child && art.childhood) {
          g.scale(-1,1);g.drawImage(art.childhood,930,54,400,960,-170,0,320,768);
        } else if(art["view-shiyu"]) {
          g.drawImage(art["view-shiyu"],-206,0,396,1008);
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
        const r=still?.8:Math.max(.05,1-Math.abs(1-(f.age%3)*2/3));
        g.beginPath();g.ellipse(640,326,205*r,93*r,0,0,Math.PI*2);
        g.strokeStyle="#fff9cd";g.lineWidth=5;g.stroke();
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
    if(bg && s.area!=="road" && !b.useWorld) {
      const width=720*bg.width/bg.height;
      g.drawImage(bg,Math.min(0,Math.max(1280-width,640-s.x)),0,width,720);
    } else g.drawImage(f.bg,0,0,1280,720);
    const shade=g.createLinearGradient(0,0,0,720);
    shade.addColorStop(0,"#0d27376e");shade.addColorStop(.33,"#142e3114");shade.addColorStop(.64,"#132e4144");shade.addColorStop(1,"#081e30f9");
    g.fillStyle=shade;g.fillRect(0,0,1280,720);
    if(kind==="pair"||kind==="quiet"||kind==="laugh") pair(kind==="quiet"?210:270);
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
  if(["sand","shoes","flies","look"].includes(kind)) {
    box(0,0,1280,720,0,"#10293aad");
    if(kind==="sand"||kind==="shoes"){
      oval(620,414,666,204,"#ba9c77a3",-.12);
      for(let i=0;i<16;i++)for(const j of [0,1]){
        if(i>u*16&&b.trail)continue;
        oval(121+59*i,425-9*i+13*(i%2)+61*j-(v.wet?59:0),18,7,j?teal:ink,-.3);
      }
      if(kind==="shoes") {
        line(paper,4,460,319,505,160,550,322);
        hand(505,161,true,.67,.67);
        for(const i of [0,1,2])layer(i<2?462+i*82:920-(b.land?u:0)*202,i<2?315:406,1,i<2?1:.23*Math.sin(t*3),()=>{
          box(-55,-16,112,38,19,i===2?ink:teal);oval(-24,-7,18,8,"#342627");
          line(paper,5,-49,16,45,16);
        });
      }
    } else {
      if(kind==="look"){
        if(!v.look){g.save();g.translate(0,618);g.scale(1,-.81);pair(185,105,.7);g.restore();}
        else pair(199,105,.78);
      }
      for(let i=0;i<47;i++){
        const cx=(i*377)%1240+19*Math.sin(t+i),cy=(i*103)%390+86+29*Math.sin(i+t*.7);
        oval(cx,cy,14,14,"#e5ff7926");oval(cx,cy,3,3,"#fff993");
      }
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
    layer(cx,298,giving?.72:1,-.046+.03*Math.sin(t),()=>{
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
      if(!v.photo && f.photo?.naturalWidth)g.drawImage(f.photo,-171,-102,342,192);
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
