"use strict";
// A single pan coordinate drives the foreground, focus cue and shutter.
// Framing the bird counts only when saving a photo, never when opening a view.
const Birds = (() => {
  const species = {
    wake:       {name:"绣眼鸟", side:-1, frame:[0,0,379,561], size:212, foot:476,
      note:"花瓣落在它的白眼圈旁。我眨一下眼，它也眨了一下。"},
    firefly:    {name:"夜鹭", side:1, frame:[627,0,294,575], size:319, foot:501,
      note:"我以为那根木桩又长高了。直到它低头，往水里看了一眼。"},
    harvest:    {name:"树麻雀", side:1, frame:[0,627,237,559], size:211, foot:454,
      note:"脸颊上两个小墨点，像从我的钢笔尖上蹭去的。"},
    firstLight: {name:"长尾山雀", side:-1, frame:[627,627,418,565], size:235, foot:451,
      note:"那团雪有尾巴。等太阳再升高一点，它就要飞了。"},
  };
  function restore(saved) {
    const book = {};
    for (const id of Object.keys(species))
      if (Tale.validPhoto(saved?.[id])) book[id] = saved[id];
    return book;
  }
  function frame(view) {
    const bird = view?.birds && species[view.spot];
    if (!bird) return;
    const progress = view.angle * bird.side;
    // At full right the companion enters from the right. Leave room for both.
    const x = bird.side < 0 ? -530 + progress*985 : 1600 - progress*965;
    return {bird, x, clear:x >= 185 && x <= (view.companion ? 789 : 1075)};
  }
  function hint(view) {
    const f = frame(view);
    if (!f) return "";
    return f.clear ? f.bird.name + "入镜　·　P 摄影" :
      (f.bird.side < 0 ? "往左看" : "往右看") + "　·　寻找" + f.bird.name;
  }
  // Painted silhouette extents in each 627 px tile, including beak and tail.
  const bounds={
    wake:[41,85,610,572],firefly:[64,26,537,591],
    harvest:[34,63,618,572],firstLight:[8,48,584,577],
  };
  function subject(view) {
    const f = frame(view);
    if (!f) return;
    if (!f.clear) return {tip:"退出取景后"+(f.bird.side<0?"往左看":"往右看")+" · 寻找"+f.bird.name};
    const b=f.bird, k=b.size/627;
    const [l,t,r,d]=bounds[view.spot];
    return {name:b.name,
      left:f.x+(l-b.frame[2])*k, right:f.x+(r-b.frame[2])*k,
      top:b.foot+(t-b.frame[3])*k, bottom:b.foot+(d-b.frame[3])*k};
  }
  function record(s,view,data,contains) {
    const target=subject(view);
    if (!target?.name || !contains(target)) return;
    s.birds[view.spot] = data;
    return target.name + "　·　已收进观鸟册　" + Object.keys(s.birds).length + " / 4";
  }
  // Layout the player's own 384 x 216 journal captures at their full aspect.
  // The original full-size PNGs stay in the browser's downloads.
  function folio(photos) {
    const page=document.createElement("canvas");
    page.width=1360;page.height=1200;
    const g=page.getContext("2d");
    const serif='"Noto Serif CJK SC",SimSun,serif';
    const text=(label,x,y,size,color="#274948",weight=500)=>{
      g.fillStyle=color;
      g.font=weight+" "+size+"px "+serif;
      g.fillText(label,x,y);
    };
    g.fillStyle="#fbf6e8";g.fillRect(0,0,1360,1200);
    g.strokeStyle="#bf9962";g.lineWidth=2;g.strokeRect(23,23,1314,1154);
    text("四季湖观鸟册",71,105,55,"#203f3e",700);
    text("寻枝的旅行手账     /     四岸留影",905,97,24);
    for (let i=0;i<3;i++) {
      const x=465+45*i,y=84-(i%2)*16;
      g.strokeStyle="#426564";g.lineWidth=3;
      g.beginPath();g.moveTo(x-16,y-8);
      g.quadraticCurveTo(x-4,y-6,x,y+3);
      g.quadraticCurveTo(x+8,y-9,x+17,y-10);
      g.stroke();
    }
    for (const [i,[id,b]] of Object.entries(species).entries()) {
      const x=70+644*(i%2),y=144+505*Math.floor(i/2);
      const port=Shores.ports[i];
      g.save();
      g.shadowColor="#463b2238";g.shadowOffsetY=4;g.shadowBlur=12;
      g.fillStyle="#fff";g.fillRect(x-9,y-9,594,342);
      g.restore();
      g.drawImage(photos[i],x,y,576,324);
      g.fillStyle=port.color;
      g.beginPath();g.arc(x+21,y+379,21,0,2*Math.PI);g.fill();
      text("春夏秋冬"[i],x+9,y+388,24,"#fffdea",700);
      text(b.name,x+58,y+390,33,port.color,700);
      g.textAlign="right";
      text(Shores.vistas[id].title,x+576,y+388,23);
      g.textAlign="left";
      const split=b.note.indexOf("。");
      const line=split===b.note.length-1 ? b.note.indexOf("，")+1 : split+1;
      text(b.note.slice(0,line),x,y+433,23);
      text(b.note.slice(line),x,y+468,23);
    }
    return page;
  }
  function journal(s,entry,route,download) {
    const list = Object.entries(species);
    const chapter = entry("观鸟册　" + Object.keys(s.birds).length + " / 4",
      ["点地名指路。到达后按 E 停稳，按 V 环顾。鸟儿入镜后按 P，再按空格保存照片。四种集齐后可导出纪念页。"]);
    const photos=[];
    for (const [id,b] of list) {
      const label = document.createElement("button");
      label.className="sideCard";
      label.dataset.bird=id;
      label.onclick=()=>route(id,"bird");
      const photo = s.birds[id];
      label.textContent = (photo ? "✓ " : "○ ") + Shores.vistas[id].title +
        "　" + (photo ? b.name : b.side < 0 ? "向左看" : "向右看");
      chapter.append(label);
      if (!photo) continue;
      const image = new Image();
      image.alt = b.name;
      image.src = photo;
      image.style.width = "100%";
      const caption = document.createElement("p");
      caption.textContent = b.note;
      chapter.append(image,caption);
      photos.push(image);
    }
    if (photos.length!==list.length) return;
    const save=document.createElement("button");
    save.id="saveBirds";
    save.className="saveDeck";
    save.textContent="保存观鸟纪念页";
    save.onclick=async()=>{
      save.disabled=true;
      try {
        for (const [i,image] of photos.entries()) {
          try {
            await image.decode();
          } catch {
            save.textContent=list[i][1].name+"的照片无法读取，请重新拍摄";
            return;
          }
          if (!save.isConnected || !chapter.open) return;
        }
        download(folio(photos),"四季旅人-四季湖观鸟册.png");
      } finally {
        save.disabled=false;
      }
    };
    chapter.append(save);
  }
  // Crop, anchor at the feet and scale the perch independently of the bird.
  // The snow branch extends slightly past the middle of the atlas.
  const perches = {
    wake:       [0,150,627,290,340,311,1.55],
    firefly:    [810,0,257,623,942,65,.8],
    harvest:    [90,635,337,619,310,668,.90],
    firstLight: [489,726,765,400,908,899,1.43],
  };
  function paint(g, view) {
    const f=frame(view);
    if (!f) return;
    const {bird:b,x}=f;
    if (x < -500 || x > 1490) return;
    g.save();
    g.scale(g.canvas.width/1280,g.canvas.height/720);
    g.translate(x,b.foot);
    const [left,top,w,h,ax,ay,k]=perches[view.spot];
    g.drawImage(view.perches,left,top,w,h,(left-ax)*k,(top-ay)*k,w*k,h*k);
    g.fillStyle="#1a112c63";g.beginPath();g.ellipse(1,-1,48,6,0,0,7);g.fill();
    const [u,v,dx,dy]=b.frame;
    const scale=b.size/627;
    if (!view.plumage) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 627;
      const ink = tile.getContext("2d");
      ink.drawImage(view.birds,u,v,627,627,0,0,627,627);
      if (view.spot==="firefly") {
        ink.globalCompositeOperation="source-atop";
        ink.fillStyle="#10327868";
        ink.fillRect(0,0,627,627);
      }
      view.plumage=tile;
    }
    g.drawImage(view.plumage,-dx*scale,-dy*scale,b.size,b.size);
    g.restore();
  }
  return {restore,subject,record,journal,paint,hint,name:id=>species[id]?.name};
})();
