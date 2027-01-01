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
  // Packing sheet, in painted coordinates. The strap, its single stud and the
  // whole brass frame belong to the front pocket, even when the lid moves.
  const pocket = new Path2D("M1613 249 Q1660 233 1816 238 Q1990 235 2021 248 C2070 283 2065 294 2060 352 C2074 414 2101 452 2089 542 Q2110 627 2066 679 Q2056 709 1988 709 L1614 709 Q1573 708 1558 673 Q1515 625 1546 514 C1536 443 1572 391 1572 351 L1571 303 Q1574 281 1613 249Z");
  const rim = new Path2D("M1556 289 C1572 333 1711 348 1816 348 C1940 348 2051 331 2069 294 V724 H1520Z");
  const curve = "M1614 251 C1606 220 1570 187 1570 140 C1570 64 1651 23 1757 14 C1840 5 1966 9 2027 50 C2108 116 2038 183 2019 251";
  const lining = new Path2D(curve + " Q1994 240 1816 241 Q1652 239 1614 251Z");
  const outerLid = new Path2D(curve + " C2010 282 1624 282 1614 251Z");
  // A second contour just inside the stitches, with room for the rounded spine.
  const hide = new Path2D("M1621 243 C1600 209 1585 182 1585 140 C1585 73 1657 40 1757 30 C1840 21 1962 25 2016 62 C2083 115 2025 188 2009 243 L2025 248 V282 H1600 V240Z");
  const sleeve = new Path2D("M1001 721 L1252 721 Q1275 865 1284 1010 H1019 Q1025 898 1001 721Z");
  const clasp = new Path2D("M1787 426 L1788 408 Q1788 400 1794 400 L1841 400 Q1848 400 1848 410 L1848 426 Q1865 428 1865 447 L1865 493 Q1865 512 1849 513 L1849 580 Q1849 605 1819 623 Q1787 609 1787 579 L1787 513 Q1771 511 1771 493 L1771 447 Q1771 431 1787 426Z");
  const forearm = new Path2D("M1008 0 H1350 V187 L1325 219 Q1282 185 1228 208 L1211 91 L1206 58 L1171 56 L1144 49 L1102 45 L1064 39 L1008 35Z");
  function create(g, art, quality, cache=true) {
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
    // Only three soft light profiles occur in the film. Build small, immutable
    // textures once. A lost surface falls back to the analytical gradient.
    const lights = new Map();
    function glow(x, y, r, color) {
      function paint(ctx, u, v, radius) {
        const light = ctx.createRadialGradient(u, v, 0, u, v, radius);
        light.addColorStop(0, color);
        light.addColorStop(1, "#fff2c800");
        ctx.fillStyle = light;
        ctx.fillRect(u-radius, v-radius, radius*2, radius*2);
      }
      if (!lights.has(color)) {
        let image = null;
        if (typeof OffscreenCanvas !== "undefined") {
          try {
            const canvas = new OffscreenCanvas(320,320);
            const ctx = canvas.getContext("2d");
            if (ctx && canvas.transferToImageBitmap) {
              paint(ctx,160,160,160);
              if (!ctx.isContextLost?.()) image = canvas.transferToImageBitmap();
            }
          } catch { /* Optional acceleration. */ }
        }
        lights.set(color,image);
      }
      const image = lights.get(color);
      if (image) g.drawImage(image,x-r,y-r,r*2,r*2);
      else paint(g,x,y,r);
    }
    // The wide shots omit the blue filter. Their two stationary pools
    // end at x=955. Keep only the pass for the current kind of shot.
    // The moving flare is always drawn separately, following the camera.
    let lightPass, filtered;
    function sunlight(close) {
      if (close) box(0,0,1280,720,0,"#1b455637");
      glow(110,115,678,"#ffe7a6a9");
      glow(577,393,378,"#fffad240");
    }
    function rendered(width,height,paint) {
      if (!cache || typeof OffscreenCanvas==="undefined") return null;
      const main=g;
      try {
        const surface=new OffscreenCanvas(width*ratio,height*ratio);
        g=surface.getContext("2d",{willReadFrequently:true});
        if (g && surface.transferToImageBitmap) {
          g.scale(ratio,ratio);
          paint();
          if (!g.isContextLost?.()) return surface.transferToImageBitmap();
        }
      } catch (error) {
        if (!(error instanceof DOMException)) throw error;
      } finally {g=main;}
      return null;
    }
    function light(close) {
      const width=close?1280:956;
      if (filtered!==close) {
        lightPass?.close();
        filtered=close;
        lightPass=rendered(width,720,()=>sunlight(close));
      }
      if (lightPass) g.drawImage(lightPass,0,0,width,720);
      else sunlight(close);
    }
    // Keep the map cover and its soft shadow together. The printing, labels
    // and moving hand still use the camera's full resolution.
    let coverImage;
    function coverBoard(blur) {
      shadow(blur);
      box(-506,-345,1012,687,19,"#6a3c2c","#b08154",6);
    }
    function mapCover() {
      if (coverImage===undefined) {
        coverImage=rendered(1200,900,()=>{
          g.translate(600,450);
          coverBoard(30);
        });
      }
      if (coverImage) g.drawImage(coverImage,-600,-450,1200,900);
      else {
        g.save();
        coverBoard(28);
        g.restore();
      }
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
          // Keep a continuous silhouette from the hat to the waist. Pivot at the
          // belt as she straightens under the pack, never across the neck.
          layer(392, 603 - 14*lift, 1, -.025*lift, () => {
            g.translate(-392, -603);
            sprite();
          });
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
    function grasp(x, y, size, angle, flip = false, extend = false) {
      layer(x, y, size, angle, () => {
        if (flip) g.scale(-1, 1);
        g.translate(-902, -152);
        // The reaching wrist can cross the frame diagonally. Continue the coat
        // past the cropped cuff, using only cloth from below the turned hem.
        if (extend) crop(sleeve, () => {
          g.translate(1001, 721);
          g.transform(1, 0, -.26, -7.2, 0, 0);
          g.drawImage(art.packing, 1004, 681, 236, 42, 0, 0, 262, 42);
        });
        hand(pinch, 724);
      });
    }
    function map(t) {
      const up = ramp(t, 17.1, 17.96), out = ramp(t, 28.05, 29.77);
      const u = ramp(t, 24, 28.9);
      layer(628 - u*62, 355 + 710*(1-up) + out*840 + u*114 + 4*cos(t*2),
        .88 + .3*u, -.045 + .04*u, () => {
          mapCover();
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
      const leave = stack ? ramp(t,47.91,48.32) : ramp(t,16.80,17.58);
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
    function foldLid(fold) {
      const angle = PI*fold;
      const tilt = cos(angle);
      // The free edge swings towards the lens, then tucks behind the fixed
      // hardware. Only the lining faces us until the lid is edge-on.
      // The bound edge keeps its thickness even at ninety degrees.
      if (Math.abs(tilt) < .22) {
        const y = 247 - 232*tilt;
        box(1574, y - 3, 484, 7, 3, "#8a4725", "#502815");
        box(1581, y - 2, 470, 2, 1, "#da9b64");
      }
      if (Math.abs(tilt) < .001) return;
      layer(1816, 247, 1, 0, () => {
        g.scale(1+.045*sin(angle), tilt);
        g.translate(-1816, -247);
        if (tilt > 0) return hand(lining,1448);
        g.save();
        shadow(13 - 7*fold);
        g.fillStyle = "#542713";
        g.fill(outerLid);
        g.restore();
        // Use the original rolled edge and thread. The outer face is cut
        // from plain hide so the lining's hinges and stud stay on the inside.
        crop(outerLid, () => {
          g.drawImage(art.packing, 1565, 0, 510, 251, 1565, 0, 510, 251);
          crop(hide, () => {
            g.drawImage(art.packing, 1592, 60, 450, 139, 1580, 20, 482, 262);
            const shade = g.createLinearGradient(0, 30, 0, 276);
            shade.addColorStop(0, "#51200e41");
            shade.addColorStop(.78, "#ffc47719");
            shade.addColorStop(.91, "#ffdf9e41");
            shade.addColorStop(1, "#542311ab");
            g.fillStyle = shade;
            g.fill(hide);
          });
        });
      });
    }
    function packing(t,contents) {
      const drop = ramp(t,48.48,49.83);
      const reach = ramp(t,49.49,50.02);
      const fold = ramp(t,50.02,50.77);
      const focus = ramp(t,50.12,50.83);
      const press = ramp(t,50.69,50.85)*(1-ramp(t,50.87,51.03));
      const release = ramp(t,50.98,51.48);
      layer(643, 343 + 788*(1-ramp(t,48.22,48.78)) + 665*ramp(t,51.14,51.62)
        - 78*focus + 4*press, 1.06 + .09*focus, -.035 + .019*focus, () => {
        g.translate(-1816,-312);
        hand(pocket,1448);
        if (fold <= .5) foldLid(fold);
        else {
          // Occlude the flap, never copy or rescale a patch of the pocket.
          crop(clasp, () => {
            foldLid(fold);
            g.save();
            g.shadowColor = "#361203a0";
            g.shadowBlur = 6*ratio;
            g.shadowOffsetY = 2*ratio;
            g.fill(clasp);
            g.restore();
          }, true);
        }
        if (drop < 1) {
          layer(1812, 112 + drop*408, .77, .08*(1-drop), contents || (() => cards(.02)));
          crop(rim, () => hand(pocket,1448));
        }
        // The thumb guides the corner, follows the arc, presses the frame at
        // the latch cue and only then peels away from the leather.
        const seat = ramp(t,50.48,50.84);
        const tx = 1942 + 54*sin(PI*reach) - 47*fold - 64*seat + 482*release;
        const ty = lerp(62 + 336*drop, 68, reach) + 179*(1-cos(PI*fold))
          + 67*seat + 6*press + 111*release;
        if (seat > 0) {
          const contact = g.createRadialGradient(tx+6,ty+11,4,tx+6,ty+11,51);
          contact.addColorStop(0, "#381507ac");
          contact.addColorStop(1, "#38150700");
          g.save();
          g.globalAlpha *= seat*(1-release);
          g.fillStyle = contact;
          g.fillRect(tx-46,ty-41,104,104);
          g.restore();
        }
        grasp(tx, ty, .91, -.16 - .51*(1-ramp(ty,78,325)) + .065*press, false, true);
      });
    }
    function draw(t, drift, cover, waiting) {
      if (coverImage && t>=29.77) {
        coverImage.close();
        coverImage=null;
      }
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
      }
      if (!night && !walk) {
        light(close);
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
      if (t >= 42.86 && t < 48.32) correspondence(t,true);
      if (t >= 48.22 && t < 51.62) packing(t);
      if (t >= 51.36 && !walk) {
        const toward = ramp(t,61.86,62.3);
        if (t > 62.05 && t < 65.56) {
          // Her eyeline leads to the face of the clock, never a running train.
          const zoom = ramp(t,62.05,63.36) * (1-ramp(t,64.73,65.56));
          g.globalAlpha = zoom;
          layer(910, 264, .81+zoom*.38, 0, () => g.drawImage(art.stop,-581,-200,1480,595));
          g.globalAlpha = 1;
        }
        const slot = t < 54.32 || t > 65.36 ? 0 : toward > .24 ? 2 : 1;
        const lift = slot === 1 ? ramp(t,54.86,55.69) * (1-ramp(t,58.1,59.55)) :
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
    function dispose() {
      for (const image of lights.values()) image?.close();
      lights.clear();
      coverImage?.close();
      coverImage=null;
      lightPass?.close();
      lightPass=null;
      back.width = 0;
    }
    // Reuse the actual flap, lining and clasp for the same pocket on day seven.
    function letter(progress,contents) {
      const at=progress<.6 ? lerp(48.79,49.85,progress/.6) : lerp(49.85,50.86,(progress-.6)/.4);
      packing(at,contents);
    }
    return { draw, dispose, letter };
  }
  return { create, point, pinch, sleeve, forearm };
})();
