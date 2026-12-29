"use strict";
// All motion is a deterministic function of the walk clock and camera.
// The same pass can be drawn at postcard, walking or panoramic resolution.
const Weather = (() => {
  const dots = Array.from({ length: 160 }, (_, i) => ({
    x: i * 974.37 % 2310, y: i * 157.15 % 780, angle: i * 2.39996,
    depth: .52 + (i * .618034 % 1) * 1.04,
  }));
  const water = {
    glasshouse: [[1064,361,360,38]],
    reef: [[635,314,961,93],[680,451,864,78]],
    fair: [[1110,399,246,16]],
    falls: [[940,480,547,41]],
    creek: [[989,490,271,70],[405,455,90,6]],
    grotto: [[619,350,692,130],[1373,372,327,32],[1047,489,210,56]],
    terrace: [[1298,266,155,38]],
    onsen: [[670,482,670,69],[1540,506,202,43]],
    ferry: [[665, 391, 853, 61]],
    summer: [[600, 424, 286, 44], [990, 457, 344, 16], [1470, 428, 282, 40]],
    shoal: [[652, 389, 1060, 169], [827, 577, 755, 40]],
    autumn: [[1420, 371, 184, 36]],
    mill: [[551, 505, 360, 34]],
    // Lantern street uses the village and boat reflections in ShoreLife.
  };
  function glow(g, x, y, r, color, a) {
    const fade = g.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, "#ffffdb");
    fade.addColorStop(.24, color + "ca");
    fade.addColorStop(1, color + "00");
    g.globalAlpha = a;
    g.fillStyle = fade;
    g.fillRect(x-r, y-r, 2*r, 2*r);
  }
  // Small moving fireflies share a single falloff. Stationary lanterns
  // retain their own full-resolution gradients when in view.
  let firefly;
  function spark(g,x,y,r,a,cached) {
    if (!cached) return glow(g,x,y,r,"#eaff5c",a);
    if (!firefly || firefly.isContextLost?.()) {
      const surface=document.createElement("canvas");
      surface.width=surface.height=96;
      firefly=surface.getContext("2d");
      if (!firefly || firefly.isContextLost?.()) {
        firefly=null;
        return glow(g,x,y,r,"#eaff5c",a);
      }
      glow(firefly,48,48,48,"#eaff5c",1);
    }
    g.globalAlpha=a;
    g.drawImage(firefly.canvas,x-r,y-r,r*2,r*2);
  }
  // Avoid shining through the two walkers. Draw architecture before the cast.
  function landmarks(g, s, v, cam, t, cached=true) {
    const light = s.area === "peak" && s.thread?.done?.includes("F1") ? 1 : 0;
    const steam = !s.still && v?.spot.id === "wake" ? v.time : 0;
    Skies.landscape(g,s.area,t,cam,s.skyAmount,!!s.backdrop);
    ShoreLife.scene(g,s.area,t,cam,false,light,steam);
    g.save();
    g.translate(-cam, 0);
    if (s.area === "peak") {
      if (light && (!cached || cam+1280>=1925)) {
        g.globalCompositeOperation = "lighter";
        glow(g, 2052, 195, 127, "#ffb339", light * (.49 + .09*Math.sin(3*t)));
        glow(g, 2052, 195, 39, "#ffd758", .85*light);
      }
    }
    if (s.area === "mill") {
      g.fillStyle = "#fff3cd";
      for (let i = 0; i < 45; i++) {
        const p = (t * 1.4 + i * .618) % 1;
        const x = 415 + Math.sin(i*73)*10 + p*50;
        g.globalAlpha = .22 + .18*Math.sin(t+i);
        g.fillRect(x, 264 + 243*p*p, 1.5, 2+p*11);
      }
    }
    if (s.area === "shoal" && (!cached || cam+1280>=1654)) {
      g.globalCompositeOperation = "lighter";
      glow(g, 1696, 247, 42, "#ffb760", .43 + Math.sin(t * 2.2)*.23);
    }
    if (s.area === "winter") {
      g.globalCompositeOperation = "lighter";
      for (const x of [49, 195, 306, 391, 466, 568, 617])
        if (!cached || x+48>=cam) glow(g,x,377,48,"#ff8f27",.18+.08*Math.sin(t*2+x));
    }
    g.restore();
  }
  const leaf = new Path2D("M-8 3Q-2 -5 8 -3Q3 5 -8 3");
  const blossom = new Path2D("M-6 1Q-3 -5 5 -3L4 -1L7 0Q2 6 -6 1");
  // Keep falling particles away from eyes in world space. Rain and gusts
  // use screen space, so project the same regions through the visit lens.
  function faces(s, motion, cam, visit) {
    if (!motion || s.print) return null;
    const creek = s.area === "creek" ? 36 : 0;
    const depth = visit?.depth || 0;
    const kind = visit?.spot.kind;
    const sit = kind === "tea" || kind === "seat" ? visit.pose : 0;
    const people = [{
      x:s.x-cam + motion.face*(7 + 6*motion.run),
      y:616 + creek - depth*(visit?.spot.depth || 0) - 109 + 12*sit,
      radius:1,
    }];
    if (visit?.spot.reunion) {
      if (visit.progress > 0.32) people.push({x:3537-cam,y:469,radius:1});
    } else if (s.thread && s.story && Tale.canJoin(s) && s.wait?.area === s.area &&
        visit?.spot.id !== "letter") {
      const stage = Company.staging(s,visit);
      people.push({x:s.wait.x-cam, y:stage.ground + creek - 113 + stage.p*(sit?24:0), radius:1});
    }
    return people;
  }
  function project(people, matrix, scale, crop) {
    const k=matrix.a/scale;
    return people.map(({x,y})=>({
      // Keep the photo pan and zoom in the canvas transform, just once.
      x:x*k+matrix.e/scale+(crop?.x || 0),
      y:y*k+matrix.f/scale+(crop?.y || 0), radius:k,
    }));
  }
  function visibility(people,x,y) {
    if (!people) return 1;
    let alpha=1;
    for (let i=0;i<people.length;i++) {
      const face=people[i];
      const dx=(x-face.x)/face.radius;
      if (Math.abs(dx)>=53) continue;
      const dy=(y-face.y)/face.radius;
      if (Math.abs(dy)>=53) continue;
      alpha=Math.min(alpha,Journey.ease((dx*dx+dy*dy-324)/2485));
    }
    return alpha;
  }
  function viewport(matrix,width,height) {
    return {left:-matrix.e/matrix.a, right:(width-matrix.e)/matrix.a,
      top:-matrix.f/matrix.d, bottom:(height-matrix.f)/matrix.d};
  }
  function outside(view,x,y,pad) {
    return view && (x+pad<view.left || x-pad>view.right ||
      y+pad<view.top || y-pad>view.bottom);
  }
  function paint(g, area, t, cam, high, wide, cached=true, people=null, view=null) {
    g.save();
    const end = wide ? Shores.width : 1280;
    const snowy = area === "winter" || area === "peak" || area === "onsen" || area === "falls";
    const dark = area === "shoal";
    const field = area === "autumn" || area === "mill" || area === "terrace" || area === "fair";
    const spring = area === "ferry" || area === "creek" || area === "glasshouse";
    // Broken reflections are constrained to the open water of each painting.
    g.fillStyle = dark ? "#98ffff" : "#fffde0";
    for (const [l, top, w, h] of water[area] || []) {
      for (let i = 0; i < (high ? 49 : 30); i++) {
        const pulse = Math.sin(i*2.39 + t*1.85);
        const x = l + (i*.618034 % 1)*w + pulse*3 - cam;
        if (pulse < .1 || x < -20 || x > end) continue;
        const y = top + (i*.4142 % 1)*h;
        if (outside(view,x,y,16)) continue;
        g.globalAlpha = pulse*pulse*.72;
        g.fillRect(x,y,3+11*pulse,1.25);
        if (i % 4 === 0) g.fillRect(x+4,y-2,1,5);
      }
    }
    const count = (snowy ? 104 : field ? 34 : 46) * (high ? 1.5 : 1);
    for (let i = 0; i < count; i++) {
      const {x, y, depth:d, angle:a} = dots[i];
      const speed = d*(snowy ? 34 : field ? 27 : 20);
      const px = (x + (dark ? 0 : speed * t) + 2310 - cam*d) % 2310 - 65 +
        Math.sin(a+t*.8)*(dark ? 34 : 15);
      if (px < -20 || px > end+20) continue;
      if (dark) {
        const py = 434 + y*.29 + 30*Math.sin(a+t*.72);
        if (outside(view,px,py,16)) continue;
        const alpha = (.5 + .5*Math.sin(a + t*1.86)) ** 2 * visibility(people,px,py);
        if (alpha > .05) spark(g,px,py,d*9,alpha,cached);
        continue;
      }
      const py = snowy || field || spring ? (y + t*speed*1.41) % 780 - 30 :
        349 + y*.36 + Math.cos(a+t)*22;
      if (outside(view,px,py,16)) continue;
      if (field || spring) {
        g.save();
        g.translate(px, py);
        g.rotate(a + t*.87);
        g.scale(d, d*Math.cos(t*1.72 + a));
        g.globalAlpha = .82 * visibility(people,px,py);
        g.fillStyle = spring ? (area === "creek" ? "#e8c6ff" : "#ffd2df") : ["#ec7a21","#c33b16","#ffd248"][i%3];
        g.fill(spring ? blossom : leaf);
        g.restore();
      } else {
        g.globalAlpha = ((snowy ? .67 : .37) + Math.cos(a+t*1.4)*.29) * visibility(people,px,py);
        g.fillStyle = snowy ? "#faffff" : "#fff6a6";
        g.beginPath();
        g.arc(px, py, d*(snowy ? 1.77 : 1.39), 0, 7);
        g.fill();
      }
    }
    g.restore();
  }
  // A print is left where a swinging leg first plants, not on a timer.
  // The marks are short-lived scene effects and never enter a save.
  const prints = [], planted = [[], []];
  let previousArea;
  function surface(s) {
    if (["winter","peak","falls"].includes(s.area)) return "snow";
    if (s.area==="shoal" || s.area==="grotto") return "sand";
    if (s.area==="onsen") return "";
    const coast=Shores.port(s.area).area;
    if (coast==="autumn") return "leaves";
    if (s.skies && s.area!=="glasshouse") return "rain";
    return coast==="road"?"petals":"";
  }
  function step(s, leader, partner, t, still=false) {
    if (s.area !== previousArea) {
      previousArea = s.area;
      prints.length = 0;
      planted[0].length = planted[1].length = 0;
    }
    const kind=surface(s);
    const soft=kind==="sand" || kind==="snow";
    const life=soft?10:.88;
    while (prints.length && t-prints[0].born>life) prints.shift();
    function imprint(actor, motion, x, y) {
      if (!motion || motion.amount < .55 || motion.turn) {
        planted[actor].length = 0;
        return;
      }
      for (let i=0;i<2;i++) {
        const anchor = Traveller.footprint(motion, i);
        if (anchor !== null && planted[actor][i] === false) {
          SpringSound.footstep(s.area, motion.speed, i, actor === 1);
          if (kind && (!still || soft)) {
            const ground=y+(s.area==="creek"?36:0);
            const contact=x+motion.face*(anchor+3);
            const age=motion.sinceStrike[i];
            const born=age <= 0.08 ? t-age : t;
            const run=age <= 0.08 ? motion.strikeRun[i] : motion.run;
            const barefoot=s.area==="shoal" && s.thread?.active==="H5-water" && s.thread.beat===1 && s.together;
            const wet=barefoot && !s.thread.choices.wet;
            prints.push({x:contact, y:ground+(i?-3:2),born,face:motion.face,wet,barefoot,
              angle:i ? .12 : -.12, kind,still,run,actor,
              seed:Math.round(contact*13)+37*i+actor*11});
          }
        }
        planted[actor][i] = anchor !== null;
      }
    }
    imprint(0,leader,s.x,616);
    imprint(1,s.together && partner,s.wait.x,Company.walkingGround(s.wait.x-s.x));
  }
  // Keep each kick at its contact point. A runner throws material further
  // behind the heel. No particles are integrated or allocated between steps.
  function scatter(g,mark,age) {
    const {kind,seed,run,actor}=mark;
    const foliage=kind==="leaves" || kind==="petals";
    const rain=kind==="rain" || mark.wet;
    const duration=(foliage ? .67 : rain ? .36 : .38)*(1+.25*run);
    if (age>=duration) return;
    const u=age/duration;
    const strength=(actor ? .78 : 1)*(.66+run*.34);
    const opacity=(1-u*u)*strength;
    if (rain) {
      g.strokeStyle="#e7fbff";
      g.globalAlpha=.85*opacity;
      g.lineWidth=1.6;
      g.beginPath();
      g.ellipse(0,0,7+25*u,1+6*u,0,0,2*Math.PI);
      g.stroke();
    }
    const amount=foliage?3:7;
    for (let i=0;i<amount;i++) {
      const a=seed+2.4*i;
      const phase=u*(1+.16*(i%3));
      if (phase>=1) continue;
      const x=(Math.sin(a)*(foliage?55:35)-21)*strength*phase;
      const lift=(foliage?32:rain?24:17)*(1+.43*Math.cos(a))*strength;
      const y=-4*lift*phase*(1-phase)+4*Math.sin(a)*phase;
      g.globalAlpha=opacity*(1-phase**4);
      if (foliage) {
        g.save();
        g.translate(x,y);g.rotate(a+phase*4);
        g.scale(.85,Math.cos(a+phase*6)*.96);
        g.fillStyle=kind==="leaves"?["#ae3715","#f0901a","#d94a10"][i]:
          ["#fff6eb","#ff9eba","#ffc8d4"][i];
        g.fill(kind==="leaves"?leaf:blossom);
        g.restore();
      } else {
        g.fillStyle=kind==="sand"&&!mark.wet?(i%2?"#ffe29b":"#985338"):i%2?"#e0fbff":"#ffffff";
        g.beginPath();g.ellipse(x,y,1.1+i%2,rain?3.4:1.9,.7-phase,0,2*Math.PI);
        g.fill();
      }
    }
  }
  function tracks(g,area,t,cam,still,view=null) {
    if (previousArea !== area || !prints.length) return;
    const sand=prints[0].kind==="sand";
    const soft=sand || prints[0].kind==="snow";
    g.save();
    for (const mark of prints) {
      const age = Math.round((t - mark.born) * 1e6) / 1e6;
      const x = mark.x - cam;
      if (x < -85 || x > 1365 || age < 0 || outside(view,x,mark.y,85)) continue;
      g.save();
      g.translate(x,mark.y);
      g.scale(mark.face,1);
      if (!still && !mark.still && age<.88) scatter(g,mark,age);
      if (!soft) {
        g.restore();
        continue;
      }
      g.rotate(mark.angle);
      g.globalAlpha = .54 * (1-Journey.ease(mark.wet?(age-1)/4:(age-3)/7));
      for (const dy of [1.6,0]) {
        g.fillStyle = dy ? "#fffbe8" : sand ? "#905f42" : "#546ca4";
        g.beginPath();
        if(mark.barefoot){
          g.ellipse(2,dy,5.6,2.05,0,0,7);
          for(let toe=-1;toe<=1;toe++) {
            g.moveTo(9.5,dy+toe*1.7);
            g.ellipse(9,dy+toe*1.7,1.05,.79,0,0,7);
          }
        } else g.ellipse(3,dy,6.4,2.25,0,0,7);
        g.ellipse(-7,dy,2.9,2.05,0,0,7);
        g.fill();
      }
      g.restore();
    }
    g.restore();
  }
  // The leafy border passes in front of the stage, below the boot line.
  const rows = [[0,318],[332,280],[634,303],[955,288]];
  const clusters = [[46,680,130],[670,485,86],[1250,560,100],[1820,532,102],[2375,700,122]];
  function rim(g, image, area, cam, t) {
    if (!image || area==="grotto" || area==="glasshouse" || area==="reef") return;
    const index = Shores.ports.indexOf(Shores.port(area));
    const [v,h] = rows[index];
    for (const [i,[world,width,height]] of clusters.entries()) {
      const x = world - cam * 1.29;
      if (x + width/2 < 0 || x - width/2 > 1280) continue;
      g.save();
      g.translate(x, 720+height*.38);
      g.scale(i%2 ? -1 : 1, 1);
      const sway = index === 3 ? 0 : Math.sin(t*1.3+i)*.032;
      g.transform(1,0,sway,1,0,0);
      g.drawImage(image, 0,v,image.naturalWidth,h,-width/2,-height,width,height);
      g.restore();
    }
  }
  return { faces, project, visibility, viewport, outside, paint, landmarks, step, tracks, rim, spark };
})();
