"use strict";
const $ = (id) => document.getElementById(id),
  c = $("view"),
  g = c.getContext("2d", { alpha: false }),
  W = 1280,
  H = 720,
  L = 4000,
  K = "wind.seasons.dev.v2",
  places = [
    { x: 400, name: "樱花道路" },
    { x: 1900, name: "湖滨观景点" },
    { x: 2730, name: "湖畔街巷" },
    { x: 3460, name: "乡间车站" },
  ];
const ASSETS = Spring.layers;
const art = {};
let errors = [];
const fallback = () => ({ x: 400, quality: "low", cards: [] });
let s = fallback();
try {
  const a = JSON.parse(localStorage.getItem(K));
  if (a && typeof a === "object") {
    s.x = Number.isFinite(a.x) ? Math.max(80, Math.min(L - 80, a.x)) : 400;
    s.quality = a.quality === "high" ? "high" : "low";
    s.cards = Array.isArray(a.cards)
      ? [
          ...new Set(
            a.cards
              .map((name) => (name === "乡间车站（暂定）" ? "乡间车站" : name))
              .filter((v) => places.some((p) => p.name === v)),
          ),
        ]
      : [];
  }
} catch {}
const keys = new Set();
let cam = Math.max(0, Math.min(L - W, s.x - W / 2)),
  paused = false,
  photoMode = false,
  last = 0,
  face = 1,
  walk = 0,
  running = false,
  idleTime = 0,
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
function pause(v) {
  paused = v;
  SpringSound.pause(v);
  keys.clear();
  $("panel").hidden = !v;
  $("hud").hidden = v;
  $("toast").hidden = true;
  if (v) $("resume").focus({ preventScroll: true });
  $("cards").textContent = "旅途明信片：" + (s.cards.join("、") || "暂无");
}
function setPhoto(v) {
  photoMode = v;
  keys.clear();
  $("hud").hidden = v;
  $("photoHint").hidden = !v;
  $("toast").hidden = true;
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
  Spring.draw(g, art, cam, sim, s, face, walk, running, idleTime);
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
  if (paused || photoMode) {
    requestAnimationFrame(tick);
    return;
  }
  sim += dt;
  let d =
    Number(keys.has("d") || keys.has("arrowright")) -
    Number(keys.has("a") || keys.has("arrowleft"));
  const prev = s.x;
  running = keys.has("shift");
  s.x = Math.max(80, Math.min(L - 80, s.x + d * (running ? 330 : 170) * dt));
  const distance = Math.abs(s.x - prev);
  if (distance > 0) {
    face = d;
    idleTime = 0;
    walk = (walk + distance / (running ? 22 : 15)) % 8 || 0.001;
  } else {
    walk = 0;
    idleTime += dt;
  }
  let goal = Math.max(0, Math.min(L - W, s.x - W / 2));
  cam += (goal - cam) * Math.min(1, dt * 8);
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
  const recorded = !near || s.cards.includes(near.name);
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
    else pause(!paused);
    return;
  }
  if (paused) return;
  if (k === " " && e.target instanceof HTMLButtonElement) return;
  if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (!photoMode) keys.add(k);
  if (k === "e" && !photoMode) {
    let p = places.find((p) => Math.abs(p.x - s.x) < 110);
    if (p && !s.cards.includes(p.name)) {
      s.cards.push(p.name);
      save();
      $("toast").textContent = "已记录 · " + p.name;
      $("toast").hidden = false;
      toastTimer = performance.now() + 2000;
    }
  }
  if (k === "p") setPhoto(!photoMode);
  if (k === " " && photoMode) photo();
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
$("pause").onclick = () => pause(true);
$("camera").onclick = () => setPhoto(true);
$("back").onclick = () => setPhoto(false);
$("capture").onclick = photo;
$("resume").onclick = () => pause(false);
$("quality").onchange = (e) => quality(e.target.value);
$("photo").onclick = photo;
$("reset").onclick = () => {
  s.x = 400;
  cam = 0;
  walk = 0;
  face = 1;
  idleTime = 0;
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
  fps,
  face,
  walk,
  running,
  idleTime,
  sim,
  sound: SpringSound.status(),
});
if (window.springBundle && location.protocol.startsWith("http"))
  $("download").hidden = false;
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
