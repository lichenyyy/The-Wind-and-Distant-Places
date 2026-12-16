"use strict";
const $ = (id) => document.getElementById(id),
  c = $("view"),
  g = c.getContext("2d", { alpha: false }),
  W = 1280,
  H = 720,
  L = Spring.length,
  K = "wind.seasons.dev.v2",
  places = [
    { x: 400, name: "樱花道路", line: "想把这阵花雨寄给你。" },
    { x: 1900, name: "湖滨观景点", line: "白帆很慢，今天也慢慢过吧。" },
    { x: 2730, name: "湖畔街巷", line: "这条小街有面包和花的香气。" },
    { x: 3460, name: "乡间车站", line: "下一声铃响时，我会想起这里。" },
  ];
const ASSETS = Spring.layers;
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
let s = fallback();
function cleanList(list, names) {
  return Array.isArray(list)
    ? [...new Set(list.filter((n) => names.includes(n)))]
    : [];
}
let previous = {};
try {
  const a = JSON.parse(localStorage.getItem(K));
  if (a && typeof a === "object") {
    previous = a;
    s.x = Number.isFinite(a.x) ? Math.max(80, Math.min(L - 80, a.x)) : 400;
    s.quality = a.quality === "high" ? "high" : "low";
    s.visits = cleanList(
      a.visits,
      places.map((p) => p.name),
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
    s.posted = cleanList(a.posted, s.cards);
  }
} catch {}
Chapter.restore(s, previous);
previous = null;
Company.join(s);
const keys = new Set();
let cam = Chapter.cam(s.area, s.x),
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
  try {
    localStorage.setItem(K, JSON.stringify(s));
  } catch {}
}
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
let mapping = false,
  worldMap = false,
  transition = null;
function notify(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  toastTimer = performance.now() + 2850;
}
function track(s) {
  if (!s.found.includes(s.area)) s.found.push(s.area);
  if (s.together && !s.shared.includes(s.area)) s.shared.push(s.area);
}
function companion() {
  if (
    visit ||
    paused ||
    reading ||
    photoMode ||
    mapping ||
    !s.story.includes("meet")
  )
    return;
  if (s.together) {
    s.together = false;
    notify("时屿　·　我就在这里等你。");
  } else if (s.wait.area === s.area && Math.abs(s.wait.x - s.x) < 190) {
    Company.join(s);
    s.together = true;
    notify("时屿　·　走吧。");
  } else {
    notify("时屿在" + Chapter.areas[s.wait.area] + "等你，按 M 看地图。");
    return;
  }
  track(s);
  save();
}
async function mapPage(world) {
  worldMap = world;
  const key = world ? "atlas" : "local";
  const ctx = $("mapPage").getContext("2d");
  $("localMap").setAttribute("aria-pressed", String(!world));
  $("worldMap").setAttribute("aria-pressed", String(world));
  $("mapInfo").textContent = world
    ? "南岸 · 春谷\n\n冬灯岭在湖的北岸。西岸的铁路与东岸的渡船尚未通行。"
    : Chapter.areas[s.area] +
      "\n\n" +
      Chapter.hint(s) +
      "\n\n路牌旁按 E 换道。";
  await loadArt(key);
  if (!mapping || world !== worldMap) return;
  if (art[key]) Atlas.paint(ctx, art, s, world);
  else $("mapInfo").textContent = "地图暂时无法读取，请合上地图。";
}
function mapOpen(value, world = false) {
  mapping = value;
  panels();
  if (value) {
    mapPage(world);
    $("closeMap").focus({ preventScroll: true });
  }
}
function travel(gate) {
  keys.clear();
  const trip = (transition = { gate, time: 0, loaded: false, moved: false });
  $("fade").hidden = false;
  $("fade").style.opacity = 0;
  loadArea(gate.to).then(() => (trip.loaded = true));
}
function crossing(dt) {
  const trip = transition,
    gate = trip.gate;
  trip.time += dt;
  if (trip.time >= 0.32 && !trip.moved) {
    trip.time = 0.32;
    if (trip.loaded) {
      if (gate.to === "road" || art[gate.to]) {
        s.area = gate.to;
        s.x = gate.y;
        if (s.together) Company.join(s);
        cam = Chapter.cam(s.area, s.x);
        motion = Traveller.create();
        motion.face = gate.y > 1100 && s.area !== "road" ? -1 : 1;
        track(s);
        save();
      } else notify("这条路暂时无法载入。");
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
  if (id === "echo" || id === "bell") SpringSound.phrase(id);
}
function finishSequence(v) {
  const id = v.seq;
  if (!id || v.finished) return;
  v.finished = true;
  const first = !s.story.includes(id);
  if (id === "meet" && first) {
    s.wait = { area: "road", x: 3537 };
    Company.join(s);
  }
  archive(id);
  if (id === "summit" && first) {
    leave();
    mapOpen(true, true);
  }
}
function advance(skip) {
  const v = visit;
  if (!v?.seq || v.stage !== "stay") return;
  if (v.finished) {
    leave();
    return;
  }
  // A name can only be confirmed once the train has physically arrived.
  if (v.seq === "meet" && !v.parked) return;
  const lines = Chapter.scenes[v.seq].slice(1);
  const next = lines.find(([at]) => at > v.clock + 0.02);
  if (next && !skip) v.clock = next[0];
  else {
    v.clock = lines.at(-1)[0] + 5;
    finishSequence(v);
    if (v.seq !== "xu" || s.story.includes("deliver")) leave();
  }
  story();
}
function play(v, dt) {
  if (v.stage !== "stay") return;
  if (!v.initialized) {
    v.initialized = true;
    const seq = Chapter.choose(s, v);
    if (seq) beginSequence(v, seq);
    if (seq === "meet" && Journey.world.train >= 8) Journey.world.train = 0;
  }
  if (v.gift === 1 && !v.seq) {
    archive("flower");
    beginSequence(v, "flower");
  }
  if (!v.seq || v.finished) return;
  if (v.seq === "meet" && Journey.trainState() === "stopped") v.parked = true;
  v.clock += dt;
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
    s.story.includes("xu") &&
    !s.story.includes("deliver") &&
    id !== "deliver";
  $("offer").hidden = !gift;
  $("dialogKeys").hidden = true;
  $("story").classList.toggle(
    "chapter",
    (active && !!id) || v.spot.id === "shop",
  );
  $("story").classList.toggle("paperCard", id === "letter");
  if (!id || !active) return;
  $("visit").classList.remove("quiet");
  const waiting = id === "meet" && !v.parked;
  const [, who, words] = Chapter.scenes[id]
    .slice(1)
    .findLast(([at]) => at <= v.clock);
  const quiet = v.finished && !gift;
  $("story").hidden = quiet;
  $("dialogKeys").hidden = waiting || v.finished;
  if ($("speaker").textContent !== who) $("speaker").textContent = who;
  if ($("line").textContent !== words) $("line").textContent = words;
  if (v.finished && id === "meet") {
    $("story").hidden = false;
    $("speaker").textContent = "时屿";
    $("line").textContent = "我在钟楼下等你。离开站台后，按 C 就能一起散步。";
  }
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
    bubble.hidden = true;
    return;
  }
  if (!overheard.has(id)) {
    listening = id;
    socialClock = 0;
    overheard.add(id);
  }
  if (listening !== id || socialClock > 10) {
    bubble.hidden = true;
    return;
  }
  socialClock += dt;
  const [, actor, line] = Chapter.scenes[id]
    .slice(1)
    .findLast(([at]) => at <= socialClock);
  bubble.hidden = false;
  const txt = actor + "　" + line;
  if (bubble.textContent !== txt) bubble.textContent = txt;
}
function underfoot() {
  if (!s.story.includes("meet")) {
    $("company").hidden = true;
    return;
  }
  $("company").hidden = false;
  const txt = s.together
    ? "C　请时屿等候"
    : s.area === s.wait.area && Math.abs(s.wait.x - s.x) < 190
      ? "C　邀请时屿同行"
      : "M　寻找时屿";
  if ($("company").textContent !== txt) $("company").textContent = txt;
}
function pageNotes() {
  $("goal").textContent = Chapter.hint(s);
  const div = $("chapters");
  div.replaceChildren();
  for (const key of s.story.slice().reverse()) {
    const [name, ...lines] = Chapter.scenes[key];
    const item = document.createElement("details"),
      title = document.createElement("summary");
    title.textContent = name;
    item.append(title);
    for (const [, speaker, line] of lines) {
      const row = document.createElement("p");
      row.textContent = speaker + "　" + line;
      item.append(row);
    }
    div.append(item);
  }
  if (s.shared.length) {
    const line = document.createElement("p");
    line.textContent =
      "和时屿走过　" + s.shared.map((a) => Chapter.areas[a]).join("、");
    div.prepend(line);
  }
  for (const p of s.pictures.slice().reverse()) {
    const button = document.createElement("button"),
      im = new Image();
    button.className = "snap";
    im.src = p.data;
    im.alt = (p.duo ? "和时屿 · " : "") + Chapter.areas[p.area];
    button.append(im);
    button.onclick = () => {
      if (im.naturalWidth)
        $("print").getContext("2d").drawImage(im, 0, 0, 640, 360);
      $("caption").textContent = im.alt;
    };
    $("snapshots").append(button);
  }
}
function picture() {
  const thumb = document.createElement("canvas");
  thumb.width = 384;
  thumb.height = 216;
  thumb.getContext("2d").drawImage(c, 0, 0, 384, 216);
  s.pictures.push({
    data: thumb.toDataURL("image/jpeg", 0.76),
    area: s.area,
    duo: s.together || !!visit?.spot.reunion,
  });
  s.pictures = s.pictures.slice(-6);
  save();
}

function nearby() {
  const spot = Chapter.nearest(s);
  if (!spot) return;
  if (spot.id === "platform" || spot.kind === "mail" || spot.kind === "rail") {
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
function panels() {
  keys.clear();
  const cover = photoMode || paused || reading || mapping;
  $("atlas").hidden = !mapping;
  $("panel").hidden = !paused;
  $("journal").hidden = !reading;
  $("hud").hidden = cover || !!visit;
  $("visit").hidden = cover || !visit;
  $("photoHint").hidden = !photoMode;
  $("toast").hidden = true;
  toastTimer = 0;
  SpringSound.pause(paused || reading || mapping);
}
function pause(v) {
  paused = v;
  panels();
  if (v) $("resume").focus({ preventScroll: true });
  $("cards").textContent = "旅途明信片　" + (s.cards.join("、") || "暂无");
}
function setPhoto(v) {
  photoMode = v;
  panels();
  draw();
}
function paintCard(name, id) {
  const place = places.find((p) => p.name === name) ?? places[0];
  const frame = $(id).getContext("2d");
  // Redraw a postcard only when a page is opened, never every frame.
  const photo = { ...s, print: true, area: "road", x: place.x, quality: "low" };
  Spring.draw(
    frame,
    art,
    Math.max(0, Math.min(L - W, photo.x - W / 2)),
    sim,
    photo,
    Traveller.create(),
  );
}
function nextCard() {
  if (visit?.spot.kind !== "mail" || (visit.posting && visit.post < 1)) return;
  const unsent = s.cards.filter((name) => !s.posted.includes(name));
  visit.card = unsent.length
    ? unsent[(unsent.indexOf(visit.card) + 1) % unsent.length]
    : null;
  visit.posting = false;
  visit.post = 0;
  if (visit.card) paintCard(visit.card, "stamp");
}
function journal(v) {
  reading = v;
  panels();
  if (!v) return;
  $("closeBook").focus({ preventScroll: true });
  $("route").textContent = s.visits.join("　·　") || "从樱花树下出发";
  $("snapshots").replaceChildren();
  pageNotes();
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
    p.append(b, places.find((a) => a.name === card).line);
    notes.append(p);
  }
  if (!notes.childElementCount)
    notes.textContent = "春风正好。今天想在哪儿多坐一会儿呢？";
  const collection = $("collection");
  collection.replaceChildren();
  function printCard(name) {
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
  printCard(s.cards.at(-1));
}
function interact() {
  if (!ready || transition || mapping || paused || photoMode || reading) return;
  if (visit) {
    if (visit.seq) {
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
      SpringSound.prepare();
      visit.posting = true;
    }
    return;
  }
  const spot = nearby();
  if (spot?.kind === "path") {
    travel(spot);
    return;
  }
  const p = s.area === "road" && places.find((p) => Math.abs(p.x - s.x) < 110);
  // Keep every historical postcard location. The shop and platform
  // have slightly wider interaction zones than the old card hotspots.
  const card =
    s.area === "road" && spot && spot.kind !== "seat"
      ? places.find((p) => Math.abs(p.x - spot.x) < 40)
      : p;
  if (card && !s.cards.includes(card.name)) {
    s.cards.push(card.name);
    save();
    if (!spot) {
      $("toast").textContent = "已记录 · " + card.name;
      $("toast").hidden = false;
      toastTimer = performance.now() + 2000;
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
  $("story").hidden = true;
  $("visit").classList.remove("quiet");
}
function story() {
  const { stage, spot, time, accept, gift } = visit;
  const kind = spot.kind,
    stay = stage === "stay";
  const flower = kind === "flower",
    rail = kind === "rail",
    given = s.moments.includes("peony");
  const postal = kind === "mail";
  $("visit").classList.toggle(
    "quiet",
    stay && time > 4 && !rail && !flower && !postal,
  );
  $("postcard").hidden = !postal || !stay;
  if (postal && stay) {
    const { card, post, posting } = visit,
      sent = post === 1;
    $("stamp").hidden = !card;
    $("send").hidden = !card || posting;
    $("switchCard").hidden =
      (posting && !sent) || s.cards.length - s.posted.length < (sent ? 1 : 2);
    label(
      "address",
      card ? (sent ? "已寄出 · " : "寄给远方 · ") + card : "春谷邮筒",
    );
    label(
      "wish",
      card
        ? places.find((p) => p.name === card).line
        : s.cards.length
          ? "带来的明信片都寄出去了。"
          : "在喜欢的景点按 E 留一张明信片吧。",
    );
  }
  $("story").hidden = !stay || (!flower && !rail);
  $("accept").hidden = !flower || given || accept;
  $("story").classList.toggle("rail", rail);
  function label(id, text) {
    if ($(id).textContent !== text) $(id).textContent = text;
  }
  label("exitText", kind === "seat" && stay ? "起身" : "离开");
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
          : "寻枝，是你呀！十二年没见，先收下这枝芍药吧。",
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
function photo() {
  if (!ready) return;
  try {
    picture();
    c.toBlob((b) => {
      if (!b) return;
      const u = URL.createObjectURL(b),
        a = document.createElement("a");
      a.href = u;
      a.download = "wind-traveller.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    }, "image/png");
  } catch {
    $("toast").textContent = "无法导出照片，请使用本地 HTTP 启动";
    $("toast").hidden = false;
    toastTimer = performance.now() + 3500;
  }
}
function draw() {
  Spring.draw(
    g,
    art,
    cam,
    sim,
    { ...s, social: listening ? socialClock : 0, clean: photoMode },
    motion,
    visit,
  );
  if (errors.length) {
    g.fillStyle = "#472828dc";
    g.fillRect(0, 0, W, 30);
    g.fillStyle = "#fff";
    g.font = "16px sans-serif";
    g.textAlign = "left";
    g.fillText("素材缺失：" + errors.join(", "), 15, 21);
  }
}
function tick(now) {
  const elapsed = last ? (now - last) / 1000 : 0;
  const dt = Math.min(0.08, elapsed);
  last = now;
  if (paused || photoMode || reading || mapping) {
    requestAnimationFrame(tick);
    return;
  }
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
    Traveller.move(
      motion,
      s,
      dt,
      d,
      keys.has("shift"),
      Chapter.bounds(s.area)[1],
      Chapter.bounds(s.area)[0],
    );
  }
  Company.update(s, visit, dt);
  ambient(dt);
  let goal = Chapter.cam(
    s.area,
    s.x + (s.together && !visit ? (s.wait.x - s.x) * 0.27 : 0),
  );
  if (visit) goal += (visit.spot.cam - goal) * visit.zoom;
  cam += (goal - cam) * Math.min(1, dt * (visit ? 4 : 8));
  draw();
  frames++;
  fpsClock += elapsed;
  if (fpsClock >= 0.6) {
    fps = Math.round(frames / fpsClock);
    frames = 0;
    fpsClock = 0;
    $("status").textContent = `${fps} FPS · ${c.height}p`;
  }
  const near =
    s.area === "road" && places.find((p) => Math.abs(p.x - s.x) < 110);
  if (near && !s.visits.includes(near.name)) {
    s.visits.push(near.name);
    save();
  }
  const spot = nearby();
  const label = spot?.label ?? "记录明信片";
  if ($("action").textContent !== label) $("action").textContent = label;
  const recorded = !spot && (!near || s.cards.includes(near.name));
  if ($("discovery").hidden !== recorded) $("discovery").hidden = recorded;
  underfoot();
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
  if ($("region").textContent !== region) $("region").textContent = region;
  if (toastTimer && now > toastTimer) {
    $("toast").hidden = true;
    toastTimer = 0;
  }
  requestAnimationFrame(tick);
}
addEventListener("keydown", (e) => {
  let k = e.key.toLowerCase();
  if (e.repeat || !ready || transition) return;
  if (mapping) {
    if (["m", "escape"].includes(k)) mapOpen(false);
    if (["arrowleft", "arrowright", "q"].includes(k)) mapPage(!worldMap);
    return;
  }
  if (k === "m" && !paused && !photoMode) {
    mapOpen(true);
    return;
  }
  if (k === "c") {
    companion();
    return;
  }
  if (k === "escape") {
    if (photoMode) setPhoto(false);
    else if (reading) journal(false);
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
    setPhoto(!photoMode);
    return;
  }
  if (photoMode) {
    if (k === " ") photo();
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
  if (
    !ready ||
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
  keys.delete(e.key.toLowerCase());
  save();
});
addEventListener("blur", () => {
  keys.clear();
  save();
});
addEventListener("pagehide", save);
$("mapButton").onclick = $("openAtlas").onclick = () => mapOpen(true);
$("closeMap").onclick = () => mapOpen(false);
$("localMap").onclick = () => mapPage(false);
$("worldMap").onclick = () => mapPage(true);
$("company").onclick = () =>
  $("company").textContent.startsWith("M") ? mapOpen(true) : companion();
$("discovery").onclick = interact;
$("skip").onclick = () => advance(true);
$("advance").onclick = interact;
$("offer").onclick = () => beginSequence(visit, "deliver");
$("closeBook").onclick = () => journal(false);
$("book").onclick = () => journal(true);
$("shoot").onclick = () => setPhoto(true);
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
$("reset").onclick = () => {
  visit = null;
  Journey.world.train = -1;
  s.x = 400;
  s.area = "road";
  Company.join(s);
  cam = 0;
  motion = Traveller.create();
  save();
  pause(false);
};
// Useful test surface: read-only snapshots. Do not bypass gameplay to exercise input.
window.__windDebug = () => ({
  ready,
  assets: Object.keys(art).length,
  area: s.area,
  story: [...s.story],
  together: s.together,
  wait: { ...s.wait },
  transition: !!transition,
  mapping,
  worldMap,
  found: [...s.found],
  pictures: s.pictures.length,
  errors: [...errors],
  x: s.x,
  cam,
  paused,
  photoMode,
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
});
if (window.springBundle && location.protocol.startsWith("http"))
  $("download").hidden = false;
c.addEventListener("contextrestored", () => {
  if (ready) draw();
});
quality(s.quality);
const loaded = new Map();
function loadArt(n) {
  if (!loaded.has(n))
    loaded.set(
      n,
      new Promise((resolve) => {
        const im = new Image();
        im.onload = () => {
          art[n] = im;
          resolve();
        };
        im.onerror = () => {
          errors.push(n);
          resolve();
        };
        const url = "assets/art/spring/" + n + ".webp";
        im.src = window.springBundle?.[url] ?? url;
      }),
    );
  return loaded.get(n);
}
function loadArea(id) {
  return Promise.all(
    id === "quay"
      ? [loadArt(id), loadArt("echo")]
      : id === "road"
        ? []
        : [loadArt(id)],
  );
}
Promise.all([...ASSETS.map(loadArt), loadArea(s.area)]).then(() => {
  ready = true;
  track(s);
  draw();
  performance.mark("spring-ready");
  $("loading").hidden = true;
  requestAnimationFrame(tick);
});
