"use strict";
// A visit owns approach, pose, camera and exit. The passing railcar belongs
// to the valley and may finish its journey after the player walks away.
const Journey = (() => {
  const stops = [
    {
      id: "shade",
      kind: "seat",
      x: 265,
      radius: 87,
      depth: 42,
      cam: 0,
      zoom: 0,
      focus: 400,
      label: "在树下歇一会儿",
    },
    {
      id: "bench",
      kind: "seat",
      x: 1692,
      radius: 95,
      depth: 42,
      cam: 1215,
      zoom: 0,
      focus: 600,
      label: "坐在湖边长椅上",
    },
    {
      id: "lake",
      kind: "look",
      x: 1900,
      radius: 113,
      depth: 44,
      cam: 1316,
      zoom: 0.19,
      focus: 628,
      label: "倚栏看湖",
    },
    {
      id: "shop",
      kind: "flower",
      x: 2744,
      radius: 134,
      depth: 26,
      cam: 2140,
      zoom: 0.49,
      focus: 650,
      label: "向花店的铃姨问好",
    },
    {
      id: "station",
      kind: "rail",
      x: 3460,
      radius: 137,
      depth: 36,
      cam: 2720,
      zoom: 0.08,
      focus: 640,
      label: "等一班观光列车",
    },
    {
      id: "post",
      kind: "mail",
      x: 3655,
      trigger: 3678,
      radius: 80,
      depth: 52,
      cam: 2720,
      zoom: 0.54,
      focus: 975,
      label: "寄一张明信片",
    },
    {
      id: "platform",
      kind: "seat",
      x: 3836,
      radius: 75,
      depth: 53,
      cam: 2720,
      zoom: 0.13,
      focus: 1150,
      label: "在站台长椅歇脚",
    },
  ];
  const memories = {
    seat: ["长椅小憩", "一片花瓣停在膝上。我坐了一会儿，等它自己飞走。"],
    look: ["湖滨的风", "白帆越过了雪山的倒影。"],
    flower: ["遇见铃姨", "花店门前，铃姨把今早开的芍药抱给我看。"],
    peony: ["花店的赠礼", "铃姨送了一枝粉芍药。我把它别在背包上。"],
    rail: ["春谷站", "檐下的风铃响了，站台上有淡淡的木头香。"],
    train: ["湖光号", "车窗一格一格滑过，靠窗的乘客正在读书。"],
  };
  function nearest(x) {
    return stops.find((p) => Math.abs((p.trigger ?? p.x) - x) <= p.radius);
  }
  const ease = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  function begin(spot) {
    return {
      spot,
      stage: "approach",
      progress: 0,
      time: 0,
      gift: 0,
      accept: false,
      card: null,
      posting: false,
      post: 0,
      zoom: 0,
      depth: 0,
      pose: 0,
    };
  }
  const world = { train: -1 };
  const arrival = 3.8,
    departure = 8,
    clear = 12;
  function trainState() {
    if (world.train < 0) return "away";
    if (world.train < arrival) return "arriving";
    return world.train < departure ? "stopped" : "departing";
  }
  // Both camera angles observe the same train, even after leaving and
  // returning to the platform. Velocity reaches zero at both ends of the stop.
  function trainPosition(start, stop, end) {
    const t = world.train;
    if (t < 0) return null;
    const brake = Math.max(0, 1 - t / arrival);
    const drive = Math.max(0, (t - departure) / (clear - departure));
    return stop - (stop - start) * brake ** 2 + (end - stop) * drive ** 2;
  }
  function environment(dt, x) {
    if (world.train < 0) return;
    const old = trainState();
    world.train += dt;
    if (world.train >= clear) world.train = -1;
    if (Math.abs(x - 3590) < 610 && old !== trainState()) {
      if (trainState() === "stopped") SpringSound.cue("arrive");
      if (trainState() === "departing") SpringSound.cue("depart");
    }
  }
  function update(v, m, s, dt, remember) {
    const { spot } = v;
    if (v.stage === "approach") {
      // Brake with the same acceleration as free walking, including when E
      // is pressed during a sprint. Do not snap across the activation area.
      for (let left = dt; left > 1e-8; left -= 1 / 120) {
        const dx = spot.x - s.x;
        const dir =
          Math.abs(dx) > m.speed ** 2 / 4520 + 1.5 ? Math.sign(dx) : 0;
        Traveller.move(m, s, Math.min(1 / 120, left), dir, false, 3920);
        if (!dir && m.state === "idle" && Math.abs(dx) < 2.5) {
          const face = spot.id === "boat" ? -1 : 1;
          if (m.face !== face) Traveller.move(m, s, 1 / 120, face, false, 3920);
          else {
            v.stage = "enter";
            break;
          }
        }
      }
    } else if (v.stage === "enter") {
      // Finish the swing after braking. Ground position and facing stay
      // fixed while the traveller takes the short step into the scene.
      Traveller.atRest(m, dt);
      v.progress = Math.min(1, v.progress + dt / 1.12);
      if (v.progress === 1) {
        v.stage = "stay";
        if (Object.hasOwn(memories, spot.kind)) remember(spot.kind);
        if (spot.kind === "rail" && world.train < 0) {
          world.train = 0;
          SpringSound.cue("depart");
        }
      }
    } else if (v.stage === "stay") {
      v.time += dt;
      if (spot.kind === "rail" && trainState() === "stopped") remember("train");
    } else {
      if (v.progress > 0) Traveller.atRest(m, dt);
      v.progress = Math.max(0, v.progress - dt / 0.74);
      if (v.progress === 0) return false;
    }
    if (v.accept && v.stage === "stay") {
      v.gift = Math.min(1, v.gift + dt / 1.8);
      if (v.gift === 1) remember("peony");
    }
    if (v.posting && v.stage === "stay" && v.post < 1) {
      const last = v.post;
      v.post = Math.min(1, last + dt / 1.35);
      if (last < 0.77 && v.post >= 0.77 && !s.posted.includes(v.card)) {
        SpringSound.cue("post");
        // Commit the record at the instant the card passes the slot.
        remember("mail");
      }
    }
    v.depth = ease(v.progress / 0.51);
    v.pose = ease((v.progress - 0.42) / 0.58);
    v.zoom = ease(v.progress);
    return true;
  }
  function giftMotion(v) {
    if (v?.spot.id === "letter") return v.pose;
    if (v?.seq === "deliver")
      return ease(v.clock * 1.1) * (1 - ease(v.clock - 1.7)) * v.pose;
    if (v?.posting)
      return ease(v.post * 2.1) * (1 - ease((v.post - 0.74) / 0.26)) * v.pose;
    return v?.spot.kind === "flower" && v.accept
      ? ease(v.gift * 3.8) * (1 - ease((v.gift - 0.59) * 2.5)) * v.pose
      : 0;
  }
  return {
    stops,
    memories,
    nearest,
    begin,
    update,
    environment,
    world,
    trainState,
    trainPosition,
    giftMotion,
    ease,
  };
})();
