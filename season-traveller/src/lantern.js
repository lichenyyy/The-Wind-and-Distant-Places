"use strict";
// An optional errand. The keepsakes and the lamp are journal entries, so
// aborting a conversation before the last line never consumes an item.
const Lantern = (() => {
  const residents = {
    ferry: { stop:"stub", id:"ticketCut", name:"检票员", item:"樱花票角", frame:[26,400], height:133 },
    summer: { stop:"caulk", id:"wick", name:"夏栖", item:"棉灯芯", frame:[501,331], height:125 },
    mill: { stop:"westPost", id:"tassel", name:"邮差", item:"麦穗结", frame:[895,332], height:129 },
    winter: { stop:"pattern", id:"bamboo", name:"白岑", item:"折叠灯骨", frame:[1328,414], height:129 },
  };
  for (const guest of Object.values(residents)) {
    const spot = Shores.stops.find(([,id]) => id === guest.stop);
    guest.x = spot[2] + 74;
  }
  const scenes = {
    ticketCut: ["春 · 樱花票角",
      [0,"寻枝","剪下来的那些小樱花，您都留着做什么？"],
      [4,"检票员","攒满一匣，就给旧灯亭糊个花灯。上回剪到半夜，第二天差点误了船。"],
      [10,"检票员","你也想做一盏？挑朵开得好的吧。"],
      [14,"寻枝","我要最边上这朵。它还带着半个「春」字。"]],
    wick: ["夏 · 棉灯芯",
      [0,"夏栖","嘘，别拽！这一头牵着我的袖子呢。"],
      [4,"寻枝","哎呀，你把自己也缝进船里啦？"],
      [8,"夏栖","线团滚到袖口里去了。喏，这股干净的棉线给你留着。"],
      [13,"夏栖","编成三股辫，做灯芯刚好。记得把辫梢拨散。"]],
    tassel: ["秋 · 麦穗结",
      [0,"邮差","你看见我车铃上那串麦穗了吗？过田埂的时候，晃一晃就能把鸟儿叫起来。"],
      [6,"寻枝","这结真好看，能教教我吗？"],
      [10,"邮差","绕两圈，把穗尖从这儿穿出来。嗯，拉紧。"],
      [14,"寻枝","学会了！拿它做灯穗，风一来，它就会点头。"]],
    bamboo: ["冬 · 折叠灯骨",
      [0,"白岑","想带着一盏灯下山，还想腾出两只手扶栏杆？"],
      [5,"寻枝","您怎么知道我在想什么？"],
      [9,"白岑","头一回下山，我就摔坏了两盏。后来呀，我给竹篾安了一对小铰链。"],
      [15,"白岑","拿去吧。到了春谷旧灯亭，把它轻轻一撑，听见咔哒一声就成。"]],
    fourLights: ["旧灯亭 · 一盏四季灯",
      [0,"寻枝","先把折起来的竹篾撑开。嗯，咔哒。"],
      [4,"寻枝","在灯面贴一朵樱花。正好把那半个「春」字放在窗边。"],
      [9,"寻枝","棉线辫梢要拨散，麦穗在下面绕两圈……"],
      [14,"寻枝","好了。风从四面来，这回，往哪边吹都有一朵花在等它。"]],
  };
  const completed = s => Object.values(residents).every(p => s.story.includes(p.id));
  function offer(s, spot) {
    const guest = residents[s.area];
    return guest && guest.stop === spot?.id ? guest : null;
  }
  function stand(s) {
    if (s.area !== "pavilion" || Math.abs(s.x - 1025) > 101 || !completed(s)) return;
    return { area:"pavilion", id:"fourLights", kind:"bell", x:1025, depth:39,
      zoom:.27, cam:Chapter.cam(s.area,1025), focus:864,
      label:s.story.includes("fourLights") ? "重温四季灯" : "挂起四季灯" };
  }
  function note(s) {
    const entries = Object.entries(residents);
    const count = entries.filter(([,r]) => s.story.includes(r.id)).length;
    const tip = s.story.includes("fourLights") ? "灯亮了。回旧灯亭右檐下，可以再看它一眼。" :
      count === 4 ? "从樱花道路进入樱花林，在旧灯亭风铃右侧按 E 挂灯。" :
      "站到他们身边，按 Q 或点「聊聊」收集做灯的材料。顺序随意。";
    return ["四季灯　" + count + " / 4", [tip, ...entries.map(([id,r]) =>
      (s.story.includes(r.id) ? "✓ " : "○ ") + Shores.areas[id] + " · " + r.name + "　" + r.item)]];
  }
  const villagers={...residents,...Relay.people};
  function resident(g, art, cam, t, s, v, shadow) {
    const guest = villagers[s.area];
    const courier=Relay.people[s.area];
    const sheet=courier?art.couriers:art.residents;
    if (!guest || !sheet || s.print) return;
    const x = guest.x - cam;
    if (x < -60 || x > 1340) return;
    const [u,w] = guest.frame;
    const chat = v?.spot?.person === guest.id && !v.finished;
    const breath = Math.sin(t*2.38+u);
    const h = guest.height+.52*breath;
    const width = guest.height*w/887;
    const base = s.area==="creek" ? 621 : 585;
    shadow(x,base-2,38,6,.44);
    g.save();
    g.translate(x,base);
    if (s.x > guest.x + 40 && !v) g.scale(-1,1);
    if (chat) g.rotate(-.018 * Math.sin(v.clock*2.25));
    g.drawImage(sheet,u,0,w,887,-width/2,-h,width,h);
    if (s.area === "winter") {
      const glow = g.createRadialGradient(-14,-60,1,-14,-60,42);
      glow.addColorStop(0,"#fff1a1cf");
      glow.addColorStop(1,"#ff882000");
      g.fillStyle = glow;
      g.globalAlpha = .72 + .18*breath;
      g.fillRect(-57,-103,86,86);
    }
    if (!s.clean && !v && s.guide!==guest.id && (courier ? courier===Relay.next(s) : !s.story.includes(guest.id))) {
      g.translate(0,-h-21+Math.sin(t*2)*2);
      g.rotate(Math.PI/4);
      g.fillStyle = "#1c534b";
      g.strokeStyle = "#fff4ba";
      g.lineWidth = 1.8;
      g.fillRect(-8,-8,16,16);
      g.strokeRect(-8,-8,16,16);
      g.fillStyle = "#ffec9e";
      g.fillRect(-2.6,-2.6,5.2,5.2);
    }
    g.restore();
  }
  function lamp(g,cam,t,s,v) {
    const complete = s.story.includes("fourLights");
    const time = v?.seq === "fourLights" ? v.clock : 0;
    const open = complete ? 1 : Journey.ease(time/3);
    if (!open) return;
    const light = complete ? 1 : Journey.ease((time-11)/3);
    g.save();
    g.translate(960-cam,251);
    g.rotate(.062*Math.sin(t*1.52));
    g.strokeStyle = "#593520";
    g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(0,0); g.lineTo(0,54); g.stroke();
    g.translate(0,55);
    g.scale(.65+.35*open,open);
    if (light) {
      const halo = g.createRadialGradient(0,36,12,0,36,115);
      halo.addColorStop(0,"#ffe078d9"); halo.addColorStop(1,"#ffb51c00");
      g.globalAlpha = light * (.87+.08*Math.sin(t*4));
      g.fillStyle = halo;
      g.fillRect(-116,-80,232,232);
      g.globalAlpha = 1;
    }
    const paper = g.createLinearGradient(-30,0,30,0);
    paper.addColorStop(0,"#a3371f"); paper.addColorStop(.43,light ? "#ffd987":"#ff985a");
    paper.addColorStop(1,"#ad4227");
    g.fillStyle = paper;
    g.strokeStyle = "#873815";
    g.beginPath(); g.roundRect(-28,0,56,69,13); g.fill(); g.stroke();
    g.fillStyle = "#734120";
    for (const y of [-3,68]) g.fillRect(-18,y,36,5);
    g.strokeStyle = "#a854307a"; g.lineWidth = 1;
    for (let y=10;y<67;y+=9) {
      g.beginPath();g.moveTo(-27,y);g.quadraticCurveTo(0,y+4,27,y);g.stroke();
    }
    if (time > 4 || complete) {
      g.save();
      g.translate(0,35);
      g.fillStyle = "#fff7d4";
      for (let i=0;i<5;i++) {
        g.rotate(2*Math.PI/5);g.beginPath();g.ellipse(0,-9,4.6,8,0,0,7);g.fill();
      }
      g.restore();
    }
    if (time>9 || complete) {
      g.translate(0,72);
      g.rotate(.11*Math.sin(t*2.4));
      g.fillStyle="#a9361e";g.fillRect(-1,0,2,22);
      for (let i=-2;i<=2;i++) {
        g.fillStyle=i%2?"#cb7623":"#ffd65d";
        g.fillRect(i*2,14,2,23-Math.abs(i));
      }
    }
    g.restore();
  }
  return { residents, villagers, scenes, offer, completed, stand, note, resident, lamp };
})();
