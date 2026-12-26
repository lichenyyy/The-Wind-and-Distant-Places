"use strict";
// Only text attached to an unlocked card is persisted. The preview lives on
// its own canvas so closing a journal never replaces an in-flight mail image.
const Postcards=(()=>{
  const segmenter=typeof Intl.Segmenter==="function" ?
    new Intl.Segmenter("zh",{granularity:"grapheme"}) : null;
  const chars=text=>segmenter ? Array.from(segmenter.segment(text),part=>part.segment) : [...text];
  function clean(value,max) {
    if (typeof value!=="string") return "";
    const plain=value.slice(0,512).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g," ");
    return chars(plain).slice(0,max).join("");
  }
  function normalize(note) {
    return {to:clean(note?.to,10).trim(),body:clean(note?.body,60).trim(),from:clean(note?.from,10).trim()};
  }
  function restore(notes,cards) {
    const book={};
    for (const name of cards) {
      const note=normalize(notes?.[name]);
      if (note.body||note.to||note.from) book[name]=note;
    }
    return book;
  }
  function line(s,place) {
    const n=s.notes[place.name];
    if (!n) return place.line;
    return (n.to?"致 "+n.to+"　":"")+(n.body||place.line)+(n.from?"　—— "+n.from:"");
  }
  function compose(sheet,photo,place,note,sent) {
    const g=sheet.getContext("2d"),serif='"Noto Serif CJK SC",SimSun,serif';
    const port=Shores.port(place.area),i=Shores.ports.indexOf(port);
    const ink=port.color;
    g.fillStyle="#fff8e7";g.fillRect(0,0,1800,1200);
    g.strokeStyle="#ac8859";g.lineWidth=2;g.strokeRect(30,30,1740,1140);
    g.fillStyle=ink;g.font="bold 42px "+serif;
    g.fillText("四 季 旅 人",92,130);
    g.fillStyle="#765940";g.font="31px "+serif;
    g.fillText("风与远方　/　"+port.name+" · "+port.side,94,195);
    g.save();
    g.translate(532,612);g.rotate(-.036);
    g.shadowBlur=21;g.shadowOffsetY=9;g.shadowColor="#44241342";
    g.fillStyle="#fffefa";g.fillRect(-437,-329,874,652);
    g.shadowColor="transparent";
    g.imageSmoothingQuality="high";
    g.drawImage(photo,-416,-307,832,468);
    g.fillStyle=ink;g.font="bold 43px "+serif;g.textAlign="center";
    g.fillText(place.name,0,257);
    g.fillStyle="#dfc59b9c";g.rotate(.115);g.fillRect(-146,-364,233,74);
    g.restore();
    g.fillStyle="#755e47";g.font="30px "+serif;g.fillText(place.line,99,1071,855);
    g.strokeStyle="#bc9a70";g.setLineDash([6,11]);g.beginPath();
    g.moveTo(1016,93);g.lineTo(1016,1108);g.stroke();g.setLineDash([]);
    g.save();
    g.translate(1593,204);g.rotate(.071);
    g.fillStyle=["#f5dad8","#cfede3","#fee3ba","#dae4f3"][i];
    g.fillRect(-96,-113,192,226);
    g.strokeStyle=ink;g.lineWidth=3;g.setLineDash([6,7]);g.strokeRect(-96,-113,192,226);
    g.setLineDash([]);Passport.seal(g,i,0,-15,73,true);
    g.font="bold 24px "+serif;g.fillStyle=ink;g.textAlign="center";g.fillText(port.name,0,85);
    g.restore();
    if (sent) {
      g.save();g.translate(1469,267);g.rotate(-.19);g.globalAlpha=.83;
      g.strokeStyle=g.fillStyle="#793925";g.lineWidth=4;
      for (const r of [78,68]) {g.beginPath();g.arc(0,0,r,0,7);g.stroke();}
      g.font="bold 26px "+serif;g.textAlign="center";g.fillText("四季湖",0,-8);g.fillText("已 寄",0,33);
      for(let n=-1;n<=1;n++) {
        g.beginPath();g.moveTo(-295,n*23);
        g.bezierCurveTo(-205,-52+n*23,-161,39+n*23,-74,n*23);g.stroke();
      }
      g.restore();
    }
    g.strokeStyle="#c3a473";g.lineWidth=1.7;
    for(let y=457;y<=1060;y+=100){g.beginPath();g.moveTo(1094,y);g.lineTo(1690,y);g.stroke();}
    g.fillStyle=ink;g.font="bold 41px "+serif;
    g.fillText("致　"+(note.to||"远方"),1097,431,585);
    g.fillStyle="#273f3e";g.font="38px "+serif;
    const letters=chars(note.body||place.line);
    // Five ruled lines of twelve grapheme clusters, including emoji sequences.
    for(let r=0;r<5;r++)g.fillText(letters.slice(r*12,r*12+12).join(""),1097,535+r*100,585);
    g.textAlign="right";g.fillStyle=ink;g.fillText(note.from||"寻枝",1686,1033,585);
    g.textAlign="left";
  }
  function install({state,places,paint,save,download,refresh}) {
    const by=id=>document.getElementById(id);
    const dialog=by("letterDesk"),sheet=by("letterPrint"),start=by("writeCard");
    const fields={to:by("letterTo"),body:by("letterBody"),from:by("letterFrom")};
    const status=by("letterCount"),image=by("letterPhoto");
    const exportButton=by("letterExport");
    let place,ready=false,request=0;
    function select(name) {
      place=state.cards.includes(name)?places.find(p=>p.name===name):null;
      start.hidden=!place;
      start.textContent=state.notes[name]?"查看寄语与导出":"写寄语与导出";
    }
    const read=()=>normalize(Object.fromEntries(Object.entries(fields).map(([id,el])=>[id,el.value])));
    function draw() {
      if (!dialog.open) return;
      const note=read();
      status.textContent=chars(note.body).length+" / 60　·　留空沿用原文";
      if (ready) compose(sheet,image,place,note,state.posted.includes(place.name));
    }
    for(const [id,el] of Object.entries(fields)) {
      const update=()=>{
        const value=clean(el.value,id==="body"?60:10);
        if (value!==el.value) el.value=value;
        draw();
      };
      el.oninput=e=>{if (!e.isComposing)update();};
      el.oncompositionend=update;
    }
    async function preview() {
      const token=++request;
      ready=false;
      sheet.hidden=true;
      by("letterRetry").hidden=true;
      exportButton.disabled=true;
      by("letterLoad").textContent="正在准备风景…";
      const painted=await paint(place.name,image.id);
      if (!dialog.open||token!==request) return;
      ready=painted;
      sheet.hidden=!ready;
      by("letterRetry").hidden=ready;
      exportButton.disabled=!ready;
      by("letterLoad").textContent=ready?"":"风景暂时未能载入，文字仍可保存。";
      draw();
    }
    start.onclick=()=>{
      if (!place||dialog.open) return;
      for(const [id,el] of Object.entries(fields))el.value=state.notes[place.name]?.[id]||"";
      fields.body.placeholder=place.line;
      by("letterTitle").textContent=place.name;
      ready=false;
      dialog.showModal();
      draw();preview();
    };
    by("letterRetry").onclick=preview;
    by("letterCancel").onclick=()=>dialog.close();
    by("letterSave").onclick=()=>{
      const note=read();
      if (note.to||note.from||note.body) state.notes[place.name]=note;
      else delete state.notes[place.name];
      save();dialog.close();
      refresh(place.name);
    };
    exportButton.onclick=()=>{
      if (ready&&dialog.open) download(sheet,"四季旅人-"+place.name+".png");
    };
    dialog.addEventListener("keydown",e=>e.stopPropagation());
    dialog.addEventListener("keyup",e=>e.stopPropagation());
    return {select};
  }
  return {install,line,restore};
})();
