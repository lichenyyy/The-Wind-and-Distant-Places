"use strict";
// Coordinates are in the original 1280 × 720 stage, measured from the road's left edge.
const Spring = (() => {
  const layers = [
    "sky",
    "cloud",
    "peaks",
    "shore",
    "lake",
    "sail",
    "verge",
    "hydrangeas",
    "cosmos",
    "bough",
    "veil",
    "crown",
    "rope",
    "seat",
    "lane",
    "shops",
    "stop",
    "traveller",
    "lantern",
    "box",
    "grove",
    "blossoms",
    "orchard",
  ];
  const trees = [
    // tree, trunk x, height, mirrored, root plane, fraction of width to trunk
    ["veil", -110, 392, false, 556, 0.46],
    ["bough", 60, 657, false, 577, 0.247],
    ["veil", 926, 374, false, 560, 0.46],
    ["crown", 1456, 445, true, 561, 0.48],
    ["orchard", 1266, 602, false, 574, 0.659],
    ["veil", 2360, 474, true, 564, 0.46],
    ["crown", 3156, 526, false, 566, 0.48],
    ["veil", 4018, 526, true, 561, 0.46],
  ];
  const bank = [
    ["hydrangeas", 50, 569, 490, 75],
    ["verge", 402, 558, 564, 50],
    ["verge", 738, 555, 562, 68, true],
    ["hydrangeas", 904, 567, 313, 51, true],
    ["verge", 1177, 560, 610, 72],
    ["hydrangeas", 1334, 566, 410, 59],
    ["verge", 1588, 551, 402, 52],
    ["verge", 1820, 551, 415, 31, true],
    ["verge", 2112, 554, 430, 39],
    ["hydrangeas", 2254, 564, 405, 69, true],
    ["verge", 2393, 569, 335, 49],
    ["verge", 3113, 568, 356, 54],
    ["verge", 3977, 564, 469, 68, true],
  ];
  // Near foliage is composed in its own, faster coordinate system.
  const garden = [
    ["hydrangeas", -36, 769, 761, 169],
    ["cosmos", 406, 760, 692, 103],
    ["verge", 773, 753, 638, 82],
    ["cosmos", 1155, 759, 770, 147, true],
    ["hydrangeas", 1468, 778, 588, 137, true],
    ["cosmos", 1715, 754, 542, 99],
    ["verge", 2080, 758, 652, 97],
    ["cosmos", 2588, 752, 835, 147],
    ["hydrangeas", 3010, 764, 597, 136],
    ["verge", 3443, 741, 625, 76, true],
    ["cosmos", 3899, 750, 732, 121, true],
    ["hydrangeas", 4318, 770, 728, 155],
    ["cosmos", 4764, 768, 675, 154],
  ];
  const stepBob = [0, -1, 1, 1],
    runBob = [0, -2, 1, 2];
  const steps = [4, 5, 6, 3, 7, 8, 9, 2],
    sprint = [10, 11, 12, 13, 14, 15, 16, 17];
  const particles = Array.from({ length: 64 }, (_, i) => ({
    x: (i * 331.3) % 1540,
    y: (i * 73.9) % 750,
    r: 1.5 + ((i * 7) % 10) * 0.34,
    p: i * 1.7,
  }));
  const glints = Array.from({ length: 68 }, (_, i) => ({
    x: (i * 267.63) % 1580,
    y: 410 + ((i * 73.9) % 132),
    p: i * 2.8,
  }));
  const W = 1280,
    H = 720;
  let g, art;
  function stamp(name, x, base, w, h, flip = false) {
    const im = art[name];
    if (!im || x + w / 2 < 0 || x - w / 2 > W) return;
    if (flip) {
      g.save();
      g.translate(x, base);
      g.scale(-1, 1);
      g.drawImage(im, -w / 2, -h, w, h);
      g.restore();
    } else g.drawImage(im, x - w / 2, base - h, w, h);
  }
  function shadow(x, y, rx, ry, alpha = 0.35) {
    if (x + rx < 0 || x - rx > W) return;
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, "rgba(42,29,56," + alpha + ")");
    grad.addColorStop(1, "rgba(42,29,56,0)");
    g.fillStyle = grad;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function distant(cam, t, high) {
    // Fixed overscan on both ends prevents the sky and peaks wrapping on a pan.
    stamp("sky", 720 - cam * 0.045, 409, 1450, 410);
    stamp(
      "cloud",
      1349 - cam * 0.079 + Math.sin(t * 0.043) * 70,
      197,
      620,
      164,
    );
    stamp(
      "cloud",
      330 - cam * 0.085 + Math.sin(t * 0.05) * 44,
      183,
      585,
      145,
      true,
    );
    stamp("peaks", 492 - cam * 0.071, 414, 1980, 321, true);
    const hills = -cam * 0.265,
      width = 1590,
      line = 376;
    stamp("lake", 1031 - cam * 0.285, 570, 2070, 196, true);
    g.save();
    g.translate(0, line * 2);
    g.scale(1, -1);
    g.globalAlpha = 0.28;
    stamp("shore", hills + width / 2, line, width, 85);
    stamp("shore", hills + width * 1.5 - 1, line, width, 85, true);
    g.restore();
    stamp("shore", hills + width / 2, line + 2, width, 188);
    stamp("shore", hills + width * 1.5 - 1, line + 2, width, 188, true);
    const haze = g.createLinearGradient(0, 90, 0, 453);
    haze.addColorStop(0, "#d1edff00");
    haze.addColorStop(0.49, "#abdcff47");
    haze.addColorStop(0.8, "#ddefff40");
    haze.addColorStop(1, "#e4ffff00");
    g.fillStyle = haze;
    g.fillRect(0, 90, W, 363);
    stamp(
      "sail",
      554 - cam * 0.32 + 24 * Math.sin(t * 0.046),
      432 + Math.sin(t * 1.3),
      35,
      32,
      true,
    );
    stamp(
      "sail",
      1220 - cam * 0.37 - 41 * Math.sin(t * 0.035),
      477 + Math.sin(t * 1.1),
      88,
      82,
    );
    g.fillStyle = "#fffdeb";
    for (let i = 0; i < (high ? 68 : 36); i++) {
      const f = glints[i],
        a = Math.sin(f.p + t * 1.93);
      if (a < 0.3) continue;
      const x = ((f.x + 1580 - cam * 0.34 + t * 2) % 1580) - 120;
      g.globalAlpha = (a - 0.3) * 0.88;
      g.fillRect(x, f.y, 3 + 8 * a, 1.2);
      if (i % 6 === 0) g.fillRect(x + 4, f.y - 2, 1.4, 5);
    }
    g.globalAlpha = 1;
  }
  // Precompute a softly shaded silhouette from the same cherry canopy, once.
  let cast;
  function dapple(x, y, w, h, opacity, flip = false) {
    if (!art.bough || x + w / 2 + 0.62 * h < 0 || x - w / 2 > W) return;
    if (!cast) {
      cast = document.createElement("canvas");
      cast.width = 560;
      cast.height = 328;
      const ctx = cast.getContext("2d");
      ctx.filter = "blur(2px)";
      ctx.drawImage(art.bough, 0, 0, 560, 328);
      ctx.filter = "none";
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#322854";
      ctx.fillRect(0, 0, 560, 328);
    }
    g.save();
    g.globalAlpha = opacity;
    g.translate(x, y);
    g.transform(flip ? -1 : 1, 0, -0.62, -1, 0, 0);
    g.drawImage(cast, -w / 2, -h, w, h);
    g.restore();
  }
  function grove(cam) {
    stamp("grove", 41 - cam * 0.82, 546, 564, 203);
    stamp("grove", 966 - cam * 0.82, 552, 587, 177, true);
    stamp("grove", 2200 - cam * 0.82, 554, 695, 255, true);
    stamp("grove", 3080 - cam * 0.82, 559, 880, 316);
    stamp("grove", 3513 - cam * 0.82, 548, 834, 347, true);
  }
  function path(cam) {
    // Two ends of the ground tile are blended offline.
    const startY = 540,
      period = 1000;
    g.fillStyle = "#e9c490";
    g.fillRect(0, startY, W, H - startY);
    if (art.lane)
      for (let x = -(cam % period); x < W; x += period) {
        g.drawImage(art.lane, x, startY, period + 0.7, 193);
      }
    dapple(250 - cam, 550, 852, 147, 0.2);
    dapple(1090 - cam, 550, 704, 135, 0.23, true);
    dapple(2495 - cam, 550, 587, 137, 0.18);
    dapple(3286 - cam, 544, 510, 144, 0.16, true);
    dapple(4010 - cam, 554, 720, 158, 0.22, true);
    for (const [name, trunk, h, flip, base, anchor] of trees) {
      const im = art[name];
      if (!im) continue;
      const w = (h * im.naturalWidth) / im.naturalHeight,
        x = trunk - cam;
      shadow(x + 44, base - 8, 166, 19, 0.48);
      stamp(name, x + (flip ? -1 : 1) * w * (0.5 - anchor), base, w, h, flip);
    }
    stamp("verge", 3474 - cam, 555, 522, 82);
    shadow(2760 - cam, 560, 550, 31, 0.64);
    shadow(3590 - cam, 565, 589, 33, 0.7);
    stamp("shops", 2781 - cam, 567, 782, 404);
    stamp("stop", 3576 - cam, 569, 895, 364);
    stamp("rope", 631 - cam, 556, 390, 66, true);
    stamp("rope", 1968 - cam, 554, 395, 60);
    for (const [name, x, base, w, h, flip] of bank) {
      shadow(x - cam, base - 6, w * 0.51, 13, 0.44);
      stamp(name, x - cam, base, w, h, flip);
    }
    for (const x of [265, 1692]) {
      shadow(x + 9 - cam, 570, 103, 13, 0.42);
      shadow(x - 54 - cam, 571, 15, 5, 0.64);
      shadow(x + 55 - cam, 571, 15, 5, 0.64);
      stamp("seat", x - cam, 576, 152, 85);
    }
    for (const x of [844, 2211, 3165]) {
      shadow(x + 12 - cam, 577, 44, 8);
      stamp("lantern", x - 16 - cam, 577, 67, 202);
    }
    for (const x of [2295, 3109, 3935]) {
      shadow(x - cam, 581, 54, 8, 0.55);
      stamp("box", x - cam, 582, 81, 55, x === 2295);
    }
    // Irregular leaves at the base of the trees soften the back edge of the path.
    for (const x of [96, 945, 1221, 1437, 2375, 3165, 4003]) {
      stamp("verge", x - cam, 580, 269, 35, true);
    }
  }
  // Same-depth art is static in world coordinates. Cache only the visible
  // 640-unit strips. Reusing three surfaces bounds memory even on a long walk.
  const strips = [];
  const span = 640;
  function streetscape(cam, scale) {
    const main = g;
    const width = span * scale,
      height = H * scale;
    const offset = Math.round(cam * scale);
    main.save();
    main.resetTransform();
    for (
      let i = Math.floor(offset / width);
      i * width < offset + W * scale;
      i++
    ) {
      const slot = i % 3;
      let page = strips[slot];
      if (!page)
        page = strips[slot] = { canvas: document.createElement("canvas") };
      if (page.index !== i || page.canvas.width !== width) {
        if (page.canvas.width !== width) {
          page.canvas.width = width;
          page.canvas.height = height;
        }
        g = page.canvas.getContext("2d");
        g.setTransform(scale, 0, 0, scale, 0, 0);
        g.clearRect(0, 0, span, H);
        path(i * span);
        page.index = i;
        g = main;
      }
      main.drawImage(page.canvas, i * width - offset, 0);
    }
    main.restore();
  }
  function avatar(x, face, motion, running, t, idleTime) {
    const im = art.traveller;
    if (!im) return;
    const step = Math.floor(motion) % 8;
    const frame = motion
      ? (running ? sprint : steps)[step]
      : idleTime % 15 > 11.6
        ? 1
        : 0;
    const size = 130,
      feet = 616;
    shadow(x + 21, feet, 61, 9, 0.33);
    shadow(x, feet, 29, 5, running && step % 4 === 3 ? 0.2 : 0.58);
    g.save();
    g.translate(x, feet);
    g.scale(face, 1);
    const breath = motion
      ? (running ? runBob : stepBob)[step % 4]
      : Math.sin(t * 2.8) * 0.85;
    g.drawImage(
      im,
      (frame % 6) * 240,
      Math.floor(frame / 6) * 230,
      240,
      230,
      (-size * 120) / 230,
      (-size * 226) / 230 - breath,
      (size * 240) / 230,
      size + breath,
    );
    g.restore();
  }
  function petals(cam, t, high) {
    for (let i = 0; i < (high ? 64 : 34); i++) {
      const p = particles[i],
        x =
          ((((p.x +
            t * 16 +
            Math.sin(t * 0.55 + p.p) * 47 -
            cam * (0.38 + (i % 4) * 0.25)) %
            1540) +
            1540) %
            1540) -
          120,
        y = ((p.y + t * (17 + (i % 8))) % 750) - 15;
      if (x < -10 || x > W + 10) continue;
      g.save();
      g.translate(x, y);
      g.rotate(t * 0.69 + p.p);
      g.scale(p.r, p.r * (0.26 + 0.6 * Math.abs(Math.sin(t * 1.5 + p.p))));
      g.fillStyle =
        i % 3 === 0 ? "#fff7f2e0" : i % 3 === 1 ? "#ff9daecc" : "#ffcbdced";
      g.beginPath();
      g.moveTo(-1.4, 0);
      g.bezierCurveTo(-0.6, -0.85, 0.7, -1.2, 1.21, -0.3);
      g.lineTo(0.84, 0);
      g.lineTo(1.27, 0.28);
      g.bezierCurveTo(0.5, 1.15, -0.7, 0.88, -1.4, 0);
      g.fill();
      g.restore();
    }
  }
  function foreground(cam, t) {
    // The sides of each crop always exit through the top or the viewport edge.
    const sway = Math.sin(t * 0.7) * 2;
    const right = Math.max(0, 1 - Math.abs(cam - 50) / 510);
    const left = Math.max(0, 1 - Math.abs(cam - 1260) / 530);
    const final = Math.max(0, 1 - Math.abs(cam - 2720) / 610);
    if (right > 0)
      stamp(
        "blossoms",
        1130 + 230 * (1 - right),
        238 * right + sway,
        478,
        240,
        true,
      );
    if (left > 0)
      stamp("blossoms", 121 - 280 * (1 - left), 228 * left + sway, 464, 232);
    if (final > 0)
      stamp(
        "blossoms",
        1130 + 214 * (1 - final),
        244 * final + sway,
        498,
        249,
        true,
      );
    const rim = g.createLinearGradient(0, 594, 0, H);
    rim.addColorStop(0, "#10293700");
    rim.addColorStop(1, "#10293757");
    g.fillStyle = rim;
    g.fillRect(0, 594, W, 126);
  }
  function draw(ctx, images, cam, t, s, face, motion, running, idleTime) {
    g = ctx;
    art = images;
    const scale = g.canvas.width / W;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const high = s.quality === "high";
    g.fillStyle = "#bde3f4";
    g.fillRect(0, 0, W, H);
    distant(cam, t, high);
    grove(cam);
    streetscape(cam, scale);
    avatar(s.x - cam, face, motion, running, t, idleTime);
    for (const [name, x, base, w, h, flip] of garden)
      stamp(
        name,
        x - cam * 1.23 + Math.sin(t * 1.31 + x) * 1.6,
        base,
        w,
        h,
        flip,
      );
    foreground(cam, t);
    petals(cam, t, high);
  }
  return { draw, layers };
})();
