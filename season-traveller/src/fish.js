"use strict";
// One drawing, four sittings. Only the archived conversations are durable.
// Closing a scene while the prop is on screen leaves its page unfinished.
const Fish = (() => {
  const stops = [
    ["bloom", "fishPaper", "春谷 · 樱花道路", "画纸样"],
    ["sketch", "fishWood", "夏屿 · 灯塔船坞", "装鱼尾"],
    ["halt", "fishChime", "秋穗原 · 麦田小站", "系铜铃"],
    ["lanterns", "fishLight", "冬灯岭 · 雪夜灯街", "点鱼灯"],
  ].map(([id,seq,place,action])=>({id,seq,place,action}));
  const scenes = {
    fishPaper: ["春 · 画一条瞌睡鱼",
      [0,"时屿","你画的鱼怎么在喊救命？"],
      [3,"寻枝","它在打哈欠！我妈说，开了招牌铺，头一单就画它。"],
      [9,"时屿","哪家店敢挂呀？客人一进门就困了。"],
      [13,"寻枝","我敢。就挂在我摆相册的小摊上。"],
      [17,"时屿","眼睛借我改一笔。你打哈欠的时候，眼角是往下弯的。"],
      [22,"寻枝","……你趁我打哈欠的时候倒是看得仔细。"],
      [26,"时屿","咳。船坞有块合适的木头，去看看？"]],
    fishWood: ["夏 · 拧松半圈",
      [0,"寻枝","你把鱼尾巴锯掉了！"],
      [3,"时屿","单独装个轴。风从白塔那头来，它就能游起来。"],
      [8,"寻枝","风来了。嗯……它好像游得很费劲。"],
      [12,"时屿","帮我扶一下。螺帽往回拧半圈，再试试。"],
      [17,"寻枝","动了！时屿，你在船厂也做这些吗？"],
      [21,"时屿","我想学做舵。外海有家船厂在招学徒，信写了三遍。"],
      [26,"寻枝","那第四遍省了。去麦田小站吧，我陪你寄。"]],
    fishChime: ["秋 · 慢车只停三分钟",
      [0,"时屿","信投进去了。你刚才想说什么？"],
      [4,"寻枝","我在算，要是你去了外海，小摊开张那天，谁替我吆喝。"],
      [10,"时屿","我把车铃拆给你？"],
      [13,"寻枝","你可别！这颗小铜铃就够了。帮我把它系在鱼肚子下面。"],
      [18,"时屿","绳子短一点。这样，尾巴一摇就响。"],
      [22,"寻枝","还有一句……我会想你的。刚才车过来，你没听见。"],
      [27,"时屿","我听见了。想再听一遍。"]],
    fishLight: ["冬 · 今晚只开一会儿",
      [0,"寻枝","小摊开张。老板一位，客人……"],
      [3,"时屿","一位。请问这本相册怎么卖？"],
      [7,"寻枝","拿一张外海的照片换。先赊着。"],
      [11,"时屿","怎么还留着一整页空白？"],
      [15,"寻枝","这页留给今天。来，帮我把鱼肚子里的灯点上。"],
      [20,"时屿","你看，雪花落进它嘴里了。"],
      [24,"寻枝","妈，你的第一单做好啦。"],
      [29,"时屿","寻枝，往这边靠一点。拍完这张，我也有句话要说。"],
      [34,"时屿","我也会想你。"]],
  };
  const inks = {
    tide:["潮青","#58cabe","#13576a","#133c52"],
    plum:["胭脂","#ff9a83","#b63852","#67264a"],
    dusk:["暮蓝","#93bafa","#3f5298","#302f64"],
  };
  function count(s) {
    if (!s.story.includes("meet")) return 0;
    const gap=stops.findIndex(p=>!s.story.includes(p.seq));
    return gap<0 ? stops.length : gap;
  }
  function restore(s,a) {
    const n=count(s);
    for (const p of stops.slice(n)) if (s.story.includes(p.seq))
      s.story=s.story.filter(k=>k!==p.seq);
    s.fishInk=n && typeof a.fishInk==="string" && Object.hasOwn(inks,a.fishInk) ? a.fishInk : "tide";
    if (n===4 && Tale.validPhoto(a.fishPhoto)) s.fishPhoto=a.fishPhoto;
  }
  function available(s,id) {
    const i=stops.findIndex(p=>p.id===id);
    if (i>=0 && Tale.canJoin(s) && i<=count(s)) return stops[i];
  }
  function offer(s,spot) {
    return s.together && available(s,spot?.id);
  }
  function notice(s) {
    const next=stops[count(s)];
    return next ? "下一页　·　"+next.place+"　·　J 指路" : "会打哈欠的鱼　·　按 J 保存画册";
  }

  // Paths are shared across all zoom levels, the diary and the print.
  const paths=new Map();
  function shape(g,d,fill,stroke,width=1) {
    if (!paths.has(d)) paths.set(d,new Path2D(d));
    const path=paths.get(d);
    if (fill) { g.fillStyle=fill; g.fill(path); }
    if (stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(path); }
  }
  function oval(g,x,y,w,h,color,angle=0) {
    g.beginPath(); g.ellipse(x,y,w,h,angle,0,Math.PI*2);
    g.fillStyle=color; g.fill();
  }
  function wash(g,y,h,...colors) {
    const grad=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function light(g,x,y,r,power) {
    const halo=g.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,"#fff8b9"); halo.addColorStop(.4,"#ffbe506b"); halo.addColorStop(1,"#ff944000");
    g.save(); g.globalAlpha*=power; g.fillStyle=halo; g.fillRect(x-r,y-r,r*2,r*2); g.restore();
  }
  function bell(g,t) {
    g.save();
    g.translate(-3,26); g.rotate(.18*Math.sin(t*2.7-.7));
    shape(g,"M0 0V22M-1 13Q-18 3 -12 14Q-8 19 0 13Q16 1 12 13Q9 19 0 13",null,"#862e26",2);
    oval(g,0,31,3,4,"#60332b");
    shape(g,"M-9 30C-4 25 -9 18 0 17C9 18 4 25 9 30Q0 34 -9 30Z",wash(g,18,13,"#ffec98","#c77530","#ffcd69"),"#602e26",1.4);
    oval(g,-2,22,1.4,2.7,"#fffbd5",.24);
    g.restore();
  }
  function fish(g,phase,ink,t,yawn,lit,chime=phase>=2) {
    const paper=phase===0, wood=phase===1;
    const [,top,mid,dark]=inks[ink] || inks.tide;
    const edge=paper?"#73443b":"#492731", gilt=paper?"#bf7651":"#ffe295";
    const fin=paper?"#f7d6b8":wood?"#bf7341":wash(g,-29,55,"#ffca70","#d86242","#902843");
    const body=paper?"#fff2d1":wood?wash(g,-35,70,"#fff2c2","#d99859","#985032"):wash(g,-34,65,top,mid,dark);
    g.save();
    g.lineCap=g.lineJoin="round";
    if (lit) light(g,-10,4,134,lit*.88);
    if (chime) bell(g,t);
    shape(g,"M-32 -23Q-18 -57 19 -39L11 -35L28 -35L17 -18M-17 22Q-7 44 19 40L11 20",fin,edge,2);
    shape(g,"M-22 -30Q-11 -43 10 -40M-9 27L3 36",null,gilt,1.6);
    g.save();
    g.translate(40,0);
    if (!paper) g.rotate(.21*Math.sin(2.7*t));
    shape(g,"M-5 -3C16 -3 17 -30 48 -27Q44 -10 33 0Q45 10 46 28C18 27 16 8 -5 5Z",fin,edge,2.5);
    shape(g,"M6 0Q29 -10 40 -23M13 1Q28 8 39 22M21 0L34 -12M23 3L34 12",null,gilt,1.5);
    g.restore();
    const outline="M-68 0C-66 -30 -32 -40 -4 -34C21 -31 34 -15 49 -7Q55 0 49 8C25 13 16 34 -21 34Q-59 34 -68 5Z";
    shape(g,outline,body,edge,2.7);
    g.save(); g.clip(paths.get(outline));
    shape(g,"M-69 5Q-33 41 54 1L47 42H-65Z",wash(g,10,26,"#ffe6ab","#e98a52"));
    shape(g,"M-66 -4Q-43 -56 37 -11",null,"#fff8c183",3);
    if (wood) {
      shape(g,"M-65 -22Q-18 -14 35 -20M-26 -11Q0 0 53 -6M-62 13Q-17 23 48 9M-46 26L21 28",null,"#83412f61",1.2);
      oval(g,9,-4,11,4,"#a457395a"); oval(g,11,-4,6,2,"#fff0ae91");
    } else {
      for (let i=0;i<4;i++) for (let j=0;j<3;j++) {
        g.save(); g.translate(-13+13*i,-21+13*j+(i%2)*6);
        shape(g,"M0 -6Q12 0 0 6",null,gilt,1.1);
        oval(g,1,0,1.3,1.3,gilt); g.restore();
      }
    }
    if (lit) light(g,-13,18,53,lit);
    g.restore();
    shape(g,"M-31 -31Q-6 -4 -27 25",null,gilt,1.7);
    shape(g,"M-23 4Q-4 -3 6 18Q-14 22 -23 4Z",fin,edge,1.6);
    shape(g,"M-18 7L0 16",null,gilt,1.4);
    if (!paper) {
      oval(g,43,0,5.4,5.4,edge); oval(g,43,0,4,4,"#efae51"); oval(g,42,-1,1.6,1.6,"#fff6c8");
    }
    // A sleepy eye, blush and a mouth cut through the painted edge.
    oval(g,-46,-6,12,10,"#fff2c7");
    shape(g,"M-55 -7Q-48 1 -38 -7M-51 -19L-43 -21",null,edge,2.6);
    oval(g,-42,9,7,3,"#ff8b68",-.15);
    oval(g,-65,6,6+yawn*3,3+yawn*10,"#ffb46d",-.16);
    oval(g,-66,6,4+yawn*2,1.7+yawn*8,edge,-.16);
    if (yawn>.4) oval(g,-66,6+5*yawn,3.6*yawn,2*yawn,"#ed7761");
    g.restore();
  }
  const offset=143;
  function subject(s,v,group,position) {
    if (!group || s.area!=="winter" || !s.together || !s.story.includes("fishLight")) return;
    const stop=Chapter.stops.find(q=>q.id==="lanterns");
    if (v ? v.spot.id!==stop.id : Math.abs(s.x-stop.x)>stop.radius) return;
    const x=stop.x+offset;
    const a=position(x-109,321), b=position(x+127,605);
    if (a.x<0 || b.x>1280 || a.y<0 || b.y>720) return;
    return {pair:group,name:"鱼灯合影",left:Math.min(group.left,a.x),right:Math.max(group.right,b.x),
      top:Math.min(group.top,a.y),bottom:Math.max(group.bottom,b.y)};
  }
  function paint(g,s,v,t,cam) {
    // The travelling sign stays on the lantern street once the stall opens.
    const installed=s.area==="winter" && s.story?.includes("fishLight");
    if (s.print || (!installed && v?.spot.kind!=="sign")) return;
    const i=installed ? 3 : stops.findIndex(p=>p.id===v.spot.id);
    const anchor=Chapter.stops.find(q=>q.id===stops[i].id).x+offset-cam;
    if (anchor< -235 || anchor>1500) return;
    const time=s.still?0:t;
    const lit=i===3 ? installed?1:Journey.ease(v.lamp || 0) : 0;
    g.save();
    if (!installed) g.globalAlpha*=v.zoom;
    g.translate(anchor,430);
    g.lineCap=g.lineJoin="round";
    oval(g,99,161,48,7,"#28203845");
    oval(g,101,161,21,3,"#26182756");
    if (!lit) {
      oval(g,158,156,71,4,"#40274336",-.075);
      oval(g,174,153,40,8,"#40274321",-.06);
    }
    if (lit) {
      g.save(); g.scale(1,.16); light(g,-5,1010,126,lit*.52); g.restore();
      light(g,-10,10,190,lit*.53);
    }
    // Trestle, brass fittings and crossed lashings.
    shape(g,"M94 157L96 -95L104 -99L108 157Z","#754636","#392534",2.4);
    shape(g,"M97 -88L96 151M101 -37L102 88",null,"#efac60",2.1);
    shape(g,"M83 161L90 125L111 125L119 161Z",wash(g,125,35,"#976145","#392733"),"#412631",2);
    shape(g,"M90 128H111M88 136H113",null,"#efa35a",2.6);
    shape(g,"M99 -39Q93 -76 51 -79L85 -78Q64 -65 80 -57Q93 -57 85 -67",null,"#422732",4);
    shape(g,"M-68 -85L119 -89L119 -80L-68 -77Z","#ad6038","#4f2b2d",2.2);
    shape(g,"M-66 -84L117 -88M93 -93L108 -77M108 -93L93 -76",null,"#ffcd7a",2.5);
    oval(g,-68,-81,5,6,"#ffcd79");
    if (i===3) shape(g,"M-67 -85Q-66 -91 -57 -90L25 -93Q33 -98 46 -94L89 -95L91 -90Z","#eaf5ff","#b2d2f6");
    // Edge glints, joinery and fine grain break up the long timber silhouette.
    shape(g,"M102 -26Q99 20 103 46T102 114M100 66L99 112M-49 -81L72 -84",null,"#452f3296",1.4);
    shape(g,"M-43 -86L-42 -76M-39 -86L-38 -76M24 -87L25 -78M28 -87L29 -78",null,"#743629",2.2);
    for (const x of [94,106]) oval(g,x,132,1.65,1.65,"#ffdf98");
    if (i===3) {
      shape(g,"M77 161Q82 154 89 158Q96 152 104 159Q112 151 125 161L118 164L88 164Z","#e7ebff");
      if (lit) light(g,88,38,56,lit*.36);
    }
    g.translate(-7,-80);
    g.rotate(.04*Math.sin(2.7*time+.2));
    shape(g,"M-37 0L-32 51M34 0L33 70",null,"#47282e",3.4);
    shape(g,"M-37 0L-32 51M34 0L33 70",null,"#ffcf8a",1.5);
    g.translate(0,80);
    // During the second scene the tail is stiff until the screw is loosened.
    const beat=i===1 ? (v.hinge || 0) : time;
    const yawn=s.still ? .72 : Math.pow(.5+.5*Math.sin(time*1.45),2);
    if (i===0) {
      shape(g,"M-90 -50L95 -46L98 44L-87 47Z","#fff4d9","#8e604b",2);
      shape(g,"M-83 -44L88 -40L92 38L-81 41Z",null,"#e8ac82",1.5);
      shape(g,"M-40 -55L-25 -55L-25 -41L-40 -41ZM28 -54H42V-40H28Z","#c77a59c7");
      g.scale(.87,.87);
    }
    if (i===2) {
      // The bell follows the knot. Do not show it while the pair discuss the bicycle.
      const show=Journey.ease((v.hinge || 0)/1.2);
      g.save(); g.globalAlpha*=show; bell(g,time); g.restore();
    }
    fish(g,i,s.fishInk,s.still?0:beat,yawn,lit,i===3);
    if (lit && !s.still) {
      for (let j=0;j<7;j++) {
        const f=(time*.28+j/7)%1;
        const x=Math.sin(18*j+f*3)*91-9;
        light(g,x,62-f*132,3+2*Math.sin(j),lit*Math.sin(Math.PI*f));
      }
    }
    g.restore();
  }

  function card(n,ink,scale,photo) {
    const height=photo ? 820 : 472;
    const page=document.createElement("canvas");
    page.width=960*scale; page.height=height*scale;
    page.setAttribute("aria-label","会打哈欠的鱼 · "+n+" 幅画稿");
    const g=page.getContext("2d");
    g.scale(scale,scale);
    g.fillStyle=wash(g,0,height,"#faebcd","#fffae9","#f3e2bc");
    g.fillRect(0,0,960,height);
    g.strokeStyle="#ad7749"; g.lineWidth=1.5; g.strokeRect(14,14,932,height-28);
    g.textAlign="center"; g.fillStyle="#1e4948";
    g.font="bold 38px serif"; g.fillText("会打哈欠的鱼",480,76);
    shape(g,"M71 64H305M655 64H889",null,"#af734d",1.5);
    for (let i=0;i<4;i++) {
      g.save(); g.translate(153+i*218,226);
      g.save();
      g.beginPath(); g.roundRect(-101,-116,202,232,[101,101,6,6]); g.clip();
      const sky=[["#82c9ce","#fff3db","#f3a597"],["#439aca","#fff5c9","#20959d"],
        ["#ca6d45","#ffdd9b","#b95938"],["#172747","#456297","#cbdae5"]][i];
      g.fillStyle=i<n?wash(g,-116,232,...sky):"#e3d8bc";
      g.fillRect(-101,-116,202,232);
      if (i<n) {
        oval(g,18,-68,25,25,i===3?"#fff2bd":"#fff6dfa3");
        shape(g,"M-103 60Q-33 23 9 68L104 24V117H-103Z","#3146555c");
        shape(g,"M-104 79Q-36 54 28 99Q74 58 104 73V120H-104Z","#19384a68");
        for (let j=0;j<30;j++) {
          const x=Math.sin(j*33)*94, y=(j*43)%224-112;
          oval(g,x,y,1+j%3,i===0?4:1.5,["#ffe1dd","#e9fffbc5","#ffd785","#f9fcffdb"][i],j);
        }
        shape(g,"M-48 -119L-40 -22M30 -119L22 -11",null,"#624039",2);
        g.translate(-7,0); g.rotate((i%2?1:-1)*.09);
        fish(g,i,ink,2+i,[.27,.5,.8,1][i],i===3?1:0);
      }
      g.restore();
      g.font="bold 23px serif"; g.fillStyle=i<n?"#234646":"#8a7759";
      g.fillText(["春 · 纸样","夏 · 木尾","秋 · 铜铃","冬 · 灯火"][i],0,152);
      g.restore();
    }
    g.font="22px serif"; g.fillStyle="#874736";
    g.fillText(n===4?"寻枝画鱼　·　时屿装尾　·　风来替我们吆喝":"四季湖边　·　小铺筹备中",480,429);
    if (photo) {
      g.save();
      g.translate(343,617); g.rotate(-.035);
      g.fillStyle="#a5754640"; g.fillRect(-260,-147,536,311);
      g.fillStyle="#fffef7"; g.fillRect(-268,-155,536,311);
      g.drawImage(photo,-256,-144,512,288);
      g.fillStyle="#ddac6fba"; g.fillRect(-57,-163,114,30);
      g.restore();
      g.fillStyle="#234646"; g.font="bold 31px serif";
      g.fillText("这页留给今天",764,564);
      g.font="22px serif"; g.fillStyle="#874736";
      g.fillText("冬灯岭 · 雪夜灯街",764,623);
      g.fillText("寻枝　与　时屿",764,670);
      Passport.seal(g,3,765,734,34,true);
    }
    return page;
  }
  function journal(s,entry,guideTo,download,save) {
    const n=count(s), together=Tale.canJoin(s);
    if (!together && !n) return;
    const notes=[];
    if (together) notes.push((s.together?"":"先按 C 与时屿同行。")+"点地点指路，到达后按 Q。");
    if (n===4 && together) notes.push("在雪夜灯街的鱼灯下按 P、C 构图，空格拍下两人的合影，贴进画册。可以重拍。");
    const item=entry("会打哈欠的鱼　"+n+" / 4",notes);
    let photo;
    const valid=()=>item.isConnected && !item.closest("[hidden]");
    if (n) {
      const block=document.createElement("div");
      block.className="fishPrint";
      const preview=document.createElement("div");
      block.append(preview);
      function refresh() {
        preview.replaceChildren(card(n,s.fishInk,1,photo));
        for (const b of block.querySelectorAll("button"))
          b.setAttribute("aria-pressed",b.dataset.ink===s.fishInk);
      }
      for (const [key,[name,,mid]] of Object.entries(inks)) {
        const b=document.createElement("button");
        b.dataset.ink=key; b.style.setProperty("--ink",mid); b.textContent=name;
        b.onclick=()=>{ s.fishInk=key; save(); refresh(); };
        block.append(b);
      }
      block.append(" 给鱼上色 · 秋冬可见");
      item.append(block);
      item.addEventListener("toggle",async()=>{
        if (!item.open || preview.firstChild) return;
        refresh();
        if (!s.fishPhoto) return;
        const image=new Image();
        image.src=s.fishPhoto;
        const button=item.querySelector("#saveFish");
        button.disabled=true;
        try {
          await image.decode();
          if (!item.isConnected) return;
          photo=image;
          refresh();
        } catch {
          block.append("合影损坏，可回雪夜灯街重拍。");
        } finally { button.disabled=false; }
      });
    }
    if (n===4) {
      const b=document.createElement("button");
      b.id="saveFish"; b.className="saveDeck"; b.textContent="保存四季画册";
      b.onclick=()=>download(card(n,s.fishInk,2,photo),"四季旅人-会打哈欠的鱼.png",valid);
      item.append(b);
    }
    if (together) for (const p of stops.slice(0,n+1).reverse()) {
      const b=document.createElement("button");
      b.className="sideCard"; b.dataset.sign=p.id;
      b.textContent=(s.story.includes(p.seq)?"回看":"下一页")+" · "+p.place+" · "+p.action;
      b.onclick=()=>guideTo(p.id,"sign");
      item.append(b);
    }
  }
  return {scenes,restore,available,offer,notice,paint,journal,count,subject};
})();
