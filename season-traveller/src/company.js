"use strict";
const Company = (() => {
  const ease = Journey.ease;
  const spacing = 50;
  let walker, step, previousX, depth;
  const avoid = delta => 19 * ease((50 - Math.abs(delta)) / 49);
  // Only the choice belongs to the story. The reach, grip, step and release
  // live in the current walking shot, independent of the save and camera.
  let clasp=null;
  function free(s) {
    clasp=null;
    s.holding=false;
  }
  function possible(s,m) {
    return s.together && s.thread?.done?.includes("W4") && s.thread.choices?.lean===0 &&
      s.wait.area===s.area && m.speed<=170 && !m.attention && !step.attention;
  }
  function offer(s,m) {
    const d=Math.abs(s.x-walker.x);
    return possible(s,m) && !m.turn && d>=32 && d<=54 && step.speed<=171;
  }
  function hands(s,m,dt,still=false) {
    if(!s.holding && !clasp) return;
    const dx=s.x-walker.x, distance=Math.abs(dx);
    if(!possible(s,m) || distance>110) s.holding=false;
    if(!clasp) clasp={amount:0,travel:0,x:s.x,age:0,depth:0,side:Math.sign(dx)};
    const h=clasp;
    // During a reversal the two people pass at different depths. Drop the
    // wrists before the pivot and take the opposite side after both land.
    const clear=!step.turn && !m.turn && distance>=30 && distance<=56 && step.speed<190;
    if(clear && h.side!==Math.sign(dx)){h.amount=0;h.side=Math.sign(dx);}
    const join=s.holding && clear;
    if(join) {
      h.age+=dt;
      h.travel+=Math.abs(s.x-h.x);
    }
    h.x=s.x;
    h.amount=still ? +join : Math.max(0,Math.min(1,h.amount+dt*(join?2.45:-6.8)));
    h.depth=still ? +join : Math.max(0,Math.min(1,h.depth+dt*(join?3.2:-5.6)));
    if(!s.holding && !h.amount && !h.depth)clasp=null;
  }
  function grip(s,m,t) {
    if(!clasp?.amount || !s.together || s.print || s.clean || m.turn || step.turn)return;
    const d=s.x-walker.x;
    if(d*clasp.side<=0)return;
    const a=clasp.amount, lower=ease(clasp.travel/46);
    const sway=s.still?0:Math.sin(m.phase*Math.PI*2-.33)*ease(m.amount);
    const side=clasp.side;
    const close=ease((Math.abs(d)-23)/9)*(1-ease((Math.abs(d)-51)/8));
    const amount=ease(a)*close;
    if(!amount)return;
    const x=walker.x+d*.395+side*1.25*sway;
    const y=walkingGround(d)-79+10*lower+.8*sway+(s.still?0:.52*Math.sin(t*2.27));
    return {x,y,amount,lower,side,reach:ease((a-.14)/.86)*close,
      glance:s.still?0:amount*ease((clasp.age-.14)/.32)*(1-ease((clasp.age-1.34)/.62))};
  }
  function join(s) {
    clasp=null;
    step = Traveller.create();
    walker = { x: s.wait.x };
    if (s.together && (s.area !== s.wait.area || Math.abs(walker.x - s.x) > 155)) {
      const [first] = Chapter.bounds(s.area);
      walker.x = s.x + (s.x < first + spacing ? spacing : -spacing);
      s.wait = { area: s.area, x: walker.x };
    }
    step.face = walker.x > s.x ? -1 : 1;
    previousX = s.x;
    depth = s.together ? avoid(s.x - walker.x) : 0;
  }
  function update(s, v, dt, leader, animal = null) {
    if (!s.together) {
      // Waiting keeps the saved mark fixed while the arms finish their swing.
      if (s.wait.area === s.area) {
        const facing = Math.sign(s.x - walker.x);
        if (step.state === "idle" && step.idle > 0.32 &&
            Math.abs(s.x - walker.x) > 20 && facing !== step.face)
          step.turn = 0.001;
        Traveller.stopAtMark(step,walker,dt);
        depth *= Math.exp(-10 * dt);
      }
      return;
    }
    // Sample the moving target along the actual segment. Jumping straight
    // to the last frame's destination can cause repeated braking at low FPS.
    const steps = Math.max(1, Math.ceil(dt * 120 - 1e-8));
    const h = dt / steps;
    for (let i = 1; i <= steps; i++) {
      const x = previousX + (s.x - previousX) * i / steps;
      follow(s, v, h, leader, x, animal);
      const goal = avoid(x - walker.x);
      depth += (goal - depth) * (1 - Math.exp(-14 * h));
    }
    previousX = s.x;
    s.wait = { area: s.area, x: walker.x };
  }
  function follow(s, v, dt, leader, x, animal) {
    const diff = x - walker.x;
    const [first, last] = Chapter.bounds(s.area);
    // Hold the side we were on when the whistle sounded. Let the leader
    // notice the animal first before following their line of sight.
    const lookout = !v && animal && animal.area === s.area;
    const walking = leader && leader.speed > 0 && !v && !lookout;
    // Give her room for a step back without covering the shoes. Let the
    // gap open as she walks, never by backing away at the start of the scene.
    const onSand=s.area==="shoal" && s.thread?.active==="H5-water" && s.thread.beat===1;
    const spacing=onSand ? (walking?78:Math.min(78,Math.abs(diff))) :
      s.holding?40:s.thread?.done?.includes("W2")?45:s.thread?.done?.includes("A3")?48:50;
    // Aim for the point where the leader would stop. Both walkers have
    // the same braking curve, including the run-to-walk transition.
    const direction = walking ? leader.face : Math.sign(diff) || step.face;
    // After the cards change hands he leads to the chestnut stall.
    const guide=s.area==="fair" && !v && s.thread?.done?.includes("A3") &&
      !s.thread.done.includes("A4") && !s.thread.sections.includes("A4-bag");
    const lead = walking ? leader.speed ** 2 / 4520 : 0;
    let target = x + direction * (lead - spacing);
    if (v && (v.stage !== "leave" || v.pose > 0)) {
      const offset = { seat: s.thread?.dates?.includes("R2") ? 40 : 59, tea: 68, vista: 64, look: 64, summit: 64, pier: 64, rail: 64, boat: -56 };
      target = v.spot.x + (offset[v.spot.kind] ?? -62);
    }
    // When overtaken, let the leader pass. Avoid racing towards them
    // and then immediately braking for a second turn.
    // Once she stops, direction switches back to the spacing target. Keep
    // using her actual facing so he doesn't turn away just as their eyes meet.
    const lookingBack=onSand && Math.abs(diff)<94 && (leader?.face*diff<0 || leader?.turn);
    if (walking && !lookingBack && diff * direction < spacing - 3 &&
        x - direction * spacing >= first && x - direction * spacing <= last) {
      target = walker.x;
      if (!step.speed && !step.turn && step.face !== direction)
        step.turn = 0.001;
    }
    if (target < first) target = x + spacing;
    if (target > last) target = x - spacing;
    if(guide && !lookout) {
      const toStall=365-x;
      target=x+Math.sign(toStall||1)*Math.min(69,Math.abs(toStall)+25);
      if(!walking && Math.abs(toStall)<200) target=x+50;
    }
    if(s.area==="shoal" && !v && !lookout && s.thread?.sections?.includes("H5-water") &&
       !s.thread.done.includes("H5") && (!walking || direction===1)) target=Math.min(last,x+83);
    // Don't echo her turn when she's only looking back at the shoes.
    if(lookingBack && !v && !lookout) {
      target=walker.x;
      if(step.face*diff<0&&!step.speed&&!step.turn)step.turn=.001;
    }
    // A stop may leave less than one boot of error. Don't turn twice to
    // correct it, or step backwards as soon as the player lets go.
    if(!v && !lookout && !walking && s.thread?.choices?.lean===0 &&
        s.thread.done?.includes("W4") && Math.abs(diff)>=35 && Math.abs(diff)<=49)
      target=walker.x;
    const distance = target - walker.x;
    const braking = step.speed ** 2 / 4520;
    const deadZone = step.speed ? 0.7 : 3;
    const dir = Math.abs(distance) > braking + deadZone ? Math.sign(distance) : 0;
    if (lookout && !dir && !step.speed && leader?.attention > 0.46) {
      Traveller.watch(step,walker,dt,animal.x);
      return;
    }
    const run = (walking && leader.speed > 171) ||
      Math.abs(distance) > 57 || (step.speed > 222 && Math.abs(distance) > 30);
    // A small burst after a turn prevents a permanent gap when both run.
    const catchUp = walking && dir === direction && step.face === direction
      ? ease((Math.abs(diff) - spacing - 4) / 56) : 0;
    // A short double-back can leave him one stride behind, forever
    // matching her walking speed. Ease out of the catch-up before contact.
    const lag=diff*direction-spacing;
    const recover=s.holding && walking && leader.speed<=170 && dir===direction && lag>6;
    const pace=recover ? 170+102*ease((lag-6)/21) : 330+68*catchUp;
    Traveller.move(step,walker,dt,dir,run||recover,last,first,pace);
    if (!walking && !lookout && step.state === "idle" && step.idle > 0.48) {
      const bridge=!v && s.area==="fair" && Math.abs(x-1220)<127 && s.thread?.dates?.includes("R7");
      const facing = bridge && leader ? leader.face :
        v?.spot.id === "boat" || v?.spot.id === "tea" ? -1 : Math.sign(diff);
      if (facing && step.face !== facing) step.turn = 0.001;
    }
  }
  function sprite(g, img, box, x, y, height, anchor = 0.5, flip = false) {
    const [u, v, w, h] = box;
    g.save();
    g.translate(x, y);
    g.scale(((flip ? -1 : 1) * height) / h, height / h);
    g.drawImage(img, u, v, w, h, -w * anchor, -h, w, h);
    g.restore();
  }
  function profilePaint(g, image, x, y, w, h, dx, dy, dw, dh) {
    // The doubled side painting is packed below the original pose sheet.
    if (image.naturalHeight > 1024)
      g.drawImage(image, (x - 130) * 2, 1024 + y * 2, w * 2, h * 2, dx, dy, dw, dh);
    else g.drawImage(image, x, y, w, h, dx, dy, dw, dh);
  }
  // Each articulated strip retains the original cloth, shoes and cuff.
  function strip(g, im, box, ax, ay, bx, by, width) {
    const d = Math.hypot(bx - ax, by - ay);
    g.save();
    g.translate(ax, ay);
    g.rotate(Math.atan2(ay - by, ax - bx) + Math.PI / 2);
    g.beginPath();
    g.roundRect(-width / 2, -4, width, d + 8, width * 0.42);
    g.clip();
    profilePaint(g, im, ...box, -width / 2, -4, width, d + 8);
    g.restore();
  }
  function shape(g, path, fill, outline, width = 0.48) {
    const p = new Path2D(path);
    g.fillStyle = fill;
    g.fill(p);
    if (outline) {
      g.strokeStyle = outline;
      g.lineWidth = width;
      g.stroke(p);
    }
  }
  // Paper, the fingertips behind it and the thumb in front share a pivot
  // on the short edge. The crease foreshortens as the wrist pronates.
  function holdCard(g, turn, reveal, number) {
    g.lineJoin = "round";
    const ink = "#8e513e";
    shape(g, "M-4 -2Q-1 -4 2 -3L5 -2L4 2Q1 4 -4 2Z", "#db976e", ink);
    g.save();
    g.scale(reveal, (1 - 0.34 * turn) * reveal);
    const paper = g.createLinearGradient(0, -6, 0, 5);
    paper.addColorStop(0, "#fffdf1");
    paper.addColorStop(0.71, "#ffedbc");
    paper.addColorStop(1, "#e8ba81");
    shape(g, "M0 -5L20 -5.6L20 4.9L0 5.1Z", paper, "#955f3e", 0.55);
    shape(g, "M0 -4.3L19.6 -4.9V-3.2L0 -2.7Z", "#28796d");
    g.fillStyle = "#427976";
    g.fillRect(5, -1.7, 8, 0.7);
    g.fillRect(5, -0.3, 5, 0.46);
    g.fillStyle = "#b85438";
    if(number==null)g.fillRect(14.8, -2, 2.6, 2.6);
    else {
      g.font="bold 4px sans-serif";g.textAlign="center";
      g.fillText(String(number+1).padStart(2,"0"),15.6,1);
    }
    g.fillStyle = "#9c7048";
    for (let i = 1; i < 8; i++) g.fillRect(3 + i * 1.8, 2.3, 0.8, 0.32);
    shape(g, "M0 3.2L20 3.5V4.9L0 5Z", "#deb179");
    g.restore();
    shape(g, "M-4 -2Q-1 -2.7 1 -2L4 -1.5Q5.5 -0.3 3.8 0.2L1 0.1Q2 2.7 0 3L-3 2.4Z", "#f4bd90", ink);
    shape(g, "M-1.4 -1.9L3 -1.5Q4 -1.4 4 -0.9L0 -0.9Z", "#ffdbb0");
    shape(g, "M-2 0.7Q-1 1.3 0.3 1.2L0.6 1.6Q-1 1.9 -2 0.7", "#ba7554");
  }
  // Coordinates are local to the shoulder. Flexion of the elbow is
  // independent of the upper arm and bounded even at full reach.
  function arm(g, im, near, swing, run, weight, lift, flick, delay, carry=false, number, grip, parcel) {
    const a = swing + 0.04 + lift * (0.69 + flick * 0.08);
    const bend = 0.11 + weight * (0.32 + 0.78 * run) + lift * (1.47 - 0.29 * flick);
    g.save();
    g.translate(near ? -1.5 : 2, -30);
    let upper=-a, lower=-bend;
    if(grip) {
      const angles=Traveller.reach(g,grip,19.8,20,grip.amount,upper,lower);
      upper=angles.upper;
      lower=angles.lower;
    }
    g.rotate(upper);
    g.save();
    g.translate(-205 * 0.28, -117 * 0.28);
    g.scale(0.28, 0.28);
    g.clip(new Path2D("M181 124Q185 91 207 97Q235 101 222 150L224 180Q231 189 221 196L188 199Q177 189 186 177Z"));
    profilePaint(g, im, 177, 93, 54, 108, 177, 93, 54, 108);
    g.restore();
    g.translate(0, 19.8);
    g.rotate(lower);
    const skin = g.createLinearGradient(-3.7, 0, 3.7, 0);
    skin.addColorStop(0, near ? "#ce8a64" : "#ae7056");
    skin.addColorStop(0.68, near ? "#ffd2a5" : "#df9e77");
    skin.addColorStop(1, near ? "#e9ae84" : "#c38d6e");
    shape(g, "M-2.8 -1.3Q-3.9 0 -3 5L-1.8 16.9L1.9 16.9Q2.2 11 3.1 7Q4 3 3 0Q0 -1.6 -2.8 -1.3Z", skin, "#945d48", 0.34);
    if (lift > 0.06) {
      g.translate(0, 16.5);
      g.rotate(Math.PI / 2 - 0.08 * lift + 0.39 * delay);
      g.translate(2.6, 0);
      holdCard(g, delay, ease((lift - 0.06) / 0.34),number);
    } else {
      if(parcel)NightMarket.carry(g,parcel,upper,lower);
      if(carry){
        g.save();g.translate(0,22);g.rotate(a+bend);Sandbar.shoes(g,carry.t,carry);g.restore();
      }
      g.rotate(-0.055 * weight);
      if(grip)g.rotate(.24*grip.amount);
      g.clip(new Path2D("M-2.1 14L2 14L3 19L2.2 23Q0 26 -2.4 23L-3 20Z"));
      profilePaint(g, im, 201, 241, 28, 48, -3.6, 14, 7.7, 12.1);
    }
    g.restore();
  }
  function torso(g, im, nod, blink, p) {
    // Retain the painted collar, hair and waist pouch. Only the near arm
    // is cut out of the source drawing, exposing the side seam beneath it.
    g.save();
    g.scale(0.276, 0.276);
    g.translate(-210, -225);
    g.save();
    g.clip(new Path2D("M175 75H251V254H219L216 198L226 165L228 114L209 98L184 111L179 150Z"));
    profilePaint(g, im, 169, 75, 90, 180, 169, 75, 90, 180);
    g.restore();
    const wool = g.createLinearGradient(181, 100, 225, 125);
    wool.addColorStop(0, "#51463e");
    wool.addColorStop(0.5, "#374044");
    wool.addColorStop(1, "#303639");
    shape(g, "M181 110Q195 88 214 100Q231 112 224 153L228 201L181 195Q190 176 181 131Z", wool, "#4b3830", 1.7);
    shape(g,"M183 196L224 200L222 209L183 205Z","#764731","#4a3228",1.6);
    profilePaint(g, im, 224, 207, 18, 46, 188, 205, 34, 44);
    g.translate(210, 80);
    g.rotate(nod);
    g.translate(-210, -80);
    profilePaint(g, im, 167, 6, 91, 82, 167, 6, 91, 82);
    Traveller.eyelid(g, blink, 233, 49.9, 0.53);
    if (p.cold) Traveller.exhale(g, p.t, p.weight, true);
    g.restore();
  }
  function walk(g, im, t, m, clock = 0, p = Traveller.pose(m, t), portrait = false) {
    const { legs, hip, run, weight, phase } = p;
    const lift = p.cardLift || ease((clock - 17.15) / 1.32) * (1 - ease((clock - 21.9) / 1.14));
    const flick = Tale.wave(clock), delay = Tale.wave(clock, 0.065);
    const swing = (p.arm * 0.81 + p.elbow * 0.19) * (0.38 + 0.31 * run);
    const landing = Math.cos(phase * 4 * Math.PI - 0.16) * weight;
    const turn = Traveller.turnFront(m.turn, m.settle);
    if (turn >= 0.5) {
      g.save();
      // Keep the pouch on one side through the pivot. Let the shoulders
      // and gaze travel a little farther than the feet.
      const angle = (1 - turn) * m.face;
      g.scale(m.face, 1);
      g.rotate(0.044 * angle);
      g.scale(0.67 + 0.33 * turn, 1);
      sprite(g, im, [500, 6, 149, 495], 0, 0, 136 - 1.2 * turn);
      g.restore();
      return;
    }
    g.save();
    if (turn) {
      g.scale(1 - turn * 0.26, 1);
      g.rotate(-turn * 0.041);
    }
    const waist = hip + 9;
    const attention = ease(m.attention);
    const lean = (p.peek || 0) + p.lean * 0.88 + 0.012 * p.load + lift * (0.031 + 0.023 * flick)
      + 0.038 * attention;
    function upper() {
      g.translate(0.9 * weight + landing * 0.48, -p.torso - 9 + landing * 0.4 - 0.36 * Math.sin(2.1 * t));
      g.rotate(lean);
    }
    g.save();
    upper();
    const held=p.grip?.amount||0;
    arm(g, im, false, -swing*(1-.63*held)-.18*held-.12*lift, run, weight, 0, 0, 0);
    g.restore();
    for (const l of [legs[1], legs[0]]) {
      const near = l === legs[0];
      const knee = l.ky - 4;
      strip(g, im, [186, 290, 45, 64], l.origin, -waist, l.kx, knee, near ? 14 : 12);
      strip(g, im, [180, 344, 41, 110], l.kx, knee, l.x, l.y - 4, near ? 12 : 11);
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.pitch);
      if(p.barefoot)Sandbar.foot(g,near);
      else profilePaint(g, im, 177, 453, 81, 47, -6, -7, 22, 13);
      g.restore();
    }
    g.save();
    upper();
    const nod = -lean * 0.31 + 0.012 * Math.sin(t * 2.1)
      + 0.014 * p.load + 0.034 * lift - 0.061 * m.gaze * (1-attention) + 0.115 * attention - (p.signGaze || 0);
    torso(g, im, nod, portrait ? 0 : Traveller.blink(t, true), p);
    arm(g, im, true, p.barefoot ? .18+swing*.28:swing+.018*Math.sin(t*1.7),
      run,weight,lift,flick,delay,p.barefoot?{t,phase,amount:weight}:null,p.cardIndex,p.grip||p.parcel?.his,p.parcel);
    g.restore();
    g.restore();
  }
  const standing = Traveller.create();
  function fan(g, im, x, y, t, n, portrait) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    walk(g, im, t, standing, n, undefined, portrait);
    g.restore();
  }
  function walkingGround(delta) {
    return 595 - (depth ?? avoid(delta)) + (clasp ? 8*ease(clasp.depth) : 0);
  }
  function staging(s, v) {
    const delta = s.wait.x - s.x;
    const kind = v?.spot.kind,
      paired = s.together && v;
    const facing = paired && ["vista", "look", "summit", "pier", "rail"].includes(kind);
    const tea = paired && kind === "tea";
    const sit = paired && (kind === "seat" || tea);
    const repairBoat = paired && kind === "boat";
    const p = repairBoat
      ? v.pose * (1 - ease((v.clock - 4.2) / 1.15))
      : sit || facing
        ? v.pose
        : 0;
    const ground = walkingGround(delta) + p * (21 - (v?.spot.depth || 0) - (tea ? 4 : 0));
    return { ground, facing, tea, sit, repairBoat, p };
  }
  function draw(g, art, cam, t, s, v, shadow) {
    if (!art.crew || s.print || v?.spot.id === "letter") return;
    const im = art.crew;
    if (v?.spot.reunion) {
      const n = v.clock || 0,
        x = 3537 - cam,
        y = 580;
      g.save();
      g.globalAlpha = Journey.ease((v.progress - 0.32) * 2);
      shadow(x, y, 45, 7);
      fan(g, im, x, y, t, n, s.clean);
      g.restore();
      return;
    }
    if (!Tale.canJoin(s) || (!s.together && s.wait.area !== s.area))
      return;
    const x = s.wait.x - cam;
    if (x < -110 || x > 1390) return;
    const m = step;
    const { ground, facing, tea, sit, repairBoat, p } = staging(s, v);
    const gait = p < 1 && Traveller.pose(m, t);
    const pressure = gait ? gait.weight * (1 - p) * (1 - Traveller.turnFront(m.turn, m.settle)) : 0;
    shadow(x + 7, ground, 40, 6, 0.48 - pressure * 0.21);
    if (pressure) Traveller.contacts(shadow, gait, x, ground, m.face, 1, pressure);
    g.save();
    g.translate(x, ground);
    if (p < 1) {
      g.save();
      g.globalAlpha = 1 - ease((p - 0.12) / 0.83);
      // Keep the world-space foot plants when he turns to walk backwards.
      const reverse=s.backwards && s.wait.x>s.x && m.face===1 && m.speed>0 && !m.turn;
      if(reverse) {
        gait.legs=gait.legs.map(l=>({...l,x:-l.x,kx:-l.kx,origin:-l.origin,pitch:-l.pitch}));
        gait.lean*=-.5;
        gait.arm*=-1;
      }
      gait.barefoot=s.barefoot;
      gait.parcel=s.parcel;
      if(s.parcel)gait.signGaze=-.12*(s.parcel.offer+s.parcel.taste);
      if(s.grip) {
        gait.grip=s.grip;
        gait.peek=.046*s.grip.glance;
        gait.signGaze=-.117*s.grip.glance;
      }
      if(s.barefoot){
        const meet=Sandbar.turned && m.face*(s.x-s.wait.x)>0 ? ease((m.idle-.4)/.52) : 0;
        gait.signGaze=(-.14+.12*meet)*(1-gait.weight);
        gait.peek=.042*meet;
      }
      if(s.together && !m.turn && !s.holding && !s.grip && !s.barefoot) {
        const still=ease((m.idle-.2)/.45);
        const facing=m.face*(s.x-s.wait.x)>0;
        if(facing && s.area==="road" && !v && s.x<1580) {
          gait.peek=.076*still*(1-ease((m.idle-1.4)/.7));
          gait.signGaze=gait.peek*.45;
        }
        if(s.area==="fair" && Math.abs(s.x-1220)<127 && (!v || v.spot.id==="moonBridge")) {
          if(s.thread?.dates?.includes("R7")) {
            gait.peek=.084*still;
            gait.signGaze=-.14*still;
          } else if(facing && s.thread?.done?.includes("A3") && !s.thread.done.includes("W4")) {
            gait.cardLift=still;
            gait.peek=.062*still;
            gait.signGaze=-.16*still;
            gait.cardIndex=s.thread.sections.includes("A4-bag")||s.thread.done.includes("A4")?6:s.thread.choices.first??0;
          }
        }
      }
      g.scale(reverse?-1:m.face, 0.98);
      g.translate(0, sit ? p * 16 : repairBoat ? p * 25 : 0);
      if (v?.spot.kind==="sign") gait.signGaze=.105*v.pose;
      gait.cold = !v && !s.clean && !m.turn && Traveller.climate(s, t, m.face).cold;
      walk(g, im, t, m, 0, gait, s.clean);
      g.restore();
    }
    if (p > 0) {
      if (tea) g.scale(-0.81, 1);
      g.globalAlpha = ease((p - 0.11) / 0.8);
      if (sit)
        sprite(
          g,
          im,
          [1230, 76, 231, 422],
          0,
          -5 * (1 - p),
          (tea ? 101 : 112) + Math.sin(t * 2) * 0.45,
          0.18,
        );
      if (facing)
        sprite(g, im, [885, 6, 147, 496], 0, 0, 131 + Math.sin(t * 2) * 0.63);
      if (repairBoat) {
        g.scale(-1, 1);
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
  function child(g, art, x, y, t, v, shadow, playerX) {
    if (!art.crew) return;
    const fold = v?.spot.id === "boat" ? v.pose : 0;
    const nod = Math.sin(t * 2.4);
    shadow(x, y, 22, 4, 0.54);
    g.save();
    g.translate(x, y);
    // The paper boat and both hands must turn with the child.
    if (v?.spot.id !== "boat" && playerX < 432) g.scale(-1, 1);
    g.rotate(0.012 * nod - fold * 0.035);
    const launched =
      v?.spot.id === "boat" && (v.seq === "mend" || v.clock >= 1.15);
    if (launched) {
      // The little paper hull leaves the child's hands, exposing the water.
      g.beginPath();
      g.rect(-25, -98, 50, 100);
      g.rect(4, -68, 10, 6.8);
      g.clip("evenodd");
    }
    sprite(g, art.crew, [1265, 564, 142, 450], 0, 0, 86 + nod, 0.5);
    g.restore();
  }
  return { join, update, hands, offer, grip, free, walkingGround, staging, draw, master, child, get motion() { return step; } };
})();
