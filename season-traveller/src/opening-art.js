"use strict";
// The film shares the live layers. Only the lead, her props and her camera
// are temporary. All drawing coordinates below are on the 1280 × 720 stage.
const OpeningArt = (() => {
  const ease = (v) => Journey.ease(v);
  const ramp = (v, a, b) => ease((v - a) / (b - a));
  const lerp = (a, b, u) => a + (b - a) * u;
  const { sin, cos, PI } = Math;
  // Cut outs follow the knuckles, satchel rim and the underside of the brim.
  const point = new Path2D("M225 724 L220 678 Q207 609 258 580 L263 458 Q216 378 213 351 Q210 322 233 264 L252 199 Q263 172 282 204 L302 47 Q307 22 325 24 Q347 28 339 83 L334 214 Q363 164 381 225 Q409 219 425 279 Q453 279 455 319 L407 456 L416 564 Q468 603 461 689 L469 724Z");
  const pinch = new Path2D("M1001 724 L992 675 Q971 606 1027 553 L1029 491 Q997 463 990 417 Q951 407 946 378 Q924 359 938 323 L929 300 Q910 291 934 246 L891 175 Q877 144 902 134 Q930 126 978 206 Q1012 190 1022 191 C1046 195 1100 218 1132 225 Q1157 232 1150 274 Q1178 296 1160 319 L1152 354 L1143 437 L1184 539 Q1240 563 1236 666 L1253 724Z");
  const bag = new Path2D("M1613 250 C1556 135 1527 17 1815 10 Q2150 0 2031 251 Q2071 279 2061 352 C2121 591 2108 699 2001 709 L1611 710 Q1476 708 1571 353 Q1557 280 1613 250Z");
  const rim = new Path2D("M1510 254 Q1550 391 1642 314 Q1816 375 2011 318 L2053 293 L2125 241 V722 H1500Z");
  const forearm = new Path2D("M1008 0 H1350 V187 L1325 219 Q1282 185 1228 208 L1211 91 L1206 58 L1171 56 L1144 49 L1102 45 L1064 39 L1008 35Z");
  const head = new Path2D("M0 0 H710 V328 L598 318 L499 289 L397 295 L315 312 L213 310 L0 290Z");
  function create(g, art, quality) {
    const ratio = g.canvas.width / 1280;
    const back = document.createElement("canvas");
    back.width = 640;
    back.height = 360;
    const depth = back.getContext("2d", { alpha: false });
    const hero = Traveller.create();
    const world = { area: "road", quality, clean: true, print: true, x: 400 };
    const book = { lastNight: true, spot: { id: "letter", kind: "letter", depth: 0 },
      answer: Tale.respond(Tale.start()), pose: 1, zoom: 1, depth: 1, clock: 8 };
    function layer(x, y, scale, angle, render) {
      g.save();
      g.translate(x, y);
      g.scale(scale, scale);
      g.rotate(angle);
      render();
      g.restore();
    }
    function crop(path, render, outside = false) {
      g.save();
      if (outside) {
        const mask = new Path2D(path);
        mask.rect(-1000, -1000, 5000, 5000);
        g.clip(mask, "evenodd");
      } else g.clip(path);
      render();
      g.restore();
    }
    function box(x, y, w, h, r, paper, line, width = 1) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      if (paper) { g.fillStyle = paper; g.fill(); }
      if (line) { g.strokeStyle = line; g.lineWidth = width; g.stroke(); }
    }
    function ink(text, x, y, size, color = "#664632") {
      g.textAlign = "center";
      g.fillStyle = color;
      g.font = '600 ' + size + 'px "Kaiti SC","KaiTi","Noto Serif CJK SC",serif';
      g.fillText(text, x, y);
    }
    function glow(x, y, r, color) {
      const light = g.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, color);
      light.addColorStop(1, "#fff2c800");
      g.fillStyle = light;
      g.fillRect(x-r, y-r, r*2, r*2);
    }
    function shadow(blur) {
      g.shadowColor = "#401e1e66";
      g.shadowBlur = blur * ratio;
      g.shadowOffsetY = blur * ratio * 0.65;
    }
    function petal(r) {
      g.fillStyle = "#ffe6e5";
      g.beginPath();
      g.moveTo(0,0);
      g.bezierCurveTo(-r, -r*.55, -r*.38, -r*1.45, 0, -r);
      g.bezierCurveTo(r*.3,-r*1.46, r*.72,-r*.54,0,0);
      g.fill();
      g.strokeStyle = "#ee9e9b96";
      g.lineWidth = r * .07;
      g.stroke();
    }
    function breeze(t, rush) {
      for (let i = 1; i < 25; i++) {
        const a = t * (i%3 + 2) * .42 + i * 77;
        const x = (i*175 + a*64 + rush*1190) % 1460 - 90;
        const y = (147*i + a*44) % 920 - 90 + sin(a)*50;
        layer(x, y, 1, a*.74, () => {
          g.scale(.28 + .8*Math.abs(sin(a*.85)), 1);
          petal(5 + i%6*2 + 26 * sin(rush*PI));
        });
      }
    }
    function portrait(slot, x, y, scale, t, lift = 0) {
      const left = slot * 724;
      const sprite = () => g.drawImage(art.dawn, left, 0, 724, 724, left, 0, 724, 724);
      const laugh = (slot === 1 && t > 58.65) ? Math.abs(sin(9*t)) * 6 : 0;
      layer(x, y + 3*sin(t*2.5) - laugh, scale, .006*sin(2*t), () => {
        g.translate(-left - 362, 0);
        if (slot === 0) {
          // The pack and the shoulders rise together, independently of the hat.
          const pull = 19*lift + 2*sin(t*3);
          layer(0, -pull, 1, 0, () => crop(head, sprite, true));
          layer(0, -pull*.32, 1, 0, () => crop(head, sprite));
        } else if (slot === 1) {
          // Elbow stays planted in the rolled cuff as she adds a little height.
          crop(forearm, sprite, true);
          layer(1269, 182, 1, .16*lift, () => {
            g.translate(-1269, -182);
            crop(forearm, sprite);
          });
        } else sprite();
      });
    }
    const hand = (path, left) => crop(path, () => {
      g.drawImage(art.packing, left, 0, 724, 724, left, 0, 724, 724);
    });
    function grasp(x, y, size, angle, flip = false) {
      layer(x, y, size, angle, () => {
        if (flip) g.scale(-1, 1);
        g.translate(-902, -152);
        hand(pinch, 724);
      });
    }
    function map(t) {
      const up = ramp(t, 17.1, 17.96), out = ramp(t, 28.05, 29.77);
      const u = ramp(t, 24, 28.9);
      layer(628 - u*62, 355 + 710*(1-up) + out*840 + u*114 + 4*cos(t*2),
        .88 + .3*u, -.045 + .04*u, () => {
          shadow(28);
          box(-506, -345, 1012, 687, 19, "#6a3c2c","#b08154",6);
          shadow(0);
          box(-493, -336, 986, 668, 13, "#e1c69a","#925835",3);
          g.drawImage(art.atlas, -485, -330, 970, 650);
          const spine = g.createLinearGradient(-28,0,26,0);
          spine.addColorStop(0,"#84623c00");
          spine.addColorStop(.48,"#63422a6e");
          spine.addColorStop(1,"#ffffe000");
          box(-28,-329,55,649,0,spine);
          const points = [[18.25,-258,198],[19.85,-257,166],[21.46,376,-53],[23.4,-374,-79],[24.75,-354,-98],[27.2,68,-267]];
          g.beginPath();
          g.moveTo(-257, 166);
          g.bezierCurveTo(14, 122, 358, 140, 376, -53);
          g.bezierCurveTo(202, -5, -72, 63, -374, -79);
          g.quadraticCurveTo(-155, -129, 68, -267);
          g.setLineDash([7,9]);
          g.lineWidth = 3;
          g.strokeStyle = "#794128ac";
          g.stroke();
          g.setLineDash([]);
          for (const [at, x, y, label] of [[19,-257,166,"春谷"],[20.8,376,-53,"夏屿"],
            [22.6,-374,-79,"秋穗原"],[25.9,68,-267,"冬灯岭"]]) {
            g.save();
            g.globalAlpha = .56 + .44*ramp(t,at,at+.5);
            box(x-56,y-19,112,38,19,"#fffbdf","#9c6345",1.5);
            ink(label,x,y+8,21);
            g.restore();
          }
          const i = points.findLastIndex(p => t >= p[0]);
          if (i >= 0) {
            const [a,x,y] = points[i], [b,tx,ty] = points[i+1] ?? [99,x,y];
            const v = ramp(t,a,b);
            layer(lerp(x, tx, v), lerp(y,ty,v)+28 + 540*(1-ramp(t,18.25,19.59)) +
              550*ramp(t,27.65,28.57) + 37*sin(v*PI), .99, -.19 - lerp(x,tx,v)*.00038, () => {
              g.translate(-322,-24);
              hand(point, 0);
            });
          }
        });
    }
    // Hand-lettered recipient. The address lines below stay empty.
    const name = new Path2D("M-58 -15 Q-56 0 -57 18 M-58 -14 L-44 -17 L-45 15 M-57 -1 L-46 -4 M-57 14 L-45 11 M-41 -8 Q-30 -12 -12 -13 M-23 -27 Q-24 -12 -22 20 Q-21 27 -31 17 M-39 -1 L-33 6 M3 -9 L3 15 L23 9 L23 -6 M14 -23 L12 11 M34 -15 L57 -18 M35 -26 L31 -4 L59 -8 Q58 13 54 20 Q53 26 43 17 M26 7 L48 2");
    function face() {
      const sheet = g.createLinearGradient(-230, -144, 206, 155);
      sheet.addColorStop(0, "#fdf6de");
      sheet.addColorStop(.55, "#fffce8");
      sheet.addColorStop(1, "#ecd2a2");
      box(-244,-147,488,294,6,sheet,"#a36d45",2);
      box(-229,-132,458,264,3,null,"#bd8e62");
      box(-213,-114,183,226,1,"#fffdf3","#d4ac79");
      g.save();
      g.beginPath();
      g.rect(-207,-108,171,215);
      g.clip();
      g.drawImage(art.sky,-281,-113,440,151);
      g.drawImage(art.peaks,-327,-65,605,134);
      g.drawImage(art.lake,-451,51,521,75);
      g.drawImage(art.blossoms,-212,-108,250,135);
      g.drawImage(art.sail,-101,45,35,30);
      g.restore();
      ink("明 信 片",98,-87,17,"#a67752");
      for (const y of [9,56,101]) box(1,y,204,1,0,"#c19b76");
      g.strokeStyle = "#483025";
      g.lineWidth = 3.05;
      g.lineCap = g.lineJoin = "round";
      layer(96,-23,1,-.025,()=>g.stroke(name));
    }
    function ticket() {
      shadow(9);
      box(-204,-77,408,154,8,"#ffe7ac","#a96a38",2);
      shadow(0);
      box(-194,-66,388,132,3,null,"#98603e",2);
      box(-185,-59,368,42,1,"#226560");
      ink("四 季 岛 铁 道　·　湖 光 号",0,-31,19,"#fff2c9");
      ink("春谷站　→　离岛码头",0,23,27);
      ink("10 : 10　　　临湖站台",0,52,17);
    }
    const colors = ["#d88051","#4f837a","#b09448","#b35740"];
    function cards(fan, slip = 0) {
      // Eleven edges and the unposted first card, rotating about the grip.
      for (let i = 11; i > 0; i--) {
        layer(i*1.4 - 7*fan*i, 148 + i*.97, 1, -.067*i*fan, () => {
          box(-244,-295,488,294,6,"#e6c68e","#926545",1.6);
          box(-237,-288,474,277,4,"#fff3d0",colors[i%4],3);
          box(-225,-274,30,22,3,colors[i%4]);
        });
      }
      layer(slip*30, -slip*43, 1, .05*slip, face);
    }
    function correspondence(t, stack) {
      const focus = stack ? 0 : ramp(t,9.05,11.28) * (1-.83*ramp(t,13.3,16.9));
      const fan = stack ? ramp(t,43.12,46.26) * (1-ramp(t,47.20,48.21)) : 0;
      const slide = ramp(t,46.05,46.94) * (1-ramp(t,47.06,47.70));
      const enter = stack ? ramp(t,42.68,43.25) : ramp(t,5.9,6.77);
      const leave = stack ? ramp(t,48.04,48.62) : ramp(t,16.80,17.58);
      const x = 645 - 158*focus + 124*fan;
      layer(x + 6*sin(t), 355 + 5*sin(t*2.3) + 632*(1-enter + leave),
        1.19 + .72*focus + .15*fan, -.115 + .14*focus + .02*cos(1.4*t), () => {
          if (!stack) {
            layer(-165, -135 - 15*sin(t) + 102*focus, .93, -.13, ticket);
          }
          shadow(12);
          box(-244,-147,493,302,5,"#ac7e54");
          shadow(0);
          if (stack) cards(fan,slide);
          else face();
          grasp(178 + 29*slide, 65 - 40*slide, .59, .04+.08*slide);
          grasp(-197 - 99*fan, 64 + 19*fan, .6, -.12, true);
        });
    }
    function packing(t) {
      const fold = ramp(t,49.88,50.89);
      const drop = ramp(t,48.48,49.93);
      layer(643, 343 + 555*(1-ramp(t,48.18,48.71)) + 590*ramp(t,51.09,51.62)
        + sin(PI*ramp(t,50.85,51.09))*8, 1.06, -.035, () => {
        g.translate(-1816,-312);
        // The flap rotates around the hinge. The cards pass behind the front lip.
        crop(new Path2D("M1490 240 H2130 V724 H1490Z"), () => hand(bag,1448));
        layer(1816,243,1,0, () => {
          g.scale(1, cos(PI*fold));
          g.translate(-1816,-243);
          crop(new Path2D("M1480 0 H2160 V249 H1480Z"), () => hand(bag,1448));
        });
        if (fold === 0) {
          layer(1812, 112 + drop*408, .77, .08*(1-drop), () => cards(.02));
          crop(rim, () => hand(bag,1448));
        } else if (fold > .5) {
          layer(1816,434,1,0, () => {
            g.scale(1,2*fold-1);
            g.drawImage(art.packing,1763,395,107,216,-53,-71,107,216);
          });
        }
        const press = ramp(t,49.67,50.56);
        grasp(1942 - 97*press + 267*ramp(t,50.96,51.36), 62 + 346*drop
          - 217*sin(press*PI) + 57*press, .88, -.13);
      });
    }
    function draw(t, drift, cover, waiting) {
      const night = t >= 39.45 && t < 42.86;
      const pan = cover ? 1 : ramp(t, .55, 3.23);
      const walk = t >= 66.28;
      const pullBack = ramp(t,69.69,74.04);
      const far = ramp(t,27.72,31.77) * (1-ramp(t,36.32,38.59));
      const clock = t + drift;
      const rush = ramp(t,70.8,72.01);
      const close = !night && !walk && far === 0 && pan === 1;
      let lens = {
        zoom: 3.15 - 1.65 * pan + .13*sin(.46*t) + .58*far,
        x: 568 + 50*pan + 60*sin(.35*t) + 247*far,
        y: 470 - 102*pan + 32*sin(.51*t) - 173*far,
      };
      let actor = null;
      if (night) {
        book.clock = 8 + (t - 39.45);
        book.zoom = 1 - ramp(t,42.40,42.86);
        lens = { zoom: 2.46, x: 437, y: 511 };
        actor = hero;
      }
      if (walk) {
        // Keep the walk phase attached to physical distance right up to the rest pose.
        const start = 66.42, end = 71.53;
        const d = ramp(t,start,end) * 212;
        world.x = 188 + d;
        actor = { ...hero, amount: ramp(t,start,start+.64)*(1-ramp(t,end-.52,end)), phase: d/104%1 };
        lens = { zoom: 2.09 - pullBack*1.09, x: lerp(world.x+140,640,pullBack), y: lerp(504,360,pullBack) };
      }
      if (cover) lens = { zoom: 1.28, x: 624 + 18*sin(drift*.15), y: 336 };
      // Keep the frustum inside the painted layer during the entire pullback.
      lens.x = Math.max(640/lens.zoom, Math.min(1280-640/lens.zoom, lens.x));
      lens.y = Math.max(360/lens.zoom, Math.min(720-360/lens.zoom, lens.y));
      g.save();
      g.setTransform(ratio,0,0,ratio,0,0);
      const worldTime = walk ? Math.max(0, t-66.28) : clock;
      Spring.draw(close ? depth : g, art, 0, worldTime, world, actor, night ? book : null, lens);
      g.setTransform(ratio,0,0,ratio,0,0);
      if (close) {
        g.drawImage(back,0,0,1280,720);
        box(0,0,1280,720,0,"#1b455637");
      }
      if (!night && !walk) {
        glow(110, 115, 678, "#ffe7a6a9");
        glow(577,393,378,"#fffad240");
        if (!cover && t < 3.47) {
          glow(500+pan*72,348+pan*200,252,"#fff8c8c9");
          for (let i=0; i<66; i++) {
            const y = (i*773)%315;
            g.fillStyle = "rgba(255,250,204," + ((1-pan)*(.52+.43*cos(i*5+t*5))) + ")";
            g.fillRect(520+(y+.7)*sin(i*73+.07*t),302+y,6+i%12,3);
          }
        }
      }
      if (cover) portrait(0,916,58,1.14,clock,.2*sin(clock));
      else if (t < 6.42 && t > 1.64) {
        g.globalAlpha = ramp(t,1.64,2.85) * (1-ramp(t,5.73,6.42));
        portrait(0, 512 + 34*cos(t), 58 + (1-pan)*60, 1.11, t,
          ramp(t,3.63,4.27)*(1-ramp(t,4.53,5.32)));
        g.globalAlpha = 1;
      }
      if (t > 5.9 && t < 17.58) correspondence(t,false);
      if (t > 17.1 && t < 29.77) map(t);
      if (t > 36.49 && t < 39.45) {
        g.globalAlpha = ramp(t,36.49,37.29);
        layer(639, 325 + 220*(1-g.globalAlpha), 1.37, -.09, () => {
          cards(.08);
          grasp(-196, 79, .68, -.08, true);
        });
        g.globalAlpha = 1;
      }
      if (t >= 42.86 && t < 48.62) correspondence(t,true);
      if (t >= 48.18 && t < 51.62) packing(t);
      if (t >= 51.36 && !walk) {
        const toward = ramp(t,61.86,62.3);
        if (t > 62.05 && t < 65.56) {
          // Her eyeline leads to the face of the clock, never a running train.
          const zoom = ramp(t,62.05,63.36) * (1-ramp(t,64.73,65.56));
          g.globalAlpha = zoom;
          layer(910, 264, .81+zoom*.38, 0, () => g.drawImage(art.stop,-581,-200,1480,595));
          g.globalAlpha = 1;
        }
        const slot = t < 53.96 || t > 65.36 ? 0 : toward > .24 ? 2 : 1;
        const lift = slot === 1 ? ramp(t,54.72,55.64) * (1-ramp(t,58.1,59.55)) :
          ramp(t,65.42,65.85);
        g.globalAlpha = ramp(t,51.36,51.86)*(1-ramp(t,65.99,66.28));
        portrait(slot, 578-249*toward + 19*sin(t*1.44), 68-18*lift+13*sin(t*1.14), 1.09,t,lift);
        g.globalAlpha = 1;
      }
      if (cover || t < 4.35) {
        const open = cover ? .83 : ramp(t,.75,3.98);
        g.drawImage(art.blossoms,-41-open*425, -22-open*205+7*cos(clock), 1186,574);
      }
      if (cover || (t >= 51.36 && t < 65.9))
        g.drawImage(art.blossoms, -41, -21+8*sin(clock), 532,251);
      if (!night && pullBack < 1) {
        g.globalAlpha = 1-pullBack;
        breeze(clock,rush);
        g.globalAlpha = 1;
      }
      if (!cover && t < .98) {
        g.globalAlpha = 1-ramp(t,0,.98);
        g.fillStyle = "#000";
        g.fillRect(0,0,1280,720);
      }
      g.restore();
    }
    return { draw };
  }
  return { create };
})();
