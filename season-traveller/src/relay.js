"use strict";
// A folded letter goes around the lake. Only completed conversations are
// persistent. Meeting a recipient early never invents an incoming letter.
const Relay = (() => {
  const people = {
    creek:   {stop:"iris",   id:"irisPost",  name:"阿绫婆婆",frame:[71,309],height:123},
    grotto:  {stop:"rope",   id:"sailPost",  name:"阿澈",    frame:[462,335],height:132},
    terrace: {stop:"ladder", id:"fruitPost", name:"秋禾",    frame:[866,405],height:127},
    onsen:   {stop:"towel",  id:"snowPost",  name:"清一",    frame:[1340,383],height:132},
  };
  for (const [area,p] of Object.entries(people)) {
    p.area=area;
    p.x=Shores.stops.find(([,id])=>id===p.stop)[2]+78;
    p.item="四季回信";
  }
  const route=[...Object.values(people),people.creek];
  const steps=["irisPost","sailPost","fruitPost","snowPost","irisReturn"];
  const lines=[
    "白鸢尾开了。你们那儿，今天是什么颜色？",
    "蓝的。小满的船底，刚刷了第二遍漆。",
    "橘红的。山上的太阳，一个个挂到了檐下。",
    "白的。雪落在汤屋的灯上，又透出一点黄。"
  ];
  const scenes={
    irisPost:["一张折成四格的信纸",
      [0,"阿绫婆婆","能替我捎张纸去蓝潮洞吗？阿澈总说，他那里的海跟我画的不一样。"],
      [6,"寻枝","您只写了第一格。剩下的三格呢？"],
      [10,"阿绫婆婆",lines[0]],
      [14,"阿绫婆婆","请他也写一格。船边那个爱折纸的就是他。"]],
    sailPost:["船底的一笔蓝",
      [0,"阿澈","婆婆的信！让我把手擦干。这个蓝啊，要趴在船边才能看全。"],
      [6,"阿澈",lines[1]],
      [10,"寻枝","你把纸折成一条船，字都藏在里头啦。"],
      [15,"阿澈","秋禾会拆。去柿子坡，找梯子旁边提果篮的人。"]],
    fruitPost:["檐下晒着小太阳",
      [0,"秋禾","看，这条船有个暗兜。小时候阿澈就爱往里塞柿饼。"],
      [6,"寻枝","我带了这么远，居然没发现！"],
      [10,"秋禾",lines[2]],
      [15,"秋禾","留一格给清一吧。他守着雪中温泉的毛巾架，正等人换班呢。"]],
    snowPost:["灯上的那层雪",
      [0,"清一","先把纸放远点。水汽会把海和柿子洇到一起。"],
      [5,"清一",lines[3]],
      [10,"寻枝","四格都写满了。信封上还没写地址呢。"],
      [15,"清一","紫藤溪，白鸢尾旁。请让婆婆把纸迎着光举起来。"]],
    irisReturn:["拿给春天看",
      [0,"阿绫婆婆","你回来啦。把纸给我，咱们到亮处看。"],
      [5,"寻枝","两道折痕中间有个小孔。阳光正好从这里穿过。"],
      [10,"阿绫婆婆","小时候他们拿铅笔戳的，说要给太阳留扇窗。"],
      [15,"阿绫婆婆","我把这页誊给你。下回遇见好颜色，记得告诉我。"]],
    sailPostEarly:["小满的船头",[0,"阿澈","折船的纸要干透才行。紫藤溪的阿绫婆婆知道我最爱用哪一种。"]],
    fruitPostEarly:["果篮底下",[0,"秋禾","我给阿澈留了几个柿饼。哪天他又托人送纸船来，我就装在里头。"]],
    snowPostEarly:["汤屋的窗格",[0,"清一","这一小格窗子，刚刚够看见柿子坡。你从那儿来吗？"]],
  };
  function count(s) {
    const n=steps.findIndex(id=>!s.story.includes(id));
    return n<0?steps.length:n;
  }
  function restore(s) {
    const n=count(s);
    s.story=s.story.filter(id=>!steps.includes(id) || steps.indexOf(id)<n);
  }
  function offer(s,spot) {
    const p=people[s.area];
    if (!p || p.stop!==spot?.id) return;
    const n=count(s);
    if (p===route[n]) {
      const action=n===0?"接信":n===4?"交回信纸":"送信";
      return {...p,seq:steps[n],action};
    }
    const seq=p===people.creek && n===5?"irisReturn":s.story.includes(p.id)?p.id:p.id+"Early";
    return {...p,seq,action:"聊聊"};
  }
  function notice(s) {
    const next=route[count(s)];
    return next ? "下一站　·　"+Shores.areas[next.area]+"的"+next.name : "四季回信　·　按 J 保存信纸";
  }
  function letter(sheet) {
    const page=document.createElement("canvas");
    page.width=1520;page.height=1800;
    const g=page.getContext("2d");
    const font='"Noto Serif CJK SC",SimSun,serif';
    g.textAlign="center";
    g.fillStyle="#fff7e6";g.fillRect(0,0,1520,1800);
    g.strokeStyle="#b09265";g.lineWidth=2;
    g.strokeRect(32,32,1456,1736);
    g.font="bold 72px "+font;g.fillStyle="#204944";g.fillText("四 季 回 信",760,156);
    g.font="31px "+font;g.fillText("给阿绫婆婆　·　从紫藤溪出发，又回到这里",760,226);
    g.setLineDash([9,13]);g.lineWidth=1.5;
    g.beginPath();g.moveTo(760,280);g.lineTo(760,1596);
    g.moveTo(81,935);g.lineTo(1439,935);g.stroke();g.setLineDash([]);
    g.fillStyle="#efa63e";g.beginPath();g.arc(760,935,12,0,Math.PI*2);g.fill();
    for(const [i,p] of route.slice(0,4).entries()){
      const x=419+(i%2)*682,y=300+Math.floor(i/2)*659;
      const [u,w]=p.frame;
      const width=w*389/887;
      g.drawImage(sheet,u,0,w,887,x-width/2,y,width,389);
      g.fillStyle=Shores.port(p.area).color;g.font="bold 34px "+font;
      g.fillText(Shores.areas[p.area]+"　·　"+p.name,x,y+452);
      g.fillStyle="#554436";g.font="30px "+font;
      const cut=lines[i].indexOf("。")+1;
      g.fillText(lines[i].slice(0,cut),x,y+518);
      g.fillText(lines[i].slice(cut),x,y+568);
    }
    g.fillStyle="#755335";g.font="30px "+font;
    g.fillText("四季旅人　 /　 给太阳留一扇窗",760,1700);
    return page;
  }
  function journal(s,entry,guide,load,download) {
    const n=count(s);
    const page=entry("四季回信　"+n+" / 5",[
      n===5?"四格都写满了，信也回到了春天。":"点下方地名指路，走到住客身旁按 Q 交谈。"
    ]);
    for (const [i,p] of route.entries()) {
      if(i>n) break;
      const btn=document.createElement("button");
      btn.className="sideCard";btn.dataset.relay=p.id;
      btn.textContent=(i<n?"✓ ":"→ ")+Shores.areas[p.area]+" · "+p.name+(i===4?"（回信）":"");
      btn.onclick=()=>guide(p.id);
      page.append(btn);
      if (i<n && i<4) {
        const quote=document.createElement("p");
        quote.textContent=lines[i];
        page.append(quote);
      }
    }
    if (n===5) {
      const save=document.createElement("button");
      save.id="saveLetter";save.className="sideCard";save.textContent="保存四季回信";
      save.onclick=async()=>{
        save.disabled=true;
        try {
          const image=await load("couriers",true);
          if (!image) { save.textContent="信纸未载入，点此重试";return; }
          save.textContent="保存四季回信";
          if (page.open && page.isConnected && !document.getElementById("journal").hidden)
            download(letter(image),"四季旅人-四季回信.png");
        } finally {save.disabled=false;}
      };
      page.append(save);
    }
  }
  return {people,steps,scenes,count,restore,offer,notice,journal,next:s=>route[count(s)]};
})();
