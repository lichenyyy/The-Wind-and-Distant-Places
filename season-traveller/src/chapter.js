"use strict";
// The two ends of a footpath are also used by the map and the sign painter.
const Chapter = (() => {
  const areas = {
    road: "春谷",
    pavilion: "樱花林 · 旧灯亭",
    ridge: "山坡观景台",
    quay: "南岸旧码头",
    square: "湖滨广场",
  };
  const bounds = (area) => (area === "road" ? [80, 3920] : [145, 1295]);
  const clamp = (area, x) =>
    Math.max(bounds(area)[0], Math.min(bounds(area)[1], x));
  const cam = (area, x) =>
    area === "road"
      ? Math.max(0, Math.min(2720, x - 640))
      : ((clamp(area, x) - 145) * 160) / 1150;
  const gates = [];
  function connect(from, x, to, y, title, back) {
    gates.push({ area: from, x, to, y, title });
    if (back) gates.push({ area: to, x: y, to: from, y: x, title: back });
  }
  connect("road", 1060, "pavilion", 195, "樱花林", "樱花道路");
  connect("pavilion", 1245, "ridge", 195, "登上山坡", "旧灯亭");
  connect("ridge", 1245, "road", 1060, "下山近路");
  connect("road", 1470, "quay", 195, "旧码头", "湖滨");
  connect("road", 2210, "square", 195, "湖滨广场", "湖滨");
  connect("road", 3010, "quay", 1245, "栈桥捷径", "小镇街巷");
  connect("square", 1245, "quay", 735, "去栈桥", "去广场");
  const stops = [
    ["road", "letter", 400, 47, "读十二年前的明信片", 0.45, 0],
    ["road", "xu", 3210, 96, "和老许聊聊", 0.44, 25],
    ["pavilion", "bell", 720, 155, "听一听檐下的风铃", 0.12, 38],
    ["quay", "boat", 550, 127, "陪小满放纸船", 0.31, 42],
    ["quay", "echo", 960, 129, "听湖上的回声", 0.23, 39],
    ["square", "tea", 365, 88, "在茶座歇脚", 0.36, 18],
    ["square", "neighbors", 730, 145, "在喷泉边停留", 0.26, 18],
    ["square", "postoffice", 1040, 94, "看邮局的退信簿", 0.22, 18],
    ["ridge", "summit", 745, 190, "远望四季湖", 0.09, 41],
  ].map(([area, id, x, radius, label, zoom, depth]) => ({
    area,
    id,
    x,
    radius,
    label,
    kind: id,
    zoom,
    depth,
    cam: cam(area, x),
    focus: x - cam(area, x),
  }));
  function nearest(s) {
    const gate = gates.find(
      (p) => p.area === s.area && Math.abs(p.x - s.x) <= 86,
    );
    if (gate)
      return {
        ...gate,
        kind: "path",
        id: "to-" + gate.to,
        label: "前往" + gate.title,
      };
    const spot = stops.find(
      (p) => p.area === s.area && Math.abs(p.x - s.x) <= p.radius,
    );
    if (spot) return spot;
    if (s.area !== "road") return;
    const old = Journey.nearest(s.x);
    if (!old) return;
    if (
      old.id === "shop" &&
      s.story.includes("flower") &&
      !s.story.includes("meet")
    )
      return { ...old, label: "再问问木船的事" };
    if (
      old.id === "station" &&
      s.story.includes("xu") &&
      !s.story.includes("meet")
    )
      return { ...old, label: "去临湖站台看看", reunion: true };
    if (s.together && old.kind === "seat")
      return {
        ...old,
        x: old.x - 29,
        zoom: old.id === "bench" ? 0.24 : old.zoom,
        label: "邀请时屿一起坐下",
      };
    return old;
  }
  // Captions run on simulation time. E advances a beat, F finishes, Esc cancels.
  // The first line of each entry also names its journal foldout.
  const scenes = {
    letter: [
      "今年的邮戳",
      [
        0,
        "寄给二十岁的寻枝",
        "二十岁的寻枝，你还记得时屿吗？记得的话，就回来吧。我们还有好多地方没有去过。",
      ],
      [6, "寻枝", "是我八岁时的字。可春谷站的邮戳，竟然是上个星期。"],
      [10, "寻枝", "坐湖光号走遍四季湖，最后去冬灯岭看雪……时屿，你还记得吗？"],
    ],
    flower: [
      "花店的来客",
      [
        0,
        "铃姨",
        "寻枝？你一歪头看花，还是小时候的样子。前几天也有人沿樱花路找过来。",
      ],
      [
        5,
        "铃姨",
        "一个年轻人，问我还记不记得小木船和两张明信片。你去钟楼前问问老许。",
      ],
      [
        10,
        "铃姨",
        "再替我捎一枝给老许吧。候车室那只旧茶壶，又到了该插花的时节。",
      ],
    ],
    xu: [
      "两张寄存卡",
      [
        0,
        "老许",
        "灯节还没到，你俩倒先后寄信来问了。等有了新地址，我才敢把那两张卡投进邮筒。",
      ],
      [
        5.4,
        "寻枝",
        "我们搬走后，往旧房子寄的信全退回来了。原来他也写信问过您。",
      ],
      [
        10,
        "老许",
        "嗯。他带了只缺漆的小船，借了我一把锉刀。你去临湖站台的长椅边看看。",
      ],
    ],
    early: [
      "站钟的走时",
      [0, "老许", "这块怀表总慢半分钟。那会儿有个小姑娘天天来替我校钟。"],
      [4, "老许", "花店的铃姨还留着她的画儿。沿街往左，绿门那家。"],
    ],
    deliver: [
      "候车室的花",
      [0, "寻枝", "铃姨说，旧茶壶该开花了。"],
      [2.7, "老许", "还真是。替我谢谢她，等交了班，我去广场找她喝杯茶。"],
    ],
    meet: [
      "长椅旁的船匠",
      [0, "临湖站台", "长椅旁，有人正用小锉刀修一只木船。"],
      [3.9, "寻枝", "船舷上那道蓝色的月牙……"],
      [6.8, "寻枝", "这只船……你还留着？"],
      [10.1, "年轻的船匠", "有人说补得太丑，要给它画成一轮满月。"],
      [14, "寻枝", "可满月会把船压沉呀。……时屿？"],
      [17.8, "时屿", "寻枝。"],
      [20, "时屿", "我还以为，今年只有我会记得。"],
      [24, "寻枝", "我有好多事想问你。要不要一起走走？"],
    ],
    sit: [
      "一张长椅，两份近况",
      [
        0,
        "寻枝",
        "我跟爸爸搬走以后，换了好多学校。后来，每到一个地方，我就画一张小地图。",
      ],
      [5, "时屿", "我们也搬了家。我在船厂做学徒，头一年光学怎么磨一块木头。"],
      [
        10,
        "寻枝",
        "怪不得你修得这么好。要是哪天我画一本四岸相册，能请你教我画船吗？",
      ],
      [15, "时屿", "可以。先说好，船底朝下。上次你画的那条，鱼都住进舱里了。"],
    ],
    view: [
      "同一片水",
      [0, "时屿", "小时候总觉得，那道白帆一转弯，就是世界尽头。"],
      [4, "寻枝", "现在呢？"],
      [6, "时屿", "现在想亲手造条船，去看看弯后面。"],
    ],
    echo: [
      "木船的回声",
      [0, "时屿", "要看一眼吗？这条船记得我见过的一个下午。你看水面。"],
      [4, "时屿的回声 · 十二年前", "木头碰了碰栈桥。水里映出一盏红灯。"],
      [7, "八岁的寻枝", "妈妈说纸破了也能补。你瞧，我给它贴了两扇蓝窗户！"],
      [11, "八岁的寻枝", "等纸船靠岸，就给它点灯。"],
      [
        14.5,
        "时屿",
        "后来我弯腰去捞船，就只看得见水了。湖能还给我的，只有我见过、听过的这一点。",
      ],
      [
        20,
        "寻枝",
        "我记得你湿透的袖口。走，去旧灯亭上面的山坡吧。从那儿能看见整座湖。",
      ],
    ],
    quiet: [
      "木板下的水声",
      [0, "寻枝", "两根木桩间还卡着一小片蓝漆。像从那条旧船上蹭下来的。"],
    ],
    summit: [
      "十二年后的约定",
      [0, "寻枝", "我想从这里出发，画完四岸。你呢？你现在想去哪儿？"],
      [5, "时屿", "想去更远的地方学造船。动身之前，想和你走遍这座湖。"],
      [10, "寻枝", "那就一起坐上湖光号。最后，在冬灯岭的最高处看一场雪。"],
      [15, "时屿", "好。这一次，是二十岁的我想去。"],
      [
        19,
        "第一章 · 那年春风依旧",
        "十二年前，我们约定一起去看世界。十二年后，世界还在等着我们。",
      ],
    ],
    hills: [
      "山风吹来",
      [0, "寻枝", "雪线那边就是冬灯岭。脚下的钟楼，小得像能装进我的口袋。"],
    ],
    boat: [
      "第一次远航",
      [0, "小满", "嘘。它在等一阵够大的风。"],
      [3.2, "小满", "走啦！要是看见湖光号，记得跟它比个快慢！"],
    ],
    mend: [
      "把船头折起来",
      [0, "小满", "船匠哥哥，它老往左边歪。"],
      [3, "时屿", "把这一角抬高一点，试试？"],
      [6, "小满", "直了！下一班船，我自己修。"],
    ],
    bell: [
      "檐下三声",
      [0, "寻枝", "以前从这里跑过去，第三声响起来的时候，时屿就追上我了。"],
      [4, "风铃的短笺", "愿来往的人，总有一盏灯可认。　—— 白岑"],
    ],
    tea: [
      "面包与热茶",
      [0, "寻枝", "面包烤得正好。一掰开，热气就把镜头蒙白了。"],
    ],
    neighbors: [
      "喷泉旁的约会",
      [0, "铃姨", "老许，北岸来的信呢？"],
      [3, "老许", "白岑画了一整页灯样，连邮差都舍不得折。"],
      [7, "铃姨", "那我也给他寄一包花种。等灯做好，正巧开花。"],
    ],
    fountain: [
      "喷泉旁",
      [0, "寻枝", "水声盖过了脚步。有人在池沿留了两杯还没凉透的茶。"],
    ],
    postoffice: [
      "退信簿",
      [
        0,
        "春谷邮局 · 旧址登记",
        "旧站宿舍，迁出。船坞南巷，迁出。两行小字旁，盖着同样的红印。",
      ],
      [5, "寻枝", "原来寄往旧家的信，他也没有收到。"],
    ],
    later: [
      "再见老许",
      [0, "老许", "老街上的花开了又谢，难得有一回，两个收信人都回来啦。"],
    ],
  };
  function restore(s, a) {
    const valid = (k) => typeof k === "string" && Object.hasOwn(areas, k);
    s.version = 3;
    s.area = valid(a.area) ? a.area : "road";
    s.x = clamp(s.area, s.x);
    const list = (v, test) =>
      Array.isArray(v)
        ? [...new Set(v.filter((n) => typeof n === "string" && test(n)))]
        : [];
    s.story = list(a.story, (k) => Object.hasOwn(scenes, k));
    if (!s.moments.includes("peony"))
      s.story = s.story.filter((id) => id !== "flower");
    if (s.moments.includes("peony") && !s.story.includes("flower"))
      s.story.push("flower");
    const dependencies = {
      xu: "flower",
      deliver: "xu",
      meet: "xu",
      echo: "meet",
      summit: "echo",
      mend: "meet",
      sit: "meet",
      view: "meet",
    };
    for (const [id, pre] of Object.entries(dependencies))
      if (!s.story.includes(pre)) s.story = s.story.filter((k) => k !== id);
    s.together = s.story.includes("meet") && a.together === true;
    s.found = list(a.found, valid);
    s.shared = list(a.shared, valid);
    const w = a.wait;
    s.wait =
      valid(w?.area) && Number.isFinite(w?.x)
        ? { area: w.area, x: clamp(w.area, w.x) }
        : { area: "road", x: 3530 };
    s.pictures = Array.isArray(a.pictures)
      ? a.pictures
          .filter(
            (p) =>
              valid(p?.area) &&
              typeof p.data === "string" &&
              p.data.length < 140000 &&
              /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.data),
          )
          .slice(-6)
      : [];
  }
  function choose(s, v) {
    const done = (id) => s.story.includes(id);
    switch (v.spot.id) {
      case "xu":
        return !done("flower") ? "early" : done("meet") ? "later" : "xu";
      case "station":
        return v.spot.reunion ? "meet" : null;
      case "bench":
      case "shade":
      case "platform":
        return s.together ? "sit" : null;
      case "lake":
        return s.together ? "view" : null;
      case "echo":
        return s.together ? "echo" : "quiet";
      case "boat":
        return s.together ? "mend" : "boat";
      case "neighbors":
        return done("deliver") ? "neighbors" : "fountain";
      case "summit":
        return s.together && done("echo") ? "summit" : "hills";
      case "shop":
        return done("flower") && !done("meet") ? "flower" : null;
      default:
        return scenes[v.spot.id] ? v.spot.id : null;
    }
  }
  function hint(s) {
    const done = (id) => s.story.includes(id);
    if (!done("flower"))
      return "沿樱花道路向右，去街巷绿门前找铃姨，按 E 接花。";
    if (!done("xu")) return "花店往右，过了栈桥路牌，在钟楼前和老许说说话。";
    if (!done("meet")) return "在钟楼下按 E 进入临湖站台，等湖光号停稳。";
    if (done("summit")) return "第一章已完。春谷仍有风，也还有没寄出的信。";
    if (!s.together)
      return (
        "去" + areas[s.wait.area] + "找时屿，靠近按 C 同行。地图上有他的位置。"
      );
    if (!done("echo"))
      return "可以一起坐坐。再从湖滨或花店右边去旧码头，在栈桥右侧听回声。";
    return "从樱花道路的林口进入樱花林，经过旧灯亭向右登坡，一起看湖。";
  }
  return {
    areas,
    bounds,
    clamp,
    cam,
    gates,
    nearest,
    scenes,
    restore,
    choose,
    hint,
  };
})();
