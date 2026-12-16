"use strict";
const Company = (() => {
  const ease = Journey.ease;
  let walker, step;
  function join(s) {
    step = Traveller.create();
    walker = { x: s.wait.x };
    if (
      s.together &&
      (s.area !== s.wait.area || Math.abs(s.wait.x - s.x) > 210)
    ) {
      walker.x = Chapter.clamp(s.area, s.x + (s.x < 260 ? 80 : -80));
      s.wait = { area: s.area, x: walker.x };
    }
    step.face = walker.x > s.x ? -1 : 1;
  }
  function update(s, v, dt) {
    if (!s.together) return;
    const diff = s.x - walker.x;
    // Leave the same person in front on a reversal. When paths cross, use
    // the inner side of the promenade instead of flipping the offset.
    let target = walker.x;
    if (v && v.stage !== "leave") {
      const right = ["seat", "look", "summit", "echo", "rail"].includes(
        v.spot.kind,
      );
      target = v.spot.x + (right ? (v.spot.kind === "seat" ? 59 : 74) : -81);
      if (v.spot.id === "boat") target = 374;
    } else if (Math.abs(diff) > 82) target = s.x - 78 * Math.sign(diff);
    else if (Math.abs(diff) < 57) target = s.x + (diff < 0 ? 65 : -65);
    const [first, last] = Chapter.bounds(s.area);
    if (target < first + 2) target = s.x + 65;
    if (target > last - 2) target = s.x - 65;
    const distance = target - walker.x;
    const stopping = step.speed ** 2 / 4520;
    const dir =
      Math.abs(distance) > stopping + (step.speed ? 1 : 5)
        ? Math.sign(distance)
        : 0;
    Traveller.move(
      step,
      walker,
      dt,
      dir,
      Math.abs(distance) > 95 || (step.speed > 222 && Math.abs(distance) > 47),
      last,
      first,
    );
    walker.x = Math.max(first, walker.x);
    if (step.state === "idle" && step.idle > 0.45 && step.face * diff < -15)
      step.turn = 0.001;
    s.wait = { area: s.area, x: walker.x };
  }
  function sprite(g, img, box, x, y, height, anchor = 0.5, flip = false) {
    const [u, v, w, h] = box;
    g.save();
    g.translate(x, y);
    g.scale(((flip ? -1 : 1) * height) / h, height / h);
    g.drawImage(img, u, v, w, h, -w * anchor, -h, w, h);
    g.restore();
  }
  // Each articulated strip retains the original cloth, shoes and cuff.
  function strip(g, im, box, ax, ay, bx, by, width) {
    const d = Math.hypot(bx - ax, by - ay);
    g.save();
    g.translate(ax, ay);
    g.rotate(Math.atan2(ay - by, ax - bx) + Math.PI / 2);
    g.drawImage(im, ...box, -width / 2, -2, width, d + 4);
    g.restore();
  }
  function walk(g, im, t, m) {
    const { legs, hip, run, weight, phase } = Traveller.pose(m, t);
    const lift = hip + 9,
      angle = Math.sin(phase * 2 * Math.PI) * weight * (0.58 + 0.19 * run);
    function arm(sign) {
      const a = sign * angle + 0.04,
        b = a - weight * (0.38 + run * 0.8);
      const x = Math.sin(-a) * 25,
        y = Math.cos(a) * 25;
      g.save();
      g.translate(sign === 1 ? 4 : -1, -lift - 28);
      strip(g, im, [181, 103, 44, 93], 0, 0, x, y, 13);
      strip(
        g,
        im,
        [194, 190, 34, 98],
        x,
        y,
        x - Math.sin(b) * 24,
        y + Math.cos(b) * 24,
        10,
      );
      g.restore();
    }
    arm(1);
    for (const l of [legs[1], legs[0]]) {
      const near = l === legs[0],
        k = l.ky - 4;
      strip(
        g,
        im,
        [186, 254, 46, 95],
        l.origin,
        -lift,
        l.kx,
        k,
        near ? 15 : 13,
      );
      strip(g, im, [179, 342, 44, 112], l.kx, k, l.x, l.y - 4, near ? 13 : 11);
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.pitch);
      g.drawImage(im, 177, 453, 81, 47, -6, -7, 22, 13);
      g.restore();
    }
    g.save();
    g.translate(0, -lift);
    g.rotate(weight * (0.075 + 0.14 * run));
    g.scale(0.275, 0.275);
    g.translate(-210, -227);
    g.drawImage(im, 171, 7, 86, 211, 171, 7, 86, 211);
    // Cover the original forearm below its moving sleeve.
    g.drawImage(im, 224, 140, 15, 52, 194, 135, 28, 60);
    g.drawImage(im, 224, 193, 20, 57, 186, 193, 54, 57);
    g.restore();
    arm(-1);
    if (m.turn > 0) {
      g.save();
      g.globalAlpha = ease(1 - Math.abs(m.turn * 2 - 1));
      sprite(g, im, [500, 6, 149, 495], 0, 0, 136);
      g.restore();
    }
  }
  function repair(g, im, x, y, t, rise, look) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    if (rise < 1) {
      g.save();
      g.globalAlpha *= 1 - ease(rise);
      g.translate(-3 * rise, -rise * 26);
      g.rotate(0.012 * Math.sin(t * 4) - look * 0.042);
      sprite(g, im, [80, 656, 236, 346], 0, 0, 97, 0.33);
      // Brush pivots about its tip at the model, the wrist follows.
      g.translate(29, -55);
      g.rotate((0.08 + 0.09 * Math.sin(t * 9)) * (1 - look));
      g.drawImage(im, 218, 763, 45, 44, -12, -11, 12.6, 12.3);
      g.restore();
    }
    if (rise > 0) {
      g.save();
      g.globalAlpha *= ease(rise);
      g.translate(0, (1 - rise) * 20);
      g.rotate(0.009 * Math.sin(t * 2));
      sprite(g, im, [495, 518, 226, 496], 0, 0, 137, 0.24);
      g.restore();
    }
    g.strokeStyle = "#1768a5";
    g.lineWidth = 1.8;
    g.beginPath();
    const a = 35 + (34 - 35) * rise,
      b = -52 - 54 * rise;
    g.moveTo(a, b);
    g.quadraticCurveTo(a + 3, b + 3, a + 6, b - 1);
    g.stroke();
    g.restore();
  }
  function draw(g, art, cam, t, s, v, shadow) {
    if (!art.crew || s.print) return;
    const im = art.crew;
    if (v?.spot.reunion) {
      const n = v.clock || 0,
        x = 3537 - cam,
        y = 580;
      g.save();
      g.globalAlpha = Journey.ease((v.progress - 0.32) * 2);
      shadow(x, y, 45, 7);
      repair(g, im, x, y, t, ease((n - 7.4) / 1.55), ease((n - 6.5) / 0.8));
      g.restore();
      return;
    }
    if (!s.story.includes("meet") || (!s.together && s.wait.area !== s.area))
      return;
    const x = s.wait.x - cam,
      delta = s.wait.x - s.x;
    if (x < -110 || x > 1390) return;
    const m = s.together
      ? step
      : { ...Traveller.create(), face: delta > 0 ? -1 : 1 };
    const kind = v?.spot.kind,
      paired = s.together && v;
    const facing = paired && ["look", "summit", "echo", "rail"].includes(kind);
    const sit = paired && kind === "seat";
    const repairBoat = paired && kind === "boat";
    const near = ease((48 - Math.abs(delta)) / 41);
    const p = repairBoat
      ? v.pose * (1 - ease((v.clock - 4.2) / 1.15))
      : sit || facing
        ? v.pose
        : 0;
    const ground = 595 - near * 24 + p * (21 - (v?.spot.depth || 0));
    shadow(x + 7, ground, 40, 6, 0.48);
    g.save();
    g.translate(x, ground);
    if (p < 1) {
      g.save();
      g.globalAlpha = 1 - ease((p - 0.12) / 0.83);
      g.scale(m.face * 0.98, 0.98);
      g.translate(0, sit ? p * 16 : repairBoat ? p * 25 : 0);
      if (m.amount || m.turn) walk(g, im, t, m);
      else {
        g.rotate(0.008 * Math.sin(t * 1.87));
        sprite(
          g,
          im,
          [167, 7, 92, 493],
          0,
          0,
          136 + Math.sin(t * 2.1) * 0.7,
          0.48,
        );
      }
      g.restore();
    }
    if (p > 0) {
      g.globalAlpha = ease((p - 0.11) / 0.8);
      if (sit)
        sprite(
          g,
          im,
          [1230, 76, 231, 422],
          0,
          -5 * (1 - p),
          112 + Math.sin(t * 2) * 0.45,
          0.18,
        );
      if (facing)
        sprite(g, im, [885, 6, 147, 496], 0, 0, 131 + Math.sin(t * 2) * 0.63);
      if (repairBoat) {
        g.rotate(0.028 * Math.sin(t * 3));
        // Use the hands from the repair pose, leaving out the wooden
        // hull. One paper boat moves from this hand into the lake.
        g.beginPath();
        g.rect(-80, -150, 180, 170);
        g.moveTo(24, -50);
        g.lineTo(28, -57);
        g.lineTo(29, -73);
        g.lineTo(57, -73);
        g.lineTo(57, -50);
        g.closePath();
        g.clip("evenodd");
        sprite(g, im, [80, 656, 236, 346], 0, 0, 94, 0.33);
      }
    }
    g.restore();
  }
  function master(g, art, x, y, t, v, s, shadow) {
    if (x < -100 || x > 1380 || !art.crew) return;
    const handing = v?.seq === "deliver";
    const f = handing ? ease(v.clock / 1.5) : 1;
    shadow(x, y, 30, 5, 0.48);
    g.save();
    g.translate(x, y);
    g.rotate(0.015 * Math.sin(t * 1.82) - f * 0.04);
    sprite(
      g,
      art.crew,
      [851, 515, 205, 501],
      0,
      0,
      127 + 0.5 * Math.sin(t * 2),
      0.63,
    );
    // A watch gleam, then a flower travelling from hand to lapel.
    g.fillStyle = "#fff7c7";
    g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
    g.beginPath();
    g.arc(-27, -99, 1.7, 0, 7);
    g.fill();
    g.restore();
    if (handing || s.story.includes("deliver")) {
      const pin = handing ? ease((v.clock - 1.45) / 0.91) : 1;
      Traveller.peony(
        g,
        x - 56 + f * 28 + pin * 18,
        y - 64 - 31 * f + 11 * pin,
        0.96,
      );
    }
  }
  function child(g, art, x, y, t, v, shadow) {
    if (!art.crew) return;
    const fold = v?.spot.id === "boat" ? v.pose : 0;
    const nod = Math.sin(t * 2.4);
    shadow(x, y, 22, 4, 0.54);
    g.save();
    g.translate(x, y);
    g.rotate(0.012 * nod - fold * 0.07);
    const launched =
      v?.spot.id === "boat" && (v.seq === "mend" || v.clock >= 1.15);
    if (launched) {
      // The little paper hull leaves the child's hands, exposing the water.
      g.beginPath();
      g.rect(-25, -98, 50, 100);
      g.rect(-14, -68, 10, 7.5);
      g.clip("evenodd");
    }
    sprite(g, art.crew, [1265, 564, 142, 450], 0, 0, 86 + nod, 0.5, true);
    g.restore();
  }
  return { join, update, draw, master, child };
})();
