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
    "poses",
    "florist",
    "railcar",
    "lantern",
    "box",
    "grove",
    "blossoms",
    "orchard",
    "crew",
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
  const length = 4000,
    W = 1280,
    H = 720;
  let g,
    art,
    rightEdge = W;
  function stamp(name, x, base, w, h, flip = false) {
    const im = art[name];
    if (!im || x + w / 2 < 0 || x - w / 2 > rightEdge) return;
    if (flip) {
      g.save();
      g.translate(x, base);
      g.scale(-1, 1);
      g.drawImage(im, -w / 2, -h, w, h);
      g.restore();
    } else g.drawImage(im, x - w / 2, base - h, w, h);
  }
  function shadow(x, y, rx, ry, alpha = 0.35) {
    if (x + rx < 0 || x - rx > rightEdge) return;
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
  function sky(cam,t) {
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
  }
  function bankLayer(cam) {
    const hills = -cam * 0.265,
      width = 1590,
      line = 376;
    g.save();
    g.translate(0, line * 2);
    g.scale(1, -1);
    g.globalAlpha = 0.28;
    stamp("shore", hills + width / 2, line, width, 85);
    stamp("shore", hills + width * 1.5 - 1, line, width, 85, true);
    g.restore();
    stamp("shore", hills + width / 2, line + 2, width, 188);
    stamp("shore", hills + width * 1.5 - 1, line + 2, width, 188, true);
  }
  function hazeLayer() {
    const haze = g.createLinearGradient(0, 90, 0, 453);
    haze.addColorStop(0, "#d1edff00");
    haze.addColorStop(0.49, "#abdcff47");
    haze.addColorStop(0.8, "#ddefff40");
    haze.addColorStop(1, "#e4ffff00");
    g.fillStyle = haze;
    g.fillRect(0, 90, rightEdge, 363);
  }

  function landscape(cam,t) {
    sky(cam,t);
    stamp("peaks",492-cam*.071,414,1980,321,true);
    stamp("lake",1031-cam*.285,570,2070,196,true);
    bankLayer(cam);
    hazeLayer();
  }

  // When scrolling, the reflected trees and their bank move as one. Keep
  // the lake, clouds and peaks on their own axes. Apply the haze before
  // blending using source-atop to retain transparency around the treeline.
  let scroll;
  function clearScroll() {
    scroll?.bank?.close();
    scroll?.lake?.close();
    scroll?.mountains?.close();
    scroll=null;
  }
  function strip(width,top,height,scale,draw) {
    const main=g;
    try {
      const surface=new OffscreenCanvas(width*scale,height*scale);
      if (!surface.transferToImageBitmap) return;
      g=surface.getContext("2d",{willReadFrequently:true});
      if (!g) return;
      rightEdge=width;
      g.setTransform(scale,0,0,scale,0,-top*scale);
      draw();
      g.globalCompositeOperation="source-atop";
      hazeLayer();
      if (!g.isContextLost?.()) return surface.transferToImageBitmap();
    } finally {
      g=main;
      rightEdge=W;
    }
  }
  function scrolling(cam,t,scale,travel) {
    if (typeof OffscreenCanvas==="undefined" || cam<0 || cam>length-W ||
        (scale!==1 && scale!==1.5)) return false;
    if (scroll?.scale!==scale) {
      clearScroll();
      scroll={scale};
      try {
        scroll.bank=strip(2004,190,272,scale,()=>bankLayer(0));
        scroll.lake=strip(2070,374,196,scale,()=>stamp("lake",1035,570,2070,196,true));
        scroll.mountains=strip(1476,92,282,scale,()=>stamp("peaks",492,414,1980,321,true));
      } catch(error) {
        if (!(error instanceof DOMException)) throw error;
      }
    }
    if (!scroll.bank || !scroll.lake || !scroll.mountains) return false;
    g.save();
    g.beginPath();
    // The lower third of the peak painting is opaque below y=282.
    g.rect(0,0,W,282);
    g.clip();
    sky(cam,t);
    hazeLayer();
    g.restore();
    // Preserve fractional motion when a layer advances by less than a
    // physical pixel. At speed the integer crop avoids a second resample.
    const draw=(image,x,y,h,rate)=>{
      const u=x*scale;
      const source=travel*rate*scale<1 ? u : Math.round(u);
      g.drawImage(image,source,0,W*scale,h*scale,0,y,W,h);
    };
    draw(scroll.mountains,cam*.071,92,282,.071);
    draw(scroll.lake,cam*.285+4,374,196,.285);
    draw(scroll.bank,cam*.265,190,272,.265);
    return true;
  }
  // Only retain a single far plane after the camera comes to rest. Refresh
  // before a cloud drifts half a stage pixel. Keep boats and water moving.
  let horizon, lastCam, steady=0;
  function releaseHorizon() {
    horizon?.image?.close();
    horizon=null;
    steady=0;
  }
  function distant(cam, t, high, scale, reuse) {
    const travel=lastCam==null ? 0 : Math.abs(cam-lastCam);
    if (!reuse || lastCam==null || travel>.002 ||
        (horizon && horizon.scale!==scale)) {
      releaseHorizon();
      lastCam=cam;
    } else steady++;
    if (steady>=3 && typeof OffscreenCanvas!=="undefined" &&
        (!horizon || (horizon.image && Math.abs(t-horizon.time)>=.16))) {
      const main=g;
      const previous=horizon?.layer;
      horizon?.image?.close();
      horizon={scale,time:t};
      try {
        const layer=previous || new OffscreenCanvas(W*scale,570*scale);
        g=layer.getContext("2d",{alpha:false,willReadFrequently:true});
        if (g && layer.transferToImageBitmap) {
          g.setTransform(scale,0,0,scale,0,0);
          g.fillStyle="#bde3f4";
          g.fillRect(0,0,W,570);
          landscape(cam,t);
          if (!g.isContextLost?.()) {
            horizon.image=layer.transferToImageBitmap();
            horizon.layer=layer;
          }
        }
      } catch (error) {
        if (!(error instanceof DOMException)) throw error;
      } finally {
        g=main;
      }
    }
    if (horizon?.image) g.drawImage(horizon.image,0,0,W,570);
    else if (!reuse || !scrolling(cam,t,scale,travel)) landscape(cam,t);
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
    if (!art.bough || x + w / 2 + 0.62 * h < 0 || x - w / 2 > rightEdge) return;
    if (!cast) {
      cast = document.createElement("canvas");
      cast.width = 560;
      cast.height = 328;
      const ctx = cast.getContext("2d", { willReadFrequently: true });
      ctx.filter = "blur(2px)";
      ctx.drawImage(art.bough, 0, 0, 560, 328);
      ctx.filter = "none";
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#322854";
      ctx.fillRect(0, 0, 560, 328);
    }
    g.save();
    g.globalAlpha *= opacity;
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
  function road(cam) {
    // Two ends of the ground tile are blended offline.
    const startY = 540,
      period = 1000;
    g.fillStyle = "#e9c490";
    g.fillRect(0, startY, rightEdge, H - startY);
    if (art.lane)
      for (let x = -(cam % period); x < rightEdge; x += period) {
        g.drawImage(art.lane, x, startY, period + 0.7, 193);
      }
  }
  function path(cam) {
    road(cam);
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
    stamp("rope", 631 - cam, 556, 390, 66, true);
    stamp("rope", 1968 - cam, 554, 395, 60);
    for (const x of [265, 1692]) {
      shadow(x + 9 - cam, 570, 103, 13, 0.42);
      shadow(x - 54 - cam, 571, 15, 5, 0.64);
      shadow(x + 55 - cam, 571, 15, 5, 0.64);
      stamp("seat", x - cam, 576, 152, 85);
    }
    decoration(cam, false);
  }
  function decoration(cam, station) {
    for (const [name, x, base, w, h, flip] of bank) {
      if (x > 3000 !== station) continue;
      shadow(x - cam, base - 6, w * 0.51, 13, 0.44);
      stamp(name, x - cam, base, w, h, flip);
    }
    for (const x of station ? [3165] : [844, 2211]) {
      shadow(x + 12 - cam, 577, 44, 8);
      stamp("lantern", x - 16 - cam, 577, 67, 202);
    }
    for (const x of station ? [3109, 3935] : [2295]) {
      shadow(x - cam, 581, 54, 8, 0.55);
      stamp("box", x - cam, 582, 81, 55, x === 2295);
    }
    for (const x of station ? [3165, 4003] : [96, 945, 1221, 1437, 2375]) {
      stamp("verge", x - cam, 580, 269, 35, true);
    }
  }

  // A canvas can be cleared independently of an old strip's index. Transfer
  // one complete, software-rasterised road to an immutable bitmap instead.
  // Never keep a second resolution alive or rebuild it for a postcard.
  let panorama;
  function compose(scale) {
    if (typeof OffscreenCanvas === "undefined") return null;
    const main = g;
    try {
      const surface = new OffscreenCanvas(length * scale, H * scale);
      if (!surface.transferToImageBitmap) return null;
      g = surface.getContext("2d", { willReadFrequently: true });
      if (!g) return null;
      g.scale(scale, scale);
      rightEdge = length;
      path(0);
      if (g.isContextLost?.()) return null;
      return surface.transferToImageBitmap();
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      // Unsupported or out of canvas memory. Draw the visible road directly.
      return null;
    } finally {
      g = main;
      rightEdge = W;
    }
  }
  function streetscape(cam, scale) {
    if (scale >= 1 && panorama?.scale !== scale) {
      panorama?.image?.close();
      panorama = { scale, image: compose(scale) };
    }
    // The half-resolution prologue camera can sample the existing full road.
    // Source rectangles stay in bitmap pixels, independent of the destination.
    const image = panorama?.image;
    if (image) {
      const k = panorama.scale, x = cam * k;
      if (Number.isInteger(x) || g.getTransform().a !== k) {
        g.drawImage(image, x, 0, W*k, H*k, 0, 0, W, H);
      } else {
        // Below the last verge and bench the path is opaque. Keep boots,
        // footprints and fine gravel on one fractional origin. The static
        // upper layer can still use the cheaper aligned bitmap copy.
        const edge = 584;
        g.drawImage(image, Math.round(x), 0, W*k, edge*k, 0, 0, W, edge);
        g.drawImage(image, x, edge*k, W*k, (H-edge)*k, 0, edge, W, H-edge);
      }
    } else path(cam);
    if (cam + W > 2910) {
      // The platform bench and postbox are painted into the station. Always
      // draw these interactive objects from source, independent of the road.
      stamp("stop", 3576 - cam, 569, 895, 364);
      decoration(cam, true);
    }
  }
  function petals(cam, t, high, reunion, people, view) {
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
      if (x < -10 || x > W + 10 || Weather.outside(view,x,y,10)) continue;
      g.save();
      g.globalAlpha *= Weather.visibility(people,x,y);
      if (reunion) {
        // Defocus the near petals rather than masking a face or the ticket.
        const dx = Math.max(0, Math.abs(x - 778) - 49);
        const dy = Math.max(0, Math.abs(y - 472) - 26);
        g.globalAlpha *= Journey.ease(Math.hypot(dx, dy) / 28);
      }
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
  function tracks() {
    // The ballast takes its texture from the existing pebble path. Recessed
    // sleepers and a thin sunlit bevel keep the wheels on the near rail.
    stamp("lane", 640, 731, 1280, 250);
    stamp("verge", 197, 488, 624, 38, true);
    stamp("verge", 740, 489, 594, 39);
    const bed = g.createLinearGradient(0, 482, 0, 532);
    bed.addColorStop(0, "#47363669");
    bed.addColorStop(0.5, "#302537b3");
    bed.addColorStop(0.83, "#57423d98");
    bed.addColorStop(1, "#b4927400");
    g.fillStyle = bed;
    g.fillRect(0, 482, W, 50);
    for (let i = -1; i < 31; i++) {
      const x = i * 34,
        tilt = (x - 640) * 0.021;
      g.save();
      g.transform(1, 0, tilt / 32, 1, x, 488);
      g.fillStyle = "#37263196";
      g.fillRect(-2, 2, 16, 33);
      g.fillStyle = i % 3 ? "#705042bc" : "#876750b8";
      g.fillRect(0, 0, 14, 32);
      g.fillStyle = "#ffc07f92";
      g.fillRect(12, 0, 1.5, 31);
      g.restore();
    }
    for (const y of [491, 510]) {
      g.fillStyle = "#46343ae0";
      g.fillRect(0, y, W, 6);
      g.fillStyle = "#9c7d6e";
      g.fillRect(0, y + 1, W, 2);
      g.fillStyle = "#ffe1ac";
      g.fillRect(0, y - 1, W, 1.6);
    }
    g.fillStyle = "#69504490";
    g.fillRect(0, 531, W, 3);
    g.fillStyle = "#ffedbdc9";
    g.fillRect(0, 534, W, 2);
  }
  function platform(amount) {
    // Seen from the lake side of the same ticket gate. Clear space between
    // the cherry and ticket window for the entire train, including both ends.
    g.save();
    g.globalAlpha = amount;
    stamp("grove", 1012, 484, 633, 238, true);
    stamp("crown", 1022, 498, 566, 453);
    stamp("bough", 45, 489, 725, 483);
    stamp("hydrangeas", 78, 490, 375, 56);
    tracks();
    const x = Journey.trainPosition(-318, 411, W + 318);
    if (x !== null) {
      shadow(x, 510, 318, 11, 0.84);
      // The bottom 6.5% of railcar.webp is transparent below the wheels.
      stamp("railcar", x, 522, 570, 190);
    }
    shadow(1157, 563, 436, 29, 0.72);
    stamp("stop", 1276, 569, 895, 364);
    stamp("verge", 873, 574, 197, 33);
    stamp("box", 940, 578, 84, 57);
    stamp("lantern", 71, 573, 68, 208);
    dapple(133, 540, 680, 155, 0.18);
    stamp("hydrangeas", 28, 589, 284, 54);
    g.restore();
  }
  function street(cam, scale, t, s, v) {
    const inside =
      v?.spot.kind === "rail" ? Journey.ease((v.progress - 0.3) / 0.44) : 0;
    if (inside > 0) {
      platform(inside);
      if (v.spot.reunion) {
        g.save();
        g.globalAlpha = inside;
        stamp("seat", 853, 577, 140, 79);
        g.restore();
      }
    }
    if (inside === 1) return;
    g.save();
    g.globalAlpha = 1 - inside;
    grove(cam);
    if (cam > 1600) {
      // In the street view the actual station, not a rectangle, occludes it.
      const x = Journey.trainPosition(3050, 3782, 4270);
      if (x !== null) stamp("railcar", x - cam, 555, 476, 163);
    }
    streetscape(cam, scale);
    florist(cam, t, v);
    if (!s.print) Company.master(g, art, 3271 - cam, 590, t, v, s, shadow);
    butterflies(cam, t, s.x);
    g.restore();
  }
  function florist(cam, t, v, home = 2805, y = 585, flip = false, hand = 0) {
    const im = art.florist,
      x = home - cam;
    if (!im || x > W + 70 || x < -70) return;
    const reach = hand || (v?.spot.id === "shop" ? Journey.giftMotion(v) : 0);
    const h = 123 + Math.sin(t * 2.72) * 0.55;
    shadow(x + 4, y - 4, 42, 6, 0.52);
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    g.rotate(-0.012 * Math.sin(t * 1.37) - reach * 0.031);
    const opacity = g.globalAlpha;
    if (reach < 1) {
      g.globalAlpha = opacity * (1 - reach);
      g.drawImage(im, 0, 0, 200, 360, -36, -h, 68.3, h);
    }
    if (reach > 0) {
      g.globalAlpha = opacity * reach;
      g.drawImage(im, 200, 0, 232, 360, -51, -h, 79.3, h);
    }
    g.restore();
  }
  function duck(x,y,heading,t,size) {
    if (x< -24 || x>W+24) return;
    const small=size<1;
    g.save();
    g.translate(x,y);g.scale(size,size);
    // Old ripples stay where the bird was when it kicked. The head
    // moves across the breast at each reversal, without flipping the body.
    for (let i=0;i<3;i++) {
      const wave=(t*.49+i/3+2)%1;
      const previous=160*(Math.sin((t-wave/.49)*.063)-Math.sin(t*.063));
      g.beginPath();
      g.ellipse(previous/size,0,5+17*wave,1+2.7*wave,0,0,Math.PI*2);
      g.strokeStyle="rgba(255,254,228,"+.7*(1-wave)+")";
      g.lineWidth=.94;g.stroke();
    }
    g.fillStyle="#1b647485";g.fillRect(-6,1,12,1.25);
    g.fillStyle=small?"#ffda79":"#fff3da";
    g.beginPath();g.ellipse(0,-1.7,5.6,2.7,.1*heading,0,Math.PI*2);g.fill();
    const head=heading*4, bob=.36*Math.sin(t*3.6);
    g.beginPath();g.arc(head,-5+bob,2.5,0,Math.PI*2);g.fill();
    g.fillStyle=small?"#d88639":"#c5aa90";
    g.beginPath();g.ellipse(-heading,-1.4,3.5,1.45,.19*heading,0,Math.PI*2);g.fill();
    g.fillStyle="#c6652e";g.fillRect(head+1.6*heading,-5.2+bob,2.9*heading,1.15);
    g.fillStyle="#362d36";g.fillRect(head+.6*heading-.42,-6.2+bob,.94,1);
    g.restore();
  }
  function lakeLife(cam, t) {
    if (cam > 2040) return;
    for (let i=2;i>=0;i--) {
      const at=t-1.81*i;
      const x=360-.34*cam+160*Math.sin(at*.063);
      const y=447+i*7+Math.sin(at*1.54);
      duck(x,y,Math.tanh(12*Math.cos(at*.063)),at,i ? .8 : 1.24);
    }
    for (let i = 0; i < 3; i++) {
      const bx = ((t * 28 + 840) % 1850) - cam * 0.19 - i * 23;
      const by = 177 + i * 7 + 13 * Math.sin(0.38 * t + i * 0.42);
      if (bx < -15 || bx > 1295) continue;
      const wing = Math.sin(5 * t - i) * 3.3;
      g.beginPath();
      g.moveTo(bx - 7, by + wing);
      g.quadraticCurveTo(bx - 3, by - 3, bx, by + 1);
      g.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
      g.strokeStyle = "#274654ab";
      g.lineWidth = 1.32;
      g.stroke();
    }
  }
  function butterflies(cam, t, x) {
    for (const home of [630, 1040, 1610, 2240, 3008]) {
      if (home - cam < -70 || home - cam > 1350) continue;
      const u = Journey.ease(1 - Math.abs(home - x) / 180);
      for (let i = 0; i < 2; i++) {
        const a = t * 1.16 + home + i * 2.8;
        const bx = home - cam + 26 * Math.sin(a * 0.72) + u * (i ? 30 : -36);
        const by = 544 + Math.cos(a) * 13 - u * (65 + 16 * Math.sin(a * 1.6));
        g.save();
        g.translate(bx, by);
        g.rotate(Math.sin(a) * 0.6);
        g.scale(0.2 + 0.8 * Math.abs(Math.sin(a * 6.5)), 1);
        for (const dir of [-1, 1]) {
          g.beginPath();
          g.ellipse(dir * 3, -2, 2.8, 4.4, dir * 0.65, 0, Math.PI * 2);
          g.ellipse(dir * 2.4, 1.5, 1.9, 2.8, -dir * 0.5, 0, Math.PI * 2);
          g.fillStyle = i ? "#ffdf85" : "#acefff";
          g.fill();
          g.strokeStyle = i ? "#954a2399" : "#144972cc";
          g.lineWidth = 0.7;
          g.stroke();
        }
        g.restore();
      }
    }
  }
  function draw(ctx, images, cam, t, s, motion, v = null, lens = null, crop = null) {
    g = ctx;
    art = images;
    const scale = g.canvas.width / W;
    const zoom = crop?.zoom ?? 1;
    const raster = scale * zoom;
    g.setTransform(raster, 0, 0, raster, -raster * (crop?.x ?? 0), -raster * (crop?.y ?? 0));
    if (lens) {
      g.translate(640, 360);
      g.scale(lens.zoom, lens.zoom);
      g.translate(-lens.x, -lens.y);
    } else if (v && v.zoom) {
      // Stay in the original wide shot through the railcar pass.
      const close = v.spot.reunion ? Journey.ease(((v.clock || 0) - 12) / 3.5) : 0;
      const k = v.zoom * (v.spot.zoom + 1.24 * close);
      const letter = v.spot.id === "letter";
      const tea = v.spot.id === "tea";
      const focus = tea ? 8 : letter ? 218 : v.spot.focus + close * 244;
      const height = v.spot.person ? (s.area==="creek" ? 598 : 540) :
        tea ? 592 : letter ? 552 : v.spot.kind === "look" ? 383 : 471 + close * 38;
      g.translate(-focus * k, -height * k);
      g.scale(1 + k, 1 + k);
    }
    const high = s.quality === "high";
    g.fillStyle = "#bde3f4";
    g.fillRect(0, 0, W, H);
    const main = s.area === "road";
    if (!main) releaseHorizon();
    if (scroll && (!main || (scale>=1 && scroll.scale!==scale))) clearScroll();
    if (main) {
      distant(cam,s.still ? 0 : t,high,scale,scale>=1 && !v && !lens && !s.print && !s.clean);
      lakeLife(cam, s.still ? 0 : t);
      street(cam, scale, t, s, v);
    } else if (Shores.wide(s.area)) {
      if (s.backdrop) g.drawImage(s.backdrop,-cam,0,Shores.width,720);
      else stamp(s.area, Shores.width / 2 - cam, 720, Shores.width, 720);
      Weather.landmarks(g, s, v, cam, s.still ? 0 : t);
      if(s.area==="fair" && typeof NightMarket!=="undefined")NightMarket.world(g,s,cam,s.still?0:t);
      if(s.area==="winter" && typeof SnowDate!=="undefined")SnowDate.world(g,s,cam,s.still?0:t);
      if(s.area==="fair" && s.thread?.dates?.includes("R7"))
        MoonBridge.passing(g,art,cam,s.still?0:t);
      Moments.paint(g,cam,s,v,false);
      if (s.flying?.length && !s.print) Wind.paint(g,cam,s,t,s.flight);
      Lantern.resident(g, art, cam, s.still ? 0 : t, s, v, shadow);
    } else
      Paths.background(g, art, cam, t, s, v, {
        stamp,
        shadow,
        road,
        dapple,
        florist,
      });
    const matrix = crop || v?.zoom ? g.getTransform() : null;
    const view = matrix && Weather.viewport(matrix,g.canvas.width,g.canvas.height);
    if (!s.print && !lens) Weather.tracks(g,s.area,t,cam,s.still,view);
    if(s.area==="peak"&&s.thread?.finished) {
      g.save();g.fillStyle="#627ba69c";
      for(let i=0;i<37;i++)for(const offset of [0,48]){
        g.beginPath();g.ellipse(1230+offset+i*24-cam,595+(i%2)*15-offset*.26,10,4,.09,0,7);g.fill();
      }
      g.restore();
    }
    Fish.paint(g,s,v,t,cam);
    if(s.thread?.dates?.includes("R1")&&s.area==="glasshouse"){
      const windowX=Chapter.stops.find(p=>p.id==="roseWindow").x;
      g.save();g.translate(windowX-cam,407);g.rotate(-.16);
      g.fillStyle="#20333a";g.beginPath();g.ellipse(0,0,21,15,0,0,7);g.fill();
      g.fillRect(6,-6,27,11);g.fillRect(-16,-29,9,22);g.rotate(-.43);g.fillRect(3,-27,9,24);
      g.fillStyle=s.thread.choices.dog?"#55a7bd":"#ffce66";
      if(s.thread.choices.dog)g.fillRect(-17,-33,37,9);
      else {g.beginPath();g.arc(35,0,9,0,7);g.fill();}
      g.fillStyle="#fff8dd";g.fillRect(8,0,3,3);
      g.fillStyle="#ffafa9";g.beginPath();g.ellipse(8,31,12,6,.8,0,7);g.fill();
      g.restore();
    }
    if((s.area==="grotto" || s.area==="terrace") && !s.print)
      Neighbors.world(g,cam,s,s.still?0:t);
    g.save();
    g.globalAlpha = 1 - (v?.zoom || 0);
    Paths.signs(g, cam, s, v?.spot.kind === "rail");
    g.restore();
    if (v?.lastNight) {
      const night = v.zoom * (1 - Journey.ease((v.clock - 11.9) / 2.1));
      g.save();
      g.setTransform(raster, 0, 0, raster, -raster * (crop?.x ?? 0), -raster * (crop?.y ?? 0));
      g.globalAlpha = night;
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#0a1941df");
      sky.addColorStop(0.62, "#203565be");
      sky.addColorStop(1, "#3a253689");
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      for (let i = 1; i <= 28; i++) {
        g.globalAlpha = night * (0.46 + 0.43 * Math.sin(t + i));
        g.fillStyle = "#ffe79e";
        g.beginPath();
        g.arc((i * 251) % W + Math.sin(t + i) * 18,
          405 + (i * 43) % 218 + Math.cos(t * 1.3 + i) * 12, 1 + i % 2, 0, 7);
        g.fill();
      }
      g.restore();
    }
    const people = Weather.faces(s,motion,cam,v);
    const screen = people && s.skyAmount && v?.zoom
      ? Weather.project(people,matrix,raster,crop) : people;
    if (s.area === "creek") g.translate(0,36);
    if(!v && s.area==="shoal") {
      Sandbar.paint(g,s,cam,s.still?0:t);
      s.barefoot=Sandbar.walking(s);
      s.backwards=Sandbar.leading(s);
    }
    const grip=!v && motion && art.crew && art.poses && Company.grip(s,motion,t);
    if(grip) {
      const {a,b,c,d,e,f}=g.getTransform(), x=grip.x-cam;
      grip.px=a*x+c*grip.y+e;
      grip.py=b*x+d*grip.y+f;
      s={...s,grip};
    }
    if(!v && motion && s.area==="fair" && typeof NightMarket!=="undefined") {
      const parcel=NightMarket.share(g,s,cam,motion);
      if(parcel)s={...s,parcel};
    }
    Company.draw(g, art, cam, t, s, v, shadow);
    if (s.area === "quay") Paths.launch(g, cam, t, v);
    if (motion) Traveller.draw(
      g,
      art.poses,
      s.x - cam,
      motion,
      t,
      shadow,
      v,
      s.moments?.includes("peony"),
      s.clean || s.print,
      s,
    );
    if(s.grip?.reach>.85) {
      // Only the curled fingers cross the two sleeve layers.
      const hand=s.grip;
      g.save();
      g.translate(hand.x-cam,hand.y);
      g.scale(hand.side,1);
      g.globalAlpha=Journey.ease((hand.reach-.85)/.15);
      g.rotate(-.28+.32*hand.lower);
      g.fillStyle="#e7aa7c";
      g.strokeStyle="#814733";
      g.lineWidth=.66;
      g.beginPath();g.ellipse(0,0,4.8,3.1,0,0,Math.PI*2);g.fill();g.stroke();
      g.lineCap="round";
      for(let i=0;i<3;i++){
        g.lineWidth=1.54;g.strokeStyle="#ffce99";
        g.beginPath();g.moveTo(-2+i*1.83,.8);g.lineTo(-1.2+i*1.83,2.48);g.stroke();
      }
      g.lineWidth=1.98;g.strokeStyle="#ffddb6";
      g.beginPath();g.moveTo(2.8,-1.94);g.quadraticCurveTo(.7,-3.12,-1.91,-.67);g.stroke();
      g.restore();
    }
    if (s.area === "creek") g.translate(0,-36);
    if (main)
      for (const [name, x, base, w, h, flip] of garden)
        stamp(
          name,
          x - cam * 1.23 + Math.sin(t * 1.31 + x) * 1.6,
          base,
          w,
          h,
          flip,
        );
    if (Shores.wide(s.area)) {
      Moments.paint(g,cam,s,v,true);
      Wildlife.paint(g,art.wildlife,s,cam,t);
      Weather.rim(g, art.edges, s.area, cam, s.still ? 0 : t);
      Weather.paint(g, s.area, s.still ? 0 : t, cam, high, false, true, people, view);
      return screen;
    }
    if (main) foreground(cam, t);
    else Paths.rim(g, cam, t, s.area, stamp);
    petals(cam, s.still ? 0 : t, high, v?.spot.reunion, people, view);
    return screen;
  }
  return { draw, layers, length };
})();
