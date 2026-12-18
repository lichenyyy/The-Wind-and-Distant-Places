"use strict";
const Atlas = (() => {
  // Route diagrams in coordinates of the unscaled paper. Each bend is tied
  // to a playable x so markers follow bends and coincide at both ends of gates.
  const { grove, quay, square, shortcut } = Chapter.roadEntries;
  const joins = {
    grove: [363, 643],
    quay: [603, 669],
    square: [868, 658],
    shortcut: [1134, 649],
  };
  const lines = {
    road: [
      [80, 64, 656],
      [400, 147, 649],
      [883, 337, 637],
      [grove, ...joins.grove],
      [1692, 482, 666],
      [1900, 555, 674],
      [quay, ...joins.quay],
      [square, ...joins.square],
      [2744, 990, 655],
      [shortcut, ...joins.shortcut],
      [3210, 1205, 640],
      [3460, 1300, 628],
      [3678, 1384, 630],
      [3920, 1480, 634],
    ],
    pavilion: [
      [145, ...joins.grove],
      [150, ...joins.grove],
      [440, 287, 464],
      [720, 234, 291],
      [980, 367, 279],
      [1290, 477, 293],
      [1295, 477, 293],
    ],
    ridge: [
      [145, 477, 293],
      [150, 477, 293],
      [470, 608, 243],
      [745, 766, 219],
      [960, 704, 342],
      [1290, ...joins.grove],
      [1295, ...joins.grove],
    ],
    quay: [
      [145, ...joins.quay],
      [150, ...joins.quay],
      [475, 516, 796],
      [720, 734, 841],
      [960, 940, 815],
      [1290, ...joins.shortcut],
      [1295, ...joins.shortcut],
    ],
    square: [
      [145, ...joins.square],
      [150, ...joins.square],
      [319, 610, 550],
      [730, 645, 473],
      [1040, 792, 542],
      [1290, 734, 841],
      [1295, 734, 841],
    ],
  };
  function position(area, x) {
    const path = lines[area];
    for (let i = 1; i < path.length; i++) {
      const [a, u, v] = path[i - 1],
        [b, w, z] = path[i];
      if (x <= b)
        return [
          u + ((w - u) * (x - a)) / (b - a),
          v + ((z - v) * (x - a)) / (b - a),
        ];
    }
    return path.at(-1).slice(1);
  }
  function paint(g, art, s, world) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(world ? art.atlas : art.local, 0, 0, 1536, 1024);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = g.lineCap = "round";
    function label(x, y, text, size = 28, ink = "#284a48") {
      g.font = "bold " + size + 'px "Noto Serif CJK SC",SimSun,serif';
      g.lineWidth = 9;
      g.strokeStyle = "#fff9e9ed";
      g.strokeText(text, x, y);
      g.fillStyle = ink;
      g.fillText(text, x, y);
    }
    function route(path, color, dash) {
      g.strokeStyle = "#fff6dcde";
      g.lineWidth = 10;
      g.stroke(path);
      g.setLineDash(dash);
      g.lineWidth = 5;
      g.strokeStyle = color;
      g.stroke(path);
      g.setLineDash([]);
    }
    function dot(x, y, color, size = 8) {
      g.beginPath();
      g.arc(x, y, size, 0, 2 * Math.PI);
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = "#fffae5";
      g.lineWidth = 4;
      g.stroke();
    }
    if (world) {
      route(
        new Path2D(
          "M800 808 Q400 801 208 526 Q175 324 481 206 Q635 174 788 187",
        ),
        "#945634",
        [10, 12],
      );
      route(
        new Path2D("M815 719 Q1130 690 1276 490 Q1220 203 884 247"),
        "#156d79",
        [1, 12],
      );
      label(740, 476, "四 季 湖", 67);
      label(385, 705, "环湖铁路", 24);
      label(1146, 644, "内湖渡船", 24);
      label(794, 221, "北岸山口", 24);
      for (const [x, y, title, side] of [
        [795, 874, "春谷", "南岸 · 旅途起点"],
        [772, 91, "冬灯岭", "北岸 · 未开放"],
        [178, 401, "秋穗原", "西岸 · 未开放"],
        [1334, 375, "夏屿", "东岸 · 未开放"],
      ]) {
        label(x, y, title, 48, title === "春谷" ? "#ad452d" : "#283e46");
        label(x, y + 48, side, 26);
      }
      label(773, 985, "虚线为规划线路", 22);
    } else {
      const colors = ["#a75536", "#527859", "#527859", "#277981", "#906042"];
      Object.values(lines).forEach((path, i) => {
        const p = new Path2D();
        path.forEach(([, x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y)));
        route(p, colors[i], i ? [6, 10] : []);
      });
      for (const a of Chapter.gates)
        dot(...position(a.area, a.x), "#743e2c", 9);
      for (const [x, y, title] of [
        [137, 696, "樱花道路"],
        [335, 583, "看花"],
        [548, 594, "观湖"],
        [228, 351, "旧灯亭"],
        [397, 395, "樱花林"],
        [768, 275, "山坡观景台"],
        [576, 379, "下山近路"],
        [473, 711, "湖滨长椅"],
        [549, 519, "茶座"],
        [680, 428, "湖滨广场"],
        [829, 500, "邮局"],
        [861, 700, "面包店"],
        [989, 702, "花店"],
        [1118, 596, "捷径"],
        [1200, 696, "老许"],
        [1305, 575, "钟楼"],
        [1388, 684, "邮筒"],
        [1452, 575, "站椅"],
        [509, 853, "小满"],
        [733, 904, "南岸旧码头"],
        [941, 865, "听水"],
      ])
        label(x, y, title);
      label(1142, 278, "春 谷 步 行 图", 43);
      label(1142, 338, "实线为主路 · 圆点处换道", 24);
      function pin(a, x, txt, color, offset) {
        const [u, v] = position(a, x);
        dot(u, v, color, 14);
        g.fillStyle = color;
        g.fillRect(u - 2, v - 50, 4, 42);
        label(Math.max(60, Math.min(1476, u + offset)), v - 65, txt, 31, color);
      }
      if (!s.together && Tale.canJoin(s))
        pin(s.wait.area, s.wait.x, "时屿", "#175477", 44);
      pin(s.area, s.x, "寻枝", "#b3262c", -18);
    }
    g.restore();
  }
  return { paint, position };
})();
