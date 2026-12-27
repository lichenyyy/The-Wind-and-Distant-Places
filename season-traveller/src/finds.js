"use strict";
// Positions are in source image pixels. A search never paints onto the
// photograph itself. The crosshair and hints belong to the controls layer.
const Finds = (() => {
  const scenes = {
    roseWindow: [
      ["can","铜水壶","找一把会下雨的铜壶",129,478,92,67],
      ["lavender","倒挂的紫花","哪束紫花在倒着晾干？",1780,204,45,80],
      ["roses","蔷薇花篮","找装满粉蔷薇的矮篮子",2085,344,70,44],
    ],
    seaArch: [
      ["sail","金色船帆","找一面三角形的黄帆",331,279,86,110],
      ["arch","海蚀拱门","岛上有扇透光的石门",1349,263,60,48],
      ["ring","救生圈","找木屋墙上的橙色圆圈",2050,293,47,48],
    ],
    moonBridge: [
      ["chestnut","炒栗子","找铁锅里裂了口的栗子",264,354,86,40],
      ["bridge","木拱桥","灯火下，哪条路能过河？",1293,366,138,35],
      ["mill","纸风车","找丰收摊上的纸风车",1750,302,93,61],
    ],
    iceCurtain: [
      ["roof","红屋檐","找松枝下的红屋檐",294,282,95,55],
      ["sun","一缕阳光","哪一束光从树梢间斜斜落下？",922,128,84,72],
      ["berry","冬青果","找积雪枝头的红果子",2051,355,88,84],
    ],
  };
  const detours = {
    bridge: [
      ["bambooSpout","引水竹筒","找一截引泉水入石钵的竹筒",360,365,105,49],
      ["redBridge","溪上红桥","哪道红弧跨过了溪水？",1176,306,97,46],
      ["stoneLamp","花窗石灯","樱树下有一盏石头做的灯",1864,309,88,103],
    ],
    blue: [
      ["moored","系缆小舟","找一条靠岸的白色小船",445,423,135,59],
      ["whiteTown","海角白城","白墙挤在海角，找最高的钟楼",1076,228,63,62],
      ["stalactite","滴水钟乳石","哪一根石钟乳正往海里滴水？",1620,211,45,75],
    ],
    sundial: [
      ["persimmons","檐下柿饼","哪一排柿子在屋檐下晒太阳？",268,304,153,81],
      ["fieldRoof","田间瓦屋","找木栏左边，红叶下的灰瓦屋",993,440,66,47],
      ["orchardSteps","木梯","谁把梯子靠在了柿子树上？",1942,386,62,130],
    ],
    vapour: [
      ["paperLamp","花纸灯","找汤屋梁下画着花的大灯笼",275,157,58,62],
      ["village","山中人家","山谷里藏着一串暖黄的灯火",1300,328,121,41],
      ["snowTap","木槽","从哪里流出了热腾腾的泉水？",1772,390,80,48],
    ],
  };
  const books=[
    {name:"沿途寻物",button:"saveFinds",label:"保存寻物图鉴",rows:Object.entries(scenes)},
    {name:"小路寻物",button:"savePathFinds",label:"保存小路图鉴",rows:Object.entries(detours)},
  ];
  const ids=books.flatMap(book=>book.rows.flatMap(([,items])=>items.map(([id])=>id)));
  const groups=new Map(books.flatMap(book=>book.rows));
  function install({state,save,load,route,download,redraw}) {
    const by=id=>document.getElementById(id);
    const button=by("findStart"), panel=by("findPanel"), cursor=by("findCursor");
    const text=by("findText"), tip=by("findTip"), hint=by("findHint");
    let view,items,active=false,covered=false,pos,point,help=false;
    const found=([id])=>state.finds.includes(id);
    const next=()=>items.find(item=>!found(item));
    function message(msg) {
      const count=items.filter(found).length;
      text.textContent=count+" / 3　"+(next()?.[2]||"这一处都找到了");
      tip.textContent=msg||(!next()?"离开后按 J 在手账回看":"点选物件　·　A/D 转向　·　方向键瞄准，E 确认");
      hint.disabled=!next();
    }
    function update(current,cover) {
      if (view!==current) {
        view=current;
        items=view && groups.get(view.spot);
        active=false;
        pos=point=null;
      }
      covered=cover;
      if (view) view.search=active&&!cover;
      button.hidden=!items;
      button.setAttribute("aria-pressed",String(active));
      button.lastElementChild.textContent=active?"收起寻物":"寻物";
      panel.hidden=cursor.hidden=!active||cover;
      by("panoramaTitle").hidden=cover||active;
      if (items && !active && !cover) {
        const guided=state.guide===view.spot && state.guideAction==="find";
        by("panoramaTitle").textContent=Shores.vistas[view.spot].title+
          (guided && next()?"　｜　F 开始寻物":"");
      }
      if (!active||cover) return;
      cursor.hidden=!point;
    }
    function toggle() {
      if (!items||covered) return;
      active=!active;
      help=false;
      pos=point=null;
      update(view,false);
      message();
      redraw();
    }
    function project() {
      if (!active||covered||!point) return;
      const canvas=by("panoramaView");
      const rect=Panorama.layout(canvas,view);
      const u=(point.x*rect.scale+rect.left)/canvas.width;
      const v=(point.y*rect.scale+rect.top)/canvas.height;
      const outside=u<0||u>1||v<0||v>1;
      if (cursor.hidden!==outside) cursor.hidden=outside;
      if (outside) return;
      const left=(u*100).toFixed(3)+"%",top=(v*100).toFixed(3)+"%";
      if (cursor.style.left!==left) cursor.style.left=left;
      if (cursor.style.top!==top) cursor.style.top=top;
    }
    function aim(x,y) {
      const canvas=by("panoramaView");
      const {scale,left,top}=Panorama.layout(canvas,view);
      point={x:(x*canvas.width-left)/scale,y:(y*canvas.height-top)/scale};
      cursor.classList.remove("correct");
      project();
    }
    function check() {
      if (!point||cursor.hidden||!next()) return;
      // Each clue is a suggestion. Accept a different find in the same
      // painting, including when the player is panning from the east.
      const hit=items.find(([,,,x,y,w,h])=>((point.x-x)/w)**2+((point.y-y)/h)**2<=1.12);
      if (!hit) {
        message("再看一眼吧。需要时按 H 提示方向。");
        return;
      }
      const [id,name]=hit;
      if (found(hit)) {
        message("已找到"+name+"，再看看别处吧。");
        return;
      }
      cursor.classList.add("correct");
      state.finds.push(id);
      if (!next()) Guide.finish(state,view.spot,"find");
      save();
      help=false;
      const book=books.find(b=>b.rows.some(([,group])=>group===items));
      const all=book.rows.every(([,group])=>group.every(found));
      message("✓ "+name+"　"+(all?"已集齐，离开后按 J 保存图鉴":next()?"已记入手账":"离开后按 J 查看图鉴"));
    }
    function tap(x,y) {
      if (!active||covered||!next()) return;
      pos=null;
      aim(x,y);
      check();
    }
    function suggest() {
      if (!active||covered||!next()) return;
      const [,,,x,y]=next();
      const canvas=by("panoramaView");
      const {left,top,scale}=Panorama.layout(canvas,view);
      const u=(left+x*scale)/canvas.width;
      if (u<.045 || u>.955) {
        message(u<.5?"在画面左侧，按 A 向左看":"在画面右侧，按 D 向右看");
        return;
      }
      if (help) {
        pos={x:u,y:(top+y*scale)/canvas.height};
        aim(pos.x,pos.y);
        message("找到了吗？按 E 或点圆圈里面。");
      } else {
        message("看画面"+(u<.36?"左边":u>.64?"右边":"中间")+(y<210?"上方":y>360?"下方":"")+"。再按 H 定位。");
        help=true;
      }
    }
    function key(e) {
      if (!items||covered||e.altKey||e.ctrlKey||e.metaKey) return false;
      const k=e.key.toLowerCase();
      if (k==="f") {
        if (!e.repeat) toggle();
        return true;
      }
      if (!active) return false;
      if (k==="escape") {
        if (!e.repeat) toggle();
        return true;
      }
      if (k==="h") {
        if (!e.repeat) suggest();
        return true;
      }
      const dx=+(k==="arrowright")-+(k==="arrowleft");
      const dy=+(k==="arrowdown")-+(k==="arrowup");
      if (!dx&&!dy&&k!=="e") return false;
      e.preventDefault();
      if (!next()) return true;
      pos??={x:.5,y:.5};
      const step=e.shiftKey ? .012 : .039;
      pos.x=Math.min(.98,Math.max(.02,pos.x+dx*step));
      pos.y=Math.min(.97,Math.max(.03,pos.y+dy*step*1.6));
      if (dx||dy||!point) aim(pos.x,pos.y);
      if (k==="e"&&!e.repeat) check();
      return true;
    }
    function moved() {
      if (!active) return;
      pos=point=null;
      cursor.hidden=true;
      help=false;
    }
    button.onclick=toggle;
    hint.onclick=suggest;
    function journal(entry) {
      for (const book of books) chapter(entry,book);
    }
    function chapter(entry,book) {
      const {rows,name,label}=book;
      const list=rows.flatMap(([,group])=>group);
      const page=entry(name+"　"+list.filter(found).length+" / "+list.length,
        ["到以下地点按 E 停稳，按 V 环顾，再按 F 寻物。按 A 或 D 转动视线，按 H 看方向。"]);
      for (const [id,items] of rows) {
        const link=document.createElement("button");
        link.className="findRoute";
        link.textContent=Shores.vistas[id].title+"　"+items.filter(found).length+" / 3";
        link.onclick=()=>route(id,"find");
        const note=document.createElement("p");
        note.textContent=items.map(item=>found(item)?"✓ "+item[1]:"○ 未发现").join("　");
        page.append(link,note);
      }
      if (!list.every(found)) return;
      const exportButton=document.createElement("button");
      exportButton.className="saveDeck";
      exportButton.id=book.button;
      exportButton.textContent=label;
      exportButton.onclick=async()=>{
        exportButton.disabled=true;
        try {
          const sheet=document.createElement("canvas");
          sheet.width=1500;sheet.height=1830;
          const g=sheet.getContext("2d");
          const serif='"Noto Serif CJK SC",SimSun,serif';
          g.fillStyle="#fcf5e3";g.fillRect(0,0,1500,1830);
          g.strokeStyle="#b78c53";g.lineWidth=3;g.strokeRect(28,28,1444,1774);
          g.fillStyle="#244b48";g.font="bold 58px "+serif;g.fillText("四季湖　/　"+name,89,129);
          g.font="30px "+serif;g.fillText("四季旅人　·　十二件小事",1040,122);
          for (const [i,[spot,items]] of rows.entries()) {
            const v=Shores.vistas[spot], image=await load(v.asset,true);
            if (!exportButton.isConnected) return;
            if (!image) {
              exportButton.textContent="风景未能载入，点此重试";
              return;
            }
            const top=219+i*395;
            g.fillStyle=Shores.ports[i].color;
            g.font="bold 36px "+serif;g.fillText(v.title,90,top);
            for (const [j,[,name,,x,y]] of items.entries()) {
              const dx=90+447*j;
              const sx=Math.max(0,Math.min(image.naturalWidth-360,x-180));
              const sy=Math.max(0,Math.min(image.naturalHeight-208,y-104));
              g.drawImage(image,sx,sy,360,208,dx,top+24,422,244);
              g.font="29px "+serif;g.fillText("0"+(j+1)+"   "+name,dx,top+313);
            }
          }
          download(sheet,"四季旅人-"+name+".png");
          exportButton.textContent=label;
        } finally { exportButton.disabled=false; }
      };
      page.append(exportButton);
    }
    return {update,project,tap,key,moved,journal};
  }
  function progress(s,id) {
    return (groups.get(id)||[]).filter(([key])=>s.finds.includes(key)).length;
  }
  return {ids,install,progress,supports:id=>groups.has(id)};
})();
