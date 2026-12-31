"use strict";
const $ = (id) => document.getElementById(id),
  c = $("view"),
  g = c.getContext("2d", { alpha: false }),
  W = 1280,
  H = 720,
  panoramaCanvas = $("panoramaView"),
  panoramaContext = panoramaCanvas.getContext("2d", { alpha: false }),
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)"),
  L = Spring.length,
  K = "wind.seasons.dev.v2",
  places = [
    { x: 400, name: "樱花道路", line: "想把这阵花雨寄给你。" },
    { x: 1900, name: "湖滨观景点", line: "白帆很慢，今天也慢慢过吧。" },
    { x: 2730, name: "湖畔街巷", line: "这条小街有面包和花的香气。" },
    { x: 3460, name: "乡间车站", line: "下一声铃响时，我会想起这里。" },
    ...Shores.cards,
  ];
const openingAssets = [...Spring.layers, "packing", "dawn", "atlas"];
const shoreAssets = ["poses","crew","atlas"];
const art = {};
let errors = [];
const fallback = () => ({
  x: 400,
  quality: "low",
  cards: [],
  visits: [],
  moments: [],
  posted: [],
});
function cleanList(list, names) {
  return Array.isArray(list)
    ? [...new Set(list.filter((n) => names.includes(n)))]
    : [];
}
function restoreJourney(a) {
  const s = fallback();
  s.x = Number.isFinite(a.x) ? Math.max(80, Math.min(L - 80, a.x)) : 400;
  s.quality = a.quality === "high" ? "high" : "low";
  s.visits = cleanList(
    a.visits,
    [...places.map(p => p.name), ...Object.values(Shores.areas)],
  );
  s.moments = cleanList(a.moments, Object.keys(Journey.memories));
  s.cards = Array.isArray(a.cards)
    ? [
        ...new Set(
          a.cards
            .map((name) => (name === "乡间车站（暂定）" ? "乡间车站" : name))
            .filter((v) => places.some((p) => p.name === v)),
        ),
      ]
    : [];
  s.notes = Postcards.restore(a.notes,s.cards);
  s.posted = cleanList(a.posted, s.cards);
  Chapter.restore(s, a);
  s.finds = cleanList(a.finds, Finds.ids);
  s.rubbings = cleanList(a.rubbings, Rubbings.ids);
  s.wildlife=Wildlife.restore(a.wildlife);
  s.skies = a.skies === true;
  s.toys = cleanList(a.toys,Wind.ids);
  s.flying = cleanList(a.flying,Wind.ids);
  Guide.select(s,a.guide,a.guideAction);
  // A graphics preference alone should not skip the prologue.
  s.introSeen = a.introSeen === true || s.thread.day >= 1 ||
    !!(s.cards.length || s.moments.length || s.pictures.length || s.poems.length ||
      s.found.some(area => area !== "road") || s.visits.some(place => place !== places[0].name));
  if (s.introSeen) Tale.depart(s.thread);
  return s;
}
let legacyCopy=null, protectLegacy=false;
function readJourney() {
  try {
    const a = JSON.parse(localStorage.getItem(K));
    if (a && typeof a === "object") {
      if ([3,4].includes(a.version)) {
        legacyCopy=Luggage.serialize(a);
        try {localStorage.setItem(K+".beforeSeven",legacyCopy);}
        catch {protectLegacy=true;}
      } else legacyCopy=localStorage.getItem(K+".beforeSeven");
      return restoreJourney(a);
    }
  } catch {}
  return restoreJourney({});
}
const s = readJourney();
$("archiveOld").hidden=!legacyCopy;
$("archiveOld").onclick=()=>{
  const link=document.createElement("a");
  link.download="四季旅人-原收藏.json";
  link.href=URL.createObjectURL(new Blob([legacyCopy],{type:"application/json"}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
let skyAmount=Number(s.skies);
function switchSky() {
  if (!ready || opening || transition || visit || mapping || photoMode || paused || reading || rubbing.paused()) return;
  s.skies=!s.skies;
  $("skySwitch").setAttribute("aria-pressed",String(s.skies));
  notify(s.skies ? Skies.title(s.area) : "恢复原景");
  save();
}
$("skySwitch").setAttribute("aria-pressed",String(s.skies));
$("skySwitch").onclick=switchSky;
let replacing = false;
const luggage = Luggage.install(K,s,restoreJourney,()=>{ replacing = true; });
let opening = null;
Company.join(s);
const keys = new Set();
let cam = Chapter.cam(s.area, s.x),
  previousGoal = cam,
  paused = false,
  photoMode = false,
  last = 0,
  motion = Traveller.create(),
  sim = 0,
  frames = 0,
  fps = 0,
  fpsClock = 0,
  toastTimer = 0,
  ready = false;
function save() {
  if (replacing) return;
  if(protectLegacy) { $("saveWarning").hidden=false;return; }
  try {
    if(s.thread?.ending==="creditsDone" && s.thread.firstStep && !s.thread.soloStepSaved) {
      try {
        localStorage.setItem(K+".alone",Luggage.serialize(s));
        s.thread.soloStepSaved=true;
      } catch {
        localStorage.setItem(K,JSON.stringify(s));
        $("saveWarning").hidden=false;
        return;
      }
    }
    localStorage.setItem(K, JSON.stringify(s));
    $("saveWarning").hidden = true;
  } catch {
    $("saveWarning").hidden = false;
  }
}
// A mountain slot on this device might belong to a different imported journey.
function mountainSaved() {
  if(!s.thread.backup)return false;
  try {
    const copy=JSON.parse(localStorage.getItem(K+".mountain"));
    return copy?.format==="wind.seasons.journey" &&
      copy.progress.thread.backup===s.thread.backup &&
      copy.progress.thread.done.includes("W5") && !copy.progress.thread.finished;
  } catch {return false;}
}
function backup(slot) {
  try {
    if(slot===".mountain") {
      const id=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
      const copy={...s,thread:{...s.thread,backup:id}};
      localStorage.setItem(K+slot,Luggage.serialize(copy));
      s.thread.backup=id;
    } else localStorage.setItem(K+slot,Luggage.serialize(s));
    return true;
  } catch { $("saveWarning").hidden=false;return false; }
}
function toggleHand() {
  if(!ready || transition || visit || paused || mapping || photoMode || reading || opening ||
      Director.active || panorama || watching || rubbing.paused())return;
  if(s.holding || Company.offer(s,motion)) s.holding=!s.holding;
}
$("takeHand").onclick=toggleHand;
function quality(v) {
  s.quality = v === "high" ? "high" : "low";
  c.width = s.quality === "high" ? 1920 : 1280;
  c.height = s.quality === "high" ? 1080 : 720;
  $("quality").value = s.quality;
  $("status").textContent = c.height + "p";
  if (ready) draw();
  save();
}
let visit = null,
  reading = false;
let panorama = null, pendingPanorama = null, panoramaDrag = null;
let mapping = false,
  worldMap = false,
  circuitMap = false,
  checklist = null,
  unfinished = false,
  suggestion = null,
  transition = null;
const postcards = Postcards.install({
  state:s, places, paint:paintCard, save, download:downloadPNG,
  refresh:name=>journal(true,name),
});
const finds = Finds.install({
  state:s, save, load:loadArt, route:guideTo, download:downloadPNG, redraw:draw,
});
const rubbing = Rubbings.install({
  state:s, art, load:loadArt, save, route:guideTo, download:downloadPNG,
  current:()=> ready && !transition && !visit && !mapping && !reading &&
    !paused && !photoMode && !opening && !panorama ? nearby() : null,
  freeze:()=>{stopFollowing();keys.clear();},
});
function notify(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = 2850;
}
function track(s) {
  if (!s.found.includes(s.area)) s.found.push(s.area);
  if (s.together && !s.shared.includes(s.area)) s.shared.push(s.area);
}
function companion() {
  if (
    visit ||
    transition ||
    paused ||
    reading ||
    photoMode ||
    mapping ||
    !Tale.canJoin(s)
  )
    return;
  if (s.together) {
    Company.free(s);
    s.together = false;
    s.thread.partner = "waiting";
    notify("时屿　·　我就在这里等你。");
  } else {
    s.together = true;
    s.thread.partner = "walking";
    Company.join(s);
    notify("时屿　·　走吧。");
  }
  track(s);
  save();
}
function departFor(port) {
  if (!mapping || transition || visit || !port) return;
  if(!Seven.open(s,port.area)) {
    $("mapInfo").textContent="下一步　"+Seven.goal(s);
    return;
  }
  mapOpen(false);
  if (reading) journal(false);
  travel({ to: port.area, y: port.x });
}
for (const [i, port] of Shores.ports.entries()) {
  const button = document.createElement("button");
  button.textContent = (i + 1) + "　" + port.name;
  button.style.setProperty("--accent", port.color);
  button.onclick = () => departFor(port);
  $("destinations").append(button);
}
// A destination is saved, but permission to walk lasts only for this outing.
let following=false;
function stopFollowing() {
  if (!following) return;
  following=false;
  $("follow").setAttribute("aria-pressed","false");
  $("follow").textContent="G　跟随路标";
  save();
}
function toggleFollowing() {
  if (following) return stopFollowing();
  if (!ready || transition || visit || reading || mapping || paused || photoMode ||
      opening || rubbing.paused() || pointer!==null) return;
  const route=Guide.next(s);
  if (!route || (!route.step.to && Guide.atStep(route,nearby()))) return;
  keys.clear();
  following=true;
  $("follow").setAttribute("aria-pressed","true");
  $("follow").textContent="G　停下";
}
$("follow").onclick=toggleFollowing;
function guideTo(id,action) {
  const target=Guide.resolve(id,s);
  if(target && !Seven.open(s,target.area)) {
    if(mapping) $("mapInfo").textContent=Seven.goal(s);
    else if(reading) {$("goal").textContent=Seven.goal(s);$("diary").scrollTop=0;}
    else notify(Seven.goal(s));
    return;
  }
  stopFollowing();
  Guide.select(s,id,action);
  save();
  if (mapping) mapOpen(false);
  if (reading) journal(false);
  guideStep(nearby());
}
// Some browsers notify observers even for identical hidden attributes.
function setHidden(element, hidden) {
  if (element.hidden!==hidden) element.hidden=hidden;
}
function guideStep(spot) {
  const target=Guide.resolve(s.guide,s);
  setHidden($("guide"),!target || !!transition);
  const arrived=target && s.area===target.area && spot?.id===(target.chat||target.id);
  setHidden($("follow"),!target || !!transition || (!!arrived && !following));
  if (!target) return;
  const label=Chapter.areas[target.area]+" · "+Guide.label(s,target);
  const text=s.guideAction==="animal" && alertAnimal===s.guide ? "已抬头　·　P 取景 · C 构图" : Guide.describe(s,spot);
  if ($("guideTo").textContent!==label) {
    $("guideTo").textContent=label;
    $("guide").setAttribute("aria-label","停止指路 · "+label);
  }
  if ($("guideStep").textContent!==text) $("guideStep").textContent=text;
}
$("guide").onclick=()=>guideTo();
$("guideChoice").onchange=()=>{
  $("guideStart").disabled=!$("guideChoice").value && !s.guide;
  $("guideStart").textContent=$("guideChoice").value ? "指路" : "取消指路";
};
$("guideStart").onclick=()=>guideTo($("guideChoice").value);
$("mapPage").onclick = event => {
  if (circuitMap || checklist) return;
  const rect = $("mapPage").getBoundingClientRect();
  const x = (event.clientX - rect.left) * 1536 / rect.width;
  const y = (event.clientY - rect.top) * 1024 / rect.height;
  if (!worldMap) {
    const id=Atlas.pick(s,x,y);
    if (id) guideTo(id);
    return;
  }
  departFor(Shores.ports.find(p => Math.abs(p.map[0]-x)<165 && Math.abs(p.map[1]+20-y)<85));
};
function listSeason(port) {
  mapPage(false,false,port);
  $("explore").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
}
async function mapPage(world, circuit=false, port=null) {
  checklist=port;
  suggestion=null;
  $("unfinished").hidden=$("nearestStop").hidden=!port;
  $("mapPage").hidden=!!port;
  $("explore").hidden=!port;
  $("explorePage").setAttribute("aria-pressed",String(!!port));
  worldMap = world;
  circuitMap = circuit;
  $("stopList").hidden=!circuit;
  $("circuitPage").setAttribute("aria-pressed",String(circuit));
  const key = world ? "atlas" : Shores.wide(s.area) ? s.area : "local";
  $("localMap").textContent = Shores.wide(s.area) ? "沿途步道" : "春谷步道";
  for (const [i, button] of [...$("destinations").children].entries()) {
    button.disabled = !!visit;
    const dest=Shores.ports[i];
    button.textContent=(i+1)+"　"+dest.name+(Seven.open(s,dest.area)?"":" · 待赴约");
    button.setAttribute("aria-current", String(Shores.port(s.area) === Shores.ports[i]));
  }
  const ctx = $("mapPage").getContext("2d");
  $("localMap").setAttribute("aria-pressed", String(!world && !circuit && !port));
  $("worldMap").setAttribute("aria-pressed", String(world));
  const waiting = !s.together && Tale.canJoin(s) ? "\n时屿在" + Chapter.areas[s.wait.area] + "等候。" : "";
  const tip = visit ? "离开停留点后可换岸。" : "按 1–4 或点地名，逐岸往返。";
  if (port) {
    $("unfinished").setAttribute("aria-pressed",String(unfinished));
    suggestion=Exploration.render($("explore"),s,port,listSeason,guideTo,unfinished);
    $("nearestStop").disabled=!suggestion;
    $("mapInfo").textContent=suggestion
      ? "最近 · "+Shores.areas[suggestion.area]+"\n"+suggestion.name+"\n\n点条目指路　G 跟随"
      : port.name+"已走遍。\n点季节印章查看别处。";
    return;
  }
  if (circuit) {
    $("mapInfo").textContent=(visit?"请先离开停留点再重访。":"点已到访地点重访，点所在地点看步道。")+
      waiting+"\n\n数字为沿途小记进度。";
    Circuit.render($("stopList"),ctx,art,s,visit,stop=>{
      if (!mapping || !circuitMap) return;
      if (stop.action==="所在") mapPage(false);
      else if (stop.id) guideTo(stop.id);
      else departFor(stop);
    });
    return;
  }
  $("mapInfo").textContent = world
    ? "所在 · " + Chapter.areas[s.area] + waiting + "\n\n" + tip
    : Chapter.areas[s.area] +
      "\n\n" +
      Chapter.hint(s) +
      waiting + "\n\n" + tip;
  await loadArt(key, true);
  if (!mapping || circuitMap || checklist || world !== worldMap) return;
  if (art[key]) Atlas.paint(ctx, art, s, world);
  else $("mapInfo").textContent = "地图暂时无法读取，请合上地图。";
}
function mapOpen(value, world = false) {
  mapping = value;
  panels();
  if (value) {
    unfinished=false;
    mapPage(world);
    $("closeMap").focus({ preventScroll: true });
  }
}
let onward=null;
function travel(gate) {
  const rule=Seven.route(s,gate.to);
  if(rule==="locked"){stopFollowing();notify(Seven.goal(s));return;}
  if(rule==="change") {
    const from=Seven.coast(s.area), to=Seven.coast(gate.to), step=Math.sign(to-from);
    const via=Shores.ports[from+step];
    const names=[];
    for(let i=from+step;i!==to+step;i+=step) names.push(Shores.ports[i].name);
    return Director.menu("分段行程",names.join("　→　"),[
      ["先到"+via.name,()=>{Director.active && $("beatExit").click();travel({to:via.area,y:via.x,onward:gate});}],
      ["留在这里",()=>$("beatExit").click()]
    ]);
  }
  Company.free(s);
  gate=Seven.landing(s,gate);
  keys.clear();
  pointer = null;
  flight=null;
  alertAnimal=watching=null;
  const trip = (transition = { gate, time: 0, loaded: false, moved: false });
  // A stalled asset request must never trap a traveller behind a black fade.
  trip.timeout = setTimeout(() => {
    if (transition === trip && !trip.moved) trip.loaded = true;
  }, 10000);
  $("fade").hidden = false;
  $("fade").style.opacity = 0;
  loadArea(gate.to, true).then(() => (trip.loaded = true));
}
function crossing(dt) {
  const trip = transition,
    gate = trip.gate;
  // Settle at the entrance during the fade. In particular, a slow or
  // failed load must not leave a running pose frozen above the old path.
  if (!trip.moved) Traveller.stopAtMark(motion,s,dt);
  trip.time += dt;
  if (trip.time >= 0.32 && !trip.moved) {
    trip.time = 0.32;
    if (trip.loaded) {
      if (areaReady(gate.to)) {
        if(Seven.coast(s.area)!==Seven.coast(gate.to)) stopFollowing();
        if(gate.day){s.thread.day=gate.day;delete s.thread.tomorrow;}
        onward=gate.onward||null;
        $("nextShore").hidden=!onward;
        $("nextShore").textContent="继续去下一岸";
        $("nextShore").onclick=()=>{if(onward&&!transition) travel(onward);};
        s.area = gate.to;
        s.x = gate.y;
        if (s.together) Company.join(s);
        previousGoal = cam = Chapter.cam(s.area, s.x);
        motion = Traveller.create();
        motion.face = gate.y > 1100 && s.area !== "road" ? -1 : 1;
        track(s);
        if (Shores.wide(s.area)) {
          if (!s.visits.includes(Chapter.areas[s.area])) s.visits.push(Chapter.areas[s.area]);
          notify(Shores.port(s.area).name + "　·　" + Chapter.areas[s.area]);
        }
        save();
      } else {
        stopFollowing();
        notify("这条路暂时无法载入。");
      }
      clearTimeout(trip.timeout);
      trip.moved = true;
    }
  }
  $("fade").style.opacity = Journey.ease(1 - Math.abs(trip.time - 0.32) / 0.32);
  if (trip.time >= 0.64) {
    transition = null;
    $("fade").hidden = true;
  }
}
function archive(key) {
  if (!s.story.includes(key)) {
    s.story.push(key);
    save();
  }
}
function beginSequence(v, id) {
  v.seq = id;
  v.clock = 0;
  v.finished = false;
  v.note = false;
  if (id === "bell") SpringSound.phrase("bell");
  if (id === "beacon" || id === "beaconPair") SpringSound.cue("arrive");
}
function finishSequence(v) {
  const id = v.seq;
  if (!id || v.finished) return;
  v.finished = true;
  const first = !s.story.includes(id);
  if (id === "meet" && first) {
    Tale.depart(s.thread);
    s.thread.partner = "waiting";
    Seven.complete(s,"S1");
    s.wait = { area: "road", x: 3537 };
    Company.join(s);
  }
  archive(id);
  const sign=v.spot.kind==="sign";
  if (Guide.finish(s,v.spot.person||v.spot.id,sign?"sign":v.spot.person?"lamp":"note")) save();
  if (first && sign) {
    SpringSound.foley("paper");
    notify(Fish.notice(s));
  }
  if (first && Relay.steps.includes(id)) {
    SpringSound.foley("paper");
    notify(Relay.notice(s));
  }
  if (first && v.spot.person && Lantern.residents[s.area]?.id===v.spot.person) {
    const material = Lantern.residents[s.area].item;
    SpringSound.foley("paper");
    notify(Lantern.completed(s) ? "四样材料齐了　·　回樱花林旧灯亭挂灯" : "已收好　·　" + material);
  }
  if (first && id === "fourLights") {
    SpringSound.phrase("bell");
    notify("四季灯　·　已挂在旧灯亭");
  }
  if (id === "summit" && first) {
    leave();
    mapOpen(true, true);
  }
}
function advance(skip) {
  const v = visit;
  if (v?.verse) {
    v.verse = null;
    $("verse").hidden = true;
    if (skip || !v.seq) leave();
    else story();
    return;
  }
  if (!v?.seq || v.stage !== "stay") return;
  if (v.finished) {
    leave();
    return;
  }
  // A name can only be confirmed once the train has physically arrived.
  if (v.seq === "meet" && !v.parked) return;
  // A deliberate skip remains possible. Rapid E taps cannot cut the fan in half.
  if (!skip && v.seq === "meet" && v.clock >= 13 && v.clock < 20.1) return;
  const lines = Chapter.scenes[v.seq].slice(1);
  const next = lines.find(([at]) => at > v.clock + 0.02);
  if (next && !skip) v.clock = next[0];
  else {
    v.clock = lines.at(-1)[0] + 5;
    finishSequence(v);
    if (!["xu", "later"].includes(v.seq) || !s.story.includes("flower") || s.story.includes("deliver")) leave();
  }
  story();
}
function showPoem(v) {
  const key = Object.keys(Tale.poems).find((id) => Tale.poems[id].spot === v.spot.id);
  if (!key) return;
  v.verse = key;
  if (!s.poems.includes(key)) {
    s.poems.push(key);
    save();
  }
  const poem = Tale.poems[key];
  $("poemPlace").textContent = poem.place;
  $("poemLines").textContent = poem.lines.join("\n");
  $("readVerse").hidden = !Shores.wide(s.area) && !(v.spot.id === "lake" && s.together);
  $("verse").dataset.place = key;
  $("verse").hidden = false;
}
function beats(v) {
  const prev = v.lastBeat ?? -1;
  const crossed = (at) => prev < at && v.clock >= at;
  if (v.seq === "meet") {
    for (const at of Tale.ticket.whistles)
      if (crossed(at)) SpringSound.foley("whistle");
    for (const at of Tale.ticket.strokes)
      if (crossed(at)) SpringSound.foley("paper");
  }
  v.lastBeat = v.clock;
}
// Dialogue, voice cues and staged gestures share one clock. Walking and
// the physical train still use real time.
const dialogueRate = 0.8;
function play(v, dt) {
  if (v.stage !== "stay") return;
  if (!v.initialized) {
    v.initialized = true;
    if (Guide.finish(s,v.spot.person||v.spot.id)) save();
    if (!v.spot.errand) SpringSound.landmark(v.spot.id);
    const card = Shores.cards.find(p => p.id === v.spot.id);
    if (card && !s.cards.includes(card.name)) {
      s.cards.push(card.name);
      const n = Passport.count(s);
      if (Shores.hidden.includes(card)) notify("秘境明信片　·　"+card.name);
      else if (Shores.detours.includes(card)) notify("支路明信片　·　"+card.name);
      else notify(n === 4 ? "集齐四岸　·　按 J 保存纪念卡" : "新印章　·　" + card.name + "　" + n + " / 4");
      save();
    }
    if (v.spot.kind!=="sign") showPoem(v);
    const seq = Chapter.choose(s, v);
    if (seq) beginSequence(v, seq);
    if (seq === "meet" && Journey.world.train >= 8) Journey.world.train = 0;
  }
  if (v.gift === 1 && !v.seq) {
    archive("flower");
    beginSequence(v, "flower");
  }
  if (v.verse || !v.seq || v.finished) return;
  if (v.seq === "meet" && Journey.trainState() === "stopped") v.parked = true;
  v.clock += dt * dialogueRate;
  if (v.spot.kind==="sign") {
    // Advancing the text must not teleport a hand or snap a hinge.
    const reach=v.clock>=3 && v.clock<6 ? 1 : 0;
    v.point=(v.point || 0)+(reach-(v.point || 0))*(1-Math.exp(-6*dt));
    if (v.clock>=13) v.hinge=(v.hinge || 0)+dt;
    if (v.clock>=15) v.lamp=Math.min(1,(v.lamp || 0)+dt*.7);
  }
  beats(v);
  if (v.seq === "meet" && !v.parked) v.clock = Math.min(v.clock, 3.78);
  if (
    !v.note &&
    ((v.seq === "meet" && v.clock >= 7) || (v.seq === "summit" && v.clock >= 9))
  ) {
    SpringSound.phrase(v.seq);
    v.note = true;
  }
  if (v.clock >= Chapter.scenes[v.seq].at(-1)[0] + 5.5) finishSequence(v);
}
function caption(v) {
  const id = v.seq;
  const active = v.stage === "stay";
  const gift =
    active &&
    v.spot.id === "xu" &&
    s.story.includes("flower") &&
    (s.story.includes("xu") || s.story.includes("meet")) &&
    !s.story.includes("deliver") &&
    id !== "deliver";
  setHidden($("offer"),!gift);
  if (!active || !id || v.verse) setHidden($("dialogKeys"),true);
  $("story").classList.toggle(
    "chapter",
    (active && !!id) || v.spot.id === "shop",
  );
  $("story").classList.toggle("paperCard", id === "letter");
  $("story").classList.toggle("cafe", id === "tea");
  if (v.verse) {
    setHidden($("story"),true);
    return;
  }
  if (!id || !active) return;
  const next =
    id === "meet" && v.clock >= 11 && v.clock < 13 ? "吹口哨" : "继续";
  if ($("nextBeat").textContent !== next) $("nextBeat").textContent = next;
  setHidden($("advance"),id==="meet" && v.clock>=13 && v.clock<20.1);
  const waiting = id === "meet" && !v.parked;
  const [, who, line] = Chapter.scenes[id].findLast(row=>Array.isArray(row) && row[0]<=v.clock);
  const invitation=v.finished && id==="meet" && !v.spot.replay;
  setHidden($("story"),!!v.finished && !gift && !invitation);
  setHidden($("dialogKeys"),waiting || !!v.finished);
  const speaker=invitation?"时屿":v.spot.replay?"回看 · "+who:who;
  const words=invitation?"我在钟楼下等你。离开站台后，按 C 就能一起散步。":line;
  if ($("speaker").textContent!==speaker) $("speaker").textContent=speaker;
  if ($("line").textContent!==words) $("line").textContent=words;
}
// Nearby bystanders have a short exchange once per outing, even if
// the player just passes by. A deliberate stop has its own timeline.
const overheard = new Set();
let listening = "",
  socialClock = 0;
function ambient(dt) {
  const id =
    s.area === "square" &&
    s.story.includes("deliver") &&
    Math.abs(s.x - 775) < 355
      ? "neighbors"
      : s.area === "quay" && s.together && Math.abs(s.x - 480) < 274
        ? "mend"
        : "";
  const bubble = $("overheard");
  if (!id || visit) {
    if (visit?.seq === id) overheard.add(id);
    listening = "";
    setHidden(bubble,true);
    return;
  }
  if (!overheard.has(id)) {
    listening = id;
    socialClock = 0;
    overheard.add(id);
  }
  if (listening !== id || socialClock > 10) {
    setHidden(bubble,true);
    return;
  }
  socialClock += dt * dialogueRate;
  const [, actor, line] = Chapter.scenes[id]
    .slice(1)
    .findLast(([at]) => at <= socialClock);
  setHidden(bubble,false);
  const txt = actor + "　" + line;
  if (bubble.textContent !== txt) bubble.textContent = txt;
}
function localGuest(spot) {
  const sign=Fish.offer(s,spot);
  if (sign) return {...sign, name:"鱼招牌", sign:true};
  return Lantern.offer(s,spot) || Relay.offer(s,spot);
}
let alertAnimal=null, watching=null;
function whistle() {
  if (!ready || !art.wildlife || opening || transition || visit || mapping || photoMode || paused || reading || rubbing.paused()) return;
  const animal=Wildlife.byId.get(nearby()?.id);
  if (!animal) return;
  stopFollowing();
  keys.clear();
  watching=animal;
  SpringSound.foley("whistle");
  alertAnimal=animal.id;
  underfoot(nearby());
  guideStep(nearby());
  draw();
}
$("whistle").onclick=()=>alertAnimal?setPhoto(true):whistle();
let flight=null;
function callToy() {
  if (!ready || opening || transition || visit || mapping || photoMode || paused || reading || rubbing.paused()) return;
  const toy=Wind.byArea.get(s.area),spot=nearby();
  if (!toy || Wind.target(s,toy)!==spot?.id) return;
  const start=toy.start, end=toy.end;
  if (spot.id===start) {
    SpringSound.foley("whistle");
    flight={id:start,time:sim};
    s.flying.push(start);
    guideTo(end,"wind");
    notify(toy.name+"　·　按 G 跟上");
  } else {
    SpringSound.foley("paper");
    flight=null;
    s.flying=s.flying.filter(id=>id!==start);
    if (!s.toys.includes(start)) s.toys.push(start);
    Guide.finish(s,end,"wind");
    save();
    notify("收好"+toy.name+"　·　唤风纸偶 "+s.toys.length+" / 4");
  }
  underfoot(spot);
  guideStep(spot);
  draw();
}
$("windToy").onclick=callToy;
function underfoot(spot) {
  const creature=art.wildlife && Wildlife.byId.get(spot?.id);
  const call=$("whistle");
  setHidden(call,!!transition || !creature);
  if (!call.hidden) {
    const text=alertAnimal?"P　拍下"+creature.name:"X　吹口哨 · "+creature.name;
    if (call.textContent!==text) call.textContent=text;
  }
  const toy=Wind.byArea.get(s.area);
  const wind=$("windToy");
  setHidden(wind,!!transition || !toy || Wind.target(s,toy)!==spot?.id);
  if (!wind.hidden) {
    const text="X　"+(spot.id===toy.start?"唤风":"收好")+" · "+toy.name;
    if (wind.textContent!==text) wind.textContent=text;
  }
  rubbing.offer(transition ? null : spot);
  const guest = localGuest(spot);
  const chat = $("chat");
  setHidden(chat,!guest || !!transition);
  if (guest) {
    const text = guest.seq ? "Q　"+guest.name+" · "+guest.action : "Q　和" + guest.name + "聊聊" + (s.story.includes(guest.id) ? "" : " · " + guest.item);
    if (chat.textContent !== text) chat.textContent = text;
  }
  const joined=Tale.canJoin(s);
  setHidden($("replay"),!joined || spot?.id !== "station");
  setHidden($("company"),!joined);
  if (!joined) return;
  const txt = s.together ? "C　请时屿等候" : "C　时屿跟随";
  if ($("company").textContent !== txt) $("company").textContent = txt;
}
const book=Book.install();
function pageNotes() {
  $("goal").textContent = Chapter.hint(s);
  $("mainGoal").hidden=!Seven.current(s)&&!s.thread.tomorrow;
  $("mainGoal").textContent=s.thread.tomorrow===7?"明早一起登山":s.thread.tomorrow?"明早赴约":"为这一步指路";
  $("mainGoal").onclick=Director.guideMain;
  const div = $("chapters");
  div.replaceChildren();
  let shelf="keepsakes";
  function entry(name, lines) {
    const item = document.createElement("details");
    const title = document.createElement("summary");
    title.textContent = name;
    item.dataset.shelf=shelf;
    item.append(title);
    item.ontoggle = () => {
      if (item.open && reading && !item.hidden) book.reveal(item);
    };
    for (const line of lines) {
      const row = document.createElement("p");
      row.textContent = line;
      item.append(row);
    }
    div.append(item);
    return item;
  }
  if (Tale.solo(s.thread))
    entry("风与远方", ["寻找四季中散落的思念。", "把家书和照片带给时屿的父母。", "继续未走完的路。"]);
  function journalDeck(deck,title,id,description) {
    const collected=deck.filter(card=>s.cards.includes(card.name));
    const section=entry(title+"　"+collected.length+" / "+deck.length,[description]);
    for (const card of deck) {
      const button=document.createElement("button");
      button.className="sideCard";
      button.textContent=(collected.includes(card)?"✓ ":"○ ")+Shores.areas[card.area]+" · "+card.name;
      button.onclick=()=>guideTo(card.id);
      section.append(button);
    }
    if (collected.length===deck.length) {
      const button=document.createElement("button");
      button.id=id;
      button.className="saveDeck";
      button.textContent="保存"+title+"纪念卡";
      button.onclick=()=>exportSheet(button,deck,title);
      section.append(button);
    }
  }
  journalDeck(Shores.detours,"小路拾遗","saveDetours","四条小路各藏一张明信片。点地点开始指路，收齐后可以保存纪念卡。");
  journalDeck(Shores.hidden,"四季秘境","saveHidden","从小路的东口或西口进入秘境。点地点指路，收齐四张可保存纪念卡。");
  Wildlife.journal(s,entry,guideTo,loadArt,downloadPNG);
  Wind.journal(s,entry,guideTo,loadArt,downloadPNG);
  finds.journal(entry);
  entry(...Lantern.note(s));
  rubbing.journal(entry);
  Relay.journal(s,entry,guideTo,loadArt,downloadPNG);
  Birds.journal(s,entry,guideTo,downloadPNG);
  shelf="stories";
  Director.journalPages(entry);
  Fish.journal(s,entry,guideTo,downloadPNG,save);
  if(s.thread.notebook.holder==="xunzhi") entry("随身的小本子 · 十二张", ["一年一张，写给时屿。地址都空着，等我亲手交给他。"]);
  for (const id of s.poems) {
    const poem = Tale.poems[id];
    entry("题诗 · " + poem.place, poem.lines);
  }
  for (const key of s.story.slice().reverse()) {
    const origin=Guide.resolve(key.replace(/Pair$/,""),s);
    if(origin && (!Seven.open(s,origin.area) || origin.id==="beacon")) continue;
    const [name, ...lines] = Chapter.scenes[key];
    const page=entry(name, lines.map(([, speaker, line]) => speaker + "　" + line));
    const id=key.replace(/Pair$/,"");
    const stop=Guide.resolve(id,s);
    if (stop && Shores.scenes[id] && Seven.open(s,stop.area)) {
      const button=document.createElement("button");
      button.className="sideCard";
      button.dataset.revisit=id;
      button.textContent=Shores.port(stop.area).name+" · "+Chapter.areas[stop.area]+"　指路";
      button.onclick=()=>guideTo(id,"note");
      page.append(button);
    }
  }
  if (s.shared.length) {
    const line = document.createElement("p");
    line.textContent =
      "和时屿走过　" + s.shared.map((a) => Chapter.areas[a]).join("、");
    div.prepend(line);
  }
  shelf="keepsakes";
  if (s.thread.portrait) {
    const saved = entry("单独珍藏 · 时屿", ["最近一次和时屿的留影会保存在这里。"]);
    const image = new Image();
    image.alt = "和时屿的留影";
    image.src = s.thread.portrait;
    image.style.width = "100%";
    saved.append(image);
  }
  for (const p of s.pictures.slice().reverse()) {
    const button = document.createElement("button"),
      im = new Image();
    button.className = "snap";
    im.src = p.data;
    im.alt = (p.duo ? "和时屿 · " : "") + Chapter.areas[p.area];
    button.append(im);
    button.onclick = () => {
      postcards.select(null);
      cardRequests.delete("print");
      for (const card of $("collection").children) card.setAttribute("aria-pressed","false");
      if (im.naturalWidth)
        $("print").getContext("2d").drawImage(im, 0, 0, 640, 360);
      $("caption").textContent = im.alt;
    };
    $("snapshots").append(button);
  }
}
const framing = Framing.install();
function photoFrame() {
  return framing.frame() || (panorama ? panoramaCanvas : c);
}
function soloPortrait() {
  if (panorama || visit || transition || s.together) return;
  const x = s.x - cam;
  const ground = s.area === "creek" ? 652 : 616;
  const margin = Traveller.silhouette(motion);
  const left = x + Math.min(-52, margin.left), right = x + Math.max(52, margin.right);
  // Leave a little more room in front of the traveler's gaze.
  return {
    name: "寻枝", left, right, top: ground - 137, bottom: ground + margin.bottom,
    compose: { left: left + motion.face * 26, right: right + motion.face * 26,
      top: ground - 145, bottom: ground + 4 },
  };
}
function photoSubject() {
  if (panorama) return Birds.subject(panorama);
  if (!art.crew) return;
  const meeting = visit?.spot.reunion;
  if (meeting ? !visit.parked : !s.together || visit?.spot.id === "letter") return;
  // The world context retains the visit zoom transform after drawing.
  const matrix = g.getTransform(), scale = c.width / W;
  const position = (x,y) => {
    const p=matrix.transformPoint({x:x-cam,y:y+(s.area==="creek"?36:0)});
    return {x:p.x/scale,y:p.y/scale};
  };
  const a=position(s.x,616-(visit?.depth||0)*(visit?.spot.depth||0));
  const stage = !meeting && Company.staging(s, visit);
  const b = meeting ? position(3537,580) : position(s.wait.x,stage.ground);
  const k = matrix.a/scale;
  const hero = Traveller.silhouette(motion);
  const friend = Traveller.silhouette(Company.motion, true);
  // Leave room for seated legs and the raised ticket at the station.
  const extra = visit?.pose ? 52 : 0;
  const reach = meeting ? 64 : stage.p ? 54 : 0;
  const target = { name:"双人合照",
    left: Math.min(a.x + Math.min(hero.left,-extra)*k, b.x + Math.min(friend.left,-reach)*k),
    right: Math.max(a.x + Math.max(hero.right,extra)*k, b.x + Math.max(friend.right,reach)*k),
    top: Math.min(a.y + hero.top*k, b.y + friend.top*k),
    bottom: Math.max(a.y + hero.bottom*k, b.y + friend.bottom*k) };
  if (target.left>=0 && target.right<=1280 && target.top>=0 && target.bottom<=720)
    return Fish.subject(s,visit,target,position) || target;
}
function thumbnail(source = c, width = 384, quality = .76) {
  const thumb = document.createElement("canvas");
  thumb.width = width;
  thumb.height = width * 9 / 16;
  const brush=thumb.getContext("2d");
  brush.imageSmoothingQuality="high";
  brush.drawImage(source, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL("image/jpeg", quality);
}
function picture() {
  const data = thumbnail(photoFrame());
  const animal=Wildlife.subject(alertAnimal,cam);
  if (animal && !panorama && !visit && framing.contains(animal)) {
    s.wildlife[alertAnimal]=data;
    Guide.finish(s,alertAnimal,"animal");
    notify(animal.name+"　·　小路生灵 "+Object.keys(s.wildlife).length+" / 4");
  }
  const target=!panorama && photoSubject();
  const duo = !!target && framing.contains(target.pair || target);
  if (target?.pair && framing.contains(target)) {
    // Keep the print sharper than the six contact-sheet thumbnails, while
    // respecting the existing per-photo budget for portable saves.
    const print=thumbnail(photoFrame(),768,.84);
    s.fishPhoto=Tale.validPhoto(print)?print:data;
    notify("鱼灯合影　·　已贴进画册");
  }
  if (duo) s.thread.portrait = data;
  s.pictures.push({
    data,
    area: s.area,
    duo,
  });
  s.pictures = s.pictures.slice(-6);
  const sighting = Birds.record(s,panorama,data,framing.contains);
  if (sighting) {
    Guide.finish(s,panorama.spot,"bird");
    notify(sighting);
  }
  save();
}

function nearby() {
  const spot = Chapter.nearest(s);
  if (!spot) return Neighbors.nearby(s);
  if (spot.id === "platform" || spot.id === "post" || spot.kind === "rail") {
    if (!art.stop || (spot.kind === "rail" && !art.railcar)) return;
  } else if (spot.kind === "seat" && !art.seat) return;
  return spot;
}
function remember(key) {
  if (key === "mail") {
    if (visit?.card && !s.posted.includes(visit.card)) {
      s.posted.push(visit.card);
      save();
    }
    return;
  }
  if (!s.moments.includes(key)) {
    s.moments.push(key);
    save();
  }
}
let panelVersion=0;
function panels() {
  stopFollowing();
  panelVersion++;
  keys.clear();
  const cover = photoMode || paused || reading || mapping;
  $("atlas").hidden = !mapping;
  $("panel").hidden = !paused;
  $("journal").hidden = !reading;
  $("hud").hidden = cover || !!visit;
  $("visit").hidden = cover || !visit || !!panorama;
  $("panorama").hidden = !panorama;
  $("panoramaTitle").hidden = $("panoramaControls").hidden = cover;
  finds.update(panorama,cover);
  $("photoHint").hidden = !photoMode;
  $("toast").hidden = true;
  toastTimer = 0;
  SpringSound.pause(paused || reading || mapping);
}
function pause(v) {
  paused = v;
  luggage.reset();
  panels();
  if (v) {
    $("panel").querySelector(".kicker").textContent = "此地配乐　·　《" + SpringSound.scoreTitle() + "》";
    $("resume").focus({ preventScroll: true });
  }
  $("cards").textContent = "旅途明信片　" + (s.cards.join("、") || "暂无");
}
function lakeSound() {
  return (visit?.spot.id === "lake" && visit.stage === "stay") ||
    ["summer", "shoal", "ferry", "mill", "creek", "grotto", "onsen", "reef", "falls"].includes(s.area);
}
function setPhoto(v) {
  if(v) Company.free(s);
  photoMode = v;
  if (!v) framing.close();
  panels();
  draw();
  if (v) {
    const animal=!panorama && !visit && Wildlife.subject(alertAnimal,cam);
    const group=photoSubject() || soloPortrait();
    if (animal) {
      const ground=s.area==="creek"?652:616;
      const left=Math.min(animal.left,group?.left??s.x-cam-25);
      const right=Math.max(animal.right,group?.right??s.x-cam+25);
      animal.compose={left,right,top:Math.min(animal.top,group?.top??ground-132),
        bottom:Math.max(animal.bottom,group?.bottom??ground)};
    }
    framing.open(panorama ? panoramaCanvas : c, animal || group,
      panorama ? null : renderWorld);
  }
}
async function enterPanorama() {
  const current = visit;
  const view = current?.stage === "stay" && Panorama.views[current.spot.id];
  if (!view || pendingPanorama === current || panorama || paused || photoMode || mapping || reading)
    return;
  pendingPanorama = current;
  const button = $("scenic");
  button.disabled = true;
  button.lastElementChild.textContent = "载入风景…";
  await Promise.all([
    loadArt(view.asset, true),
    s.together && loadArt("view-shiyu", true),
    view.paper && loadArt(view.paper, true),
    view.bird && loadArt("birds", true),
    view.bird && loadArt("perches", true),
  ]);
  if (pendingPanorama === current) {
    pendingPanorama = null;
    button.disabled = false;
    button.lastElementChild.textContent = "第一视角";
  }
  if (visit !== current || current.stage !== "stay" || paused || photoMode || mapping || reading)
    return;
  if (!art[view.asset]) {
    notify("风景未能载入，可再试一次。");
    return;
  }
  panorama = Panorama.enter(current.spot.id, art[view.asset],
    s.together ? art["view-shiyu"] : null, art[view.paper]);
  panorama.beacon = Seven.has(s,"F1");
  panorama.skyAmount = Number(s.skies);
  panorama.perches = view.bird && art.perches;
  panorama.birds = panorama.perches && art.birds;
  const guidedFind=s.guide===panorama.spot && s.guideAction==="find";
  $("panoramaTitle").textContent = view.title;
  if (guidedFind && Finds.progress(s,panorama.spot)===3 && Guide.finish(s,panorama.spot,"find")) save();
  panoramaCanvas.setAttribute("aria-label", view.title + "的第一视角风景");
  SpringSound.scene(true, false, s.area,s.skies);
  panels();
  draw();
  $("panoramaBack").focus({ preventScroll: true });
}
function exitPanorama() {
  if (!panorama) return;
  panorama = panoramaDrag = null;
  SpringSound.scene(lakeSound(), false, s.area,s.skies);
  panels();
  story();
  draw();
  $("scenic").focus({ preventScroll: true });
}
function panScenery(amount) {
  if (!panorama || photoMode || paused) return;
  finds.moved();
  Panorama.pan(panorama, panorama.target + amount);
  if (reducedMotion.matches) {
    Panorama.step(panorama, 0, true);
    draw();
  }
}
const cardRequests = new Map();
async function paintCard(name, id) {
  const place = places.find((p) => p.name === name) ?? places[0];
  const frame = $(id).getContext("2d");
  cardRequests.set(id, name);
  let images = art;
  if (!place.area && !areaReady("road")) {
    frame.clearRect(0,0,frame.canvas.width,frame.canvas.height);
    await loadArea("road",true);
    if (cardRequests.get(id)!==name) return false;
    if (!areaReady("road")) {
      if (id==="print") notify("明信片暂时无法载入，请重试。");
      return false;
    }
  }
  if (place.area) {
    if (!art[place.area]) frame.clearRect(0, 0, frame.canvas.width, frame.canvas.height);
    const scene = await loadArt(place.area, true);
    if (cardRequests.get(id) !== name) return false;
    if (!scene) {
      if (id === "print") notify("明信片暂时无法载入，请重试。");
      return false;
    }
    // A simultaneous sheet export may have evicted this individual card.
    if (art[place.area] !== scene) images = { ...art, [place.area]:scene };
  }
  // Redraw a postcard only when a page is opened, never every frame.
  const photo = { ...s, print: true, area: place.area || "road", x: place.x, quality: "low" };
  Spring.draw(
    frame,
    images,
    Chapter.cam(photo.area, photo.x),
    sim,
    photo,
    Traveller.create(),
  );
  return true;
}
function nextCard() {
  if (visit?.spot.kind !== "mail" || (visit.posting && visit.post < 1)) return;
  const unsent = s.cards.filter((name) => !s.posted.includes(name));
  visit.card = unsent.length
    ? unsent[(unsent.indexOf(visit.card) + 1) % unsent.length]
    : null;
  visit.posting = false;
  visit.post = 0;
  if (visit.card) previewMail(visit);
}
async function previewMail(v) {
  const card = v.card;
  v.preview = "loading";
  const painted = await paintCard(card, "stamp");
  if (visit !== v || v.card !== card) return;
  v.preview = painted ? "ready" : "failed";
}
function journal(v,selected) {
  reading = v;
  panels();
  if (!v) return;
  $("closeBook").focus({ preventScroll: true });
  $("route").textContent = s.visits.join("　·　") || "从樱花树下出发";
  $("snapshots").replaceChildren();
  pageNotes();
  Guide.choices($("guideChoice"),s);
  $("guideChoice").onchange();
  Passport.render(s, $("seals"), $("stampHint"), $("saveSouvenir"));
  const notes = $("notes");
  notes.replaceChildren();
  for (const key of s.moments) {
    const [name, text] = Journey.memories[key];
    const p = document.createElement("p"),
      b = document.createElement("b");
    b.textContent = name;
    p.append(b, text);
    notes.append(p);
  }
  for (const card of s.posted) {
    const p = document.createElement("p"),
      b = document.createElement("b");
    b.textContent = "已寄 · " + card;
    p.append(b, Postcards.line(s,places.find((a) => a.name === card)));
    notes.append(p);
  }
  if (!notes.childElementCount)
    notes.textContent = "春风正好。今天想在哪儿多坐一会儿呢？";
  const collection = $("collection");
  collection.replaceChildren();
  function printCard(name) {
    postcards.select(name);
    paintCard(name, "print");
    $("caption").textContent = name || "旅程的第一页";
    for (const button of collection.children)
      button.setAttribute("aria-pressed", String(button.textContent === name));
  }
  for (const name of s.cards) {
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => printCard(name);
    collection.append(button);
  }
  const newest=selected || s.cards.at(-1);
  if (!newest && Shores.wide(s.area)) {
    // An empty album on a distant shore can use the current scene.
    postcards.select(null);
    cardRequests.delete("print");
    const frame=$("print").getContext("2d");
    Spring.draw(frame,art,cam,sim,{...s,print:true,quality:"low"},Traveller.create());
    $("caption").textContent=Chapter.areas[s.area];
  } else printCard(newest);
  book.reset();
}
function interact(replay = false) {
  stopFollowing();
  if (!ready || transition || mapping || paused || photoMode || reading) return;
  if (visit) {
    if (visit.verse || visit.seq) {
      advance(false);
      return;
    }
    if (
      visit.stage === "stay" &&
      visit.spot.kind === "flower" &&
      !s.moments.includes("peony")
    )
      visit.accept = true;
    if (
      visit.stage === "stay" &&
      visit.spot.kind === "mail" &&
      visit.card &&
      !visit.posting
    ) {
      if (visit.preview === "failed") previewMail(visit);
      if (visit.preview !== "ready") return;
      SpringSound.prepare();
      visit.posting = true;
    }
    return;
  }
  let spot = nearby();
  if(Sandbar.active(s) && spot?.kind!=="path" && (replay===false || replay instanceof Event))
    return Director.start(Seven.stories.get("H5-water"));
  const scene=Director.nearbyStory(spot);
  if (scene && (replay===false || replay instanceof Event)) return Director.start(scene);
  if (spot?.id==="station" && spot.reunion && (!s.story.includes("flower") || !s.story.includes("xu")))
    return notify(Seven.goal(s));
  if(spot?.id==="beacon" || (spot?.id==="firstLight" && !Seven.has(s,"W6")))
    return notify(Seven.goal(s)||"看看云海吧。");
  if (spot?.id==="letter" && Seven.has(s,"A3")) spot={...spot,label:"手账里的抄页",kind:"copy"};
  if (replay === "chat") {
    const guest = localGuest(spot);
    if (!guest) return;
    if (guest.sign)
      spot = { ...spot, errand:guest.seq, kind:"sign", zoom:.45, focus:spot.focus+(s.area==="autumn"?255:86), depth:16, replay:s.story.includes(guest.seq) };
    else spot = { ...spot, errand:guest.seq || guest.id, person:guest.id, zoom:.64, depth:26 };
  }
  if (replay === true && spot?.id === "station" && Tale.canJoin(s))
    spot = { ...spot, reunion: true, replay: true };
  if (spot?.kind === "path") {
    travel(spot);
    return;
  }
  const p = s.area === "road" && places.find((p) => !p.area && Math.abs(p.x - s.x) < 110);
  // Keep every historical postcard location. The shop and platform
  // have slightly wider interaction zones than the old card hotspots.
  const card =
    s.area === "road" && spot && spot.kind !== "seat"
      ? places.find((p) => !p.area && Math.abs(p.x - spot.x) < 40)
      : p;
  if (card && !s.cards.includes(card.name)) {
    s.cards.push(card.name);
    save();
    if (!spot) {
      $("toast").textContent = "已记录 · " + card.name;
      $("toast").hidden = false;
      toastTimer = 2000;
    }
  }
  if (!spot) return;
  SpringSound.prepare();
  if (spot.reunion && Journey.world.train >= 3.8) Journey.world.train = -1;
  visit = Journey.begin(spot);
  visit.clock = 0;
  if (spot.kind === "mail") nextCard();
  panels();
  story();
}
function leave() {
  if (!visit) return;
  visit.stage = "leave";
  visit.verse = null;
  $("verse").hidden = true;
  $("story").hidden = true;
  $("visit").classList.remove("quiet");
}
function playMoment() {
  if (!Moments.label(visit) || paused || photoMode || panorama || mapping || reading || transition) return;
  visit.moment=visit.time;
  draw();
}
$("moment").onclick=playMoment;
function story() {
  const { stage, spot, time, accept, gift } = visit;
  const kind = spot.kind,
    stay = stage === "stay";
  const moment=Moments.label(visit);
  setHidden($("moment"),!moment);
  if (moment && $("moment").lastElementChild.textContent!==moment)
    $("moment").lastElementChild.textContent=moment;
  const scenic = stay && Panorama.views[spot.id];
  setHidden($("scenic"),!scenic);
  if (scenic && !pendingPanorama) {
    const activity=s.guide===spot.id && s.guideAction;
    const caption=activity==="bird"?"环顾观鸟":activity==="find"?"环顾寻物":"第一视角";
    const title=$("scenic").lastElementChild;
    if (title.textContent!==caption) title.textContent=caption;
  }
  const flower = kind === "flower",
    rail = kind === "rail",
    given = s.moments.includes("peony");
  const postal = kind === "mail";
  $("visit").classList.toggle(
    "quiet",
    stay && time > 4 && !rail && !flower && !postal && !scenic && !visit.seq && !visit.verse,
  );
  setHidden($("postcard"),!postal || !stay);
  if (postal && stay) {
    const { card, post, posting } = visit,
      sent = post === 1;
    setHidden($("stamp"),!card);
    setHidden($("send"),!card || !!posting);
    const loading=visit.preview==="loading";
    if ($("send").disabled!==loading) $("send").disabled=loading;
    label("postAction", visit.preview === "loading" ? "载入中" : visit.preview === "failed" ? "重试" : "投递");
    setHidden($("switchCard"),(posting && !sent) || s.cards.length-s.posted.length<(sent?1:2));
    label(
      "address",
      card ? (sent ? "已寄出 · " : "寄给远方 · ") + card : s.area === "mill" ? "秋穗原邮筒" : "春谷邮筒",
    );
    label(
      "wish",
      card
        ? Postcards.line(s,places.find((p) => p.name === card))
        : s.cards.length
          ? "带来的明信片都寄出去了。"
          : "在喜欢的景点按 E 留一张明信片吧。",
    );
  }
  if (!stay || (!visit.seq && !visit.verse)) setHidden($("story"),!stay || (!flower && !rail));
  setHidden($("accept"),!flower || given || !!accept);
  $("story").classList.toggle("rail", rail);
  function label(id, text) {
    if ($(id).textContent !== text) $(id).textContent = text;
  }
  label("exitText", (kind === "seat" || kind === "tea") && stay ? "起身" : "离开");
  if (!stay) {
    caption(visit);
    return;
  }
  if (flower && !visit.seq) {
    label("speaker", "花店 · 铃姨");
    label(
      "line",
      given
        ? gift
          ? "这颜色配你的草帽，刚刚好。"
          : s.story.includes("deliver")
            ? "老许的花开得比我店里还久。谢谢你呀，寻枝。"
            : "背包上的芍药还精神着呢。"
        : accept
          ? "慢一点，别碰掉了花瓣。"
          : "寻枝，赶湖光号呀？来，先收下这枝芍药吧。",
    );
  }
  if (rail && !visit.seq) {
    label("speaker", "春谷站　·　湖光号　　10:10 到　10:12 开");
    label(
      "line",
      {
        arriving: "列车就要进站了。",
        stopped: "短暂停靠　·　靠湖一侧能看见白帆。",
        departing: "开往山那一边　·　一路顺风。",
        away: "站台又安静下来了。",
      }[Journey.trainState()],
    );
  }
  caption(visit);
}
function downloadPNG(source, name, active) {
  source.toBlob(blob => {
    if (active && !active()) return;
    if (!blob) return notify("图片未能生成，请重试。");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, "image/png");
}
$("saveSouvenir").onclick = () => exportSheet($("saveSouvenir"),Shores.stamps,"四岸");
async function exportSheet(button,deck,title) {
  if (!reading || !deck.every(card=>s.cards.includes(card.name))) return;
  button.disabled = true;
  try {
    // Keep the four images local to this export. The walking cache retains
    // fewer scenes than a full sheet, and another sheet can load concurrently.
    const images = await Promise.all(deck.map(card => loadArt(card.area, true)));
    if (!reading || !button.isConnected) return;
    if (images.some(image => !image)) {
      button.textContent = "缺少一幅风景，点此重试";
      return;
    }
    button.textContent="保存"+title+"纪念卡";
    const scenes = Object.fromEntries(deck.map((card,i) => [card.area,images[i]]));
    downloadPNG(Passport.souvenir(scenes,deck), "四季旅人-"+title+"纪念卡.png");
  } finally {
    button.disabled = false;
  }
}
function photo() {
  if (!ready) return;
  try {
    picture();
    downloadPNG(photoFrame(), "wind-traveller.png");
  } catch {
    $("toast").textContent = "无法导出照片，请使用本地 HTTP 启动";
    $("toast").hidden = false;
    toastTimer = 3500;
  }
}
// Replays own their actors, camera and clock. Never seek or re-load the live world.
function beginOpening(replay) {
  keys.clear();
  pointer = null;
  reading = false;
  document.activeElement?.blur();
  $("journal").hidden = $("hud").hidden = $("visit").hidden = $("toast").hidden = true;
  opening = Prologue.create(g, art, s.quality, replay, () => {
    opening = null;
    if (!replay) {
      Tale.depart(s.thread);
      s.introSeen = true;
      sim = Prologue.landingTime;
      save();
      $("action").textContent = nearby()?.label ?? "记录明信片";
    }
    last = 0;
    SpringSound.scene(lakeSound(),
      visit?.seq === "meet" && visit.clock > 11 && visit.clock < 21, s.area,s.skies);
    panels();
    draw();
    if (!replay) notify("沿樱花路向右，在花店接过芍药，再去钟楼下问路。");
  });
}
// Keep the live panel usable while fetching a faraway scene. Obsolete
// requests cannot replace a reopened panel or a newly selected postcard.
async function prepareSpring(button,film) {
  const epoch=panelVersion;
  const title=film?"重看序章":"返回起点";
  button.disabled=true;
  button.textContent="准备中…";
  let timer;
  try {
    const assets=film?openingAssets:Spring.layers;
    const pending=Promise.all([...assets.map(id=>loadArt(id,true)),film&&SpringSound.voiceReady()]);
    const ok=await Promise.race([
      pending.then(()=>assets.every(id=>!!art[id])),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(false),10000);}),
    ]);
    const current=epoch===panelVersion && !mapping && !transition &&
      !$("letterDesk").open && $("travelControls").hidden;
    button.textContent=ok||!current?title:"载入失败 · 重试";
    return current && ok;
  } finally {
    clearTimeout(timer);
    button.disabled=false;
  }
}
$("replayOpening").onclick = async event => {
  if (!reading||opening||event.currentTarget.disabled) return;
  if (!openingAssets.every(n=>!!art[n]) && !await prepareSpring(event.currentTarget,true)) return;
  beginOpening(true);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {stopFollowing();opening?.pause();}
});
function draw() {
  if (panorama) {
    const backdrop=Skies.background(s.area,panorama.image,panorama.skyAmount);
    Panorama.paint(panoramaContext, panorama, reducedMotion.matches, backdrop, photoMode);
    Skies.foreground(panoramaContext,s.area,reducedMotion.matches?0:panorama.time,
      panorama.angle*440,panorama.skyAmount,!!backdrop);
    finds.project();
    if (panorama.birds) {
      const title = Panorama.views[panorama.spot].title + "　｜　" + Birds.hint(panorama);
      if ($("panoramaTitle").textContent !== title) $("panoramaTitle").textContent = title;
    }
    return;
  }
  if (opening) return opening.paint();
  renderWorld(g);
  if (s.guide && !photoMode && !visit && !transition) {
    const route=Guide.next(s);
    if (route) Guide.marker(g,route,cam,s,reducedMotion.matches?0:sim);
  }
  if (errors.length) {
    g.fillStyle = "#472828dc";
    g.fillRect(0, 0, W, 30);
    g.fillStyle = "#fff";
    g.font = "16px sans-serif";
    g.textAlign = "left";
    g.fillText("素材缺失：" + errors.join(", "), 15, 21);
  }
}
function renderWorld(ctx, crop = null) {
  const backdrop=Skies.background(s.area,art[s.area],skyAmount);
  const people = Spring.draw(
    ctx,
    art,
    cam,
    sim,
    { ...s, skyAmount, backdrop, flight, alertAnimal, social: listening ? socialClock : 0, clean: photoMode, still: reducedMotion.matches },
    motion,
    visit,
    null,
    crop,
  );
  Skies.foreground(ctx,s.area,reducedMotion.matches?0:sim,cam,skyAmount,!!backdrop,crop,people);
}
function tick(now) {
  const elapsed = last ? (now - last) / 1000 : 0;
  const dt = Math.min(0.08, elapsed);
  last = now;
  if (toastTimer) {
    toastTimer = Math.max(0,toastTimer-dt*1000);
    if (!toastTimer) $("toast").hidden = true;
  }
  if(Director.active) {Director.paint(dt);requestAnimationFrame(tick);return;}
  if (opening) {
    opening.step(Math.max(0, elapsed));
    requestAnimationFrame(tick);
    return;
  }
  if (paused || photoMode || reading || mapping || rubbing.paused()) {
    requestAnimationFrame(tick);
    return;
  }
  if (panorama) {
    if (!reducedMotion.matches) {
      Panorama.step(panorama, dt, false);
      if (now - (panorama.lastPaint || 0) >= 1000 / 30) {
        panorama.lastPaint = now;
        draw();
      }
    }
    requestAnimationFrame(tick);
    return;
  }
  const skyDelta=Number(s.skies)-skyAmount;
  skyAmount+=reducedMotion.matches?skyDelta:Math.sign(skyDelta)*Math.min(Math.abs(skyDelta),dt/1.2);
  sim += dt;
  let d =
    Number(keys.has("d") || keys.has("arrowright")) -
    Number(keys.has("a") || keys.has("arrowleft"));
  Journey.environment(dt, s.area === "road" ? s.x : 0);
  if (transition) crossing(dt);
  else if (visit) {
    if (d && visit.stage !== "leave") leave();
    if (!Journey.update(visit, motion, s, dt, remember)) {
      visit = null;
      $("visit").hidden = true;
      $("hud").hidden = false;
    } else {
      play(visit, dt);
      story();
    }
  } else {
    if (following) {
      const route=Guide.next(s), spot=nearby();
      d=Guide.steering(route,spot,s.x);
      if (!d) {
        if (route?.step.to && Guide.atStep(route,spot)) travel(spot);
        else stopFollowing();
      }
    }
    if (d || following || watching?.id !== alertAnimal) watching=null;
    if (transition) Traveller.stopAtMark(motion,s,dt);
    else if (watching) Traveller.watch(motion,s,dt,watching.x);
    else {
      const [first, last] = Chapter.bounds(s.area);
      const before=s.x;
      Traveller.move(motion,s,dt,d,keys.has("shift"),last,first);
      if(Tale.solo(s.thread)&&!s.thread.firstStep&&d<0&&s.x<before&&!following){
        s.thread.firstStep=true;save();
      }
    }
  }
  SpringSound.scene(lakeSound(),
    visit?.seq === "meet" && visit.clock > 11 && visit.clock < 21, s.area,s.skies);
  if (!(visit?.spot.reunion && visit.spot.replay)) Company.update(s, visit, dt, motion, watching);
  if (alertAnimal && (visit || nearby()?.id!==alertAnimal)) alertAnimal=watching=null;
  if(visit || transition || watching) Company.free(s);
  else {
    if(s.holding || s.together)Company.hands(s,motion,dt,reducedMotion.matches);
    Sandbar.step(s,motion,dt);
  }
  Weather.step(s, motion, Company.motion, sim, reducedMotion.matches);
  ambient(dt);
  let goal = Chapter.cam(
    s.area,
    s.x + (s.together && !visit ? (s.wait.x - s.x) * 0.27 : 0),
  );
  if (visit) goal += (visit.spot.cam - goal) * visit.zoom;
  cam = Chapter.followCamera(cam, previousGoal, goal, dt, !!visit);
  previousGoal = goal;
  draw();
  // Preserve one real, clean frame outside the six rolling thumbnails.
  const onPlatform = visit?.seq === "meet" && visit.parked && visit.stage === "stay";
  if (art.crew && !s.thread.keepsake && (onPlatform || (s.together && !visit && !transition))) {
    const still = document.createElement("canvas");
    still.width = 640;
    still.height = 360;
    Spring.draw(still.getContext("2d"), art, cam, sim, { ...s, clean: true }, motion, visit);
    s.thread.keepsake = thumbnail(still);
    save();
  }
  frames++;
  fpsClock += elapsed;
  if (fpsClock >= 0.6) {
    fps = Math.round(frames / fpsClock);
    frames = 0;
    fpsClock = 0;
    const status = `${fps} FPS · ${c.height}p`;
    if ($("status").textContent !== status) $("status").textContent=status;
  }
  const near =
    s.area === "road" && places.find((p) => !p.area && Math.abs(p.x - s.x) < 110);
  if (near && !s.visits.includes(near.name)) {
    s.visits.push(near.name);
    save();
  }
  const firstWalk=Tale.solo(s.thread)&&!s.thread.firstStep;
  if(!paused&&!photoMode&&!mapping&&!reading&&!visit) setHidden($("hud"),firstWalk);
  const spot = nearby();
  const reach=!transition && !visit && !watching && (s.holding || Company.offer(s,motion));
  setHidden($("takeHand"),!reach);
  const handText=s.holding?"H　松手":"H　牵手";
  if($("takeHand").textContent!==handText) $("takeHand").textContent=handText;
  const sand=Sandbar.active(s) && spot?.kind!=="path";
  const notebook=Seven.has(s,"A3") && ["letter","harvest","postoffice"].includes(spot?.id);
  const bookLabel=s.together ? "一起翻看卡片" : "读手账里的抄页";
  const label = sand ? (Sandbar.walking(s)?"看看他":"继续沙洲漫步") : Director.nearbyStory(spot)?.name ??
    (notebook ? bookLabel : spot?.label ?? "记录明信片");
  if ($("action").textContent !== label) $("action").textContent = label;
  const recorded = sand ? Sandbar.walking(s) && !Sandbar.noticed : !spot && (!near || s.cards.includes(near.name));
  if ($("discovery").hidden !== recorded) $("discovery").hidden = recorded;
  underfoot(spot);
  guideStep(spot);
  const shore = Shores.port(s.area);
  const tag = shore.name + " · " + shore.side + (s.skies ? " · " + Skies.title(s.area) : "");
  if ($("shoreName").textContent !== tag) $("shoreName").textContent = tag;
  const region =
    s.area !== "road"
      ? Chapter.areas[s.area]
      : s.x < 1500
        ? "樱花道路"
        : s.x < 2350
          ? "湖滨观景点"
          : s.x < 3150
            ? "湖畔街巷"
            : "乡间车站";
  if ($("region").textContent !== region) {
    $("region").textContent = region;
    c.setAttribute("aria-label", region);
  }
  requestAnimationFrame(tick);
}
addEventListener("keydown", (e) => {
  if (Director.key(e) || rubbing.key(e)) return;
  if(Tale.solo(s.thread)&&!s.thread.firstStep&&!paused&&!["a","arrowleft","escape"].includes(e.key.toLowerCase()))return;
  let k = e.key.toLowerCase();
  if (following && ["a","d","arrowleft","arrowright"].includes(k)) stopFollowing();
  if (k==="g" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat && s.guide &&
      !reading && !photoMode && !opening && !panorama && !paused && !mapping && !visit) {
    toggleFollowing();
    return;
  }
  if (reading && !mapping && book.key(e)) return;
  if (reading && e.target === $("guideChoice") && !["escape","m","j"].includes(k)) return;
  if (!ready || transition) return;
  if (opening) {
    if (e.metaKey || e.ctrlKey || e.altKey || k === "tab") return;
    e.preventDefault();
    if (!e.repeat) opening.key(k);
    return;
  }
  if (photoMode) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === " ") {
      e.preventDefault();
      if (!e.repeat) photo();
    } else if (k === "p" || k === "escape") {
      if (!e.repeat) setPhoto(false);
    } else framing.key(e);
    return;
  }
  if (panorama && !paused) {
    if (finds.key(e)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (["a", "arrowleft"].includes(k)) panScenery(e.repeat ? -.12 : -.46);
    if (["d", "arrowright"].includes(k)) panScenery(e.repeat ? .12 : .46);
    if (!e.repeat && (k === "escape" || k === "v")) exitPanorama();
    if (!e.repeat && k === "p") setPhoto(true);
    if (!e.repeat && k === " ") pause(true);
    return;
  }
  if (e.repeat) return;
  if (mapping) {
    if (/^[1-4]$/.test(k)) departFor(Shores.ports[Number(k) - 1]);
    if (["m", "escape"].includes(k)) mapOpen(false);
    if (k==="b") mapPage(false,!circuitMap);
    if (k==="l" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (checklist) mapPage(false);
      else listSeason(Shores.port(s.area));
    }
    if (checklist && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k==="u") $("unfinished").click();
      if (k==="n") $("nearestStop").click();
    }
    if (checklist && ["arrowleft","arrowright"].includes(k)) {
      e.preventDefault();
      const index=Shores.ports.indexOf(checklist)+(k==="arrowleft"?3:1);
      listSeason(Shores.ports[index%4]);
      return;
    }
    if (["arrowleft", "arrowright", "q"].includes(k)) mapPage(!worldMap);
    return;
  }
  if (k === "m" && !paused && !photoMode) {
    mapOpen(true);
    return;
  }
  if (k === "t") {
    switchSky();
    return;
  }
  if (k==="h" && !e.metaKey && !e.ctrlKey && !e.altKey) {
    toggleHand();
    return;
  }
  if (k === "c") {
    companion();
    return;
  }
  if (k === "escape") {
    if (reading) journal(false);
    else if (paused) pause(false);
    else if (visit) leave();
    else pause(true);
    return;
  }
  if (paused) return;
  if (k === "j" && !photoMode) {
    journal(!reading);
    return;
  }
  if (reading) return;
  if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (k === "p") {
    setPhoto(true);
    return;
  }
  if (k === "v" && visit) {
    enterPanorama();
    return;
  }
  if (k === " " && visit) {
    pause(true);
    return;
  }
  if (k === "f" && visit) {
    advance(true);
    return;
  }
  if (k==="x" && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (visit) playMoment();
    else if (Wildlife.byArea.has(s.area)) whistle();
    else callToy();
    return;
  }
  if (k === "r" && !visit) {
    rubbing.open();
    return;
  }
  if (k === "q" && !visit && localGuest(nearby())) {
    interact("chat");
    return;
  }
  if (k === "q" && !visit && !$("replay").hidden) {
    interact(true);
    return;
  }
  if (k === "q" && visit?.stage === "stay") {
    if (!$("offer").hidden) {
      beginSequence(visit, "deliver");
      return;
    }
    nextCard();
    return;
  }
  if (k === "e") {
    interact();
    return;
  }
  keys.add(k);
});
// Hold an edge on a touchscreen or with a mouse. Buttons stay clickable.
let pointer = null;
c.addEventListener("pointerdown", (e) => {
  stopFollowing();
  if (
    !ready ||
    opening ||
    paused ||
    photoMode ||
    mapping ||
    reading ||
    visit ||
    transition ||
    pointer !== null
  )
    return;
  const box = c.getBoundingClientRect(),
    dx = (e.clientX - box.left) / box.width;
  if(Sandbar.walking(s) && Math.abs(dx*1280+cam-s.wait.x)<48 &&
      Math.abs((e.clientY-box.top)*720/box.height-532)<85) {
    Director.start(Seven.stories.get("H5-water"));return;
  }
  if(Tale.solo(s.thread)&&!s.thread.firstStep&&dx>=.4)return;
  if (dx > 0.4 && dx < 0.6) return;
  pointer = e.pointerId;
  c.setPointerCapture(pointer);
  keys.add(dx < 0.5 ? "a" : "d");
  if (dx < 0.16 || dx > 0.84) keys.add("shift");
});
c.addEventListener("lostpointercapture", (e) => {
  if (pointer !== e.pointerId) return;
  pointer = null;
  keys.clear();
  save();
});
addEventListener("keyup", (e) => {
  if (e.target===$("bookQuery")) return;
  keys.delete(e.key.toLowerCase());
  save();
});
addEventListener("blur", () => {
  stopFollowing();
  keys.clear();
  save();
});
addEventListener("pagehide", save);
$("mapButton").onclick = $("openAtlas").onclick = () => mapOpen(true);
$("closeMap").onclick = () => mapOpen(false);
$("localMap").onclick = () => mapPage(false);
$("worldMap").onclick = () => mapPage(true);
$("circuitPage").onclick = () => mapPage(false,true);
$("unfinished").onclick=()=>{
  unfinished=!unfinished;
  mapPage(false,false,checklist);
  $("unfinished").focus({preventScroll:true});
};
$("nearestStop").onclick=()=>{
  if (mapping && checklist && suggestion) guideTo(suggestion.id,suggestion.action);
};
$("explorePage").onclick = () => listSeason(checklist||Shores.port(s.area));
$("chat").onclick = () => interact("chat");
$("company").onclick = companion;
$("discovery").onclick = interact;
$("replay").onclick = () => interact(true);
$("readVerse").onclick = () => advance(false);
$("closeVerse").onclick = () => advance(true);
$("skip").onclick = () => advance(true);
$("advance").onclick = interact;
$("offer").onclick = () => beginSequence(visit, "deliver");
$("closeBook").onclick = () => journal(false);
$("book").onclick = () => journal(true);
$("shoot").onclick = () => setPhoto(true);
$("scenic").onclick = enterPanorama;
$("panoramaBack").onclick = exitPanorama;
$("panoramaPhoto").onclick = () => setPhoto(true);
$("lookLeft").onclick = () => panScenery(-.46);
$("lookRight").onclick = () => panScenery(.46);
panoramaCanvas.addEventListener("pointerdown", (event) => {
  if (panoramaDrag || !panorama || paused || photoMode || event.button !== 0) return;
  panoramaDrag = { id: event.pointerId, x: event.clientX, y:event.clientY, angle: panorama.target };
  panoramaCanvas.setPointerCapture(event.pointerId);
});
panoramaCanvas.addEventListener("pointermove", (event) => {
  if (!panorama || panoramaDrag?.id !== event.pointerId || paused || photoMode) return;
  if (panorama.search && !panoramaDrag.moved &&
      Math.hypot(event.clientX-panoramaDrag.x,event.clientY-panoramaDrag.y)<8) return;
  panoramaDrag.moved=true;
  const distance = (panoramaDrag.x - event.clientX) / panoramaCanvas.clientWidth;
  panScenery(panoramaDrag.angle + distance * 3 - panorama.target);
});
panoramaCanvas.addEventListener("pointerup",event=>{
  if (!panorama?.search || panoramaDrag?.id!==event.pointerId || panoramaDrag.moved ||
      Math.hypot(event.clientX-panoramaDrag.x,event.clientY-panoramaDrag.y)>=8) return;
  const box=panoramaCanvas.getBoundingClientRect();
  finds.tap((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
});
panoramaCanvas.addEventListener("lostpointercapture", () => { panoramaDrag = null; });
$("hold").onclick = () => pause(true);
$("leave").onclick = leave;
$("accept").onclick = interact;
$("send").onclick = interact;
$("switchCard").onclick = nextCard;
$("pause").onclick = () => pause(true);
$("camera").onclick = () => setPhoto(true);
$("back").onclick = () => setPhoto(false);
$("capture").onclick = photo;
$("resume").onclick = () => pause(false);
$("quality").onchange = (e) => quality(e.target.value);
$("photo").onclick = photo;
$("reset").onclick = async event => {
  if (!paused||event.currentTarget.disabled) return;
  if (!areaReady("road") && !await prepareSpring(event.currentTarget,false)) return;
  if(Seven.coast(s.area)>0) {pause(false);travel({to:"road",y:400});return;}
  panorama = panoramaDrag = null;
  visit = null;
  $("verse").hidden = true;
  SpringSound.scene(false, false);
  Journey.world.train = -1;
  s.x = 400;
  s.area = "road";
  alertAnimal=watching=null;
  Company.join(s);
  previousGoal = cam = 0;
  motion = Traveller.create();
  save();
  pause(false);
};
// Useful test surface: read-only snapshots. Do not bypass gameplay to exercise input.
window.__windDebug = () => ({
  ready,
  introSeen: s.introSeen,
  episode:Director.active?.item?.id||null,
  seven:[...s.thread.done],
  opening: opening?.state() ?? null,
  assets: Object.keys(art).length,
  area: s.area,
  story: [...s.story],
  poems: [...s.poems],
  partner: s.thread.partner,
  day: s.thread.day,
  wind: s.thread.wind,
  portrait: !!s.thread.portrait,
  keepsake: !!s.thread.keepsake,
  together: s.together,
  wait: { ...s.wait },
  transition: !!transition,
  following,
  mapping,
  worldMap,
  circuitMap,
  found: [...s.found],
  pictures: s.pictures.length,
  errors: [...errors],
  x: s.x,
  cam,
  paused,
  photoMode,
  panorama: panorama ? { spot: panorama.spot, angle: panorama.angle, target: panorama.target,
    companion: !!panorama.companion, time: panorama.time } : null,
  quality: s.quality,
  cards: [...s.cards],
  posted: [...s.posted],
  visits: [...s.visits],
  moments: [...s.moments],
  reading,
  near: nearby()?.id ?? null,
  visit: visit
    ? {
        id: visit.spot.id,
        seq: visit.seq,
        verse: visit.verse,
        clock: visit.clock,
        finished: visit.finished,
        stage: visit.stage,
        pose: visit.pose,
        depth: visit.depth,
        gift: visit.gift,
        card: visit.card,
        post: visit.post,
        time: visit.time,
      }
    : null,
  train: Journey.trainState(),
  effects: SpringSound.effects(),
  fps,
  face: motion.face,
  walk: motion.phase * 8,
  running: motion.run > 0.5,
  idleTime: motion.idle,
  motion: { ...motion, legs: Traveller.pose(motion, sim).legs },
  sim,
  sound: SpringSound.status(),
  narration: SpringSound.voiceState(),
});
if (window.springBundle) $("download").hidden = true;
c.addEventListener("contextrestored", () => {
  if (ready) draw();
});
quality(s.quality);
const loaded = new Map();
// Keep the prepared atlas backed by encoded pixels so a discarded render
// surface cannot remove a sleeve or face. Fall back to the original on failure.
async function characterTexture(image) {
  const prepared = new Image();
  prepared.src = Traveller.prepare(image).toDataURL("image/png");
  await prepared.decode();
  return prepared;
}
const shoreExtras = new Set(["edges","residents","birds","perches","plates","couriers","wildlife"]);
// Keep at most three wide shore paintings (~18 MiB at RGBA8) reachable
// through the game cache. Protect both sides of a fade from late requests.
const shoreScenes = new Set();
function retainScene(name) {
  if (!Shores.wide(name)) return;
  shoreScenes.delete(name);
  shoreScenes.add(name);
  if (shoreScenes.size <= 3) return;
  for (const older of shoreScenes) {
    if (older === s.area || older === transition?.gate.to) continue;
    shoreScenes.delete(older);
    loaded.delete(older);
    delete art[older];
    break;
  }
}
function loadArt(n, optional = false) {
  if (art[n]) retainScene(n);
  if (!loaded.has(n))
    loaded.set(
      n,
      new Promise((resolve) => {
        const im = new Image();
        let tries = 0;
        im.onload = async () => {
          if (!$("loading").hidden && !shoreExtras.has(n)) {
            const bar = $("sceneProgress");
            bar.value++;
            $("bootText").textContent = "正在准备四季风景　" + Math.floor(100 * bar.position) + "%";
          }
          errors = errors.filter(name => name !== n);
          art[n] = n === "poses" ? await characterTexture(im).catch(() => im) : im;
          retainScene(n);
          resolve(art[n]);
        };
        im.onerror = () => {
          if (!tries++) {
            setTimeout(() => { im.src = url + revision + (revision ? "&" : "?") + "retry=1" }, 600);
            return;
          }
          loaded.delete(n);
          if (!optional && !errors.includes(n)) errors.push(n);
          resolve();
        };
        const url = ((Shores.wide(n) || shoreExtras.has(n)) ? "assets/art/shores/" : "assets/art/spring/") + n + ".webp";
        const revision = n.startsWith("view-") ? "?v=057" :
          n === "poses" || n === "crew" ? "?v=055" : "";
        im.src = window.springBundle?.[url] ?? url + revision;
      }),
    );
  return loaded.get(n);
}
function areaReady(id) {
  return Shores.wide(id) ? !!art[id] :
    (id==="road" || !!art[id]) && Spring.layers.every(n=>!!art[n]);
}
function loadArea(id, optional = false) {
  if (!Shores.wide(id)) {
    const layers=id==="road" ? Spring.layers : [...Spring.layers,id];
    return Promise.all(layers.map(n=>loadArt(n,optional)));
  }
  loadArt("edges", true);
  if (Lantern.residents[id]) loadArt("residents", true);
  if (Relay.people[id]) loadArt("couriers", true);
  if (Wildlife.byArea.has(id)) loadArt("wildlife",true);
  return loadArt(id, optional);
}
// Fresh arrivals still see the complete prologue. A restored lake path
// starts with its own painting, the walking cast and the circuit map.
const resumeShore=s.introSeen && Shores.wide(s.area);
const initialAssets=resumeShore?shoreAssets:openingAssets;
$("sceneProgress").max = initialAssets.length + (s.area === "road" ? 0 : 1);
Promise.all([...initialAssets.map(n => loadArt(n)), s.area!=="road" && loadArea(s.area),
  !resumeShore && SpringSound.voiceReady()]).then(() => {
  if (errors.length) {
    $("bootText").textContent = "部分风景未能载入，请检查连接后重试。";
    $("reloadLink").hidden = false;
    return;
  }
  ready = true;
  track(s);
  if (!s.introSeen) beginOpening(false);
  else draw();
  Director.repairPhoto();
  const item=Seven.current(s);
  if(item && /^F[1-4]$/.test(item.id) && (s.thread.accepted||item.id!=="F1"))Director.start(item);
  if(s.thread.migrated) {notify("已保留旧收藏，从春谷接续七日旅程。暂停菜单可导出原档。");delete s.thread.migrated;save();}
  performance.mark("spring-ready");
  $("loading").hidden = true;
  requestAnimationFrame(tick);
});
