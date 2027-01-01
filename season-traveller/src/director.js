"use strict";
const Director = (() => {
  let live=null;
  const el=id=>document.getElementById(id);
  const panel=el("episode"), canvas=el("closeup"), actions=el("beats");
  const ctx=canvas.getContext("2d");
  function button(root,label,click,id) {
    const b=document.createElement("button");
    b.textContent=label;
    b.onclick=click;
    b.type="button";
    if(id) b.id=id;
    root.append(b);
    return b;
  }
  function nearbyStory(spot) {
    if (!spot || spot.kind==="path" || !Seven.has(s,"S1")) return;
    if(spot.resident) return spot;
    if(Tale.solo(s.thread))return Finale.solo(spot.id);
    const next=Seven.current(s);
    if (next?.id && next.spot===spot.id && !s.thread.tomorrow &&
        (next.id!=="S2" || s.story.includes("summit"))) return next;
    if(spot.id==="ladder" && Seven.has(s,"A3") && s.together) {
      if(s.guide===spot.id && s.guideAction==="note") return;
      return Autumn.revisit;
    }
    return Seven.extras.find(p=>p.spot===spot.id && Seven.has(s,p.after) &&
      !s.thread.dates.includes(p.id) && s.together);
  }
  function close() {
    live?.pack?.dispose();
    live=null;
    panel.hidden=true;
    keys.clear();
    panels();
    SpringSound.scene(lakeSound(),false,s.area,s.skies);
    save();
  }
  function prepare(title) {
    stopFollowing();
    keys.clear();
    pointer=null;
    if(reading) journal(false);
    if(mapping) mapOpen(false);
    el("hud").hidden=el("toast").hidden=true;
    panel.hidden=false;
    el("beatTitle").textContent=title;
    canvas.width=c.width;
    canvas.height=c.height;
    SpringSound.scene(lakeSound(),true,s.area,s.skies);
    const bg=document.createElement("canvas");
    bg.width=c.width;
    bg.height=c.height;
    bg.getContext("2d").drawImage(c,0,0);
    live={bg,values:{...s.thread.choices},age:0,phase:0,slot:0,position:.5};
  }
  function menu(title,line,options) {
    prepare(title);
    live.menu=options;
    live.beat={art:"travel",useWorld:true,line};
    render();
  }
  function start(item,read=false) {
    const t=s.thread;
    const ending=/^F[1-4]$/.test(item.id);
    if(item.solo || item.resident)read=true;
    if(item===Autumn.revisit && !read) {
      return menu("柿子坡的树荫","梯子靠在树旁，长凳上还空着半个位置。",[
        [item.name,()=>start(item,true)],
        ["寻找梯边的刻痕",()=>{close();interact("scenery");}]
      ]);
    }
    if(item.id==="F1" && !read && !t.accepted && s.together){
      return menu("灯塔旁","即将进入连续剧情。登山前的同行旅程会单独保留。",[
        ["稍后再来",close],
        ["我准备好了",()=>{
          secureJourney(()=>{t.accepted=true;start(item);});
        }]
      ]);
    }
    if (!read && !s.together && !item.solo && t.ending!=="silent") {
      if (!Tale.canJoin(s)) return;
      menu(item.name,"要不要请时屿一起来？",[
        ["叫他过来",()=>{close();companion();start(item);}],
        ["自己先看看",()=>{close();interact("scenery");}]
      ]);
      return;
    }
    prepare((read&&!item.solo&&!item.resident?"同行旧页　·　":"")+item.name);
    if(!item.resident) for(const n of ["childhood","view-shiyu","dawn","packing"]) loadArt(n,true);
    live.item=item;
    if(item.id==="A5"){loadArt("residents",true);loadArt("fair",true);}
    if(["W1","W2"].includes(item.id))loadArt("residents",true);
    if(item.id==="A4-bag")loadArt("couriers",true);
    live.locked=ending&&!read;
    if(ending)for(const key of ["quay","autumn","mill","ridge"])loadArt(key,true);
    live.read=read;
    if(s.thread.face) {
      live.photo=new Image();
      live.photo.src=s.thread.face;
    }
    const set=Guide.resolve(item.spot,s)?.area;
    live.beats=item.make(live.values,s);
    if(live.read && set && set!=="road" && set!==s.area && !ending){
      loadArt(set,true);
      live.beats=live.beats.map(b=>({...b,back:set}));
    }
    let i=0;
    if(!read && s.thread.active===item.id) {
      const offset=live.beats.findIndex((b,j)=>(b.checkpoint??j)===s.thread.beat);
      if(offset>=0)i=offset;
    }
    if(item.id==="F4"&&!read&&t.ending==="silent") {
      const at=live.beats.findIndex(b=>b.expire);
      i=Math.max(at,i);
      if(at===i)live.beats[at]={...live.beats[at],art:"alone",pause:0};
    }
    show(i);
  }
  function display(value) {return typeof value==="function"?value(live.values,s):value;}
  function show(i) {
    const f=live;
    while(f.beats[i]?.omit?.(f.values)) i++;
    if(i===f.beats.length)return finish();
    f.index=i;
    f.age=0;
    const b=f.beat=f.beats[i];
    if(b.art==="glance")f.glanceStart??=f.phase;
    if(b.art==="moonWake") {
      f.crossing=f.phase;
      f.bow=f.position;
    }
    if(f.item.id==="W4" && (b.art==="joined"||b.art==="lean")) f.holdStart??=f.phase;
    f.slot=b.options ? f.values[b.key]??b.start??0 : 0;
    f.position=b.target!=null?b.start:.5;
    if(b.dateMotion)f.dateStep={at:0,follow:0};
    if(b.options){
      if(f.slot>=b.options.length) f.slot=b.start??0;
      f.values[b.key]=f.slot;
    }
    if(f.pack && b.art!=="packLetter") {f.pack.dispose();f.pack=null;}
    if(!f.read && !f.item.after) {
      const t=s.thread;
      t.active=f.item.id;
      t.beat=b.checkpoint??i;
      if(b.request)t.requested=true;
      if(b.part){t.view="shiyu";t.part=b.part;}
      if(b.expire && !Tale.solo(t)) {
        if(!Tale.expire(t))throw Error("未到约定的时间");
        t.finished=true;t.ending="silent";s.together=false;s.holding=false;
        t.letter.status="carried";t.view="xunzhi";
        s.wait={area:"road",x:3537};
        Company.join(s);
      }
      if(b.poem && !s.poems.includes(b.poem)) s.poems.push(b.poem);
      save();
    }
    if(f.item?.id==="A5" && b.checkpoint===3 && f.values.wheel===1)SpringSound.landmark("westPost");
    if(b.knock) SpringSound.cup(false);
    if(b.borrow&&!f.values.private) SpringSound.drops();
    if(b.sound==="water") SpringSound.drops();
    else if(b.sound) SpringSound.foley(b.sound);
    render();
  }
  function render() {
    const f=live,b=f.beat;
    el("beatExit").hidden=!!f.locked || !!b.credits;
    el("beatTitle").hidden=!!(b.last||b.credits||b.expire||b.call);
    el("beatWho").textContent=b.who||(b.part?"时屿　·　"+b.part+" / 9":"");
    el("beatLine").textContent=display(b.line);
    el("beatSkip").hidden=!!f.menu || !!b.action || !!b.last || f.item?.id==="F4"&&f.index>=f.beats.findIndex(q=>q.expire);
    actions.replaceChildren();
    if (f.menu) {
      for(const [label,run] of f.menu) button(actions,label,run);
    } else if(b.options) {
      if(b.options.length>4) {
        button(actions,"← 上一张",()=>shift(-1));
        button(actions,b.options[f.slot]+" / 12",()=>shift(1));
        button(actions,"下一张 →",()=>shift(1));
      } else b.options.forEach((opt,i)=>{
        const btn=button(actions,opt,()=>select(i));
        btn.setAttribute("aria-pressed",String(f.slot===i));
      });
    } else if(b.target!=null) {
      button(actions,"←",()=>shift(-1));
      button(actions,"→",()=>shift(1));
      button(actions,"帮我对准",()=>{f.position=b.target;render();});
    }
    if(!f.menu) button(actions,b.action||(b.last?"◇":"继续　E"),confirm,"beatConfirm");
    update();
    paint(0);
  }
  function update() {
    const f=live,b=f.beat;
    if(b.stopAtTarget)f.position=b.start>b.target?Math.max(f.position,b.target):Math.min(f.position,b.target);
    if(!f.menu) el("beatConfirm").disabled=(b.target!=null && Math.abs(f.position-b.target)>.105) ||
      (!reducedMotion.matches && (f.age<(b.pause||0) || (b.dateMotion && f.dateStep.at<.99)));
    if(b.expire || b.call) {
      // Reserve the button's space while the picture and the whistle play.
      el("beatConfirm").style.visibility=el("beatConfirm").disabled?"hidden":"visible";
    }
    if(f.menu) [...actions.children].forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===f.slot)));
  }
  function select(index) {
    const f=live;
    if(f.beat.key==="draw"){f.stroke=null;f.sketch=null;}
    f.slot=index;
    if (!f.menu) f.values[f.beat.key]=index;
    render();
  }
  function shift(dir) {
    const f=live,b=f.beat,options=f.menu||b.options;
    if(options) select((f.slot+dir+options.length)%options.length);
    if(b.target!=null) f.position=Math.min(1,Math.max(0,f.position+.075*dir));
    update();
  }
  function finish() {
    const f=live,id=f.item.id;
    if(f.read) return close();
    const t=s.thread;
    for(const b of f.beats) if(b.key) t.choices[b.key]=f.values[b.key]??b.start??0;
    Seven.complete(s,id);
    if(id==="F1"||id==="F2"||id==="F3"){
      const next=Seven.current(s);
      if(id==="F2")t.view="shiyu";
      if(id==="F3")t.view="xunzhi";
      return start(next);
    }
    if(id==="F4"){
      Seven.complete(s,"F5");t.ending="creditsDone";
      t.firstStep=false;t.finished=true;
      s.x=1230;s.area="peak";s.together=false;s.holding=false;
      Guide.select(s);Company.join(s);
      previousGoal=cam=Chapter.cam(s.area,s.x);
      motion=Traveller.create();motion.face=-1;
      close();
      if(!backup(".alone")) el("saveWarning").hidden=false;
      return;
    }
    if(id==="W4"&&t.choices.lean===0) {
      // The rail close-up is a stop, even if E was pressed mid-sprint.
      const facing=motion.face;
      motion=Traveller.create();
      motion.face=facing;
      const offset=s.x-s.wait.x;
      if(s.wait.area!==s.area || Math.abs(offset)<35 || Math.abs(offset)>49)
        s.wait={area:s.area,x:s.x-43*facing};
      Company.join(s);
      s.holding=true;
    }
    if (s.guide===f.item.spot) Guide.select(s);
    const card=Shores.cards.find(p=>p.id===f.item.spot);
    if(card&&!s.cards.includes(card.name)) s.cards.push(card.name);
    close();
    if(t.tomorrow && !f.item.after) return tomorrow();
    if(id==="S5"||id==="H5"||id==="A5") {
      const port=Shores.ports[Seven.limit(s)];
      return menu("下一程","船票收好了。要现在出发吗？",[
        ["明天去"+port.name,()=>{close();travel({to:port.area,y:port.x});}],
        ["再逛逛",close]
      ]);
    }
    notify(Seven.goal(s));
  }
  function secureJourney(go) {
    if(mountainSaved() || backup(".mountain")) return go();
    menu("保存同行旅程","本机空间不足，无法另存。请先把这份旅程下载到本地。",[
      ["稍后再来",close],
      ["导出同行旅程",()=>{
        el("exportTravel").click();
        menu("确认备份","请检查下载的 JSON 文件。继续后，这台设备可能无法自动保存新进度。",[
          ["先返回",close],["已保存文件，继续",go]
        ]);
      }]
    ]);
  }
  function tomorrow() {
    const t=s.thread,day=t.tomorrow;
    const label=day===2?"明早去开张":day===4?"明早赴约":"明早一起登山";
    menu("约好了","也可以先散步，等准备好了再从手账出发。",[
      [label,()=>{
        const go=()=>{
          close();
          if(day===2) travel({to:"creek",y:236,day});
          else {t.day=day;delete t.tomorrow;save();notify(Seven.goal(s));}
        };
        if(day===7)secureJourney(go);
        else go();
      }],["再逛一会儿",close]
    ]);
  }
  function portrait(f) {
    const image=document.createElement("canvas");
    image.width=512;image.height=288;
    StoryArt.draw(image.getContext("2d"),{...f,beat:{art:"portrait",clean:true},
      values:{...f.values,crop:f.values.print===2?1:f.values.crop},phase:0},art,s,true);
    return thumbnail(image,448,.88);
  }
  function repairPhoto(){
    const t=s.thread;
    if(!art.crew||!Seven.has(s,"H4"))return;
    const fallback=()=>{
      t.face=portrait({values:{...t.choices,crop:1},bg:c,position:.5,age:2});
      if(Seven.has(s,"A5"))t.letter.photo=t.face;
      save();
    };
    if(!t.face)return fallback();
    const check=new Image();
    check.onerror=fallback;
    check.src=t.face;
  }
  function confirm(skip=false) {
    const f=live,b=f.beat;
    if(f.menu) return skip!==true && f.menu[f.slot][1]();
    if(el("beatConfirm").disabled || (skip===true && b.action)) return;
    if(b.wait)return show(f.index-1);
    if(b.last && skip===true)return;
    if(b.art==="teaSwap"||b.art==="firstSip")SpringSound.cup(b.swap===2);
    if(b.art==="listenMill")SpringSound.drops();
    if(!f.read && b.key==="wet") {
      const t=s.thread;
      t.choices.wet=f.slot;
      t.beat=f.index+1;
      Guide.select(s);
      close();
      return;
    }
    if(!f.read&&b.touch)s.thread.touched=true;
    if(!f.read&&b.carry)s.thread.letter.status="carried";
    if(b.key && !f.read && !f.item.after) s.thread.choices[b.key]=f.slot;
    if(!f.read && f.item.id==="A3" && b.art==="handover") {s.thread.handOver=true;Seven.sync(s);}
    if(b.key==="photo" && (f.slot || !f.photo?.naturalWidth)) {
      const portraitURL=portrait({...f,values:{...f.values,crop:1}});
      if(!f.read)s.thread.face=portraitURL;
      f.photo=new Image();
      f.photo.src=portraitURL;
    }
    if(b.key==="print") {
      if(f.slot===1) return show(f.index-2);
      if(!f.read) s.thread.face=portrait(f);
    }
    let i=f.index+1;
    if(skip===true) while(i<f.beats.length && !f.beats[i].action && !f.beats[i].poem && !f.beats[i].expire && !f.beats[i].last && !f.beats[i].request) i++;
    if(i===f.beats.length) finish();
    else show(i);
  }
  function key(e) {
    if(!live) return false;
    const k=e.key.toLowerCase();
    if(k==="tab"||e.ctrlKey||e.metaKey) return true;
    if((k==="enter"||k===" ") && actions.contains(e.target) && e.target!==actions) return true;
    e.preventDefault();
    if(["a","arrowleft","arrowdown"].includes(k)) shift(-1);
    else if(["d","arrowright","arrowup"].includes(k)) shift(1);
    else if(!e.repeat) {
      if(k==="escape"&&!live.locked) close();
      if(["e","enter"," "].includes(k)) confirm();
      if(k==="f") confirm(true);
    }
    return true;
  }
  function aim(e) {
    if(!live || live.menu) return;
    const f=live,b=f.beat,rect=canvas.getBoundingClientRect();
    const pos=Math.min(1,Math.max(0,((e.clientX-rect.left)/rect.width-.2)/.6));
    if(b.key==="draw") {
      Ice.stroke(f,e,rect,select);
      return;
    }
    if(b.target!=null) f.position=pos;
    else if(b.options) select(Math.round(pos*(b.options.length-1)));
    update();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);aim(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)) aim(e);};
  canvas.addEventListener("pointerup",e=>{if(live?.beat.key==="draw")aim(e);});
  canvas.addEventListener("lostpointercapture",e=>{
    if(live?.stroke?.id===e.pointerId)live.stroke=null;
  });
  el("beatSkip").onclick=()=>confirm(true);
  el("beatExit").onclick=close;
  function paint(dt) {
    const f=live;
    if(!reducedMotion.matches && dt>0)Sandbar.sound(f.beat,f.values,f.age,f.age+dt);
    // Clock the replies with the sail. Exiting or pausing never leaves a pending timer.
    if(f.beat.knock) for(const at of [.34,.55])
      if(f.age<at && f.age+dt>=at) SpringSound.cup(true);
    if(f.beat.dateMotion)SnowDate.step(f,dt,reducedMotion.matches);
    f.age+=dt;
    f.phase+=dt;
    if(f.beat.credits && f.age>6.5)return finish();
    update();
    if(f.item?.id==="H3")
      SpringSound.scene(lakeSound(),true,s.area,f.beat.art==="copper"||
        (f.beat.art==="rain"&&(f.beat.target==null||f.position<.55)));
    StoryArt.draw(ctx,f,art,s,reducedMotion.matches);
  }
  function journalPages(entry) {
    const t=s.thread;
    const list=Seven.extras.filter(p=>Seven.has(s,p.after)&& !t.dates.includes(p.id)&&!Tale.solo(t));
    if(list.length) {
      const page=entry("回去看看",["同行时回到这些地方，按 E 停一停。"]);
      for (const p of list) button(page,p.name,()=>guideTo(p.spot)).className="sideCard";
    }
    if(t.pages.length){
      const section=entry("六岁那年",["寻枝记得的四个午后"]);
      for(const [n,id] of ["S4","H2","A2","W3"].entries()){
        if(!t.pages.includes(id))continue;
        const item=Seven.stories.get(id);
        button(section,["过桥的蜗牛","两只左耳","离得最近的邮局","柜台上的冬灯岭"][n],()=>start(item,true)).className="sideCard";
      }
    }
    if (Seven.has(s,"S5")) {
      const page=entry("樱花孔船票",["风邮渡口 · 两张船票"]);
      const flip=button(page,"翻面",()=>{flip.textContent=flip.textContent==="翻面"?
        (t.choices.window?"白帆巷":"蜗牛站")+"　寻枝专用，坐前排":"翻面";});
      flip.className="sideCard";
    }
    if(Seven.has(s,"H3")) entry("借走明天的船票",["根据本地的气候……","如果这位旅客没有别的安排……","寻枝，明天一起出来好吗？"]);
    if(t.face) {
      const img=new Image();
      img.src=t.face;img.alt="时屿的正面照";img.style.width="100%";
      entry("珊瑚浅湾 · 留给家里",[]).append(img);
    }
    if(Seven.has(s,"H5")) entry("沙洲上",["我一路都在想，明天穿哪件好看。他大概以为我在认真看星星。"]);
    if(Seven.has(s,"A3")) {
      const copy=entry("十二张 · 手账抄页",Letters.map(([n,line])=>n+"　"+line));
      if(!Tale.solo(t)) button(copy,"去树荫下听他读",()=>guideTo("ladder")).className="sideCard";
      if(t.dates.includes("R4")) button(copy,"移动透明页",()=>start(Seven.stories.get("R4"),true)).className="sideCard";
    }
    if(Seven.has(s,"A5")) {
      const page=entry("两个勾",["明天和我去约会，好吗　✓","明天和我去约会，好吗　✓"]);
      if(t.dates.includes("R6")){
        const train=document.createElement("span");
        train.setAttribute("aria-label","麦田里经过的小列车");
        train.innerHTML='<svg width="124" height="30" viewBox="0 0 124 30" aria-hidden="true"><path d="M3 25H120" stroke="#a16c48"/><path fill="#b55638" d="M6 21V9H38V21ZM43 21V9H75V21ZM80 21V4H96V12H104V6H110V12H114L120 21Z"/><path stroke="#ffe4b8" stroke-width="6" stroke-dasharray="5 4" d="M10 14h26m11 0h26m12-4h7"/><path stroke="#513c35" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10" d="M11 22h102"/></svg>';
        page.append(train);
      }
    }
    if(Seven.has(s,"W2")){
      const page=entry("一格暖光",["寻枝　你再过来一点。"]);
      const card=SnowDate.postcard(art,t.choices);
      page.append(card);
      button(page,"保存灯影",()=>downloadPNG(card,"四季旅人-一格暖光.png")).className="sideCard";
      button(page,"再转一次纸灯",()=>start(Seven.stories.get("W2"),true)).className="sideCard";
    }
    if(Seven.has(s,"F2"))entry("在你看不见的十二年里",["那天的记忆 · 时屿"]);
    if(!Seven.has(s,"S2")) return;
    const page=entry("同行旧页",["那天他"+(t.choices.mountain?"托住了雪山。":"比山还高。")]);
    for(const p of [...Seven.chapters,...Seven.extras]) {
      if(/^F/.test(p.id)&&!t.finished)continue;
      if(!Seven.has(s,p.id.split("-")[0])&&!t.dates.includes(p.id)) continue;
      button(page,p.name,()=>start(p,true)).className="sideCard";
    }
  }
  function guideMain() {
    if(s.thread.tomorrow) return tomorrow();
    const next=Seven.current(s);
    if(!next) return;
    guideTo(next.spot);
  }
  el("mainGoal").onclick=guideMain;
  return {start,repairPhoto,nearbyStory,menu,paint,key,guideMain,journalPages,
    get active(){return live;}};
})();
