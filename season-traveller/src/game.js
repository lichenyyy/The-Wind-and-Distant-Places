"use strict";
const $ = (id) => document.getElementById(id),
  c = $("view"),
  g = c.getContext("2d", { alpha: false }),
  W = 1280,
  H = 720,
  L = 4000,
  K = "wind.seasons.dev.v2",
  GROUND = 566,
  places = [
    { x: 400, name: "樱花道路" },
    { x: 1900, name: "湖滨观景点" },
    { x: 3400, name: "乡间车站（暂定）" },
  ];
const ASSETS = [
  "valley",
  "path",
  "wall",
  "bank",
  "cherry",
  "bench",
  "lamp",
  "planter",
  "grass",
  "hydrangea",
  "flowers",
  "shrub",
  "idle",
  "walk-0",
  "walk-1",
  "walk-2",
  "walk-3",
  "walk-4",
];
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
      ? [...new Set(a.cards.filter((v) => places.some((p) => p.name === v)))]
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
  save();
}
function pause(v) {
  paused = v;
  SpringSound.pause(v);
  keys.clear();
  $("panel").hidden = !v;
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
  c.toBlob((b) => {
    if (!b) return;
    const u = URL.createObjectURL(b),
      a = document.createElement("a");
    a.href = u;
    a.download = "wind-traveller.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  }, "image/png");
}
function sprite(name, x, base, h, flip = false) {
  const im = art[name];
  if (!im) return;
  let w = (h * im.naturalWidth) / im.naturalHeight;
  if (x + w / 2 < 0 || x - w / 2 > W) return;
  g.save();
  g.translate(x, base);
  if (flip) g.scale(-1, 1);
  g.drawImage(im, -w / 2, -h, w, h);
  g.restore();
}
function tile(name, y, h, offset) {
  const im = art[name];
  if (!im) return;
  let w = (h * im.naturalWidth) / im.naturalHeight;
  for (let x = -(((offset % w) + w) % w); x < W; x += w)
    g.drawImage(im, x, y, w + 0.6, h);
}
// Stable placement, no per-frame random sampling. Layers: backdrop, shrubs, trees/props, path, avatar, foreground wall/flowers.
const trees = [
  [-90, 400],
  [190, 330],
  [1130, 300],
  [1520, 290],
  [2250, 300],
  [2800, 345],
  [3150, 320],
  [3850, 380],
  [4220, 320],
];
const bushes = Array.from({ length: 35 }, (_, i) => ({
  x: i * 128 - 100,
  n: ["shrub", "flowers", "hydrangea", "grass"][i % 4],
  h: 35 + ((i * 37) % 35),
}));
const front = Array.from({ length: 25 }, (_, i) => ({
  x: i * 182 - 170,
  n: ["hydrangea", "flowers", "grass", "shrub"][i % 4],
  h: 60 + ((i * 23) % 65),
}));
const particles = Array.from({ length: 40 }, (_, i) => ({
  x: (i * 331.3) % 1500,
  y: (i * 73.9) % 720,
  r: 2 + (i % 4),
  p: i * 1.7,
}));
function draw() {
  g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  g.fillStyle = "#a9d5e3";
  g.fillRect(0, 0, W, H);
  const bg = art.valley;
  // Background image is wider than viewport at the chosen scale. Pan inside it; never wrap or reveal a seam.
  if (bg) {
    const height = 960,
      width = (height * bg.naturalWidth) / bg.naturalHeight,
      pan = (cam / (L - W)) * (width - W);
    g.drawImage(bg, -pan, -175, width, height);
  }
  // Painted bank creates a continuous grounding edge before the main path.
  g.fillStyle = "#83975b";
  g.fillRect(0, GROUND - 47, W, 49);
  tile("bank", GROUND - 47, 49, cam * 0.76);
  for (const p of bushes) sprite(p.n, p.x - cam * 0.76, GROUND - 1, p.h);
  for (const [x, h] of trees) sprite("cherry", x - cam, GROUND - 1, h);
  for (const x of [400, 1900, 3400]) {
    sprite("bench", x - cam - 115, GROUND + 2, 86);
    sprite("lamp", x - cam + 90, GROUND + 2, 200);
    sprite("planter", x - cam + 185, GROUND + 2, 68);
  }
  // Foreground road has a real sampled painted texture, repeated with mirrored seam edges.
  g.fillStyle = "#d5bda8";
  g.fillRect(0, GROUND - 2, W, 100);
  tile("path", GROUND - 2, 80, cam);
  g.fillStyle = "#aa9791";
  g.fillRect(0, GROUND + 78, W, H - GROUND - 93);
  tile("wall", GROUND + 78, 118, cam * 1.12);
  // Character feet align to walking plane; sprite frames and direction change independently of scenery.
  const px = s.x - cam,
    base = GROUND + 64;
  g.fillStyle = "#393b4a30";
  g.beginPath();
  g.ellipse(px, base - 2, 24, 5, 0, 0, Math.PI * 2);
  g.fill();
  sprite(
    walk > 0 ? "walk-" + Math.floor(walk % 5) : "idle",
    px,
    base,
    122,
    face < 0,
  );
  for (const p of front) sprite(p.n, p.x - cam * 1.16, H + 9, p.h);
  // Small bounded drifting petals, low grade renders half the count.
  for (let i = 0; i < (s.quality === "high" ? 40 : 20); i++) {
    const p = particles[i],
      x =
        ((((p.x + sim * 13 + Math.sin(sim * 0.55 + p.p) * 45 - cam * 0.08) %
          1500) +
          1500) %
          1500) -
        110,
      y = (p.y + sim * (13 + (i % 5))) % H;
    g.save();
    g.translate(x, y);
    g.rotate(sim * 0.5 + p.p);
    g.fillStyle = i % 3 === 0 ? "#fff1f6bf" : "#f5b9c5bc";
    g.beginPath();
    g.ellipse(0, 0, p.r * 1.25, p.r * 0.6, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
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
function tick(now) {
  let dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (!paused && !photoMode) {
    sim += dt;
    let d =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft"));
    if (d) {
      face = d;
      walk = walk + dt * (keys.has("shift") ? 12 : 8) || 0.001;
    } else walk = 0;
    s.x = Math.max(
      80,
      Math.min(L - 80, s.x + d * (keys.has("shift") ? 330 : 170) * dt),
    );
    let goal = Math.max(0, Math.min(L - W, s.x - W / 2));
    cam += (goal - cam) * Math.min(1, dt * 8);
  }
  draw();
  frames++;
  fpsClock += dt;
  if (fpsClock >= 0.6) {
    fps = Math.round(frames / fpsClock);
    frames = 0;
    fpsClock = 0;
    $("status").textContent = `${fps} FPS · ${c.width}×${c.height} · 美术验证`;
  }
  const near = places.find((p) => Math.abs(p.x - s.x) < 110);
  $("hint").textContent = near
    ? "E 记录 · " + near.name + "　 A/D 漫步　P 摄影"
    : "A/D 或 ←/→ 漫步 · Shift 奔跑 · P 摄影 · Esc 暂停";
  $("region").textContent =
    "四季旅人 · " +
    (s.x < 1150
      ? "樱花道路"
      : s.x < 2650
        ? "湖滨观景点"
        : "车站方向（未完成）");
  if (toastTimer && now > toastTimer) {
    $("toast").hidden = true;
    toastTimer = 0;
  }
  requestAnimationFrame(tick);
}
addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  let k = e.key.toLowerCase();
  if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  if (e.repeat || !ready) return;
  if (k === "escape") {
    if (photoMode) setPhoto(false);
    else pause(!paused);
    return;
  }
  if (paused) return;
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
$("resume").onclick = () => pause(false);
$("quality").onchange = (e) => quality(e.target.value);
$("photo").onclick = photo;
$("reset").onclick = () => {
  s.x = 400;
  cam = 0;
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
  sound: SpringSound.status(),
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
        im.src = "assets/art/" + n + ".webp";
      }),
  ),
).then(() => {
  ready = true;
  $("loading").hidden = true;
  requestAnimationFrame(tick);
});
