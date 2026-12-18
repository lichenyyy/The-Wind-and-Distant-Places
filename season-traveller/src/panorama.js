"use strict";
const Panorama = (() => {
  // Rectangles in the painted water. Keep glints away from boats and foliage.
  const views = {
    lake: {
      title: "湖滨 · 倚栏看湖",
      asset: "view-lake",
      water: [[.11, .65, .53, .82], [.48, .74, .83, .89]],
    },
    summit: {
      title: "山坡 · 远望四季湖",
      asset: "view-summit",
      water: [[.12, .48, .30, .63], [.31, .59, .61, .78], [.51, .72, .74, .86]],
    },
    pier: {
      title: "旧码头 · 栈桥听水",
      asset: "view-pier",
      water: [[.10, .57, .65, .68], [.36, .73, .78, .83]],
    },
  };
  const limit = (n) => Math.max(-1, Math.min(1, n));
  const fraction = (n) => n - Math.floor(n);

  function enter(spot, image) {
    const view = views[spot];
    const glints = view.water.flatMap(([left, top, right, bottom], i) =>
      Array.from({ length: 20 }, (_, j) => {
        const k = j + i * 20 + 1;
        return {
          x: left + (right - left) * fraction(k * .618034),
          y: top + (bottom - top) * fraction(k * .754878),
          width: 2 + fraction(k * .414214) * 8,
          phase: k * 2.39996,
        };
      }));
    return { spot, image, glints, angle: 0, target: 0, time: 0 };
  }

  function pan(view, value) {
    view.target = limit(value);
  }

  function step(view, dt, still) {
    view.time += dt;
    view.angle = still
      ? view.target
      : view.angle + (view.target - view.angle) * (1 - Math.exp(-7 * dt));
  }

  function paint(ctx, view, still) {
    const { width, height } = ctx.canvas;
    const imageScale = Math.max(width / view.image.naturalWidth, height / view.image.naturalHeight) * 1.115;
    const w = imageScale * view.image.naturalWidth;
    const h = imageScale * view.image.naturalHeight;
    const left = (width - w) * (1 + view.angle) / 2;
    const top = height - h;

    ctx.drawImage(view.image, left, top, w, h);
    if (still) return;

    // Paint small reflections in image space so they move with the lake.
    ctx.fillStyle = "#f9ffe8";
    for (const light of view.glints) {
      const wave = Math.sin(view.time * 1.48 + light.phase);
      if (wave < .18) continue;
      ctx.globalAlpha = (wave - .18) ** 2 * .44;
      ctx.fillRect(left + light.x * w + wave * 1.8, top + light.y * h,
        light.width * (.5 + wave * .5), 1 + light.y);
    }
    ctx.globalAlpha = 1;
  }
  return { views, enter, pan, step, paint };
})();
