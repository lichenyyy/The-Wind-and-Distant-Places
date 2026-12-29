"use strict";
const Paths = (() => {
  const ease = Journey.ease;
  function signs(g, cam, s, inside) {
    if (inside || s.print || s.clean) return;
    for (const gate of Chapter.gates) {
      if (gate.area !== s.area) continue;
      const x = gate.x - cam,
        close = Math.abs(gate.x - s.x) <= Chapter.gateRadius(gate.area);
      if (x < -95 || x > 1375) continue;
      g.save();
      g.translate(x, s.area === "square" ? 595 : s.area === "creek" ? 607 : 570);
      const left = gate.x < 260;
      g.fillStyle = "#543e36";
      g.fillRect(-5, -112, 10, 112);
      g.fillStyle = "#ac7e51";
      g.fillRect(-4, -112, 5, 112);
      g.fillStyle = "#e8bb7c";
      g.fillRect(-3, -112, 1, 112);
      g.rotate(-0.025);
      g.save();
      g.scale(left ? -1 : 1, 1);
      const p = new Path2D("M-48 -104L39 -104L54 -87L39 -72L-48 -72Z");
      g.shadowColor = "#482d26a8";
      g.shadowBlur = 4;
      g.shadowOffsetY = 3;
      g.fillStyle = close ? "#15584e" : "#375651";
      g.fill(p);
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
      g.strokeStyle = "#f7d390";
      g.lineWidth = 1.6;
      g.stroke(p);
      g.restore();
      g.fillStyle = "#fff6db";
      g.font = 'bold 16px "Noto Serif CJK SC", SimSun, serif';
      g.textAlign = "center";
      g.fillText(gate.title, 0, -82);
      g.restore();
    }
  }
  function water(g, t, y, n) {
    for (let i = 0; i < n; i++) {
      const opacity = Math.sin(i * 62 + t * 1.85);
      if (opacity < 0.18) continue;
      const x = (i * 167.85 + t * 2) % 1280;
      g.fillStyle = "rgba(255,255,230," + opacity * 0.76 + ")";
      g.fillRect(x, y + ((i * 89.34) % 111), 4 + 6 * opacity, 1.5);
      if (i % 3 === 0) g.fillRect(x + 4, y + ((i * 89.34) % 111) - 2, 1, 5);
    }
  }
  function boat(g, x, y, t, k, afloat) {
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(t * 3.6) * 0.066);
    g.scale(k, k);
    g.strokeStyle = "#fffde2be";
    g.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      const d = (t * 0.65 + i / 3) % 1;
      g.globalAlpha = (1 - d) * afloat;
      g.beginPath();
      g.ellipse(-d * 11, 2, 19 + d * 26, 2 + d * 4, 0, 0, 7);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (const [shape, c] of [
      ["M-21 -10L-11 1L13 0L21 -12L0 -6Z", "#ffefc5"],
      ["M-10 -5L2 -21L10 -5Z", "#fff9e9"],
      ["M2 -21L10 -5L2 -6Z", "#db9676"],
      ["M-21 -10L12 0L-10 1Z", "#d6ae92"],
    ]) {
      const p = new Path2D(shape);
      g.fillStyle = c;
      g.fill(p);
      g.strokeStyle = "#7a4c3e";
      g.lineWidth = 0.65;
      g.stroke(p);
    }
    g.restore();
  }
  function background(g, art, cam, t, s, v, paint) {
    const { stamp, shadow, road, dapple, florist } = paint;
    switch (s.area) {
      case "ridge":
        stamp("ridge", 720 - cam * 0.59, 561, 1480, 562);
        water(g, t, 329, 32);
        road(cam);
        stamp("verge", 310 - cam, 562, 782, 69);
        stamp("verge", 1056 - cam, 559, 784, 55, true);
        stamp("rope", 726 - cam, 558, 500, 75);
        stamp("hydrangeas", 96 - cam, 566, 362, 68);
        stamp("orchard", 1440 - cam, 564, 530, 364, true);
        dapple(1250 - cam, 550, 750, 176, 0.22, true);
        break;
      case "quay": {
        stamp("quay", 720 - cam * 0.92, 720, 1640, 720);
        water(g, t, 344, 60);
        stamp("blossoms", 58 - cam * 1.38, 171, 438, 215);
        dapple(3 - cam, 570, 473, 139, 0.14);

        Company.child(g, art, 432 - cam, 577, t, v, shadow, s.x);


        break;
      }
      case "pavilion": {
        stamp("pavilion", 720 - cam, 720, 1620, 720);
        Lantern.lamp(g,cam,s.still ? 0 : t,s,v);
        const ring = v?.spot.id === "bell" ? v.pose : 0;
        for (let i = -1; i < 2; i++) {
          const x = 724 - cam + i * 54;
          const pulse = 0.52 + 0.41 * Math.cos(t * 4 + i);
          g.save();
          g.translate(x, 315);
          g.rotate((0.08 + ring * 0.33) * Math.sin(t * 3.7 + i * 0.4));
          g.fillStyle = "#a8582085";
          g.fillRect(-1, 0, 2, 39);
          g.fillStyle = i ? "#fadd8d" : "#f2a674";
          g.fillRect(-4, 37, 8, 28);
          if (ring) {
            g.globalAlpha = ring * pulse;
            g.shadowBlur = 22;
            g.shadowColor = "#fff4b4";
            g.fillStyle = "#fff7b7";
            g.fillRect(-4, 37, 8, 28);
          }
          g.restore();
        }
        break;
      }
      case "square": {
        stamp("square", 720 - cam, 720, 1570, 720);
        for (let i = 0; i < 14; i++) {
          const a = (t * 1.18 + i * 0.26) % 1;
          g.fillStyle = "#f5feffdb";
          g.fillRect(
            704 - cam + (i % 2 ? 1 : -1) * (34 + 13 * a + (i % 3) * 3),
            448 + a * 61,
            1.18,
            3.3,
          );
        }
        if (s.thread?.dates?.includes("R5")) {
          // Their usual table is just beyond the two chairs used by the player.
          Company.master(g,art,550-cam,567,t,null,s,shadow);
          florist(cam,t,null,471,567,true,.2);
          g.save();g.translate(511-cam,523);g.fillStyle="#8e593a";
          g.fillRect(-4,0,8,49);
          g.beginPath();g.ellipse(0,2,33,8,0,0,7);g.fill();
          g.fillStyle="#f7deac";g.beginPath();g.ellipse(0,0,33,7,0,0,7);g.fill();
          for(const x of [-17,17]){
            g.fillStyle="#fcf2df";g.fillRect(x-6,-10,12,10);
            g.fillStyle="#b45c30";g.beginPath();g.ellipse(x,-10,6,2,0,0,7);g.fill();
          }
          g.restore();
        } else if (s.story.includes("deliver")) {
          const u = v?.seq === "neighbors" ? v.clock : s.social || 0;
          const amount = ease((u - 1) / 1.1) * (1 - ease((u - 3) / 1.25));
          Company.master(g, art, 829 - cam, 588, t, null, s, shadow);
          florist(cam, t, null, 762, 588, true, amount);
          if (amount) {
            g.save();
            g.globalAlpha = amount;
            g.translate(796 - cam + 10 * amount, 510 - 6 * amount);
            g.rotate(-0.2);
            g.fillStyle = "#fff5d8";
            g.strokeStyle = "#854734";
            g.fillRect(-9, -5, 18, 11);
            g.strokeRect(-9, -5, 18, 11);
            g.beginPath();
            g.moveTo(-9, -5);
            g.lineTo(0, 1);
            g.lineTo(9, -5);
            g.stroke();
            g.restore();
          }
        }
        break;
      }
    }
  }
  function rim(g, cam, t, area, stamp) {
    if (area === "quay") {
      stamp("hydrangeas", 1499 - cam * 1.49, 760, 468, 109);
      stamp("verge", 99 - cam * 1.49, 750, 521, 71);
    } else {
      stamp("cosmos", 64 - cam * 1.32, 748 + Math.sin(t), 713, 116);
      stamp("hydrangeas", 1283 - cam * 1.32, 760, 624, 117, true);
      if (area === "ridge")
        stamp("cosmos", 634 - cam * 1.32, 762, 860, 105, true);
    }
  }
  function launch(g, cam, t, v) {
    if (!["mend", "boat"].includes(v?.seq)) return;
    const mend = v.seq === "mend",
      f = v.clock - (mend ? 4.1 : 1.15);
    if (!mend && f < 0) return;
    const age = Math.max(0, f),
      start = ease(age / 1.25);
    const x = (mend ? 457 : 442) - cam + start * 18 + age * 19;
    const y = (mend ? 526 : 516) - start * 68 + Math.sin(t * 2) * 1.2;
    boat(g, x, y, t, 0.5 + start * 0.36, start);
  }
  return { signs, background, rim, launch };
})();
