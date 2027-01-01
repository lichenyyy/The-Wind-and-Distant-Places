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
      feet: null,
      sinceStrike: [1, 1],
      strikeRun: [0, 0],
      settle: null,
      restart: null,
      upper: null,
      turn: 0,
      idle: 0,
      gaze: 0,
      attention: 0,
      state: "idle",
    };
  }
  // Follow the shoulder, elbow and load with distinct response times.
  // Only physics substeps integrate these springs. Photos and extra draws
  // can sample the pose without changing the next frame.
  function follow(spring, goal, hz, damping, h) {
    const w = hz * tau;
    spring.v += h * (w * w * (goal - spring.x) - 2 * damping * w * spring.v);
    spring.x += h * spring.v;
  }
  function balance(m, h, acceleration) {
    if (!m.upper) {
      if (!m.amount) return;
      const joint = () => ({ x: 0, v: 0 });
      m.upper = {
        arm: joint(), elbow: joint(), lean: joint(), load: joint(), cloth: joint(),
      };
    }
    const u = m.upper, a = tau * m.phase;
    const weight = ease(m.amount), pace = weight * (0.5 + 0.5 * m.run);
    const drive = weight * Math.sin(a + 0.28);
    follow(u.arm, drive, 6.6, 0.81, h);
    follow(u.elbow, u.arm.x, 7.8, 0.72, h);
    follow(u.lean, weight * (0.062 + m.run * 0.137) + 0.054 * acceleration, 4.6, 0.8, h);
    follow(u.load, pace * Math.cos(2 * a - 0.26), 5.2, 0.56, h);
    follow(u.cloth, pace + 0.125 * acceleration, 3.2, 0.69, h);
    if (m.idle > 0.65) m.upper = null;
  }
  // Small substeps keep braking and stride phase consistent at both resolutions.
  function move(m, s, dt, dir, fast, limit, first = 80, runSpeed = 330, observing = false) {
    // Finish a turn or a speed change at its exact time and spend the
    // remainder of the same physics tick on the following action.
    let fragment = 0;
    while (dt > 1e-8) {
      const tick = fragment || Math.min(1 / 120, dt);
      let h = tick;
      fragment = 0;
      if (m.turn > 0 || (dir && dir !== m.face && !m.speed)) {
        h = Math.min(tick, (1 - m.turn) * 0.19);
        fragment = tick - h;
        dt -= h;
        if (!observing && m.attention) m.attention = towards(m.attention, 0, h * 6);
        const before = m.turn;
        m.turn += h / 0.19;
        if (before < 0.5 && m.turn >= 0.5) m.face *= -1;
        if (m.turn >= 1 - 1e-9) m.turn = 0;
        m.run = towards(m.run, 0, h * 6);
        m.amount = towards(m.amount, 0, h * 7);
        if (m.settle) {
          // Finish the last step before the front-facing drawing takes over.
          const left = Math.max(0, m.settle.duration - m.settle.time);
          const untilPivot = Math.max(h, (0.49 - before) * 0.19);
          m.settle.time += h * Math.max(1, left / untilPivot);
        }
        if (!m.turn || m.turn >= 0.5) rest(m);
        m.idle = 0;
        m.state = "turn";
        m.gaze = towards(m.gaze, 0, h * 7);
        balance(m, h, 0);
        continue;
      }
      const target =
        dir === m.face && (dir === 1 ? s.x < limit : s.x > first)
          ? fast
            ? runSpeed
            : 170
          : 0;
      // When the rear foot is stretched back, finish the short landing
      // before taking off again. Horizontal acceleration starts immediately.
      if (target && m.settle && !m.settle.recover) {
        const { time, duration, support, legs, travel } = m.settle;
        const left = duration * 0.5 - time;
        const back = travel - legs[support].anchor;
        if (left > 0 && left < 0.06 && back > 22 && back + (m.speed + 775 * left) * left < 44)
          m.settle.recover = true;
      }
      const planted = m.settle && m.settle.time >= m.settle.duration / 2;
      if (m.settle && (m.settle.recover ? planted && (target || m.speed) : target)) {
        const { legs, hip } = pose(m, 0);
        // Rebuild the cycle from the load-bearing boot, not from the phase
        // saved before braking. The free leg blends into the new step.
        const score = l => (l.planted ? 0 : 64) + 5 * l.sole - l.anchor;
        const support = score(legs[0]) <= score(legs[1]) ? 0 : 1;
        const contact = legs[support];
        const age = (support ? 0.05 : -3.05) - mix(4.2, 6.3, m.run) - contact.anchor;
        const phase = (Math.max(-29, Math.min(29, age)) / stride(m.run) + 1) % 1;
        m.phase = (phase + support * 0.5) % 1;
        m.feet = [m.phase, (m.phase + 0.5) % 1];
        // If the trailing toe is already far behind the hip, finish the
        // opposing foot's landing sooner to support the first short step.
        const lead = legs[1 - support];
        const close = ease((lead.anchor + 5) / 20);
        const landing = 0.14 - 0.06 * ease((age - 6) / 22) * close;
        m.restart = { legs, hip, support, landing, time: 0, travel: 0 };
        m.settle = null;
      }
      // At a path end or a fixed waiting mark there is no distance left
      // to advance the swing. Let the boot land while the torso slows.
      const blocked = m.face > 0 ? s.x >= limit : s.x <= first;
      if (!target && m.amount && !m.settle && (blocked || m.speed < 155)) {
        // A moving foot returns first. Hold the loaded boot at its actual
        // ground coordinate until the other foot can take the weight.
        const { legs } = pose(m, 0);
        const coast = blocked ? 0 : m.speed ** 2 / 4520;
        const score = l => (l.planted ? 0 : 64) + l.sole * 6 + Math.abs(l.anchor - coast);
        const support = score(legs[0]) <= score(legs[1]) ? 0 : 1;
        m.settle = { legs, support, time: 0, travel: 0,
          duration: 0.075 + (blocked ? 0.165 : 0.12) * m.amount };
        m.restart = null;
      }
      const prev = m.speed;
      const accel = target ? 1550 : 2260;
      const change = Math.abs(target - prev) / accel;
      if (change > 1e-8 && change < tick - 1e-8) {
        fragment = tick - change;
        h = change;
      }
      dt -= h;
      if (!observing && m.attention) m.attention = towards(m.attention, 0, h * 6);
      m.speed = change <= h + 1e-8 ? target : towards(prev, target, h * accel);
      const x0 = s.x;
      s.x = Math.max(
        first,
        Math.min(limit, s.x + (prev + m.speed) * 0.5 * h * m.face),
      );
      const distance = Math.abs(s.x - x0);
      const transfer = m.settle || m.restart;
      if (transfer) {
        transfer.time += h;
        transfer.travel += distance;
        if (m.restart && transfer.time >= 0.14) m.restart = null;
      }
      const running = ease((m.speed - 165) / 165);
      const oldRun = m.run;
      m.run = towards(m.run, running, h * 5);
      // The first supporting boot starts where it stood at rest.
      if (!m.feet && distance) {
        m.phase = 1 - 4.95 / stride(oldRun);
        m.feet = [m.phase, m.phase - 0.5];
      }
      const length = stride(m.run);
      m.phase = (m.phase + distance / length) % 1;
      if (m.feet) {
        for (let i = 0; i < 2; i++) {
          const phase = m.feet[i], desired = (m.phase + i * 0.5) % 1;
          const age = (phase - Math.round(phase)) * stride(oldRun);
          let next;
          if (Math.abs(age) <= 29) {
            // Keep the support in road coordinates until toe-off. The belt
            // shifts slightly forward when leaning into a longer stride.
            next = (age + distance + 2.1 * (oldRun - m.run)) / length;
          } else {
            // Match the torso clock in flight, away from heel and toe contact.
            const u = (phase * stride(oldRun) - 29) / (stride(oldRun) - 58);
            const free = (29 + (length - 58) * u + distance) / length;
            const error = desired - free - Math.round(desired - free);
            next = free + error * clamp(distance / 9) * Math.sin(u * Math.PI);
          }
          m.feet[i] = (next + 1) % 1;
          // Measure from the physics tick when the heel first lands. An
          // animation frame may contain several ticks at low refresh rates.
          const landed = Math.abs(age) > 29 &&
            Math.abs(next - Math.round(next)) * length <= 29;
          if (landed) m.strikeRun[i] = m.run;
          m.sinceStrike[i] = landed && !transfer ? 0 :
            transfer ? 1 : m.sinceStrike[i] + h;
        }
      }
      m.amount = towards(
        m.amount,
        blocked ? 0 : clamp(m.speed / 130),
        h * (target ? 7.5 : 5.6),
      );
      if (!m.speed && !m.amount && (!m.settle || m.settle.time >= m.settle.duration)) {
        m.idle += h;
        rest(m);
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
      const pause = m.idle % 13.4;
      const glance = ease((pause - 2.3) / 1.16) * (1 - ease((pause - 5.2) / 1.35))
        - 0.46 * ease((pause - 9.2) / 0.94) * (1 - ease((pause - 10.4) / 0.86));
      m.gaze = towards(m.gaze, glance, h * (m.idle ? 2 : 5));
      balance(m, h, (m.speed - prev) / (h * 2260));
    }
  }
  // A whistle is a stop at a fixed lookout. Transfer weight, turn in
  // place if needed, then lean down to meet the animal's eyes.
  function watch(m, s, dt, x) {
    const facing = Math.sign(x-s.x) || m.face;
    while (dt > 1e-8) {
      const h = Math.min(dt, 1/120);
      dt -= h;
      const settled = m.state === "idle" && !m.turn;
      const turn = settled && m.face !== facing;
      move(m,s,h,turn ? facing : 0,false,s.x,s.x,330,true);
      if (settled && !turn) m.attention = towards(m.attention,1,h*2.6);
    }
  }
  function stopAtMark(m, s, dt) {
    move(m, s, dt, 0, false, s.x, s.x);
  }
  function atRest(m, dt) {
    // Keep the visit's gaze independent of the free-roaming idle timer.
    m.gaze = towards(m.gaze, 0, dt * 5);
    m.attention = towards(m.attention, 0, dt * 6);
    while (m.upper && dt > 1e-8) {
      const h = Math.min(dt, 1 / 120);
      dt -= h;
      m.idle += h;
      balance(m, h, 0);
    }
  }
  function rest(m) {
    m.phase = m.run = m.amount = 0;
    m.settle = m.restart = m.feet = null;
    m.sinceStrike[0] = m.sinceStrike[1] = 1;
  }
  function leg(m, side, weight) {
    const { phase, run } = m, contact = m.feet?.[side];
    // Strike and push-off are 58 px apart. The planted boot travels
    // backwards exactly as far as the player advances in world space.
    const length = stride(run),
      half = 29 / length;
    const p = contact ?? (phase + side * 0.5) % 1;
    let planted = !weight || p <= half || p >= 1 - half;
    const u = clamp((p - half) / (1 - 2 * half));
    const lift = Math.sin(Math.PI * u) ** 2;
    const offset = planted
      ? -(p > 0.5 ? p - 1 : p) * length
      : mix(-29, 29, ease(u)) - (length - 58) * u * (1 - u) * (1 - 2 * u);
    const roll = mix(0.57, 0.92, run),
      landing = mix(-0.18, -0.09, run);
    let pitch =
      weight *
      (planted
        ? p > 0.5
          ? landing * (1 - ease((p - 1 + half) / 0.112))
          : roll * ease((p / half - 0.2) / 0.8)
        : mix(roll, landing, ease(u)) + 0.33 * lift);
    // Keep the swinging toe clear a little longer as the shin extends.
    const clearance = (0.85 + 1.75 * run) *
      Math.sin(Math.PI * clamp((u - 0.52) / 0.48)) ** 2;
    let sole =
      weight *
      (lift * mix(6.1, 19.6, run) * (1 + 0.52 * Math.sin(tau * u)) + clearance);
    // The boot rotates about its ankle, behind the centre of the sole.
    // Place the socket at the belt and carry the support farther through
    // toe-off instead of casting the leading foot ahead of the jacket.
    const origin = (side ? 1 : -1) * mix(2.3, 1.55, weight) - 1.5 * weight;
    const setback = mix(4.2, 6.3, run);
    // Fold the trailing shin behind the knee before swinging past the hip.
    const sweep = lift * mix(5, 18.5, run) * (1 + 0.52 * Math.sin(tau * u));
    let anchor = origin + weight * (offset - setback - sweep);
    if (weight && m.feet && planted && !m.settle)
      anchor = (side ? 0.05 : -3.05) + offset - setback;
    const transfer = m.settle || m.restart;
    if (transfer) {
      const start = transfer.legs[side];
      const from = start.anchor - transfer.travel;
      const hold = m.settle && side === transfer.support;
      const u = m.settle
        ? clamp((transfer.time / transfer.duration - (hold ? 0.5 : 0)) * 2)
        : clamp(transfer.time / (side === transfer.support ? 0.14 : transfer.landing));
      const blend = ease(u);
      if (m.settle) {
        anchor = side ? 2.3 : -2.3;
        pitch = sole = 0;
      }
      const stance = m.restart && side === transfer.support;
      const lift = Math.min(4.5, Math.abs(anchor - from) * 0.19);
      const height = hold || stance ? start.sole * (1 - ease(transfer.time / 0.063)) : start.sole;
      sole = mix(height, sole, blend) + 4 * blend * (1 - blend) * lift;
      pitch = mix(start.pitch, pitch, blend);
      anchor = mix(from, anchor, blend);
      planted = sole < 1e-8;
    }
    // Roll around the supporting toe or heel, including the boot thickness.
    const pivot = pitch > 0 ? 11.7 : -4.6;
    const x = anchor + pivot * (1 - Math.cos(pitch)) + 6.1 * Math.sin(pitch);
    const y = -sole - 6.1 * Math.cos(pitch) - pivot * Math.sin(pitch);
    return { origin, x, y, anchor, sole, pitch, planted };
  }
  // Most footsteps need only the support coordinate. Defer the full boot
  // curve to braking and restart, where time also drives the contact.
  function footprint(m, side) {
    if (m.settle || m.restart || !m.feet) {
      const foot = leg(m, side, ease(m.amount));
      return foot.planted ? foot.anchor : null;
    }
    const phase = m.feet[side];
    const age = (phase - Math.round(phase)) * stride(m.run);
    return Math.abs(age) <= 29 ? (side ? 0.05 : -3.05) - age - mix(4.2,6.3,m.run) : null;
  }
  function bendKnee(leg, hip, weight) {
    const { x, y, origin } = leg;
    const dx = x - origin,
      dy = y + hip;
    const d = Math.hypot(dx, dy);
    // Intersection of two equal 32.05 px segments; knee always bends forward.
    const bend =
      ((0.18 + 0.82 * weight) *
        Math.sqrt(Math.max(0, 32.05 ** 2 - (d * d) / 4))) /
      Math.max(d, 0.01);
    leg.kx = origin + 0.5 * dx + dy * bend;
    leg.ky = -hip + 0.5 * dy - dx * bend;
  }
  function pose(m, t) {
    const { phase, run } = m,
      weight = ease(m.amount);
    const cycle = Math.cos(2 * tau * phase);
    const dip = 0.125 + 0.56 * run;
    const middle = mix(65.5, mix(66.2, 63.3, run) - dip, weight);
    // Yield just before the leading heel lands, while the knee still has
    // room to flex. The small phase lead keeps the joint away from lockout.
    let hip = middle + weight * (mix(1.25, -2.65, run) * cycle +
      dip * Math.cos(phase * tau * 2 + 0.6));
    if (m.restart) hip = mix(m.restart.hip, hip, ease(m.restart.time / 0.08));
    const legs = [leg(m, 0, weight), leg(m, 1, weight)];
    // Let the pelvis yield to a wide stance instead of stretching a locked knee.
    if (m.feet) {
      for (const l of legs) {
        const reach = Math.sqrt(Math.max(0, 64 ** 2 - (l.x - l.origin) ** 2)) - l.y;
        hip = Math.min(hip, reach);
      }
    }
    for (const l of legs) bendKnee(l, hip, weight);
    const u = m.upper;
    const arm = u?.arm.x ?? weight * Math.sin(phase * tau - 0.17);
    const elbow = u?.elbow.x ?? weight * Math.sin(phase * tau - 0.51);
    const lean = u?.lean.x ?? weight * (0.062 + run * 0.137);
    const load = u?.load.x ?? weight * Math.cos(2 * phase * tau - 1.3);
    const cloth = u?.cloth.x ?? weight * (0.5 + 0.5 * run);
    // Let the waist yield inside the waistband. Keep the painted head,
    // shoulders and hands rigid relative to the coat as the knees compress.
    const torso = hip + Math.max(-1.25, Math.min(1.25, (middle - hip) * 0.36));
    return { phase, run, weight, hip, torso, legs, t, arm, elbow, lean, load, cloth };
  }
  function line(g, path, colour, width) {
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.stroke(path);
  }
  function boot(g, image, l, hip, near, barefoot) {
    g.save();
    g.lineJoin = g.lineCap = "round";
    const limb = new Path2D();
    limb.moveTo(l.origin, -hip);
    limb.lineTo(l.kx, l.ky);
    limb.lineTo(l.x, l.y);
    line(g, limb, "#855644", 7.4);
    line(g, limb, near ? "#d79d76" : "#bc8565", 6.4);
    // Taper from calf to ankle; a small reflected edge stays in the
    // boot even when the shin trails almost horizontally.
    g.save();
    g.translate(l.x, l.y);
    const length = Math.hypot(l.kx - l.x, l.ky - l.y);
    g.rotate(Math.atan2(l.kx - l.x, l.y - l.ky));
    const skin = g.createLinearGradient(-4.4, 0, 4.25, 0);
    skin.addColorStop(0, near ? "#a4664a" : "#915641");
    skin.addColorStop(0.52, near ? "#efb78b" : "#ce8965");
    skin.addColorStop(0.89, near ? "#ffdaae" : "#f4bc92");
    skin.addColorStop(1, "#c78d69");
    g.fillStyle = skin;
    g.beginPath();
    g.moveTo(-3.1, -2);
    g.bezierCurveTo(-3.1, -12, -6.6, -17, -3.1, -length);
    g.lineTo(3.1, -length);
    g.quadraticCurveTo(4.1, -20, 3.1, -2);
    g.fill();
    g.restore();
    g.translate(l.x, l.y);
    g.rotate(l.pitch);
    if(barefoot){Sandbar.foot(g,near);g.restore();return;}
    g.scale(0.182, 0.182);
    g.translate(-235, -671);
    part(g, image, near ? "boot" : "farBoot");
    g.restore();
  }
  function skirt(g, im, p) {
    // Continuous folds, with the front supported by the advancing knee.
    const { legs, weight, run, phase, t, hip } = p;
    const [a, b] = legs;
    const lead = ease(0.5 + (a.kx - b.kx) / 11);
    const knee = Math.max(a.kx, b.kx),
      bendY = mix(b.ky, a.ky, lead) + hip;
    const hem = Math.max(...legs.map((l) => l.x));
    const swish = Math.sin(phase * tau * 2 - 1.15) * weight;
    const back =
      -18 - weight * (5 + run * 2 + 2 * swish) - 10 * p.cloth - 3.2 * p.wind - 0.7 * Math.sin(t * 2.7);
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
    // The unobstructed back of the painted dress supplies the linen grain
    // and fine pleats. Keep the animated front edge and its own hemline.
    g.save();
    g.globalAlpha *= 0.76;
    drawPose(g, im, 520, 170, 54, 100, back - 1, -12, edge - back + 3, y + 18);
    g.restore();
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
      g.fillStyle = i % 2 ? "#89574532" : "#fff5dc70";
      g.fill();
    }
    const seam = new Path2D();
    seam.moveTo(back, trail - 1.7);
    seam.bezierCurveTo(back + 6, trail + 4.3, -14, y - 4.7, -5, y - 0.7);
    seam.bezierCurveTo(4, y + 3.3, 8, y - 2.7, edge * 0.56, y - 1.4);
    seam.quadraticCurveTo(edge * 0.92, y - 1.7, edge, lip - 1.7);
    line(g, seam, "#fff4d7d0", 0.8);
    g.setLineDash([0.74, 0.6]);
    line(g, seam, "#b27c49ab", 0.26);
    g.restore();
  }
  // Atlas cutouts share the same hat, hair, pack, sleeves and boots even on
  // intermediate poses. Local pivots follow the original 480 x 720 drawing.
  const clips = {
    pack: new Path2D("M151 207L224 182L253 217L227 316L146 316Z"),
    torso: new Path2D(
      "M243 143L327 142L326 270L316 280L302 281L296 316L216 310L219 217Z",
    ),
    arm: new Path2D(
      "M233 201Q238 158 269 174Q294 189 283 230L289 279Q298 308 282 305Q262 305 248 311Q238 301 247 277Z",
    ),
    wrist: new Path2D("M256 305L282 303L289 367L267 375L266 355Z"),
    hand: new Path2D("M266 364L288 360Q306 393 294 412Q284 429 266 409Z"),
    head: new Path2D(
      "M185 10L368 10L368 144L286 139L281 152L215 146L173 139L196 109Z",
    ),
    ribbon: new Path2D("M80 55L206 62L215 97L178 121L83 144Z"),
    scarf: new Path2D("M155 141L250 143L218 184L158 194Z"),
  };
  const sole = new Path2D("M214 631L249 630L252 650Q256 671 287 677Q306 681 302 703L207 705Z");
  clips.boot = clips.farBoot = sole;
  // Source boxes in drawing coordinates. The prepared atlas keeps the original
  // 876 x 360 layout intact and packs the masked pieces below the seated pose.
  const boxes = {
    pack: [148,176,110,146], torso: [213,139,124,182],
    arm: [224,158,74,156], wrist: [250,302,44,77], hand: [262,354,46,72],
    scarf: [150,139,104,59], ribbon: [80,51,140,95],
    head: [168,6,208,150], boot: [200,626,108,88], farBoot: [200,626,108,88],
  };
  for (const name of ["arm", "wrist", "hand"]) {
    boxes["far" + name] = boxes[name];
    clips["far" + name] = clips[name];
  }
  const parts = {};
  let right = 2, top = 362;
  for (const [name, [x,y,w,h]] of Object.entries(boxes)) {
    if (right + w > 874) { right = 2; top += 186; }
    parts[name] = [right, top, w, h, x, y, w, h];
    right += w + 4;
  }
  const density = (image) => (image.naturalWidth || image.width) / 876;
  function drawPose(g, image, x, y, w, h, dx, dy, dw, dh) {
    const k = density(image);
    g.drawImage(image, x * k, y * k, w * k, h * k, dx, dy, dw, dh);
  }
  function mask(ctx, source, name) {
    const [x,y,w,h] = boxes[name];
    ctx.save();
    ctx.clip(clips[name]);
    drawPose(ctx, source, x/2, y/2, w/2, h/2, x, y, w, h);
    if (name === "torso") {
      // Replace the stationary cuff and the strip of bare wrist under it.
      // Draw the side seam and strap once when packing the character sheet.
      ctx.save();
      const jacket = new Path2D("M214 203L267 177Q297 190 288 250L297 317L211 317Z");
      ctx.clip(jacket);
      drawPose(ctx, source, 121, 97, 20, 38, 213, 176, 86, 144);
      const shade = ctx.createLinearGradient(230, 210, 284, 244);
      shade.addColorStop(0, "#191921a0");
      shade.addColorStop(1, "#15252744");
      ctx.fillStyle = shade;
      ctx.fill(jacket);
      line(ctx, new Path2D("M248 207Q266 246 263 312"), "#273338", 2);
      line(ctx, new Path2D("M227 294L290 300"), "#c1aa7666", 1.7);
      line(ctx, new Path2D("M229 259Q260 246 282 180"), "#402d21", 12);
      line(ctx, new Path2D("M229 259Q260 246 282 180"), "#855032", 8);
      line(ctx, new Path2D("M229 257Q260 244 281 178"), "#cb8756", 1.5);
      ctx.restore();
    }
    if (name.startsWith("far")) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = name === "farBoot" ? "#3a22274a" : "#5a252c38";
      ctx.fill(clips[name]);
    }
    ctx.restore();
  }
  function prepare(source) {
    const sheet = document.createElement("canvas");
    const k = density(source);
    sheet.width = 876 * k;
    sheet.height = 736 * k;
    const ctx = sheet.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, 0, 0);
    ctx.scale(k, k);
    for (const [name, [u,v,,,x,y]] of Object.entries(parts)) {
      ctx.save();
      ctx.translate(u-x,v-y);
      mask(ctx, source, name);
      ctx.restore();
    }
    return sheet;
  }
  function part(g, im, name) {
    // The original image remains a working fallback if decoding the sheet fails.
    if (im.naturalHeight === 736 * density(im)) drawPose(g, im, ...parts[name]);
    else mask(g, im, name);
  }
  // Convert the common point from the drawing buffer to the current shoulder.
  // Keep the existing arm and cuff cutouts. The elbow folds down, even when
  // it is the leading traveller reaching back past her bag.
  function reach(g,point,a,b,amount,upper,lower) {
    const {a:i,b:j,c:k,d:l,e,f}=g.getTransform(), det=i*l-j*k;
    const x=((point.px-e)*l-(point.py-f)*k)/det;
    const y=((point.py-f)*i-(point.px-e)*j)/det;
    const r=Math.max(Math.abs(a-b)+.01,Math.min(a+b-.01,Math.hypot(x,y)));
    const sign=x<0?-1:1;
    const fold=Math.acos((r*r-a*a-b*b)/(2*a*b));
    const angle=Math.atan2(-x,y)+sign*Math.atan2(b*Math.sin(fold),a+b*Math.cos(fold));
    return {upper:mix(upper,angle,amount),lower:mix(lower,-sign*fold,amount)};
  }
  function arm(g, im, near, swing, p, pointing) {
    const { weight, run } = p;
    g.save();
    const side = near ? 1 : -1;
    const layer = near ? "" : "far";
    g.translate((near ? 258 : 274) + 8 * p.arm * side, 191 + side * 1.8 * p.load);
    const back = weight * (0.08 + run * 0.15);
    const flex = weight * (0.25 + run * 0.85) - weight * swing * 0.16
      + side * (p.elbow - p.arm) * (0.26 + 0.13 * run);
    const hold=near?null:p.grip||p.parcel?.hers;
    let upper=mix(back+swing,near?-.42:-.55,pointing);
    let lower=mix(-flex-.08,-1.29,pointing);
    if(hold){
      // The painted elbow lies at (3,107) and the palm at (14,85)
      // relative to the previous pivot. Compensate both inclinations.
      const da=Math.atan2(3,107), db=Math.atan2(14,85);
      const angles=reach(g,hold,Math.hypot(3,107),Math.hypot(14,85),
        hold.reach,upper-da,lower+da-db);
      upper=angles.upper+da;
      lower=angles.lower-da+db;
    }
    g.rotate(upper);
    g.translate(-263, -191);
    part(g, im, layer + "arm");
    g.translate(266, 298);
    g.rotate(lower);
    g.translate(-268, -308);
    part(g, im, layer + "wrist");
    g.translate(278, 366);
    g.rotate((1-pointing)*(1-(hold?.reach||0))*(.11*side*p.elbow+.12*run+.055*p.load));
    g.translate(-278, -366);
    part(g, im, layer + "hand");
    g.restore();
  }
  // Eyelids move in the same coordinates as the painted profile. A longer
  // opening than closing and a staggered cycle keep the pair out of sync.
  function blink(t, partner = false) {
    const time = (t + (partner ? 1.83 : 0)) % 17.4;
    for (const onset of [2.12, 6.31, 6.66, 12.58, 15.77]) {
      const u = time - onset;
      if (u >= 0 && u <= 0.185)
        return ease(u / 0.061) * (1 - ease((u - 0.08) / 0.105));
    }
    return 0;
  }
  function eyelid(g, amount, x, y, scale) {
    if (amount <= 0.001) return;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.beginPath();
    g.moveTo(-7, 0.2);
    g.bezierCurveTo(-4, -6, 3, -10, 8.8, -6.9);
    g.quadraticCurveTo(7, -3, 7.2, -5 + 10.8 * amount);
    g.quadraticCurveTo(0.8, -7 + 15 * amount, -7, 0.2);
    const tone = g.createLinearGradient(0, -6, 0, 6);
    tone.addColorStop(0, "#e9ac83");
    tone.addColorStop(0.55, "#ffdab5");
    tone.addColorStop(1, "#efb18a");
    g.fillStyle = tone;
    g.globalAlpha *= ease(amount / 0.4);
    g.fill();
    g.fillStyle = "#55301f";
    g.beginPath();
    const corner = -4.2 + 7.6 * amount;
    g.moveTo(-6.7, 0.4);
    g.quadraticCurveTo(0.8, -8.6 + 14.6 * amount, 6.6, corner);
    g.lineTo(8.2, corner - 0.8);
    g.quadraticCurveTo(2.3, -4.8 + 14.6 * amount, -6.7, 0.4);
    g.fill();
    g.restore();
  }
  // Coordinates belong to view-shiyu.webp. The original outline stays in
  // place while the iris moves under the lids, including during a blink.
  function profileExpression(g, gaze, smile, blinkAmount) {
    if(gaze>0) {
      g.save();
      g.beginPath();
      g.moveTo(115,156);
      g.quadraticCurveTo(124,154,135,161);
      g.quadraticCurveTo(126,168,116,171);
      g.closePath();
      g.clip();
      g.globalAlpha*=ease(gaze/.25);
      const white=g.createLinearGradient(0,156,0,170);
      white.addColorStop(0,"#d5946d");
      white.addColorStop(.4,"#fff1db");
      white.addColorStop(1,"#ffe2c0");
      g.fillStyle=white;
      g.fillRect(114,154,23,18);
      const x=118+6.5*gaze;
      for(const [dx,cy,w,h,color] of [
        [0,162,4+1.2*gaze,8,"#532416"], [0,165,3.7,4.3,"#ad5b27"],
        [-.3,161,2.8,5.7,"#241415"], [-1.5,159,1.4,1.6,"#fff9dc"]
      ]) {
        g.fillStyle=color;
        g.beginPath();g.ellipse(x+dx,cy,w,h,0,0,tau);g.fill();
      }
      g.restore();
    }
    if(smile>0) {
      g.save();
      g.globalAlpha*=smile;
      g.strokeStyle="#7e3923";g.lineWidth=2.3;g.lineCap="round";
      g.beginPath();g.moveTo(96,229);g.quadraticCurveTo(111,228,118,220);g.stroke();
      const flush=g.createRadialGradient(145,191,0,145,191,29);
      flush.addColorStop(0,"#e75c4669");flush.addColorStop(1,"#e75c4600");
      g.fillStyle=flush;g.fillRect(115,161,60,60);
      g.restore();
    }
    if(blinkAmount>0) {
      g.save();
      g.translate(124,163);g.scale(-1,1);
      eyelid(g,blinkAmount,0,0,1.85);
      g.restore();
    }
  }
  // Use the shoreline wind direction in world space. Sheltered interiors
  // and reduced-motion views don't add secondary wind or breath motion.
  function climate(s, t, face) {
    if (!s?.area || s.still || s.print || s.area === "glasshouse" || s.area === "grotto")
      return { wind: 0, cold: false };
    const shore = Shores.port(s.area).area;
    const weather = clamp(s.skyAmount ?? Number(!!s.skies));
    const cold = shore === "winter";
    const coast = shore === "summer";
    const strength = coast ? 0.47 : cold ? 0.35 : shore === "autumn" ? 0.51 : 0.26;
    const gust = 0.5 + 0.25 * Math.sin(t * 1.6) + 0.25 * Math.sin(t * 2.77 + 1.3);
    const direction = coast ? 1 : shore === "road" ? 2 * weather - 1 : -1;
    return { wind: direction * face * (strength + 0.37 * weather) * gust, cold };
  }
  // Draw in the local head frame so an exhale stays at the lips when the
  // traveler looks up. The two breaths follow different resting rhythms.
  function exhale(g, t, weight, partner = false) {
    const u = ((t + (partner ? 1.32 : 0)) % (partner ? 2.99 : 3.29)) / 1.35;
    if (u <= 0 || u >= 1 || weight >= 0.68) return;
    const visibility = (1 - ease(weight / 0.68)) * ease(u / 0.13)
      * (1 - ease((u - 0.48) / 0.52));
    g.save();
    g.translate(partner ? 240 : 314, partner ? 66 : 118);
    const scale = partner ? 1 / 0.276 : 1 / 0.182;
    g.scale(scale, scale);
    g.globalAlpha *= visibility;
    for (let i = 0; i < 5; i++) {
      const v = u - i * 0.067;
      if (v <= 0) continue;
      const r = 1.75 + v * 9.6;
      const x = 3 + 21 * v + Math.sin(i + 6 * v) * v * 3;
      const y = -v * (5 + v * 13) + Math.cos(8 * v + i) * 2 * v;
      const plume = g.createRadialGradient(x, y, 0, x, y, r);
      plume.addColorStop(0, "#f3fcff58");
      plume.addColorStop(1, "#e6faff00");
      g.fillStyle = plume;
      g.fillRect(x-r, y-r, r*2, r*2);
    }
    g.restore();
  }
  function profile(g, im, p, reach = 0, look = 0) {
    const { phase, run, weight, hip, t, legs } = p;
    const sway = p.arm * (0.43 + 0.32 * run)
      + (1 - weight) * 0.022 * Math.sin(1.9 * t);
    const landing = weight * Math.cos(2 * phase * tau - 0.14);
    const wave =
      Math.sin(t * 3.8) + weight * 1.25 * Math.sin(2 * phase * tau - 0.45);
    const breath = (1 - weight) * Math.sin(t * 1.91 + 0.13 * Math.sin(t * 0.51));
    const lean = p.lean + reach * 0.055 + 0.015 * p.load + 0.008 * breath + 0.064 * p.watch;
    const body = () => {
      g.translate(weight * 1.1 + landing * 0.38, -p.torso + landing * 0.3);
      g.rotate(lean);
      g.scale(0.182, 0.182 + 0.0026 * breath);
      g.translate(-260, -339);
    };
    g.save();
    body();
    arm(g, im, false, sway, p, reach);
    g.restore();
    boot(g, im, legs[1], hip, false,p.barefoot);
    boot(g, im, legs[0], hip, true,p.barefoot);
    skirt(g, im, p);
    g.save();
    body();
    g.save();
    g.translate(3 - p.cloth * 3, 0.95 * wave + 5.6 * p.load);
    g.translate(236, 196);
    g.rotate(0.011 * wave + 0.035 * p.elbow + 0.025 * p.load);
    g.translate(-236, -196);
    part(g, im, "pack");
    g.restore();
    part(g, im, "torso");
    arm(g, im, true, -sway, p, reach);
    g.save();
    g.translate(246, 154);
    g.rotate(0.065 * wave + p.cloth * 0.31 + 0.086 * p.load + 0.34 * p.gust + 0.21 * p.wind);
    g.translate(-246, -154);
    part(g, im, "scarf");
    g.restore();
    g.translate(267, 139);
    g.rotate(-lean * 0.65 - look * 0.16 + 0.021 * p.load + Math.sin(t * 1.82) * 0.016);
    g.translate(-267, -139);
    g.save();
    g.translate(197, 93);
    g.rotate(0.068 * wave + 0.21 * p.cloth + 0.105 * p.load + 0.31 * p.gust + 0.27 * p.wind);
    g.translate(-197, -93);
    part(g, im, "ribbon");
    g.restore();
    part(g, im, "head");
    eyelid(g, p.blink, 297.2, 94.1, 1);
    if (p.cold) exhale(g, t, weight);
    g.restore();
  }
  // Use the angled face of the seated painting between profile and front.
  // Its neck meets the collar on the standing drawing. No translucent heads.
  function pivot(g, im, m, front, keepsake) {
    const angle = 1 - ease((front - 0.31) / 0.63);
    const signed = m.face * angle;
    const tuck = Math.sin(Math.PI * m.turn);
    g.save();
    g.scale(m.face, 1);
    g.translate(0, 0.4);
    // Two boots pivot about the inner heel, then the pelvis changes sides.
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * (4.1 - angle * 0.65), 0);
      g.rotate(0.043 * signed);
      const x = side < 0 ? 181 : 230;
      drawPose(g, im, 240 + x / 2, 271, 24.5, 85, -4.47, -30.94, 8.94, 30.94);
      g.restore();
    }
    g.translate(1.1 * signed, 1.25 * tuck);
    g.rotate(0.009 * signed);
    g.save();
    g.scale(1 - 0.2 * angle, 1);
    drawPose(g, im, 281, 68, 145, 213, -27.8, -104.46, 52.78, 77.53);
    g.restore();
    if (angle > 0.44) {
      g.scale(m.face, 1);
      g.translate(0.35 + 0.72 * angle, -102.8);
      g.rotate(0.19 - 0.08 * angle);
      const face = new Path2D("M-29 -26H19V-5L9 -3L6 0L2 1L-4 1L-10 -1L-22 -1L-29 5Z");
      g.clip(face);
      drawPose(g, im, 670, 52, 127, 69, -28, -24, 46.23, 25.12);
    } else {
      g.translate(1.4 * signed, -102.9);
      g.rotate(-0.041 * signed);
      drawPose(g, im, 278, 5, 126, 64, -29.1, -23.3, 45.86, 23.3);
    }
    g.restore();
    if (keepsake && angle > 0.5)
      peony(g, -11, -78, 0.81 * angle);
  }
  function view(g, im, index, t) {
    const anchor = [236, 190, 152][index];
    const scale = 0.181 + 0.001 * Math.sin(t * 2.3);
    drawPose(
      g, im,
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
  // Seated artwork uses coordinates in the original 424 × 720 pose.
  // The rim travels between a fixed saucer and the mouth. Solve the elbow
  // on the lower arc so the cuff follows the handle through the whole sip.
  function teaBreak(g, im, v, t) {
    const phase = v.time % 9.6;
    const reach = ease((phase - 0.45) / 1.1) * (1 - ease((phase - 6.1) / 1.1));
    const sip = ease((phase - 1.8) / 1.48) * (1 - ease((phase - 4.4) / 1.42));
    const tilt = ease((phase - 3.1) / 0.6) * (1 - ease((phase - 4.1) / 0.8));
    const settle = ease((v.pose - 0.66) / 0.34);
    const hold = reach * settle;
    const drink = sip * settle;
    g.save();
    g.scale(0.181, 0.181);
    g.translate(-152, -710);
    const sprite = () => drawPose(g, im, 664, 0, 212, 360, 0, 0, 424, 720);
    g.save();
    g.beginPath();
    g.rect(0, 235, 424, 485);
    g.clip();
    sprite();
    // Cloth in the lap behind the moving forearm.
    g.save();
    g.clip(new Path2D("M124 365L182 359L209 398L253 413L254 428L157 429L120 401Z"));
    drawPose(g, im, 740, 220, 44, 26, 119, 386, 138, 46);
    drawPose(g, im, 749, 164, 9, 25, 119, 352, 69, 44);
    g.restore();
    g.restore();
    g.save();
    g.translate(174, 247);
    g.rotate(0.114 * drink + 0.012 * Math.sin(t * 1.6));
    g.translate(-174, -247);
    g.clip(new Path2D("M0 0H424V234L216 249L169 241L100 274H0Z"));
    sprite();
    g.restore();
    const cupX = 267 - 32 * drink;
    const cupY = 313 - 88 * drink - 14 * Math.sin(Math.PI * drink);
    const wristX = mix(224, cupX - 39, hold);
    const wristY = mix(417, cupY + 3, hold);
    const dx = wristX - 139, dy = wristY - 295;
    const distance = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, 89 ** 2 - distance ** 2 / 4)) / distance;
    const elbowX = 139 + dx / 2 - dy * bend;
    const elbowY = 295 + dy / 2 + dx * bend;
    g.lineCap = "round";
    g.save();
    g.translate(139, 295);
    g.rotate(Math.atan2(139 - elbowX, elbowY - 295));
    g.scale(1, Math.hypot(elbowX - 139, elbowY - 295) / 91);
    g.clip(new Path2D("M-21 -5Q-11 -38 11 -17Q24 -5 23 33L24 76L21 93L-18 96Q-27 52 -21 -5Z"));
    drawPose(g, im, 720, 132, 32, 67, -27, -31, 64, 134);
    g.restore();
    g.save();
    g.translate(elbowX, elbowY);
    g.rotate(Math.atan2(wristY - elbowY, wristX - elbowX));
    g.save();
    g.clip(new Path2D("M-13 -18Q-12 -24 4 -21L9 -16V16L-6 21Q-20 18 -13 -18Z"));
    drawPose(g, im, 739, 182, 19, 20, -17, -21, 32, 42);
    g.restore();
    const length = Math.hypot(wristX - elbowX, wristY - elbowY);
    g.scale(length / 89, 1);
    const skin = g.createLinearGradient(0, -12, 0, 12);
    skin.addColorStop(0, "#ffdbac");
    skin.addColorStop(0.72, "#f7b881");
    skin.addColorStop(1, "#cf8150");
    const forearm = new Path2D("M0 -12Q9 -17 38 -11L90 -7V8L38 12Q-4 20 0 -12Z");
    g.fillStyle = skin;
    g.fill(forearm);
    line(g, forearm, "#a66040", 1.8);
    g.restore();
    const oval = (x, y, w, h, fill) => {
      g.beginPath();
      g.ellipse(x, y, w, h, 0, 0, tau);
      g.fillStyle = fill;
      g.fill();
    };
    oval(267, 332, 37, 6.5, "#826043");
    oval(267, 330, 37, 6, "#fffae9");
    oval(267, 330, 26, 3.4, "#c2a47c");
    g.save();
    g.translate(cupX, cupY);
    g.rotate(-0.31 * tilt * settle);
    const handle = new Path2D("M-14 -9C-44 -17 -42 15 -12 10");
    line(g, handle, "#76533d", 9);
    line(g, handle, "#fff7dc", 5);
    const cup = new Path2D("M-24 -14Q-23 19 -9 19H9Q23 19 24 -14Z");
    g.fillStyle = "#fff6db";
    g.fill(cup);
    line(g, cup, "#856343", 2);
    line(g, new Path2D("M-21 -3Q0 3 21 -3"), "#29766e", 4);
    oval(0, -14, 24, 5, "#b6864d");
    oval(0, -14, 21, 3.5, "#9e5125");
    g.restore();
    g.save();
    g.translate(wristX, wristY);
    g.rotate(-0.43 * drink);
    const hand = new Path2D("M-4 -7Q4 -13 14 -12L22 -8Q25 -4 18 -4L20 5Q18 12 9 10L-4 7Z");
    g.fillStyle = "#ffcca1";
    g.fill(hand);
    line(g, hand, "#995537", 1.7);
    line(g, new Path2D("M11 -4L19 -4M13 0L19 0M13 4L19 4"), "#ce8a60", 1.5);
    g.restore();
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.52 + i * 0.5) % 1;
      g.globalAlpha = (1 - drink) * Math.sin(Math.PI * u) * settle * 0.7;
      const x = cupX + i * 13 - 6, y = cupY - 25 - u * 42;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x - 9, y - 9, x + 9, y - 18, x, y - 26);
      g.strokeStyle = "#fff8e5";
      g.lineWidth = 3;
      g.stroke();
    }
    g.restore();
  }
  // A compact, dark contact shadow follows each sole independently of
  // the broad body shadow. Transfer the pressure from heel to toe, letting
  // the shadow diffuse and fade while the boot is in the air.
  // Enter and leave in opposite directions along the same short step.
  // Residual movement from the approach decays independently of that step.
  function visitPose(m, t, depth) {
    if (depth <= 0 || depth >= 1) return pose(m, t);
    const step = { ...m, amount: Math.sin(depth * Math.PI) * 0.43,
      phase: depth * 0.88, upper: null };
    const p = pose(step, t);
    if (m.upper) {
      p.arm += m.upper.arm.x;
      p.elbow += m.upper.elbow.x;
      p.lean += m.upper.lean.x;
      p.load += m.upper.load.x;
      p.cloth += m.upper.cloth.x;
    }
    return p;
  }
  // Photo bounds in logical pixels relative to the ground. Keep room for
  // the hat ribbon, hands and pack, then include both rotated boot sprites.
  function silhouette(m, partner = false) {
    const { legs, weight, run } = pose(m, 0);
    const upper = partner ? 25 + weight * (13 + 10 * run) :
      37 + weight * (2 + 4 * run);
    let left = -upper, right = upper;
    for (const leg of legs) {
      const c = Math.cos(leg.pitch), s = Math.sin(leg.pitch);
      const x = leg.x;
      const heel = partner ? -6 : -6.37, toe = partner ? 16 : 13.29;
      const top = partner ? -7 : -8.19, base = partner ? 6 : 7.83;
      const min = x + heel * c - Math.max(top * s, base * s);
      const max = x + toe * c - Math.min(top * s, base * s);
      left = Math.min(left, min * m.face, max * m.face);
      right = Math.max(right, min * m.face, max * m.face);
    }
    return { left, right, top: partner ? -138 : -133, bottom: 4 };
  }
  function contacts(shadow, p, x, ground, face, scale, visibility) {
    if (visibility <= 0.01) return;
    for (const foot of p.legs) {
      const height = clamp(foot.sole / 10);
      const roll = ease(foot.pitch / 0.6);
      const heel = ease(-foot.pitch / 0.16);
      const center = foot.anchor + 3.5 + 7.5 * roll - 7 * heel;
      const radius = 12.5 - 5.5 * roll - 5 * heel + height * 2.5;
      const opacity = (0.43 + 0.06 * (heel + roll)) * visibility * (1 - ease(height));
      if (opacity > 0.01)
        shadow(x + center * face * scale, ground, radius * scale, (2.1 + height * 1.7) * scale, opacity);
    }
  }
  function draw(g, im, x, m, t, shadow, v, keepsake, portrait = false, scene) {
    if (!im) return;
    const depth = v?.depth || 0,
      ground = 616 - depth * (v?.spot.depth || 0);
    const kind = v?.spot.kind,
      settle = v?.pose || 0;
    const tea = kind === "tea";
    const sit = kind === "seat" || tea ? settle : 0;
    const look =
      kind === "look" ||
      ["summit", "pier", "bell", "vista"].includes(kind) ||
      (kind === "rail" && !v.spot.reunion)
        ? settle
        : 0;
    const p = visitPose(m, t, depth);
    p.barefoot=scene?.barefoot;
    p.parcel=scene?.parcel;
    p.grip=scene?.grip;
    p.blink = portrait ? 0 : blink(t);
    p.watch = ease(m.attention ?? 0) * (1 - depth);
    if(p.parcel)p.watch=Math.max(p.watch,.68*p.parcel.offer);
    if(!v && !m.turn && scene?.area==="fair" && scene.together && !scene.grip &&
       Math.abs(scene.x-1220)<127 && scene.thread?.dates?.includes("R7"))
      p.watch=Math.max(p.watch,.82*ease((m.idle-.18)/.52));
    const airFlow = climate(scene, t, m.face);
    const facing = turnFront(m.turn, m.settle);
    p.wind = airFlow.wind * (1 - 0.52 * p.weight) * (1 - facing);
    p.cold = airFlow.cold && !m.turn && !v && !portrait;
    const air = Math.min(...p.legs.map((l) => l.sole));
    shadow(x + 21, ground, 61, 9, 0.33);
    const scale = 1 - 0.042 * depth;
    const pressure = p.weight * (1 - Math.max(sit, look, facing));
    shadow(x + 18 * sit, ground, 31, 4, Math.max(0.13, 0.47 - air * 0.033 - pressure * 0.22));
    contacts(shadow, p, x, ground, m.face, scale, pressure);
    g.save();
    g.translate(x, ground);
    g.scale(m.face * scale, scale);
    if (v?.spot.reunion) {
      // Rock on the heels a fraction after each stroke, then lean in laughing.
      const breeze = Tale.wave(v.clock, 0.14);
      const smile = ease((v.clock - 20.1) / 0.58) * (1 - ease((v.clock - 23) / 0.7));
      g.rotate(-0.054 * breeze + 0.047 * smile);
      g.translate(0, smile * (1.7 + 1.6 * Math.sin(v.clock * 10)));
      if (breeze) {
        g.fillStyle = "#ffad94";
        g.globalAlpha = breeze * 0.8;
        g.beginPath();
        g.ellipse(4, -104, 3, 1.4, -0.28, 0, tau);
        g.fill();
        g.globalAlpha = 1;
      }
    }
    const front = sit || look ? 0 : facing;
    const turning = front >= 0.31;
    const change = Math.max(
      turning ? 1 : 0,
      ease((sit - 0.29) / 0.42),
      ease((look - 0.3) / 0.45),
    );
    if (change < 1) {
      g.save();
      g.globalAlpha = 1 - change ** 2;
      if (front) {
        g.scale(1 - front * 0.42, 1);
        g.rotate(-front * 0.048);
      }
      if (sit) {
        p.hip -= sit * 19;
        p.torso -= sit * 19;
        for (const l of p.legs) {
          l.kx += sit * 22;
          l.ky += sit * 9;
        }
        g.translate(-sit * 4, 0);
      }
      // Draw directly at the active camera transform, including close-ups.
      p.gust = v?.spot.reunion ? Tale.wave(v.clock, 0.15) : 0;
      const gaze = mix(m.gaze * 0.64, -0.9, p.watch) * (1 - depth) - .52*(p.grip?.glance||0) +
        (kind === "boat" ? -0.98 * settle : look + 0.22 * settle);
      const pointing = kind === "sign" ? settle * ease(v.point || 0) : 0;
      profile(g, im, p, pointing || Journey.giftMotion(v), kind === "sign" ? gaze + .67 * settle : gaze);
      if (keepsake)
        peony(g, -12 - 5 * p.weight, -p.hip - 16 + Math.sin(t * 3) * 0.6, 0.81);
      g.restore();
    }
    if (change > 0) {
      g.globalAlpha = 1 - (1 - change) ** 2;
      if (sit) g.translate(0, -(1 - sit) * 8);
      if (turning) pivot(g, im, m, front, keepsake);
      else if (tea && sit) teaBreak(g, im, v, t);
      else view(g, im, sit ? 2 : look ? 1 : 0, t);
      if (!tea && sit === 1 && v.time > 1) {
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
      const since = v.answer ? v.clock - 8.34 : 0;
      const gust = Math.sin(Math.PI * Math.max(0, Math.min(1, since / 1.48)));
      g.translate(30, -81 - 2 * gust);
      g.rotate(-0.35 - 0.17 * gust + 0.04 * Math.sin(t * 2));
      g.strokeStyle = "#8b6242";
      g.lineWidth = 0.6;
      for (let i = 3; i >= 0; i--) {
        g.fillStyle = i ? "#f3d6a5" : "#fff6d9";
        g.fillRect(-9 + i * 0.45, -11 + i, 19, 13);
        g.strokeRect(-9 + i * 0.45, -11 + i, 19, 13);
      }
      g.fillStyle = "#b86c51";
      g.fillRect(-6, -7, 7, 0.7);
      g.fillRect(-6, -5, 5, 0.7);
      g.beginPath();
      g.moveTo(-8, -10);
      g.lineTo(10, -10);
      g.lineTo(10 + 4 * gust, -10 - 12 * gust);
      g.closePath();
      g.fillStyle = "#fff9e6";
      g.fill();
      g.stroke();
      if (gust > 0) {
        g.fillStyle = "#ffbad2";
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.ellipse(-25 + since * 47 + i * 6, -9 - i * 2 - gust * 17,
            2.3, 1.1, since * 6 + i, 0, tau);
          g.fill();
        }
      }
      g.restore();
    }
    if (v?.seq === "meet") {
      const breath = Tale.ticket.whistles.find((at) => v.clock >= at && v.clock < at + 0.75);
      if (breath) {
        const u = (v.clock - breath) / 0.75;
        g.strokeStyle = "rgba(255,251,215," + (1 - u) + ")";
        g.lineWidth = 1.2;
        for (let i = 0; i < 2; i++) {
          g.beginPath();
          g.arc(7, -104, 5 + 11 * u + 4 * i, -0.92, 0.22);
          g.stroke();
        }
      }
    }
    if (v?.posting && v.post < 0.77) {
      // The wind carries the envelope up to the high slot at the mill.
      const a = ease(v.post / 0.54),
        b = ease((v.post - 0.49) / 0.28);
      g.save();
      g.globalAlpha = settle * ease(v.post * 8);
      const gust = v.spot.id === "millBox" ? ease((a-.26)/.74) : 0;
      g.translate(9 + 26 * a + 3 * b + 19 * Math.sin(Math.PI * gust), -60 - 24 * a - 134 * gust);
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
  // Keep the fully turned profile readable. The front only takes over during
  // the middle of the pivot, after the near foot has come to rest.
  function turnFront(progress, settle = null) {
    // A wide braking stance still belongs to the profile. Wait until the
    // trailing boot is back under the hip before showing the frontal pose.
    const ready = settle ? ease((settle.time / settle.duration - 0.96) / 0.04) : 1;
    return Math.min(0.24 + 0.76 * ready, ease((0.435 - Math.abs(progress - 0.5)) / 0.415));
  }
  return { create, move, reach, watch, stopAtMark, atRest, pose, visitPose, footprint, silhouette, draw, peony, prepare, turnFront, contacts, blink, eyelid, profileExpression, climate, exhale };
})();
