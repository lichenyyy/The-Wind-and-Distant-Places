"use strict";
// Paper toys cross the actual lane. Only the departure and arrival are
// saved, so an interrupted flight can be picked up at the landing place.
const Wind = (() => {
  const toys=[
    {area:"glasshouse",start:"wateringCan",end:"bouquet",name:"蔷薇蝶",
      line:"翅膀上有两道折痕，／正好藏得下一粒花籽。",colors:["#ffdbb8","#eb677a","#a83354"]},
    {area:"reef",start:"lifebuoy",end:"outrigger",name:"飞鱼",
      line:"鱼鳍上沾着一点盐。／我想，它真的去过海里。",colors:["#fff5b6","#24c5cd","#125394"]},
    {area:"fair",start:"pinwheel",end:"chestnuts",name:"麦穗风车",
      line:"风车停在纸袋边，／转一下，栗子就又香一点。",colors:["#ffe783","#fa7435","#b52e27"]},
    {area:"falls",start:"snowHut",end:"iceBell",name:"雪鹤",
      line:"我在雪上画了两只脚印，／好让它有个落脚的地方。",colors:["#fffaf1","#92d4f2","#37518e"]},
  ];
  const byArea=new Map(toys.map(toy=>[toy.area,toy]));
  const ids=toys.map(toy=>toy.start);
  const target=(s,toy)=>s.flying.includes(toy.start)?toy.end:toy.start;
  const goal=(s,id)=>toys.find(toy=>target(s,toy)===id);
  const paths=[
    ["M0 5L-9 -31L-46 -46L-37 -8Z","M0 5L-37 -8L-27 30L-7 20Z",
     "M0 5L9 -31L46 -46L37 -8Z","M0 5L37 -8L27 30L7 20Z","M0 -25L5 1L0 30L-5 1Z"],
    ["M-28 0L-59 -23L-49 1L-57 25Z","M-28 0L18 -22L51 0Z",
     "M-28 0L51 0L18 23Z","M16 -3L-27 -44L-16 1Z","M16 1L-20 32L-12 0Z"],
    ["M0 0L-2 -46L-39 -43Z","M0 0L-39 -43L-31 -11Z"],
    ["M0 14L-57 -27L-12 -12Z","M-20 -6L13 -50L12 -8Z","M-24 -5L22 -5L0 19Z",
     "M-6 2L-43 -54L-33 -8Z","M0 19L33 -30L25 -3Z","M33 -30L51 -20L30 -21Z"],
  ].map(list=>list.map(d=>new Path2D(d)));
  function paper(g,i,x,y,scale,time,dir,print=false) {
    g.save();
    g.translate(x,y);
    g.scale(dir*scale,scale);
    g.lineJoin="round";
    g.lineWidth=1.6;
    const colors=toys[i].colors;
    const wave=Math.sin(time*7);
    g.rotate(i===2?time*3.9:.13*Math.sin(time*3));
    if (i===0) g.scale(.85+.15*wave,1);
    if (i===1) g.scale(1,.88+.12*wave);
    for(let j=0;j<(i===2?4:1);j++) {
      if (j) g.rotate(Math.PI/2);
      for(const [k,path] of paths[i].entries()) {
        g.fillStyle=colors[i===2?(j%2+k):[1,0,1,0,2,2][k]];
        g.strokeStyle=print && i===3?"#547cb2":"#fff7d8";
        g.fill(path);g.stroke(path);
      }
    }
    if (i===1 || i===2) {
      g.fillStyle=i===2?"#fff6ce":"#12374d";
      g.beginPath();g.arc(i===1?30:0,i===1?-5:0,i===1?3:6,0,Math.PI*2);g.fill();
    }
    g.restore();
  }
  function paint(g,cam,s,t,flight) {
    const toy=byArea.get(s.area);
    if (!toy || !s.flying.includes(toy.start)) return;
    const from=Guide.resolve(toy.start,s).x, to=Guide.resolve(toy.end,s).x;
    const i=toys.indexOf(toy), dir=Math.sign(to-from);
    const u=flight?.id===toy.start && !s.still ? Math.min(1,(t-flight.time)/4.2) : 1;
    const time=s.still?0:t;
    const x=from+(to-from)*Journey.ease(u)-cam;
    if (x< -200 || x>1480) return;
    const y=399-138*Math.sin(u*Math.PI)+25*Math.sin(6*Math.PI*u)+6*Math.sin(time*3);
    g.save();
    g.lineCap="round";
    for(let j=0;j<3;j++){
      g.strokeStyle=["#fff8c6ed",toy.colors[1]+"dd","#fffefbce"][j];
      g.lineWidth=3-j*.6;
      g.beginPath();
      for(let n=0;n<24;n++){
        const angle=.27*n+time*3+j*.5;
        const tx=x-dir*(n*4.9+8),ty=y+7+j*4+n*(.72+.4*Math.sin(angle));
        if (n) g.lineTo(tx,ty);else g.moveTo(tx,ty);
      }
      g.stroke();
    }
    for(let n=0;n<28;n++){
      const u=(time*.57+n*.618)%1;
      const px=x-dir*(u*192-29),py=y+Math.sin(n*75+time*2)*(34+u*40)+u*42;
      g.save();g.translate(px,py);g.rotate(time*2+n);
      g.globalAlpha=1-u*u;
      g.fillStyle=n%2?"#fffce5":toy.colors[1];
      g.strokeStyle="#fff8de";
      g.beginPath();
      if(i===1) g.arc(0,0,2+4*u,0,Math.PI*2);
      else if(i===3) {
        for(let j=0;j<6;j++){
          g.moveTo(0,0);g.lineTo(0,6);g.rotate(Math.PI/3);
        }
      } else g.ellipse(0,0,i===2?8:5,3,0,0,Math.PI*2);
      if(i===0 || i===2) g.fill();
      else {g.lineWidth=1.7;g.stroke();}
      g.restore();
    }
    g.shadowColor="#38231e88";g.shadowBlur=5;g.shadowOffsetY=3;
    paper(g,i,x,y,1.05,time,dir);
    g.restore();
  }
  // Four printable 45 × 155 mm bookmarks on a single A4 portrait page.
  // Crop marks stay outside the art, so each keeps its complete border.
  function bookmarks(images) {
    const page=document.createElement("canvas");
    page.width=2100;page.height=2970;
    const g=page.getContext("2d");
    const face='"Noto Serif CJK SC","Songti SC",SimSun,serif';
    g.fillStyle="#fffdf8";
    g.fillRect(0,0,2100,2970);
    g.textAlign="center";
    g.fillStyle="#203e3b";
    g.font="bold 96px "+face;
    g.fillText("唤 风 纸 偶",1050,295);
    g.font="36px "+face;
    g.fillStyle="#956e49";
    g.fillText("风 与 远 方　 /　 四 季 旅 人",1050,382);
    g.lineWidth=2;g.strokeStyle="#b48956";
    for(const x of [340,1410]) {
      g.beginPath();g.moveTo(x,355);g.lineTo(x+350,355);g.stroke();
    }
    g.font="42px "+face;
    g.fillStyle="#354743";
    g.fillText("风停了，就在刚读到的那一页等我。",1050,525);
    g.imageSmoothingQuality="high";
    for(const [i,toy] of toys.entries()) {
      const ink=Shores.ports[i].color;
      g.save();
      g.translate(90+i*490,692);
      for(const x of [0,450]) for(const y of [0,1550]){
        g.strokeStyle="#8e8679";g.lineWidth=2;
        g.beginPath();g.moveTo(x,y+(y?9:-9));g.lineTo(x,y+(y?48:-48));
        g.moveTo(x+(x?6:-6),y);g.lineTo(x+(x?16:-16),y);g.stroke();
      }
      g.fillStyle=["#fff0e7","#e5f8ef","#fff0cc","#edf3ff"][i];
      g.fillRect(0,0,450,1550);
      g.fillStyle=ink;
      g.fillRect(0,0,450,20);
      g.fillRect(0,1530,450,20);
      g.font="bold 39px "+face;
      g.fillText(["春","夏","秋","冬"][i]+"　·　"+Shores.areas[toy.area],225,116);
      g.save();
      g.beginPath();
      g.arc(225,370,198,Math.PI,2*Math.PI);
      g.lineTo(423,735);g.lineTo(27,735);g.closePath();g.clip();
      const image=images[i];
      const w=396/563*image.naturalHeight;
      const centre=[883,1314,1250,1150][i];
      g.drawImage(image,centre-w/2,0,w,image.naturalHeight,27,172,396,563);
      g.restore();
      g.fillStyle=["#fffcf1","#ecfcff","#fffcf1","#ddf2ff"][i];
      g.beginPath();g.arc(225,736,148,0,Math.PI*2);g.fill();
      g.strokeStyle=ink;g.lineWidth=3;
      g.beginPath();g.arc(225,736,137,0,Math.PI*2);g.stroke();
      paper(g,i,225,752,1.96,.2,1,true);
      g.fillStyle=ink;
      g.font="bold 54px "+face;
      g.fillText(toy.name,225,970);
      const parts=toy.line.split("／");
      g.fillStyle="#413d36";
      g.font="33px "+face;
      for(const [j,text] of parts.entries())
        g.fillText(text,225,1080+j*61,398);
      Passport.seal(g,i,225,1343,102,true);
      g.restore();
    }
    g.fillStyle="#324c46";g.font="bold 46px "+face;
    g.fillText("把四季夹进书里",1050,2470);
    g.fillStyle="#6c604e";g.font="34px "+face;
    g.fillText("用 A4 纸纵向打印，沿书签两端的短线裁开。",1050,2560);
    g.fillText("在印章旁系一根棉线，留一截在书外。",1050,2620);
    for (let i=0;i<4;i++) {
      g.fillStyle=Shores.ports[i].color;
      g.beginPath();g.arc(972+i*52,2780,7,0,2*Math.PI);g.fill();
    }
    return page;
  }
  function journal(s,entry,route,load,download) {
    const page=entry("唤风纸偶　"+s.toys.length+" / 4",[
      "点地名指路。在起点按 X 吹口哨，跟着纸偶走到另一头，再按 X 收好。它会等你。"
    ]);
    if (s.toys.length===toys.length) {
      const save=document.createElement("button");
      save.className="saveDeck";
      save.id="saveToys";
      save.textContent="保存四季书签 · A4";
      save.onclick=async()=>{
        save.disabled=true;
        try {
          const images=await Promise.all(toys.map(toy=>load(toy.area,true)));
          if (!page.open || !page.isConnected || document.getElementById("journal").hidden) return;
          if (images.some(image=>!image)) {
            save.textContent="风景未载入，点此重试";
            return;
          }
          save.textContent="保存四季书签 · A4";
          download(bookmarks(images),"四季旅人-唤风纸偶书签.png");
        } finally {save.disabled=false;}
      };
      page.append(save);
    }
    for (const [i,toy] of toys.entries()) {
      const got=s.toys.includes(toy.start), id=target(s,toy);
      const b=document.createElement("button");
      b.className="sideCard";b.dataset.wind=toy.area;
      b.textContent=(got?"✓ ":"○ ")+Shores.areas[toy.area]+" · "+toy.name+
        (id===toy.end?"　去收好":"　去唤风");
      b.onclick=()=>route(id,"wind");
      page.append(b);
      if (!got) continue;
      const icon=document.createElement("canvas");
      icon.width=240;icon.height=190;icon.style.width="7em";
      paper(icon.getContext("2d"),i,120,105,1.67,0,1,true);
      const line=document.createElement("p");
      line.textContent=toy.line.replace("／","");
      page.append(icon,line);
    }
  }
  return {toys,ids,byArea,goal,target,paint,journal};
})();
