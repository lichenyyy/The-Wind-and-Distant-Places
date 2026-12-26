"use strict";
// The atlas, road signs, journal and renderer use one set of walking coordinates.
const Shores = (() => {
  const ports = [
    { area: "road", name: "春谷", side: "南岸", x: 400, map: [795, 874], color: "#aa4d57" },
    { area: "summer", name: "夏屿", side: "东岸", x: 310, map: [1334, 375], color: "#087076" },
    { area: "autumn", name: "秋穗原", side: "西岸", x: 310, map: [178, 401], color: "#a1491c" },
    { area: "winter", name: "冬灯岭", side: "北岸", x: 310, map: [772, 91], color: "#3c5286" },
  ];
  const routes = {
    ferry:  [0, "风邮渡口"],
    summer: [1, "灯塔船坞"],
    shoal:  [1, "流萤沙洲"],
    autumn: [2, "麦田小站"],
    mill:   [2, "银杏水车坊"],
    winter: [3, "雪夜灯街"],
    peak:   [3, "云上灯塔"],
  };
  const port = area => ports[routes[area]?.[0] ?? 0];
  const wide = area => Object.hasOwn(routes, area);
  const areas = Object.fromEntries(Object.entries(routes).map(([id, [, name]]) => [id, name]));
  const width = 2160, left = 130, right = width - left;
  const links = [
    ["quay", 327, "ferry", left, "风邮渡口", "旧码头"],
    ["ferry", right, "summer", left, "渡往夏屿", "回春谷"],
    ["summer", right, "shoal", left, "流萤沙洲", "灯塔船坞"],
    ["shoal", right, "autumn", left, "去秋穗原", "回夏屿"],
    ["autumn", right, "mill", left, "水车坊", "麦田小站"],
    ["mill", right, "winter", left, "去冬灯岭", "回秋穗原"],
    ["winter", right, "peak", left, "登上雪岭", "雪夜灯街"],
    ["peak", right, "ferry", 1090, "下山回春", "北岸山路"],
  ];
  // Short side stories are independent of the chapter clock. A solo walker
  // never hears dialogue from a companion who stayed on another shore.
  const stops = [], scenes = {}, cards = [], vistas = {};
  function stop(area, x, id, title, label, text, reply, answer, card) {
    stops.push([area, id, x, 116, label, card ? .12 : .28, 23]);
    scenes[id] = [title, [0, "寻枝", text]];
    if (reply) scenes[id + "Pair"] = [...scenes[id], [5, "时屿", reply], [9, "寻枝", answer]];
    if (card) {
      cards.push({ area, x, id, name: title, line: card });
      vistas[id] = { asset: area, title: areas[area] + " · " + title, water: [], sails: [], shore: true };
    }
  }
  stop("ferry", 465, "stub", "半张船票", "看看售票窗",
    "售票的人剪了一枚小小的樱花，票上就多了一个洞。",
    "借我看一下。嗯，举高点。", "咦，花瓣里面是雪山！");
  stop("ferry", 1540, "wake", "樱花渡", "听渡船鸣笛",
    "船尾那条白线慢慢松开了，像拆掉了缝在春天上的一根线。",
    "开船以前，你还想回去拿什么吗？", "有。窗口那枚剪下来的小樱花。", "春天在我的船票上开了一个小洞。");

  stop("summer", 405, "caulk", "船坞里的棉线", "读夏栖的修船笺",
    "夏栖的字条说，捻缝时把棉线搓松些，浸了水才好把缝隙填满。",
    "你扶着船沿，我来试试。别松手啊。", "哎，船还没下水，你先弄湿了我的鞋！");
  stop("summer", 1150, "sketch", "一笔灯塔", "画下白塔",
    "白塔要怎么画呢？我只涂了海蓝色的天，纸上就站起了一座塔。",
    "再给它添扇窗吧。", "嗯。开在能望见春谷的那一面。");
  stop("summer", 1760, "breeze", "风铃落款", "听风铃报时",
    "风铃下面有块短木片，每响一下，就在树影里写一笔。");
  stop("shoal", 490, "oar", "留给明天的桨", "查看岸边的小船",
    "有人把桨翻了过来，怕夜里落露水。明天的第一双手会是干的。",
    "那我们也把绳结留在岸上。", "好。让明早的人少弯一次腰。");
  stop("shoal", 1110, "firefly", "流萤入夜", "等第一点萤火",
    "我把手电筒关了。沙洲上，一颗一颗，星星从草尖升起来。",
    "刚才那一颗，停在你帽檐上了。", "怪不得我走到哪儿，哪儿就有一点光。", "记得关掉手电，星星就会落到手边。");
  stop("shoal", 1690, "stars", "星星的倒影", "数一数水里的星星",
    "每数到第七颗，水就晃一下。算了，从第一颗重新开始。");

  stop("autumn", 440, "persimmon", "窗台的柿子", "看看窗台",
    "最红的那个柿子没有摘。窗户上画了一只鸟，嘴巴正对着它。",
    "那只鸟可等了好久。", "我去给它画把梯子。");
  stop("autumn", 1050, "harvest", "麦浪寄语", "在麦浪前翻开卡片本",
    "一粒麦子掉进卡片本，刚好落在收件人的名字旁边。",
    "要夹起来吗？", "好。明年再翻到这一页，就知道那时候的风往哪边吹了。", "风从金黄的纸页间吹来，一粒麦子替我落款。");
  stop("autumn", 1760, "halt", "慢车停三分", "读站牌背面",
    "开往水车坊的小路，走过去要一刻钟。下面有人添了一行，跑过去只要一首歌。");
  stop("mill", 460, "wheel", "水车的拍子", "听水车转动",
    "咯吱，咯吱，哗啦。每到第三声，就有一斗水掉回河里。",
    "要是给它换个轴，前两声就没了。", "那可得先问问，河里的鱼习不习惯。");
  stop("mill", 1100, "ginkgo", "秋天的书签", "接一枚银杏叶",
    "这枚银杏叶分了两个小扇面。我把它夹在了今天和明天中间。");
  stop("mill", 1450, "westPost", "晚班邮差", "看最后一班邮车",
    "邮差按了两下车铃。第一下喊人让路，第二下跟屋里的小狗打招呼。");

  stop("winter", 450, "stove", "檐下的热茶", "捧一杯热茶",
    "茶杯烫得我换了三回手。握到第四回，终于能闻到一点橘子皮的香气。",
    "给我暖一会儿？", "可以。留最后一口给我。");
  stop("winter", 1120, "lanterns", "万家灯火", "看湖畔灯火",
    "天一暗，山脚下的街道就亮出来了。那段弯弯的路，白天怎么也找不到。");
  stop("winter", 1740, "pattern", "灯纸上的花", "看白岑的灯样",
    "灯纸上压着一朵芍药。白岑在角落写，春谷来信，已点亮。",
    "铃姨肯定想看。", "待会儿给她拍一张，连远处的湖一起。");
  stop("peak", 470, "cairn", "守山人的手套", "读山屋留言",
    "门口挂着一排单只的手套。纸条上写，左右都能借，颜色不一定配得上。");
  stop("peak", 1120, "firstLight", "雪岭初明", "登顶等日出",
    "太阳还没露面，最远的那座雪峰先亮了。接着，一座接一座。",
    "看脚下。", "呀，连我们的影子也醒了。", "第一束光翻过雪岭，落到了你的鞋尖上。");
  stop("peak", 1730, "beacon", "云端的信号", "点亮山巅的灯",
    "我拉下铜环。灯亮起来的时候，云海上也多了一圈金色。",
    "从春谷的山坡能看到吗？", "下次带上望远镜，我们一起去找。");

  function choose(s, id) {
    return s.together && scenes[id + "Pair"] ? id + "Pair" : id;
  }
  const done = (s, id) => s.story.includes(id) || s.story.includes(id + "Pair");
  function hint(s) {
    const remaining = stops.filter(([a, id]) => a === s.area && !done(s, id));
    if (!remaining.length) return "这段路上的小记已经收齐。沿路牌继续走，或按 M 换岸。";
    const [, , x, r, label] = remaining.sort((a,b) => Math.abs(a[2]-s.x) - Math.abs(b[2]-s.x))[0];
    return (Math.abs(x-s.x) <= r ? "就在这里按 E，" : x > s.x ? "往右走，" : "往左走，") + label + "。";
  }
  return { port, ports, wide, areas, width, links, stops, scenes, cards, vistas, choose, done, hint };
})();
