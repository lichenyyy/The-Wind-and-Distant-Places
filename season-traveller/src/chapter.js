"use strict";
// The two ends of a footpath are also used by the map and the sign painter.
const Chapter = (() => {
  const areas = {
    ...Shores.areas,
    road: "春谷",
    pavilion: "樱花林 · 旧灯亭",
    ridge: "山坡观景台",
    quay: "南岸旧码头",
    square: "湖滨广场",
  };
  const bounds = (area) => Shores.wide(area)
    ? [90, Shores.width - 90] : area === "road" ? [80, 3920] : [145, 1295];
  const clamp = (area, x) =>
    Math.max(bounds(area)[0], Math.min(bounds(area)[1], x));
  const cam = (area, x) =>
    area === "road" || Shores.wide(area)
      ? Math.max(0, Math.min(area === "road" ? 2720 : Shores.width - 1280, x - 640))
      : ((clamp(area, x) - 145) * 160) / 1150;
  // Integrate the target's path across the frame. Treating the new position
  // as stationary for the entire frame shortens the lead at low refresh rates.
  function followCamera(current, previous, target, dt, visiting) {
    if (dt <= 0) return current;
    // Match the original distance behind a steady walker at 60 Hz.
    const z = dt / (1 / (visiting ? 4 : 8) - 1 / 60);
    const gain = -Math.expm1(-z);
    return current + (previous - current) * gain + (target - previous) * (1 - gain / z);
  }
  const gateRadius = (area) => area === "road" ? 52 : 64;
  const roadEntries = { grove: 1090, quay: 2074, square: 2548, shortcut: 3060 };
  const gates = [];
  function connect(from, x, to, y, title, back) {
    gates.push({ area: from, x, to, y, title });
    if (back) gates.push({ area: to, x: y, to: from, y: x, title: back });
  }
  connect("road", roadEntries.grove, "pavilion", 150, "樱花林", "樱花道路");
  connect("pavilion", 1290, "ridge", 150, "登上山坡", "旧灯亭");
  connect("ridge", 1290, "road", roadEntries.grove, "下山近路");
  connect("road", roadEntries.quay, "quay", 150, "旧码头", "湖滨");
  connect("road", roadEntries.square, "square", 150, "湖滨广场", "湖滨");
  connect("road", roadEntries.shortcut, "quay", 1290, "栈桥捷径", "小镇街巷");
  connect("square", 1290, "quay", 720, "去栈桥", "去广场");
  for (const link of Shores.links) connect(...link);
  const stops = [
    ...Shores.stops,
    ["road", "letter", 400, 47, "翻看未寄出的明信片", 1.22, 0],
    ["road", "bloom", 883, 153, "停步看花", 0.09, 31],
    ["road", "xu", 3210, 96, "和老许聊聊", 0.44, 25],
    ["pavilion", "bell", 720, 155, "听一听檐下的风铃", 0.12, 38],
    ["quay", "boat", 550, 100, "陪小满放纸船", 0.66, 42],
    ["quay", "pier", 960, 129, "在栈桥听水", 0.23, 39],
    ["square", "tea", 319, 96, "在茶座歇脚", 1.55, 49],
    ["square", "neighbors", 730, 145, "在喷泉边停留", 0.26, 18],
    ["square", "postoffice", 1040, 94, "看邮局的寄件簿", 0.22, 18],
    ["ridge", "summit", 745, 190, "远望四季湖", 0.09, 41],
  ].map(([area, id, x, radius, label, zoom, depth]) => ({
    area,
    id,
    x,
    radius,
    label,
    kind: Shores.vistas[id] ? "vista" : id,
    zoom,
    depth,
    cam: cam(area, x),
    focus: x - cam(area, x),
  }));
  function nearest(s) {
    const gate = gates.find(
      (p) => p.area === s.area && Math.abs(p.x - s.x) <= gateRadius(p.area),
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
    if ((s.area==="peak" && s.x>=1950)||(s.area==="ferry" && Math.abs(s.x-1090)<65))
      return {kind:"path",to:s.area==="peak"?"road":"winter",id:"transfer",y:310,label:"查看分段行程"};
    const stand = Lantern.stand(s);
    if (stand) return stand;
    if (s.area === "mill" && Math.abs(s.x - 1758) <= 108)
      return { id: "millBox", kind: "mail", x: 1758, depth: 40, zoom: .36,
        focus: 898, cam: cam("mill",1758), label: "在银杏树下寄明信片" };
    if (s.area !== "road") return;
    const old = Journey.nearest(s.x);
    if (!old) return;
    if (old.id === "station" && !s.story.includes("meet") && !Tale.solo(s.thread))
      return { ...old, label: "去临湖站台等车", reunion: true };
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
    ...Shores.scenes,
    ...Lantern.scenes,
    ...Relay.scenes,
    ...Fish.scenes,
    myCopy:["手账里的抄页",[0,"寻枝","我一笔一画抄在了这里。还留着原来的错别字。"]],
    ourCopy:["两个人的卡片本",[0,"时屿","坐近一点，一起看？"],[4,"寻枝","这次不许挡住最后一行！"]],
    letter: [
      "未寄出的明信片",
      [0, "寻枝", "一张、两张……十二张，全都好好地夹在这里。"],
      [4, "寻枝", "每年秋天写一张，收件人都是时屿，地址却一直空着。"],
      [8, "寻枝", "第一张的字，怎么写得这么大呀！"],
    ],
    flower: [
      "今早的芍药",
      [0, "铃姨", "十八岁生日快乐！瞧，头一朵开得这么巧，给你别在包上。"],
      [4, "寻枝", "我还想带一枝。等车的时候，正好捎给老许。"],
      [8, "铃姨", "好呀，他那只旧茶壶，又到了该插花的时节。"],
      [12, "铃姨", "湖神能让四面山各过各的季节。我请祂匀一点春天给这根光杆，怎么啦？"],
    ],
    xu: [
      "钟楼下问路",
      [0, "寻枝", "老许，去离岛码头的湖光号，在这儿坐吗？"],
      [4, "老许", "对，沿钟楼往右走，到临湖站台等车。十点十分进站。"],
      [9, "寻枝", "知道啦！我去找个人。找着了，还要带他回来逛春谷呢。"],
      [13,"老许","昨天放进碗里的花梗都长根了。湖神连开往哪儿的车都听得出来，偏偏听不见我请祂叫我早起。"],
      [18,"铃姨","你把闹钟压枕头底下，谁听得见？"],
    ],
    deliver: [
      "候车室的花",
      [0, "寻枝", "铃姨说，旧茶壶该开花了。"],
      [2.7, "老许", "还真是。替我谢谢她，等交了班，我去广场找她喝杯茶。"],
    ],
    meet: [
      "临湖站台 · 车票的风",
      [0, "春谷站 · 临湖站台", "十点十分的湖光号，正沿着湖岸进站。"],
      [4, "寻枝", "……时屿？时屿！"],
      [6, "少年", "我叫时屿。我们以前见过吗？"],
      [9, "寻枝", "我是寻枝呀！那我再认识你一次好了。"],
      [11, "寻枝", "先给你看个小魔法。我一吹口哨，风就会来。"],
      [13, "寻枝", "听——"],
      [14.7, "寻枝", "再来一次。"],
      [16, "寻枝", "奇怪，昨天明明还可以的。"],
      [20.1, "时屿", Tale.ticket.line],
      [22, "寻枝", "谁让你这么扇啦！"],
      [24.5, "寻枝", "你是来旅行的？我在这儿住了十八年，给你当向导吧！"],
      [28.5, "时屿", "那就拜托你了，寻枝向导。第一站去哪儿？"],
      [32, "寻枝", "跟我上山坡。到了那儿，整座岛都能摊开给你看。"],
    ],
    sit: [
      "长椅上的空位",
      [0, "寻枝", "往这儿坐一点。"],
      [3, "时屿", "还往你那边？"],
      [5, "寻枝", "嗯。再挪一寸，帽檐就能替两个人挡太阳了。"],
      [9, "时屿", "……那我低一点头。"],
    ],
    view: [
      "同一片水",
      [0, "寻枝", "看见那道白帆了吗？从这儿看，它要开进云里了。"],
      [4, "时屿", "借我站一下你的位置。"],
      [7, "时屿", "真的。连云都跟着走了。"],
    ],
    pier: [
      "栈桥听水",
      [0, "寻枝", "我在岸边送过你。那天船开得好慢，海风吹得我眼睛都睁不开。"],
      [5, "时屿", "这儿的风倒很轻。你听，水在敲木板。"],
    ],
    quiet: ["木板下的水声", [0, "寻枝", "一声，两声。浪花钻到脚底下去了。"]],
    summit: [
      "从春谷出发",
      [0, "寻枝", "喏，钟楼在脚底下。往东，湖里的小岛是夏屿。西边那片金黄是秋穗原。"],
      [5, "时屿", "那座雪山呢？"],
      [7, "寻枝", "冬灯岭。我一直想跟你一起爬到最高的地方。把它留到最后，好不好？"],
      [12, "时屿", "好。先从春谷出发，走遍四岸，最后一起上冬灯岭。"],
      [16, "寻枝", "说好啦。来，我把路线画给你看！"],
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
      [0, "小满", "大哥哥，它老往左边歪。"],
      [3, "时屿", "把这一角抬高一点，试试？"],
      [6, "小满", "直了！下一班船，我自己修。"],
    ],
    bell: [
      "檐下三声",
      [0, "寻枝", "跑得再快，我也要在这儿听完三声。"],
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
      "春谷邮局 · 寄件簿",
      [0, "柜台便笺", "风景卡请写清收件人的地址。湖滨广场和车站的红邮筒每天收两次。"],
      [5, "寻枝", "我的十二张都还夹在本子里。要当面给他的。"],
    ],
    later: ["再见老许", [0, "老许", "今天沿湖的景色好。歇够了再走，别跑丢了帽子。"]],
  };
  function restore(s, a) {
    const valid = (k) => typeof k === "string" && Object.hasOwn(areas, k);
    s.version = 5;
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
    Relay.restore(s);
    if (!Lantern.completed(s)) s.story = s.story.filter(id => id !== "fourLights");
    const legacy = ![4,5].includes(a.version);
    if (legacy) {
      // v3 required the peony and the stationmaster. Never promote echo or
      // the old hill to an island revelation or to the end of the journey.
      if (!s.story.includes("flower") || !s.story.includes("xu"))
        s.story = s.story.filter((id) => id !== "meet");
      s.story = s.story.filter((id) => !["summit", "letter", "sit", "view", "postoffice"].includes(id));
    }
    if (!s.story.includes("flower")) s.story = s.story.filter((id) => id !== "deliver");
    if (!s.story.includes("meet"))
      s.story = s.story.filter((id) => !["summit", "mend", "sit", "view", "pier"].includes(id));
    Fish.restore(s,a);
    s.poems = legacy ? [] : list(a.poems, (id) => !!Tale.poems[id]?.spot);
    const thread = s.thread = Tale.start();
    const old = !legacy && a.thread;
    const finished=old && Tale.solo(old) && old.view==="xunzhi" && old.finished===true;
    if(finished && !s.story.includes("meet")) s.story.push("meet");
    const met = s.story.includes("meet");
    if (met || s.story.includes("letter") || old?.day >= 1 ||
        s.area !== "road" || Math.abs(s.x - 400) > 47 || s.story.length)
      Tale.depart(thread);
    if (met) {
      thread.partner = a.together === true ? "walking" : "waiting";
      for (const key of ["portrait", "keepsake"])
        if (Tale.validPhoto(old?.[key])) thread[key] = old[key];
      if (finished) {
        Object.assign(thread, { day: 7, partner: "alone", wind: "silent", finished: true });
        thread.letter = { status: "carried", photo: Tale.validPhoto(old.letter?.photo)
          ? old.letter.photo : thread.portrait || thread.keepsake };
      }
    }
    s.together = thread.partner === "walking";
    s.found = list(a.found, valid);
    s.shared = list(a.shared, valid);
    const w = a.wait;
    s.wait =
      valid(w?.area) && Number.isFinite(w?.x)
        ? { area: w.area, x: clamp(w.area, w.x) }
        : { area: "road", x: 3530 };
    s.birds = Birds.restore(a.birds);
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
          .map(p => ({ area:p.area, data:p.data, duo:p.duo === true }))
      : [];
    Seven.restore(s,a);
  }
  function choose(s, v) {
    const done = (id) => s.story.includes(id);
    if (v.spot.errand) return v.spot.errand;
    if (v.spot.kind === "mail") return null;
    if (s.thread?.done && s.thread.notebook.holder==="shiyu" && ["letter","postoffice","harvest"].includes(v.spot.id))
      return s.together?"ourCopy":"myCopy";
    if (Shores.wide(s.area)) return Shores.choose(s, v.spot.id);
    switch (v.spot.id) {
      case "xu":
        return done("meet") ? "later" : "xu";
      case "station":
        return v.spot.reunion ? "meet" : null;
      case "bench":
      case "shade":
      case "platform":
        return s.together ? "sit" : null;
      case "lake":
        return s.together ? "view" : null;
      case "pier":
        return s.together ? "pier" : "quiet";
      case "boat":
        return s.together ? "mend" : "boat";
      case "neighbors":
        return done("deliver") ? "neighbors" : "fountain";
      case "summit":
        return s.together ? "summit" : "hills";
      case "shop":
        return null;
      default:
        return scenes[v.spot.id] ? v.spot.id : null;
    }
  }
  function hint(s) {
    if (s.thread?.done) return Seven.goal(s);
    const done = (id) => s.story.includes(id);
    if (Lantern.completed(s) && !done("fourLights")) return s.area === "pavilion"
      ? "到风铃右边的屋檐下，按 E 挂起四季灯。"
      : "材料齐了。回春谷樱花林，在旧灯亭右檐下挂起四季灯。";
    if (Shores.wide(s.area)) return Shores.hint(s);
    if (Tale.solo(s.thread)) return "风与远方 · 寻找散落的思念，找到时屿的父母，亲手送去家书。继续走未走完的路。";
    if (!done("meet")) {
      if (s.area !== "road") return "循路牌回到春谷主路，再往钟楼方向走，到临湖站台搭乘湖光号。";
      if (nearest(s)?.id === "station") return "在这里按 E 前往临湖站台，等湖光号停稳。";
      return (s.x > 3460 ? "向左回到钟楼" : "沿樱花路向右前往钟楼") + "，到临湖站台按 E 搭乘湖光号。";
    }
    if (done("summit")) return "从南岸旧码头去风邮渡口，或按 M 直接前往夏屿、秋穗原和冬灯岭。";
    if (!s.together)
      return "时屿在" + areas[s.wait.area] + "等你。按 C 或点「时屿跟随」就能一起走。";
    if (s.area === "pavilion") return "沿林间小路过旧灯亭，向右登坡，一起看湖。";
    if (s.area === "ridge") return "往山坡中央走，在观景台一起看湖。";
    if (s.area !== "road") return "循路牌回到春谷主路，再前往樱花林和山坡。";
    if (Math.abs(s.x - roadEntries.grove) <= gateRadius("road"))
      return "在这里按 E 进入樱花林，过旧灯亭向右登坡。";
    const direction = s.x < roadEntries.grove ? "右" : "左";
    return "沿主路向" + direction + "，从垂樱右侧的小径进樱花林，一起登坡看湖。";
  }
  return {
    areas,
    bounds,
    clamp,
    cam,
    followCamera,
    gates,
    stops,
    gateRadius,
    roadEntries,
    nearest,
    scenes,
    restore,
    choose,
    hint,
  };
})();
