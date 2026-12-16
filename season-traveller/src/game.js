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
try {
  const a = JSON.parse(localStorage.getItem(K));
  if (a && typeof a === "object") {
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
const keys = new Set();
let cam = Math.max(0, Math.min(L - W, s.x - W / 2)),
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
function nearby() {
  const spot = Journey.nearest(s.x);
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
  const cover = photoMode || paused || reading;
  $("panel").hidden = !paused;
  $("journal").hidden = !reading;
  $("hud").hidden = cover || !!visit;
  $("visit").hidden = cover || !visit;
  $("photoHint").hidden = !photoMode;
  $("toast").hidden = true;
  toastTimer = 0;
  SpringSound.pause(paused || reading);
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
}
function paintCard(name, id) {
  const place = places.find((p) => p.name === name) ?? places[0];
  const frame = $(id).getContext("2d");
  // Redraw a postcard only when a page is opened, never every frame.
  const photo = { ...s, x: place.x, quality: "low" };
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
  if (visit) {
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
  const p = places.find((p) => Math.abs(p.x - s.x) < 110);
  // Keep every historical postcard location. The shop and platform
  // have slightly wider interaction zones than the old card hotspots.
  const card =
    spot && spot.kind !== "seat"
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
  if (spot.kind === "rail") SpringSound.prepare();
  visit = Journey.begin(spot);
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
  if (!stay) return;
  if (flower) {
    label("speaker", "花店 · 铃姨");
    label(
      "line",
      given
        ? gift
          ? "这颜色配你的草帽，刚刚好。"
          : "背包上的芍药还精神着呢。"
        : accept
          ? "慢一点，别碰掉了花瓣。"
          : "今早头一枝芍药开了。带它一起去旅行吧。",
    );
  }
  if (rail) {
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
}
function photo() {
  if (!ready) return;
  try {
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
  Spring.draw(g, art, cam, sim, s, motion, visit);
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
  if (paused || photoMode || reading) {
    requestAnimationFrame(tick);
    return;
  }
  sim += dt;
  let d =
    Number(keys.has("d") || keys.has("arrowright")) -
    Number(keys.has("a") || keys.has("arrowleft"));
  Journey.environment(dt, s.x);
  if (visit) {
    if (d && visit.stage !== "leave") leave();
    if (!Journey.update(visit, motion, s, dt, remember)) {
      visit = null;
      $("visit").hidden = true;
      $("hud").hidden = false;
    } else story();
  } else Traveller.move(motion, s, dt, d, keys.has("shift"), L - 80);
  let goal = Math.max(0, Math.min(L - W, s.x - W / 2));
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
  const near = places.find((p) => Math.abs(p.x - s.x) < 110);
  if (near && !s.visits.includes(near.name)) {
    s.visits.push(near.name);
    save();
  }
  const spot = nearby();
  const label = spot?.label ?? "记录明信片";
  if ($("action").textContent !== label) $("action").textContent = label;
  const recorded = !spot && (!near || s.cards.includes(near.name));
  if ($("discovery").hidden !== recorded) $("discovery").hidden = recorded;
  const region =
    s.x < 1500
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
  if (e.repeat || !ready) return;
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
  if (k === "q" && visit?.stage === "stay") {
    nextCard();
    return;
  }
  if (k === "e") {
    interact();
    return;
  }
  keys.add(k);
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
  cam = 0;
  motion = Traveller.create();
  save();
  pause(false);
};
// Useful test surface: read-only snapshots. Do not bypass gameplay to exercise input.
window.__windDebug = () => ({
  ready,
  assets: Object.keys(art).length,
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
Promise.all(
  ASSETS.map(
    (n) =>
      new Promise((resolve) => {
        let im = new Image();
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
  ),
).then(() => {
  ready = true;
  draw();
  performance.mark("spring-ready");
  $("loading").hidden = true;
  requestAnimationFrame(tick);
});
