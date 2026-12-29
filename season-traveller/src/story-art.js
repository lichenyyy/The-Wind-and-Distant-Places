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
