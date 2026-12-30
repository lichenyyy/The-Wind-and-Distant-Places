"use strict";
// Only a completed prefix counts. Day changes are explicit departures.
const Seven = (() => {
  const order = "S1 S2 S3 S4 S5 H1 H2 H3 H4 H5 A1 A2 A3 A4 A5 W1 W2 W3 W4 W5 W6 F1 F2 F3 F4 F5".split(" ");
  const coast = area => Shores.ports.indexOf(Shores.port(area));
  const has = (s,id) => !!s.thread?.done?.includes(id);
  function limit(s) {
    return has(s,"A5") ? 3 : has(s,"H5") ? 2 : has(s,"S5") ? 1 : 0;
  }
  function open(s,area) {
    return coast(area)<=limit(s) && (area!=="peak" || (has(s,"W5") && s.thread.day===7));
  }
  function route(s,area) {
    if (!open(s,area)) return "locked";
    return Math.abs(coast(s.area)-coast(area))>1 ? "change" : "go";
  }
  const milestones = {S3:2,H3:4,W5:7};
  const arrivals = [1,3,5,6];
  const chapters = [], extras = [];
  const stories = new Map();
  function add(id,spot,name,make,after=null) {
    const item={id,spot,name,make,after};
    stories.set(id,item);
    (after ? extras : chapters).push(item);
  }
  function current(s) {
    const t=s.thread;
    if (!has(s,"S1")) {
      if (!s.story.includes("flower")) return {spot:"shop",name:"去花店接过铃姨的芍药"};
      if (!s.story.includes("xu")) return {spot:"xu",name:"在钟楼下向老许问路"};
      return {spot:"station",name:"去临湖站台等湖光号"};
    }
    if(t.ending==="silent") return stories.get("F4");
    if (Tale.solo(t)) return null;
    return chapters.find(p=>!has(s,p.id.split("-")[0]) && !t.sections.includes(p.id));
  }
  function goal(s) {
    const t=s.thread, next=current(s);
    if (Tale.solo(t)) return t.firstStep ? "风与远方 · 继续旅行" : "";
    if (t.tomorrow) return (t.tomorrow===7?"明早一起登山":"明早赴约")+" · 打开手账确认";
    if (!next) return "沿着已开放的步道散步吧";
    return "第"+("〇一二三四五六七"[t.day]||"一")+"天　"+(s.story.includes("meet")&&!s.together?"按 C 邀时屿同行 · ":"")+next.name;
  }
  function restore(s,a) {
    const t=s.thread,fresh=a.version===5;
    // A first launch and a reload during the opening must serialize the
    // same day-one fields. Only v5 can supply their saved values.
    const old=fresh && a.thread || {};
    s.holding=false;
    t.done=[]; t.choices={}; t.sections=[]; t.dates=[]; t.pages=[]; t.signs=[];
    if (Tale.solo(t)) {
      const silent=fresh && old.ending==="silent" && old.active==="F4";
      t.done=silent?order.slice(0,-2):order.slice();
      t.ending=silent?"silent":"creditsDone";
      t.firstStep=!fresh || old.firstStep!==false || s.area!=="peak";
    }
    else if (s.story.includes("meet")) {
      t.done.push("S1");
      if (fresh && Array.isArray(old.done)) {
        for (const id of order.slice(1,-2)) {
          if (old.done[t.done.length]!==id) break;
          t.done.push(id);
        }
      }
    }
    const next=order[t.done.length];
    t.sections=chapters.filter(p=>p.id.includes("-") && p.id.split("-")[0]===next &&
      Array.isArray(old.sections) && old.sections.includes(p.id)).map(p=>p.id);
    for (const [k,v] of Object.entries(old.choices||{})) {
      if (/^[a-zA-Z][a-zA-Z0-9]{0,25}$/.test(k) && Number.isInteger(v) && v>=0 && v<12) t.choices[k]=v;
    }
    t.dates=extras.filter(p=>has(s,p.after) && Array.isArray(old.dates) && old.dates.includes(p.id)).map(p=>p.id);
    if(Tale.validPhoto(old.face)) t.face=old.face;
    else if(Tale.validPhoto(old.letter?.photo))t.face=old.letter.photo;
    t.backup=typeof old.backup==="string" && /^[a-z0-9-]{6,40}$/.test(old.backup) ? old.backup : null;
    t.soloStepSaved=Tale.solo(t) && old.soloStepSaved===true;
    if(!Tale.solo(t))t.firstStep=false;
    t.accepted=old.accepted===true && has(s,"W6");
    t.requested=old.requested===true && t.accepted;
    t.touched=old.touched===true && t.requested;
    t.part=has(s,"F2")&&Number.isInteger(old.part)?Math.max(0,Math.min(9,old.part)):0;
    if(has(s,"F2")&&!has(s,"F3")) t.view="shiyu";
    if(has(s,"F3")&&old.letter?.status==="carried") t.letter.status="carried";
    t.beat=Number.isInteger(old.beat) && old.beat>=0 && old.beat<200 ? old.beat : 0;
    t.active=typeof old.active==="string" && old.active===current(s)?.id ? old.active : "";
    if (!t.active) t.beat=0;
    t.handOver=t.active==="A3" && t.beat>0;
    t.migrated=old.migrated===true;
    for (const [id,day] of Object.entries(milestones)) {
      if (!has(s,id)) continue;
      if (!Tale.solo(t) && old.day<day && t.done.at(-1)===id) t.tomorrow=day;
      else t.day=Math.max(t.day,day);
    }
    for (const [i,id] of ["H1","A1","W1"].entries()) {
      const day=arrivals[i+1];
      if (has(s,id) || (limit(s)>i && old.day>=day)) t.day=Math.max(t.day,day);
    }
    sync(s);
    if (!open(s,s.area)) {
      s.area="road"; s.x=has(s,"S1")?1090:400; t.migrated=true;
    }
    if (!open(s,s.wait.area)) s.wait={area:"road",x:3537};
  }
  function sync(s) {
    const t=s.thread;
    if (has(s,"A5")&&!Tale.solo(t)) t.letter={status:t.letter.status==="carried"?"carried":"sealed",photo:t.face||null};
    t.notebook.holder=(has(s,"A3")||t.handOver)?"shiyu":"xunzhi";
    t.pages=["S4","H2","A2","W3"].filter(id=>has(s,id));
    t.signs=["S4","H2","A2","W2"].filter(id=>has(s,id) && (id!=="W2" || !t.choices.private));
  }
  function complete(s,id) {
    const t=s.thread;
    if (has(s,id)) return;
    if (id.includes("-")) t.sections.push(id);
    else if (stories.get(id)?.after) {
      if (!t.dates.includes(id)) t.dates.push(id);
      return; // A detour never clears the active main-story checkpoint.
    } else if (id===order[t.done.length]) {
      t.done.push(id); t.sections=[];
      if (milestones[id]) t.tomorrow=milestones[id];
    }
    t.active=""; t.beat=0;
    sync(s);
  }
  function landing(s,gate) {
    const day=arrivals[coast(gate.to)];
    if (s.thread.day<day) return {...gate,to:Shores.port(gate.to).area,y:295,day};
    if (gate.to==="peak"&&!has(s,"W6")) return {...gate,y:235};
    return gate;
  }
  return {order,chapters,extras,stories,add,coast,has,limit,open,route,goal,current,restore,complete,landing,sync};
})();
