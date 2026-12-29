"use strict";
const Panorama = (() => {
  // Water rectangles in panorama pixels. Their edges avoid the shore, rails and boats.
  const views = {
    ...Shores.vistas,
    lake: {
      title: "湖滨 · 倚栏看湖",
      asset: "view-lake",
      water: [[195, 610, 845, 746], [520, 740, 1340, 819], [1330, 596, 1985, 711], [1870, 547, 2280, 621]],
      sails: [{ x: 1470, y: 557, size: 28, range: 124, speed: .12 }],
    },
    summit: {
      title: "山坡 · 远望四季湖",
      asset: "view-summit",
      water: [[245, 460, 490, 570], [575, 572, 1000, 674], [910, 660, 1215, 785], [1610, 574, 2040, 681], [1900, 668, 2260, 766]],
      sails: [{ x: 905, y: 601, size: 26, range: 105, speed: .10 }, { x: 1760, y: 680, size: 20, range: 97, speed: .08 }],
    },
    pier: {
      title: "旧码头 · 栈桥听水",
      asset: "view-pier",
      water: [[170, 538, 930, 639], [303, 685, 575, 777], [615, 665, 1230, 762], [1585, 594, 2170, 690]],
      sails: [],
      paper: "view-paper",
    },
  };
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const fraction = (n) => n - Math.floor(n);

  function enter(spot, image, companion, paper) {
    const { water, sails } = views[spot];
    const glints = water.flatMap(([left, top, right, bottom], i) =>
      Array.from({ length: 16 }, (_, j) => {
        const k = j + i * 16 + 1;
        return {
          x: left + (right - left) * fraction(k * .618034),
          y: top + (bottom - top) * fraction(k * .754878),
          width: 3 + fraction(k * .414214) * 15,
          phase: k * 2.39996,
        };
      }));
    const petals = Array.from({ length: 18 }, (_, i) => ({
      x: fraction((i + 1) * .618034) * image.naturalWidth,
      y: fraction((i + 1) * .414214) * 680,
      size: 2 + fraction((i + 1) * .754878) * 4,
      phase: i * 2.39996,
    }));
    return { spot, image, companion, paper, water, sails, glints, petals, angle: 0, target: 0, time: 0 };
  }

  function pan(view, value) {
    view.target = clamp(value, -1, 1);
  }

  function step(view, dt, still) {
    view.time += dt;
    // The glance begins only once the camera has found his face.
    if(view.angle>.63) view.lookTime=(view.lookTime||0)+dt;
    else if(view.angle<.39) view.lookTime=0;
    view.angle = still
      ? view.target
      : view.angle + (view.target - view.angle) * (1 - Math.exp(-7 * dt));
  }

  function ripples(ctx, view) {
    const { time, image } = view;
    for (const [i, [left, top, right, bottom]] of view.water.entries()) {
      const width = right - left;
      const height = bottom - top;
      for (let row = 0; row < 4; row++) {
        const phase = time * (1 + row * .23) + i * 1.84 + row * 2.4;
        const y = top + (row + 1) * height / 5;
        const offset = Math.sin(phase) * (3 + row);
        const band = Math.min(5, height / 14);
        ctx.globalAlpha = .18 + (1 + Math.cos(phase)) * .11;
        ctx.drawImage(image, left + 9 + offset, y, width - 18, band, left + 9, y, width - 18, band);
      }
    }
    ctx.fillStyle = "#edfff0";
    for (const light of view.glints) {
      const wave = Math.sin(time * 1.3 + light.phase);
      ctx.globalAlpha = Math.max(0, wave - .06) ** 2 * .45;
      ctx.beginPath();
      ctx.ellipse(light.x + wave * 4, light.y, light.width * (.55 + wave * .25), .72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function wake(ctx, x, y, width, height, time, alpha) {
    for (let ring = 0; ring < 3; ring++) {
      const progress = fraction(time * .62 + ring / 3);
      ctx.globalAlpha = alpha * (1 - progress);
      ctx.strokeStyle = "#e3fff0";
      ctx.lineWidth = 1.3 - progress * .7;
      ctx.beginPath();
      ctx.ellipse(x, y + progress * 4, width * (.35 + progress), height * (.45 + progress), 0, .07, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function boats(ctx, view, time) {
    for (const sail of view.sails) {
      const { size } = sail;
      const x = sail.x + Math.sin(time * sail.speed) * sail.range;
      const y = sail.y + Math.sin(time * 1.8) * 1.3;
      ctx.save();
      ctx.translate(x, y);
      wake(ctx, 0, 1, size * 1.18, size * .12, time, .60);
      const tilt = Math.sin(time * 1.18) * .039;
      ctx.rotate(tilt);
      ctx.fillStyle = "#655050";
      ctx.beginPath();
      ctx.moveTo(-size * .67, -3);
      ctx.lineTo(size * .58, -3);
      ctx.lineTo(size * .38, 2);
      ctx.lineTo(-size * .48, 2);
      ctx.fill();
      ctx.fillStyle = "#ffefcb";
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.quadraticCurveTo(-size * .2, -size * .46, -size * .61, -6);
      ctx.lineTo(-2, -6);
      ctx.fill();
      ctx.fillStyle = "#fff8df";
      ctx.beginPath();
      ctx.moveTo(2, -size * .88);
      ctx.quadraticCurveTo(size * .25, -size * .49, size * .48, -6);
      ctx.lineTo(2, -6);
      ctx.fill();
      ctx.restore();
    }
    if (view.paper) {
      const x = 371 + Math.sin(time * .27) * 47;
      const y = 714 + Math.sin(time * .38) * 8 + Math.sin(time * 1.9) * 2;
      wake(ctx, x, y, 43, 8, time, .70);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 1.07) * .085);
      ctx.drawImage(view.paper, -49, -45, 100, 50);
      ctx.restore();
    }
  }

  function blossoms(ctx, view) {
    for (const petal of view.petals) {
      const drift = view.time * (5 + petal.size);
      const x = (petal.x + drift) % view.image.naturalWidth + Math.sin(view.time * .64 + petal.phase) * 15;
      const y = ((petal.y + drift * 1.26) % 850) - 28;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(petal.phase + view.time * .54);
      ctx.globalAlpha = .50 + Math.sin(view.time + petal.phase) * .15;
      ctx.fillStyle = "#ffd9e4";
      ctx.beginPath();
      ctx.moveTo(petal.size, 0);
      ctx.bezierCurveTo(0, -petal.size * .92, -petal.size * 1.45, -.6, -petal.size * .8, .7);
      ctx.quadraticCurveTo(0, petal.size * .75, petal.size, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  function layout({width,height}, view) {
    // Start at the established composition and reveal the new painting on the right.
    const shore = views[view.spot].shore;
    const scale = height / view.image.naturalHeight * (shore ? 1.32 : 1.115);
    const halfWidth = width / (2 * scale);
    const center = shore ? view.image.naturalWidth / 2 : 836;
    const edge = view.angle < 0 ? halfWidth : view.image.naturalWidth - halfWidth;
    const sourceX = center + (edge - center) * Math.abs(view.angle);
    const left = width / 2 - sourceX * scale;
    const top = shore ? 0 : height - scale * view.image.naturalHeight;
    return {left, top, scale};
  }

  function paint(ctx, view, still, backdrop) {
    const {width,height}=ctx.canvas;
    const shore=views[view.spot].shore;
    const {left,top,scale}=layout(ctx.canvas,view);
    const time = still ? 0 : view.time;

    ctx.drawImage(backdrop || view.image, left, top, view.image.naturalWidth * scale, view.image.naturalHeight * scale);
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    if (shore) {
      ctx.scale(view.image.naturalWidth / Shores.width, view.image.naturalHeight / 720);
      Skies.landscape(ctx,views[view.spot].asset,time,0,view.skyAmount,!!backdrop);
      ShoreLife.scene(ctx,views[view.spot].asset,time,0,true,view.beacon ? 1 : 0);
      Weather.paint(ctx, views[view.spot].asset, time, 0, true, true);
    } else if (!still) ripples(ctx, view);
    boats(ctx, view, time);
    if (!still && !shore) blossoms(ctx, view);
    ctx.restore();

    if (view.birds) Birds.paint(ctx,view);
    if (view.companion && !view.search) {
      const image = view.companion;
      const season=Shores.ports.indexOf(Shores.port(views[view.spot].asset));
      const stay=still?(view.angle>.63?1:0):view.lookTime||0;
      const ease=x=>Journey.ease(clamp(x,0,1));
      const meet=ease((stay-.17)/.65);
      const come=season===3?meet:0;
      const glance=season===1?ease((stay-.28)/.26)*(1-ease((stay-1.26)/.45)):0;
      const smile=season===2?meet:0;
      const portraitHeight = height * (.88+.075*come);
      const portraitWidth = portraitHeight * image.naturalWidth / image.naturalHeight;
      // A nearby subject sweeps across the frame faster than the distant shoreline.
      const x = width * (1.29 - .60 * view.angle - .108*come);
      const y = height * .20 + Math.sin(time * 1.35) * height * .0018;
      ctx.save();
      ctx.translate(x,y-height*(.038*come+.008*smile));
      ctx.scale(portraitWidth/image.naturalWidth,portraitHeight/image.naturalHeight);
      ctx.translate(225,480);
      ctx.rotate(.023*glance-.03*smile+.041*come);
      ctx.translate(-225,-480);
      ctx.drawImage(image,0,0);
      if(glance>0) {
        // Move just the iris, clipped at the lower and upper lids.
        ctx.save();ctx.globalAlpha=glance;
        ctx.beginPath();ctx.moveTo(115,156);ctx.quadraticCurveTo(124,152,135,160);
        ctx.lineTo(116,170);ctx.closePath();ctx.clip();
        ctx.fillStyle="#f9e1cb";ctx.fillRect(114,154,24,17);
        const px=119+5*glance;
        ctx.fillStyle="#603518";ctx.beginPath();ctx.ellipse(px,161,4.6,8,0,0,7);ctx.fill();
        ctx.fillStyle="#231716";ctx.beginPath();ctx.ellipse(px,160,2.6,5,0,0,7);ctx.fill();
        ctx.fillStyle="#ffefd3";ctx.fillRect(px-2,158,2,2);ctx.restore();
      }
      if(smile>0){
        ctx.save();ctx.globalAlpha=smile*.77;ctx.strokeStyle="#793c27";ctx.lineWidth=2.4;
        ctx.beginPath();ctx.moveTo(86,230);ctx.quadraticCurveTo(107,230,118,220);ctx.stroke();
        ctx.fillStyle="#de685734";ctx.beginPath();ctx.ellipse(145,191,24,10,-.22,0,7);ctx.fill();
        ctx.restore();
      }
      if(!still){
        ctx.translate(124,163);ctx.scale(-1,1);
        Traveller.eyelid(ctx,Traveller.blink(time,true),0,0,1.85);
      }
      ctx.restore();
    }
  }

  return { views, enter, pan, step, layout, paint };
})();
