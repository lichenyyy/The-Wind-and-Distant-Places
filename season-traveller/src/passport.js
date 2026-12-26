"use strict";
// Impressions are derived from the four cards, so imported v4 saves, replay
// and posting use exactly the same record. No extra photos go into storage.
const Passport = (() => {
  const serif = '"Noto Serif CJK SC","Songti SC",SimSun,serif';
  const motifs = [
    [5, "M0 -6 Q-19 -21 -6 -33 L0 -28 L6 -33 Q19 -21 0 -6Z"],
    [1, "M-31 12 H31 L22 23 H-20 Z M0 -32 V4 H-25 Z M8 -21 L24 4 H8 Z"],
    [1, "M0 34 V-31 M0 -7 Q-19 -10 -17 -29 Q0 -20 0 -7 M0 9 Q-22 5 -22 -13 Q0 -5 0 9 M0 24 Q-25 18 -24 4 Q0 11 0 24 M0 -7 Q19 -10 17 -29 Q0 -20 0 -7 M0 9 Q22 5 22 -13 Q0 -5 0 9 M0 24 Q25 18 24 4 Q0 11 0 24"],
    [6, "M0 0 V-34 M-10 -26 L0 -16 L10 -26 M-6 -11 H6"],
  ];
  function seal(g, i, x, y, r, active) {
    const [copies, path] = motifs[i];
    g.save();
    g.translate(x,y);
    g.scale(r/50,r/50);
    g.rotate((i%2 ? 1 : -1)*.12);
    g.lineJoin = g.lineCap = "round";
    g.strokeStyle = active ? Shores.ports[i].color : "#968771";
    g.lineWidth = 3;
    if (!active) g.setLineDash([4,6]);
    for (const radius of active ? [47,41] : [47]) {
      g.beginPath();
      g.arc(0,0,radius,0,Math.PI*2);
      g.stroke();
    }
    g.setLineDash([]);
    const shape = new Path2D(path);
    g.lineWidth = 3.2;
    for (let n=0;n<copies;n++) {
      g.stroke(shape);
      g.rotate(Math.PI*2/copies);
    }
    g.restore();
  }
  function count(s) {
    return Shores.stamps.filter(card => s.cards.includes(card.name)).length;
  }
  function render(s, root, hint, download) {
    root.replaceChildren();
    const collected = count(s);
    download.hidden = collected < 4;
    hint.textContent = collected === 4 ? "四岸集齐了，留一张纪念吧。" : "四岸集章　" + collected + " / 4　·　点印章查看路线";
    for (const [i,card] of Shores.stamps.entries()) {
      const active = s.cards.includes(card.name);
      const button = document.createElement("button");
      const icon = document.createElement("canvas");
      icon.width = icon.height = 112;
      seal(icon.getContext("2d"),i,56,56,51,active);
      button.style.color = active ? Shores.ports[i].color : "#786c5b";
      button.append(icon,Shores.ports[i].name);
      button.setAttribute("aria-label", card.name + (active ? "，已收集" : "，未收集") + "，查看路线");
      button.onclick = () => {
        const [, ,x,r,label] = Shores.stops.find(([,id]) => id === card.id);
        const route = [
          "从南岸旧码头沿路牌前往风邮渡口",
          "沿夏屿船坞向右到流萤沙洲",
          "在秋穗原麦田小站中央",
          "沿雪夜灯街向右登上云上灯塔",
        ][i];
        const here = card.area === s.area;
        const path = here ? Math.abs(s.x-x) <= r ? "就在这里" : x>s.x ? "向右走" : "向左走" : route;
        hint.textContent = (active ? "已收集" : "未收集") + " · " + card.name + "　" + path + "，按 E " + label + "。";
      };
      root.append(button);
    }
  }
  // The four landscapes are rendered from the actual walking paintings.
  // This canvas is independent of the live scene and the six recent photos.
  function souvenir(art, deck = Shores.stamps) {
    const sheet = document.createElement("canvas");
    sheet.width = 1920;
    sheet.height = 1280;
    const g = sheet.getContext("2d");
    g.fillStyle = "#fff7e5";
    g.fillRect(0,0,1920,1280);
    g.strokeStyle = "#b38c54";
    g.lineWidth = 2;
    g.strokeRect(26,26,1868,1228);
    g.fillStyle = "#214745";
    g.font = "bold 54px " + serif;
    g.fillText(deck === Shores.stamps ? "四 季 湖　·　四 岸 漫 游" :
      deck === Shores.hidden ? "四 季 湖　·　四 季 秘 境" : "四 季 湖　·　小 路 拾 遗",75,112);
    g.font = "30px " + serif;
    g.fillStyle = "#866439";
    g.textAlign = "right";
    g.fillText("风与远方　 /　 四季旅人",1846,109);
    g.textAlign = "left";
    g.imageSmoothingQuality = "high";
    for (const [i,card] of deck.entries()) {
      const x = 74 + i%2*905, y = 156 + Math.floor(i/2)*538;
      const img = art[card.area];
      const sw = 1620;
      const start = Math.min(img.naturalWidth-sw,Math.max(0,card.x-sw/2));
      g.drawImage(img,start,0,sw,700,x,y,867,375);
      g.fillStyle = "#fff7e5";
      g.beginPath();
      g.arc(x+789,y+391,65,0,7);
      g.fill();
      seal(g,i,x+789,y+391,55,true);
      g.fillStyle = Shores.ports[i].color;
      g.font = "bold 34px " + serif;
      g.fillText("0" + (i+1) + "　" + Shores.ports[i].name + " · " + card.name,x,y+430);
      g.font = "27px " + serif;
      g.fillStyle = "#4f4636";
      g.fillText(card.line,x,y+483);
    }
    return sheet;
  }
  return { count, render, souvenir, seal };
})();
