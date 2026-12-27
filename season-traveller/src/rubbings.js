"use strict";
// Each woodcut lives at a real stop. Store just the four plate IDs. The ink
// coverage buffer belongs to the open page and never enters localStorage.
const Rubbings = (() => {
  const plates = [
    ["dipper", "紫藤过桥", "#784682", "紫藤垂到水面，桥就多了一道拱。"],
    ["drops", "潮声入贝", "#106f79", "把贝壳贴近耳朵，洞里的潮水又涨了一回。"],
    ["drying", "柿子成双", "#a63316", "一只留到霜降，一只留给赶路的人。"],
    ["spout", "松雪照灯", "#2d4777", "汤屋的灯还亮着，松枝一夜白了头。"],
  ].map(([id,title,ink,note],i) => {
    const [area,,x]=Shores.stops.find(([,stop])=>stop===id);
    return {id,title,ink,note,i,area,x};
  });
  const ids=plates.map(p=>p.id);
  const here=spot=>plates.find(p=>p.id===spot?.id);
  const edge=627, radius=68;
  const canvas=(width=edge,height=edge)=>{
    const c=document.createElement("canvas");
    c.width=width;c.height=height;
    return c;
  };
  function inked(sheet,p) {
    const tile=canvas(), g=tile.getContext("2d");
    g.drawImage(sheet,p.i%2*edge,Math.floor(p.i/2)*edge,edge,edge,0,0,edge,edge);
    // Use ink density rather than the bounding square. Snow and white
    // highlights let the paper show through even on the opaque winter plate.
    const src=g.getImageData(0,0,edge,edge), data=src.data;
    const [red,green,blue]=p.ink.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    const dots=[];
    for(let y=0;y<edge;y++) for(let x=0;x<edge;x++) {
      const i=(y*edge+x)*4;
      const density=(255-data[i+1])/255;
      data[i+3]*=density;
      data[i]=red;data[i+1]=green;data[i+2]=blue;
      if (x%10===5 && y%10===5 && data[i+3]>110) dots.push({x,y});
    }
    g.putImageData(src,0,0);
    return {tile,dots};
  }
  function print(sheet) {
    const page=canvas(1600,1940),g=page.getContext("2d");
    const serif='"Noto Serif CJK SC",SimSun,serif';
    g.fillStyle="#fffaed";g.fillRect(0,0,page.width,page.height);
    g.strokeStyle="#af905e";g.lineWidth=2;g.strokeRect(32,32,1536,1876);
    g.textAlign="center";g.fillStyle="#19433d";
    g.font="bold 62px "+serif;g.fillText("四 季 拓 印",800,133);
    g.font="26px "+serif;g.fillStyle="#72523a";g.fillText("风与远方　 /　 四季湖手记",800,186);
    for (const p of plates) {
      const x=p.i%2*752+424,y=Math.floor(p.i/2)*814+237;
      g.drawImage(inked(sheet,p).tile,x-313,y);
      g.fillStyle=p.ink;g.font="bold 36px "+serif;
      g.fillText(Shores.areas[p.area]+"　·　"+p.title,x,y+673);
      g.font="25px "+serif;g.fillStyle="#5d463b";g.fillText(p.note,x,y+731);
    }
    return page;
  }
  function install({state, art, load, current, save, route, download, freeze}) {
    const by=id=>document.getElementById(id);
    const dialog=by("rubbing"), paper=by("rubPaper"), g=paper.getContext("2d");
    const start=by("rub"), text=by("rubStatus"), progress=by("rubProgress");
    const mask=canvas(), brush=mask.getContext("2d"), visible=canvas(), fg=visible.getContext("2d");
    let active, tile, dots, marked, last, cursor, row, owner, done, request=0;
    function draw() {
      g.clearRect(0,0,edge,edge);
      if (!tile) return;
      if (done) {
        g.drawImage(tile,0,0);
        return;
      }
      g.globalAlpha=.1;
      g.drawImage(tile,0,0);
      g.globalAlpha=1;
      fg.globalCompositeOperation="copy";
      fg.drawImage(tile,0,0);
      fg.globalCompositeOperation="destination-in";
      fg.drawImage(mask,0,0);
      g.drawImage(visible,0,0);
      if(cursor) {
        g.beginPath();g.arc(cursor.x,cursor.y,radius,0,7);
        g.lineWidth=3;g.strokeStyle="#8e603b9c";g.stroke();
      }
    }
    function prepare() {
      if (!active || !art.plates) return;
      ({tile,dots}=inked(art.plates,active));
      marked=0;row=0;cursor=last=owner=null;done=false;
      progress.value=0;
      brush.clearRect(0,0,edge,edge);
      text.textContent="在花纹上来回擦拭，或按空格逐行拓印。";
      by("rubRow").disabled=false;
      by("rubRow").textContent="空格　拓一行";
      draw();
    }
    function stroke(to) {
      if (!tile || done) return;
      const from=last||to;
      const dx=to.x-from.x,dy=to.y-from.y;
      const length=dx*dx+dy*dy;
      brush.lineWidth=radius*2;
      brush.lineCap="round";
      brush.beginPath();brush.moveTo(from.x,from.y);brush.lineTo(to.x,to.y);brush.stroke();
      if (!length) {
        brush.beginPath();brush.arc(to.x,to.y,radius,0,7);brush.fill();
      }
      for (const dot of dots) {
        if(dot.hit) continue;
        const u=dot.x-from.x,v=dot.y-from.y;
        const k=length?Math.max(0,Math.min(1,(u*dx+v*dy)/length)):0;
        if ((u-k*dx)**2+(v-k*dy)**2<=radius**2) {
          dot.hit=true;marked++;
        }
      }
      cursor=last=to;
      const fraction=marked/Math.max(1,dots.length);
      done=fraction>=.86;
      progress.value=done?100:Math.floor(100*fraction);
      text.textContent="已拓出 "+progress.value+"%　·　擦到 86% 即可收好。";
      if (done) {
        if (!state.rubbings.includes(active.id)) state.rubbings.push(active.id);
        if (!state.guideAction || state.guideAction==="rub") Guide.finish(state,active.id,state.guideAction);
        save();
        SpringSound.foley("paper");
        text.textContent="已收进手账　"+state.rubbings.length+" / 4　"+active.note;
        by("rubRow").textContent="再拓一张";
      }
      draw();
    }
    function stripe() {
      if (!tile) return;
      if (done) return prepare();
      const y=58+row*101;
      last={x:row%2?edge:0,y};
      stroke({x:edge-last.x,y});
      row=(row+1)%6;
      last=null;
    }
    function point(e) {
      const box=paper.getBoundingClientRect();
      return {x:(e.clientX-box.left)*edge/box.width,y:(e.clientY-box.top)*edge/box.height};
    }
    paper.onpointerdown=e=>{
      if (!tile || done || owner!==null || e.button!==0) return;
      owner=e.pointerId;
      last=null;
      paper.setPointerCapture(owner);
      stroke(point(e));
    };
    paper.onpointermove=e=>{if(e.pointerId===owner) stroke(point(e));};
    paper.onlostpointercapture=()=>{owner=null;last=null;};
    function close() {
      if(!dialog.open) return;
      request++;
      dialog.close();
      active=tile=dots=owner=last=null;
      freeze();
    }
    async function open() {
      const p=here(current());
      if (!p || dialog.open) return;
      const token=++request;
      active=p;tile=null;
      by("rubTitle").textContent=p.title;
      by("rubPlace").textContent=Shores.areas[p.area]+"　/　四季拓印";
      dialog.style.setProperty("--inkColor",p.ink);
      by("rubRow").disabled=true;
      progress.value=0;
      text.textContent="铺好纸，准备墨色……";
      draw();
      freeze();
      dialog.showModal();
      paper.focus();
      await load("plates",true);
      if (!dialog.open || token!==request) return;
      if (!art.plates) {
        text.textContent="纹板未能载入，请离开后重试。";
        return;
      }
      prepare();
    }
    function key(e) {
      if (!dialog.open) return false;
      const k=e.key.toLowerCase();
      if (k==="escape" || k==="r") {
        e.preventDefault();
        if (!e.repeat) close();
      } else if (k===" " && e.target!==by("rubExit") && !(done && e.target===by("rubRow"))) {
        e.preventDefault();
        if (!e.repeat && !done) stripe();
      } else if(k.startsWith("arrow") && !done && tile) {
        e.preventDefault();
        const {x,y}=cursor||{x:313,y:313};
        const clamp=n=>Math.max(0,Math.min(edge,n));
        last={x,y};
        stroke({x:clamp(x+65*((k==="arrowright")-(k==="arrowleft"))),
                y:clamp(y+65*((k==="arrowdown")-(k==="arrowup")))});
      }
      return true;
    }
    function journal(entry) {
      const page=entry("四季拓印　"+state.rubbings.length+" / 4",
        ["点地名指路，到纹板旁按 R 拓印。四幅收齐后，可保存整页。"]);
      for(const p of plates) {
        const btn=document.createElement("button");
        btn.className="sideCard";
        const has=state.rubbings.includes(p.id);
        btn.textContent=(has?"✓ ":"○ ")+Shores.areas[p.area]+" · "+p.title;
        btn.onclick=()=>route(p.id,"rub");
        page.append(btn);
        if(has) {
          const c=canvas();
          c.className="rubPreview";
          c.setAttribute("aria-label",p.title);
          page.append(c);
          const render=async()=>{
            if (!page.open || c.dataset.drawn) return;
            await load("plates",true);
            if (!art.plates || !page.isConnected) return;
            c.getContext("2d").drawImage(inked(art.plates,p).tile,0,0);
            c.dataset.drawn="yes";
          };
          page.addEventListener("toggle",render);
        }
      }
      if (state.rubbings.length===4) {
        const btn=document.createElement("button");
        btn.className="sideCard";btn.id="rubSave";btn.textContent="保存四季拓印";
        btn.onclick=async()=>{
          await load("plates",true);
          if (!art.plates) {btn.textContent="纹板缺失，点此重试";return;}
          if(page.isConnected && page.open && !by("journal").hidden)
            download(print(art.plates),"四季旅人-四季拓印.png");
        };
        page.append(btn);
      }
    }
    start.onclick=open;
    by("rubExit").onclick=close;
    by("rubRow").onclick=stripe;
    dialog.oncancel=e=>{e.preventDefault();close();};
    function offer(spot) {
      const p=here(spot);
      if (start.hidden!==!p) start.hidden=!p;
      if (!p) return;
      const label="R　"+(state.rubbings.includes(p.id)?"重拓":"拓印")+" · "+p.title;
      if (start.textContent!==label) start.textContent=label;
    }
    return {offer,open,key,journal,paused:()=>dialog.open};
  }
  return {install,ids};
})();
