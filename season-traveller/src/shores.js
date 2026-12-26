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
    creek:  [0, "紫藤溪"],
    grotto: [1, "蓝潮洞"],
    terrace:[2, "柿子坡"],
    onsen:  [3, "雪中温泉"],
    glasshouse: [0, "蔷薇温室"],
    reef:   [1, "珊瑚浅湾"],
    fair:   [2, "丰收夜市"],
    falls:  [3, "冰瀑谷"],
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
    ["road", 600, "creek", left, "紫藤溪", "樱花道路"],
    ["creek", right, "ferry", 780, "风邮渡口", "紫藤溪"],
    ["summer", 780, "grotto", left, "蓝潮洞", "灯塔船坞"],
    ["grotto", right, "shoal", 795, "流萤沙洲", "蓝潮洞"],
    ["autumn", 1400, "terrace", left, "柿子坡", "麦田小站"],
    ["terrace", right, "mill", 780, "水车坊", "柿子坡"],
    ["winter", 785, "onsen", left, "雪中温泉", "雪夜灯街"],
    ["onsen", right, "peak", 790, "云上灯塔", "雪中温泉"],
  ];
  // Each garden has two doors on the same lane. Entering from the east
  // lands at the far end, so a return trip never requires retracing a walk.
  const gardens = [
    ["creek", 760, "glasshouse", 1450],
    ["grotto", 750, "reef", 1400],
    ["terrace", 795, "fair", 1460],
    ["onsen", 750, "falls", 1410],
  ];
  for (const [parent,west,area,east] of gardens) {
    links.push([parent,west,area,left,areas[area]+"西",areas[parent]+"西"]);
    links.push([area,right,parent,east,areas[parent]+"东",areas[area]+"东"]);
  }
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

  // Preserve the first four passport stamps and souvenir composition.
  const stamps = [...cards];
  for (const c of stamps) vistas[c.id].bird = true;
  stop("creek", 442, "dipper", "一瓢春水", "听竹筒落水",
    "水钵里的花瓣沿着石壁打转。最小的那一片，转到第三圈才找到出口。",
    "你也蹲在这里等过它呀。", "我每回都挑一片最小的。");
  stop("creek", 1130, "bridge", "桥那头的春天", "在藤花下望红桥",
    "刚刚桥上走过一把黄伞。山里还在下雨吗？",
    "说不准。也许有人想接一伞花回家。", "下次借我一把。我要倒过来拿。", "过了红桥，请替我接一伞紫藤花。");
  stop("creek", 1790, "iris", "白花的名字", "读石灯边的小牌",
    "木牌正面写着白鸢尾。翻过来，背面还有四个小字，别拔我呀。");

  stop("grotto", 408, "rope", "蓝白相间的小船", "看缆绳上的结",
    "船身刷了三遍白漆，还能看出以前的名字。是「小满」的满字。",
    "船头那一截是我补的。看，铁钉钉歪了。", "原来你也有钉歪的时候。");
  stop("grotto", 1015, "blue", "藏在石头里的海", "从洞口看白城",
    "日头照进来，水把一座蓝色的小城，又盖在了洞顶上。",
    "哪一扇窗是你的？", "会开会关的那一扇。浪一来，它就亮了。", "把这张卡片举高一点，就能看见洞顶的海。");
  stop("grotto", 1650, "drops", "回声慢半拍", "听洞顶滴水",
    "这边滴答一声，对岸就轻轻地答一声。我试着敲了两下，竟然也有人回我。");

  stop("terrace", 350, "drying", "檐下的日历", "数晒柿子的绳结",
    "每根绳子挂十二只柿子。最靠窗的这串只剩十一个。",
    "少的是哪一个月？", "就是今天。我的手指上还有糖霜呢。");
  stop("terrace", 1270, "sundial", "梯田留晚照", "沿着田埂找落日",
    "太阳从这块田滑进下一块田，再滚到湖里。好像有人把一枚铜钱存进了水里。",
    "要许个愿吗？", "这么大一枚，够我们一人许一个。", "山下的湖面替我们存了一枚金色的太阳。");
  stop("terrace", 1845, "ladder", "写在梯子上的身高", "寻找梯边的刻痕",
    "梯子上有人一年一年地刻下身高。最后一条旁边，歪歪地画了一只踮起脚的小猫。");

  stop("onsen", 344, "towel", "叠好的毛巾", "翻开汤屋留言簿",
    "上一位客人说，毛巾在雪地里冻成了小桥。我把我的往怀里收了收。");
  stop("onsen", 1090, "vapour", "雪落无声", "隔着水汽看雪山",
    "每回我擦干净眼镜，山就往前走了一步。",
    "我怎么从没见你戴过眼镜？", "刚从窗台借的。两块圆圆的玻璃，是老板做的看雪镜。", "等水汽散了，把远处那盏灯认作我家。");
  stop("onsen", 1670, "spout", "热水的来路", "听木槽里的泉水",
    "水从山腰一路跑下来，穿过了这么长的雪地，竟然还烫手。",
    "木槽底下包了稻草。", "难怪。它是裹着被子下山的。");
  const detours=cards.slice(stamps.length);

  stop("glasshouse", 336, "wateringCan", "一场小雨", "借用铜水壶",
    "水壶嘴上的小孔堵住了一个。浇出来的雨里，刚好有一块地方给蚂蚁躲雨。",
    "它往左走了。", "那我也往左挪一点。");
  stop("glasshouse", 1090, "roseWindow", "花窗里的湖", "推开蔷薇花窗",
    "有人在玻璃上描了一条细白线。我把下巴搁在窗框上，才发现那是远山的轮廓。",
    "往我这边挪一点。", "咦，这里还画了一条船，正好停在湖心。", "趴在窗台上，能看见一条白船开进花丛。");
  stop("glasshouse", 1810, "bouquet", "倒挂的春天", "挑一束干花",
    "屋梁上每束花都系着一枚小纸签。翻到背面，写的是它开得最好的那一天。");

  stop("reef", 396, "outrigger", "黄帆的影子", "看黄帆小船",
    "船底下藏着一条小鱼。船往哪儿漂，它就往哪儿躲。",
    "它在乘凉呢。", "那我们往后退一点，别把它的太阳伞吓跑了。");
  stop("reef", 1190, "seaArch", "海上的门", "从珊瑚礁望向石拱门",
    "每朵白云穿过那道石门，都会在水里再走一趟。",
    "刚才一艘船也从那里过去了。", "我看到了。水里的那艘，帆是朝下的。", "云从石门经过，两边都是晴天。");
  stop("reef", 1830, "lifebuoy", "晒网的午后", "翻看渔屋前的竹篓",
    "竹篓里有两枚一样大的贝壳。扣在一起，正好装下半勺海。");

  stop("fair", 365, "chestnuts", "纸袋里的火", "等一炉糖炒栗子",
    "刚出锅的栗子，隔着纸袋都烫手。我赶紧换了只手，又换了一只。",
    "还可以换到我手里。", "嗯？怎么换回来的时候，少了一颗？");
  stop("fair", 1220, "moonBridge", "月亮赶集", "倚栏看河上的灯",
    "桥上挂了好多灯。月亮也来赶集，挤不下，就坐在桥洞里。",
    "水一动，它就碎了。", "你等一等。瞧，又凑圆了。", "每过一条船，桥洞里的月亮就重新圆一次。");
  stop("fair", 1775, "pinwheel", "麦秆风车", "试试摊上的纸风车",
    "最小的风车转得最快。卖风车的人说，它还没见过这么热闹的秋天。");

  stop("falls", 364, "snowHut", "屋檐下的雪", "在山屋前听落雪",
    "小屋门前的雪扫得干干净净，只有一串松鼠脚印，被主人小心绕开了。",
    "扫帚也还在这儿。", "咱们帮忙把台阶上的雪扫一遍吧。");
  stop("falls", 1110, "iceCurtain", "冻住的瀑布", "在冰瀑下听水",
    "我以为整条瀑布都睡着了。凑近听，冰底下还有水在赶路。",
    "它会流到哪儿去？", "往山下。说不定春天就流到那只铜水壶里了。", "冰底下的水，正悄悄往春天赶。");
  stop("falls", 1820, "iceBell", "冰做的钟", "听岩檐下的冰滴",
    "两根冰柱交替着滴水。一声清，一声脆。中间空出来的那一拍，是北风。");
  const hidden=cards.slice(stamps.length+detours.length);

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
  return { port, ports, wide, areas, width, links, stops, scenes, cards, stamps, detours, hidden, vistas, choose, done, hint };
})();
