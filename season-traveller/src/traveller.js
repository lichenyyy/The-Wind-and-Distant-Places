"use strict";
// One set of proportions for all gaits. Time advances weight transfer,
// distance advances the two legs. All coordinates are logical road pixels.
const Traveller = (() => {
  const tau = 2 * Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const stride = (run) => mix(104, 168, run);
  const towards = (a, b, n) =>
    a + Math.sign(b - a) * Math.min(Math.abs(b - a), n);
  function create() {
    return {
      face: 1,
      speed: 0,
      phase: 0,
      amount: 0,
      run: 0,
      turn: 0,
      idle: 0,
      state: "idle",
    };
  }
  // Small substeps keep braking and stride phase consistent at both resolutions.
  function move(m, s, dt, dir, fast, limit, first = 80) {
    while (dt > 1e-8) {
      const h = Math.min(1 / 120, dt);
      dt -= h;
      if (m.turn > 0 || (dir && dir !== m.face && !m.speed)) {
        const before = m.turn;
        m.turn += h / 0.19;
        if (before < 0.5 && m.turn >= 0.5) m.face *= -1;
        if (m.turn >= 1) m.turn = 0;
        m.amount = towards(m.amount, 0, h * 11);
        m.idle = 0;
        m.state = "turn";
        continue;
      }
      const target =
        dir === m.face && (dir === 1 ? s.x < limit : s.x > first)
          ? fast
            ? 330
            : 170
          : 0;
      const prev = m.speed;
      m.speed = towards(prev, target, h * (target ? 1550 : 2260));
      const x0 = s.x;
      s.x = Math.max(
        first,
        Math.min(limit, s.x + (prev + m.speed) * 0.5 * h * m.face),
      );
      const distance = Math.abs(s.x - x0);
      const running = ease((m.speed - 165) / 165);
      m.run = towards(m.run, running, h * 6.5);
      m.phase = (m.phase + distance / stride(m.run)) % 1;
      m.amount = towards(
        m.amount,
        clamp(m.speed / 130),
        h * (target ? 7.5 : 6.25),
      );
      if (!m.speed && !m.amount) {
        m.idle += h;
        m.phase = 0;
        m.state = "idle";
      } else {
        m.idle = 0;
        m.state = !target
          ? "stop"
          : m.amount < 0.99
            ? "start"
            : m.run > 0.5
              ? "run"
              : "walk";
      }
    }
  }
  function leg(phase, side, run, weight, hip) {
    // Strike and push-off are 58 px apart. The planted boot travels
    // backwards exactly as far as the player advances in world space.
    const length = stride(run),
      half = 29 / length;
    const p = (phase + side * 0.5) % 1;
    const planted = p <= half || p >= 1 - half;
    const u = clamp((p - half) / (1 - 2 * half));
    const lift = Math.sin(Math.PI * u) ** 2;
    const offset = planted
      ? -(p > 0.5 ? p - 1 : p) * length
      : mix(-29, 29, ease(u)) - (length - 58) * u * (1 - u) * (1 - 2 * u);
    const roll = mix(0.57, 0.92, run),
      landing = mix(-0.18, -0.09, run);
    const pitch =
      weight *
      (planted
        ? p > 0.5
          ? landing * (1 - ease((p - 1 + half) / 0.087))
          : roll * ease((p / half - 0.42) / 0.58)
        : mix(roll, landing, ease(u)) + 0.33 * lift);
    // Roll around the supporting toe or heel, including the boot thickness.
    const pivot = pitch > 0 ? 11.7 : -4.6;
    const clearance =
      3.6 * run * Math.sin(Math.PI * clamp((u - 0.61) / 0.39)) ** 2;
    const sole =
      weight *
      (lift * mix(6.1, 19.6, run) * (1 + 0.52 * Math.sin(tau * u)) + clearance);
    // The boot rotates about its ankle, behind the centre of the sole.
    // Place the socket at the belt and carry the support farther through
    // toe-off instead of casting the leading foot ahead of the jacket.
    const origin = (side ? 1 : -1) * mix(2.3, 1.55, weight) - 1.5 * weight;
    const setback = mix(4.2, 6.3, run);
    // Fold the trailing shin behind the knee before swinging past the hip.
    const sweep = lift * mix(5, 18.5, run) * (1 + 0.52 * Math.sin(tau * u));
    const anchor = origin + weight * (offset - setback - sweep);
    const x = anchor + pivot * (1 - Math.cos(pitch)) + 6.1 * Math.sin(pitch);
    const y = -sole - 6.1 * Math.cos(pitch) - pivot * Math.sin(pitch);
    const dx = x - origin,
      dy = y + hip;
    const d = Math.hypot(dx, dy);
    // Intersection of two equal 32.05 px segments; knee always bends forward.
    const bend =
      ((0.18 + 0.82 * weight) *
        Math.sqrt(Math.max(0, 32.05 ** 2 - (d * d) / 4))) /
      Math.max(d, 0.01);
    return {
      origin,
      x,
      y,
      kx: origin + 0.5 * dx + dy * bend,
      ky: -hip + 0.5 * dy - dx * bend,
      anchor,
      sole,
      pitch,
      planted,
    };
  }
  function pose(m, t) {
    const { phase, run } = m,
      weight = ease(m.amount);
    const cycle = Math.cos(2 * tau * phase);
    const hip = mix(
      65.5,
      mix(66.2 + 1.25 * cycle, 63.3 - 2.65 * cycle, run),
      weight,
    );
    const legs = [
      leg(phase, 0, run, weight, hip),
      leg(phase, 1, run, weight, hip),
    ];
    return { phase, run, weight, hip, legs, t };
  }
  function line(g, path, colour, width) {
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke(path);
  }
  function boot(g, image, l, hip, near) {
    g.save();
    g.lineJoin = g.lineCap = "round";
    const limb = new Path2D();
    limb.moveTo(l.origin, -hip);
    limb.lineTo(l.kx, l.ky);
    limb.lineTo(l.x, l.y);
    line(g, limb, "#855644", 7.4);
    line(g, limb, near ? "#d79d76" : "#bc8565", 6.4);
    g.translate(1, 0);
    line(g, limb, near ? "#f7c69f" : "#d8a280", 4.25);
    g.translate(l.x - 1, l.y);
    g.rotate(l.pitch);
    g.scale(0.182, 0.182);
    g.translate(-235, -671);
    const shape = new Path2D(
      "M210 632 L247 631 L249 649 Q251 670 283 677 Q305 680 302 704 L205 707 Z",
    );
    g.clip(shape);
    g.drawImage(image, 100, 313, 54, 44, 200, 626, 108, 88);
    if (!near) {
      g.fillStyle = "#3a22274a";
      g.fill(shape);
    }
    g.restore();
  }
  function skirt(g, p) {
    // Continuous folds, with the front supported by the advancing knee.
    const { legs, weight, run, phase, t, hip } = p;
    const [a, b] = legs;
    const lead = ease(0.5 + (a.kx - b.kx) / 11);
    const knee = Math.max(a.kx, b.kx),
      bendY = mix(b.ky, a.ky, lead) + hip;
    const hem = Math.max(...legs.map((l) => l.x));
    const swish = Math.sin(phase * tau * 2 - 1.15) * weight;
    const back =
      -18 - weight * (10 + run * 7 + 2 * swish) - 0.7 * Math.sin(t * 2.7);
    // Let the fabric drape past the knee. The front fold follows the
    // supporting thigh, without tracing each change of the swinging boot.
    const front = 16 + weight * (Math.max(0, hem) * 0.24 + 1.2 * run);
    const bulge = Math.max(knee + 4, front - 1.5);
    const y = 42 - weight * (2 + run * 6 + 1.6 * swish),
      trail = y - weight * (1.5 + 7 * run + 2.2 * swish);
    const lip = y - 3 - run * weight * 2;
    const ridge = Math.min(lip - 4, bendY - 2);
    const edge = Math.max(front, bulge - weight * (1.5 + run));
    g.save();
    g.translate(0, -hip);
    const cloth = new Path2D();
    cloth.moveTo(-8, -13);
    cloth.bezierCurveTo(-12, 7, back + 7, trail - 9, back, trail);
    cloth.bezierCurveTo(back + 6, trail + 6, -14, y - 3, -5, y + 1);
    cloth.bezierCurveTo(4, y + 5, 8, y - 1, edge * 0.56, y + 0.3);
    cloth.quadraticCurveTo(edge * 0.92, y, edge, lip);
    cloth.bezierCurveTo(
      edge + 0.6,
      lip - 2,
      bulge + 1,
      ridge + 5,
      bulge,
      ridge,
    );
    cloth.bezierCurveTo(bulge - 2, ridge - 10, 11, 6, 9, -13);
    cloth.closePath();
    const paint = g.createLinearGradient(back, 0, front, 6);
    for (const [n, c] of [
      [0, "#b59880"],
      [0.35, "#dec5a8"],
      [0.69, "#ffebcb"],
      [1, "#e4c7a2"],
    ])
      paint.addColorStop(n, c);
    g.fillStyle = paint;
    g.fill(cloth);
    line(g, cloth, "#855a47", 0.8);
    g.clip(cloth);
    for (let i = 0; i < 6; i++) {
      const q = i / 5,
        top = -9 + 18 * q;
      const end = mix(back, edge, q) - weight * (1 - q) * 3;
      g.beginPath();
      g.moveTo(top, -11);
      g.quadraticCurveTo(
        end * 0.55 + weight * (2 + 4 * run),
        12,
        end - 1,
        y + 4,
      );
      g.lineTo(end + (i % 2 ? 5 : 2.7), y + 5);
      g.quadraticCurveTo(end * 0.65 + 3 + weight * (1 + 4 * run), 15, top, -11);
      g.fillStyle = i % 2 ? "#89574547" : "#fff5dca6";
      g.fill();
    }
    g.translate(0, -1.5);
    line(g, cloth, "#fff2cc96", 0.85);
    g.restore();
  }
  // Atlas cutouts share the same hat, hair, pack, sleeves and boots even on
  // intermediate poses. Local pivots follow the original 480 x 720 drawing.
  const clips = {
    pack: new Path2D("M151 207L224 182L253 217L227 316L146 316Z"),
    torso: new Path2D(
      "M230 143L333 142L330 284L301 284L294 315L224 312L218 230Z",
    ),
    arm: new Path2D(
      "M231 199Q258 132 289 194L281 274L290 282L286 310L245 312L239 278Z",
    ),
    hand: new Path2D("M254 306L282 305L302 399L293 429L258 419Z"),
    head: new Path2D(
      "M185 10L368 10L368 144L286 139L281 152L215 146L173 139L196 109Z",
    ),
    ribbon: new Path2D("M80 55L206 62L215 97L178 121L83 144Z"),
    scarf: new Path2D("M155 141L250 143L218 184L158 194Z"),
  };
  function cut(g, im, name, x, y, w, h) {
    g.save();
    g.clip(clips[name]);
    g.drawImage(im, x / 2, y / 2, w / 2, h / 2, x, y, w, h);
    g.restore();
  }
  function arm(g, im, near, swing, p, reach) {
    const { weight, run } = p;
    g.save();
    g.translate(near ? 258 : 280, 191);
    const back = weight * (0.13 + run * 0.31);
    g.rotate(mix(back + swing, 0.09 - (near ? 0.51 : 0.64), reach));
    g.translate(-263, -191);
    cut(g, im, "arm", 224, 158, 74, 156);
    g.translate(265, 300);
    g.rotate(mix(-weight * (0.35 + run * 1.05) - 0.08, -1.29, reach));
    g.translate(-265, -300);
    cut(g, im, "hand", 246, 302, 60, 124);
    g.restore();
  }
  function profile(g, im, p, reach = 0, look = 0) {
    const { phase, run, weight, hip, t, legs } = p;
    const sway = weight * Math.sin(phase * tau + 0.18) * (0.57 + 0.24 * run);
    const wave =
      Math.sin(t * 3.8) + weight * 1.25 * Math.sin(2 * phase * tau - 0.45);
    const lean = weight * (0.062 + run * 0.169) + reach * 0.055;
    const body = () => {
      g.translate(weight * 1.4, -hip);
      g.rotate(lean);
      g.scale(0.182, 0.182 + 0.002 * (1 - weight) * Math.sin(t * 2.5));
      g.translate(-260, -339);
    };
    g.save();
    body();
    arm(g, im, false, sway, p, reach);
    g.restore();
    boot(g, im, legs[1], hip, false);
    boot(g, im, legs[0], hip, true);
    skirt(g, p);
    g.save();
    body();
    g.save();
    g.translate(-weight * 7, wave * 3);
    cut(g, im, "pack", 148, 176, 110, 146);
    g.restore();
    cut(g, im, "torso", 213, 139, 124, 182);
    arm(g, im, true, -sway, p, reach);
    g.save();
    g.translate(246, 154);
    g.rotate(0.08 * wave + weight * 0.22);
    g.translate(-246, -154);
    cut(g, im, "scarf", 150, 139, 104, 59);
    g.restore();
    g.translate(267, 139);
    g.rotate(-lean * 0.55 - look * 0.16 + Math.sin(t * 1.82) * 0.016);
    g.translate(-267, -139);
    g.save();
    g.translate(197, 93);
    g.rotate(0.068 * wave + 0.12 * weight);
    g.translate(-197, -93);
    cut(g, im, "ribbon", 80, 51, 140, 95);
    g.restore();
    cut(g, im, "head", 168, 6, 208, 150);
    g.restore();
  }
  function view(g, im, index, t) {
    const anchor = [236, 190, 152][index];
    const scale = 0.181 + 0.001 * Math.sin(t * 2.3);
    g.drawImage(
      im,
      240 + 212 * index,
      0,
      212,
      360,
      -anchor * 0.181,
      -710 * scale,
      424 * 0.181,
      720 * scale,
    );
  }
  function peony(g, x, y, size) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.35);
    g.scale(size, size);
    g.fillStyle = "#376045";
    g.beginPath();
    g.ellipse(-2, 3, 2.2, 5, -0.85, 0, tau);
    g.fill();
    g.beginPath();
    g.ellipse(3, 3, 1.8, 4, 0.65, 0, tau);
    g.fill();
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6);
      g.beginPath();
      g.ellipse(0, -2, 2.85, 3.25, 0, 0, tau);
      g.fillStyle = i % 2 ? "#f89e99" : "#ffd7c6";
      g.fill();
      g.strokeStyle = "#b2494b";
      g.lineWidth = 0.4;
      g.stroke();
    }
    g.fillStyle = "#ffd775";
    g.beginPath();
    g.arc(0, 0, 1.6, 0, tau);
    g.fill();
    g.restore();
  }
  // Composite the articulated profile on a small transparent surface.
  // Blending the finished silhouette keeps underlayers hidden during turns.
  let layer;
  function draw(g, im, x, m, t, shadow, v, keepsake) {
    if (!im) return;
    const depth = v?.depth || 0,
      ground = 616 - depth * (v?.spot.depth || 0);
    const kind = v?.spot.kind,
      settle = v?.pose || 0;
    const sit = kind === "seat" ? settle : 0;
    const look =
      kind === "look" ||
      ["summit", "echo", "bell"].includes(kind) ||
      (kind === "rail" && !v.spot.reunion)
        ? settle
        : 0;
    const stepIn = Math.sin(depth * Math.PI);
    const p = pose(
      stepIn > 0.001 ? { ...m, amount: stepIn * 0.43, phase: depth * 0.88 } : m,
      t,
    );
    const air = Math.min(...p.legs.map((l) => l.sole));
    shadow(x + 21, ground, 61, 9, 0.33);
    shadow(x + 18 * sit, ground, 31, 4, Math.max(0.13, 0.47 - air * 0.033));
    g.save();
    g.translate(x, ground);
    const scale = 1 - 0.042 * depth;
    g.scale(m.face * scale, scale);
    const front = ease(1 - Math.abs(m.turn * 2 - 1) * 1.4);
    const change = Math.max(
      front,
      ease((sit - 0.29) / 0.42),
      ease((look - 0.3) / 0.45),
    );
    if (change < 1) {
      if (!layer) {
        const canvas = document.createElement("canvas");
        canvas.width = 240;
        canvas.height = 304;
        layer = canvas.getContext("2d");
      }
      layer.setTransform(2, 0, 0, 2, 120, 292);
      layer.clearRect(-60, -146, 120, 152);
      g.save();
      g.globalAlpha = 1 - change ** 2;
      if (sit) {
        p.hip -= sit * 19;
        for (const l of p.legs) {
          l.kx += sit * 22;
          l.ky += sit * 9;
        }
        g.translate(-sit * 4, 0);
      }
      profile(layer, im, p, Journey.giftMotion(v), look + 0.22 * settle);
      g.drawImage(layer.canvas, -60, -146, 120, 152);
      if (keepsake)
        peony(g, -12 - 5 * p.weight, -p.hip - 16 + Math.sin(t * 3) * 0.6, 0.81);
      g.restore();
    }
    if (change > 0) {
      g.globalAlpha = 1 - (1 - change) ** 2;
      if (sit) g.translate(0, -(1 - sit) * 8);
      if (front && !sit && !look) g.scale(m.face, 1);
      view(g, im, sit ? 2 : look ? 1 : 0, t);
      if (sit === 1 && v.time > 1) {
        // A single petal settles on the skirt, then catches the wind again.
        const a = (v.time - 1) % 11;
        const rise = ease((a - 5) / 2);
        g.save();
        g.globalAlpha = ease(a * 2) * (1 - rise);
        g.translate(
          18 + Math.sin(a * 4) * 4 * (1 - ease(a / 2.6)) + rise * 45,
          -48 - 48 * (1 - ease(a / 2.6)) - rise * 22,
        );
        g.rotate(0.7 + a * (1 - ease(a / 2.6)) + rise * 4);
        g.fillStyle = "#ec879b";
        g.beginPath();
        g.ellipse(0, 0, 3.2, 1.75, 0, 0, tau);
        g.fill();
        g.restore();
      }
      if (keepsake && (look || sit))
        peony(g, sit ? -10 : -7, sit ? -65 : -84, 0.82);
    }
    if (v?.spot.id === "letter" && settle) {
      g.save();
      g.globalAlpha = settle;
      g.translate(30, -81);
      g.rotate(-0.35 + 0.08 * Math.sin(t * 2));
      g.fillStyle = "#fff5d5";
      g.strokeStyle = "#723924";
      g.lineWidth = 0.9;
      g.fillRect(-8, -10, 17, 12);
      g.strokeRect(-8, -10, 17, 12);
      g.fillStyle = "#b85b47";
      g.fillRect(3, -9, 4, 4);
      g.fillStyle = "#806248";
      g.fillRect(-6, -6, 7, 0.8);
      g.fillRect(-6, -4, 5, 0.8);
      g.restore();
    }
    if (v?.spot.id === "tea" && settle) {
      g.save();
      g.globalAlpha = settle;
      g.fillStyle = "#fff5e3";
      g.strokeStyle = "#7d664b";
      g.beginPath();
      g.roundRect(22, -83, 13, 11, 3);
      g.fill();
      g.stroke();
      g.fillStyle = "#ad5b29";
      g.fillRect(23, -82, 11, 2);
      g.restore();
    }
    if (v?.posting && v.post < 0.77) {
      // Match the slot of the painted red postbox in the station façade.
      const a = ease(v.post / 0.54),
        b = ease((v.post - 0.49) / 0.28);
      g.save();
      g.globalAlpha = settle * ease(v.post * 8);
      g.translate(9 + 26 * a + 3 * b, -60 - 24 * a);
      g.rotate(-0.52 * (1 - a));
      g.scale(1 - b * 0.15, 1 - b * 0.99);
      g.fillStyle = "#fff4ce";
      g.strokeStyle = "#885244";
      g.lineWidth = 0.85;
      g.fillRect(-8, -5, 16, 10);
      g.strokeRect(-8, -5, 16, 10);
      g.fillStyle = "#b75b3c";
      g.fillRect(3, -4, 3, 3);
      g.fillStyle = "#936555";
      g.fillRect(-6, -1, 6, 0.75);
      g.fillRect(-6, 1, 9, 0.75);
      g.restore();
    }
    if (v?.accept && v.gift < 1 && v.gift > 0.19) {
      const hand = ease((v.gift - 0.19) / 0.34),
        pin = ease((v.gift - 0.53) / 0.47);
      peony(
        g,
        35 - hand * 5 - pin * 42,
        -86 + hand * 7 - pin * 2 - Math.sin(Math.PI * pin) * 14,
        0.86 * settle * ease((v.gift - 0.19) / 0.09),
      );
    }
    g.restore();
  }
  return { create, move, pose, draw, peony };
})();
