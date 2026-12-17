"use strict";
// Side-view rigs for the six-year-old travellers. The pivot is on the ground.
// Input distance and height are world units, not frames or screen pixels.
const Childhood = (() => {
  const tau = 2 * Math.PI;
  const poses = {
    xunzhi: {
      waist: 442, shoulder: [434, 342], elbow: [436, 476], neck: [441, 243],
      head: "M110 0H590V237H480L472 261L406 249L253 265L105 294Z",
      upper: "M246 267L407 259L414 245L482 261L537 289V432L395 434L385 396L250 385Z",
      arm: "M391 343Q407 270 455 295Q493 307 484 390L458 406L455 488L416 490L417 410Q374 401 391 343Z",
      hand: "M418 469L454 469L459 560Q471 587 459 624L448 644L438 640L426 627L422 578Z",
      shoe: "M380 886L426 883L431 914L463 939Q529 959 511 998L370 1005L360 931Z",
      foot: [403, 920], pivot: 557, color: "#e6a575",
    },
    shiyu: {
      waist: 1156, shoulder: [1135, 387], elbow: [1139, 504], neck: [1150, 291],
      head: "M988 40H1293V284L1184 289L1180 308L1130 296L987 285Z",
      upper: "M984 289L1132 289L1183 307L1249 327V494L1100 488L1078 423L990 431Z",
      arm: "M1094 445Q1102 319 1142 350Q1179 355 1176 440L1157 445L1155 517L1117 517L1117 451Z",
      hand: "M1119 496H1153L1162 575Q1176 604 1160 647L1146 658L1130 648L1124 612Z",
      shoe: "M1093 881L1145 883L1147 909L1192 933Q1250 953 1233 1001H1080L1071 946Z",
      foot: [1123, 920], pivot: 565, color: "#e2a678",
    },
  };
  for (const model of Object.values(poses)) {
    for (const key of ["head", "upper", "arm", "hand", "shoe"])
      model[key] = new Path2D(model[key]);
  }
  function part(g, art, outline, x, y, width, height) {
    g.save();
    g.clip(outline);
    g.drawImage(art, x, y, width, height, x, y, width, height);
    g.restore();
  }
  function rotate(g, x, y, angle) {
    g.translate(x, y);
    g.rotate(angle);
    g.translate(-x, -y);
  }
  function arm(g, art, m, swing, bend) {
    const [x, y] = m.shoulder;
    g.save();
    rotate(g, x, y, swing);
    part(g, art, m.arm, x - 65, y - 65, 128, 223);
    rotate(g, ...m.elbow, bend);
    part(g, art, m.hand, x - 40, m.elbow[1] - 12, 90, 195);
    g.restore();
  }
  function leg(g, art, m, phase, walk, run, bounce, far) {
    const side = far ? 1 : -1;
    const stance = 0.54 - run * 0.19;
    const travel = 435 + run * 405;
    const progress = Math.max(0, (phase - stance) / (1 - stance));
    const swing = Math.sin(Math.PI * progress);
    const foot = phase < stance ? stance / 2 - phase :
      -stance / 2 + stance * (1 - Math.cos(Math.PI * progress)) / 2;
    const ax = m.waist + 12 * side - 10 + walk * (travel * foot - 80 * run * swing);
    const ay = 922 - bounce - walk * (64 + 88 * run) * swing * swing;
    const hip = m.waist + 14 * side;
    const dx = ax - hip, dy = ay - m.pivot;
    const d = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, 194 ** 2 - d * d / 4)) * (0.15 + 0.85 * walk);
    const kneeX = hip + dx / 2 + bend * dy / d;
    const kneeY = m.pivot + dy / 2 - bend * dx / d;
    g.save();
    g.lineCap = g.lineJoin = "round";
    const shin = new Path2D();
    shin.moveTo(hip, m.pivot);
    shin.lineTo(kneeX, kneeY);
    shin.lineTo(ax, ay);
    for (const [width, color] of [[57,"#6a422d"],[53,far ? "#cb8d64" : m.color],
      [44, far ? "#dfa475" : "#ffd2a1"]]) {
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke(shin);
    }
    // Taper from the calf to the sock, with the knee held on the bend.
    g.save();
    g.translate(kneeX, kneeY);
    g.rotate(Math.atan2(kneeX - ax, ay - kneeY));
    const calf = Math.hypot(kneeX - ax, kneeY - ay);
    g.scale(1, calf / 180);
    const contour = new Path2D("M-25 -8Q-42 39 -27 94L-23 148H23Q30 75 25 -8Z");
    g.fillStyle = far ? "#ca895e" : "#e7a675";
    g.fill(contour);
    g.clip(contour);
    g.drawImage(art, 389, 759, 38, 120, -36, -6, 67, 163);
    if (far) {
      g.fillStyle = "#84472738";
      g.fillRect(-43, -11, 85, 171);
    }
    g.restore();
    g.save();
    g.translate(ax, ay);
    g.rotate(walk * (0.36 + 0.39 * run) * swing * Math.cos(Math.PI * progress));
    g.translate(-m.foot[0], -m.foot[1]);
    part(g, art, m.shoe, m.foot[0]-65, 870, 190, 150);
    g.restore();
    if (m === poses.shiyu) {
      g.translate(hip, m.pivot);
      g.rotate(Math.atan2(hip - kneeX, kneeY - m.pivot));
      g.beginPath();
      g.roundRect(-50, -50, 98, 205, 15);
      g.clip();
      g.drawImage(art, 1170, 532, 41, 191, -50, -50, 99, 205);
    }
    g.restore();
  }
  function clothes(g, art, m, wave, speed) {
    g.save();
    if (m === poses.xunzhi) {
      rotate(g, 451, 427, 0.017 * wave + speed * 0.082);
      g.clip(new Path2D("M411 401L517 401L610 687L499 754L467 738Q424 750 383 735L276 719L244 640Z"));
      g.drawImage(art, 248, 396, 370, 358, 248, 396, 370, 358);
      // Continue the folds of the pinafore under the moving arm.
      g.drawImage(art, 467, 418, 43, 234, 413, 416, 59, 245);
      g.drawImage(art, 471, 399, 39, 34, 407, 400, 62, 31);
    } else {
      g.beginPath();
      g.roundRect(1104, 459, 120, 117, 21);
      g.clip();
      g.drawImage(art, 1173, 475, 50, 96, 1105, 473, 117, 106);
    }
    g.restore();
  }
  function draw(g, art, name, { x, y, height, face = 1, time, distance = 0, action = "idle" }) {
    const m = poses[name], girl = name === "xunzhi";
    const run = action === "run" ? 1 : 0;
    const walk = action === "walk" || run ? 1 : 0;
    const scale = height / (girl ? 980 : 917);
    const phase = (Math.abs(distance) / scale / (435 + run * 405) + (girl ? 0 : 0.17)) % 1;
    const beat = tau * phase;
    const breathe = Math.sin(time * (girl ? 2.6 : 2.3));
    const wave = Math.sin(time * 3.1 + (girl ? 0 : 1.8));
    const bounce = walk * (10 + 15 * run) * Math.cos(2 * beat - 0.45) - 13 * run;
    const greeting = time % 3.8;
    const lift = action === "wave"
      ? (1 - Math.cos(Math.min(1, greeting * 1.9, (3.8 - greeting) * 1.9) * Math.PI)) / 2
      : 0;
    const nod = action === "nod" ? Math.sin(Math.min(1, time % 2.3) * Math.PI) ** 2 : 0;
    const swing = walk * Math.cos(beat - 0.15) * (0.49 + 0.18 * run) + 0.028 * wave;
    const bend = -0.05 - walk * (0.32 + run * 0.75);
    g.save();
    g.translate(x, y);
    g.scale(scale * face, scale);
    g.translate(-m.waist, -1000 + bounce);
    g.save();
    rotate(g, m.waist, m.pivot, 0.016 * breathe + 0.045 * walk + 0.11 * run);
    arm(g, art, m, -swing, bend);
    g.restore();
    leg(g, art, m, (phase + 0.5) % 1, walk, run, bounce, true);
    leg(g, art, m, phase, walk, run, bounce, false);
    clothes(g, art, m, wave, walk + run);
    rotate(g, m.waist, m.pivot, 0.016 * breathe + 0.045 * walk + 0.11 * run);
    g.translate(0, 3 * breathe);
    g.fillStyle = girl ? "#14434b" : "#293f40";
    g.fillRect(girl ? 421 : 1117, girl ? 408 : 472, girl ? 78 : 79, 40);
    part(g, art, m.upper, girl ? 240 : 980, 235, 315, 268);
    if (girl) {
      g.drawImage(art, 478, 354, 34, 62, 403, 333, 68, 88);
      g.drawImage(art, 468, 409, 40, 17, 405, 406, 65, 30);
    } else {
      g.drawImage(art, 1159, 381, 18, 84, 1101, 376, 65, 100);
      g.drawImage(art, 1165, 474, 29, 26, 1109, 473, 67, 24);
    }
    arm(g, art, m, swing - lift * 0.96, bend - lift * (1.72 + 0.31 * Math.sin(time * 8)));
    rotate(g, ...m.neck, 0.025 * wave + 0.24 * nod - 0.07 * lift - 0.1 * run);
    part(g, art, m.head, girl ? 97 : 980, 0, girl ? 510 : 332, 323);
    g.restore();
  }
  return { draw };
})();
