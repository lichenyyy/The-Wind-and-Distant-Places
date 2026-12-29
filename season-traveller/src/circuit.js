"use strict";
// A schematic of the playable connections, distinct from lake geography.
// Nodes are ordinary buttons so a keyboard can follow the same rail as a tap.
const Circuit = (() => {
  const stops = {
    ferry: [138,425,"wake"],
    summer: [348,425,"sketch"],
    shoal: [558,425,"firefly"],
    autumn: [768,425,"harvest"],
    mill: [978,425,"ginkgo"],
    winter: [1188,425,"lanterns"],
    peak: [1398,425,"firstLight"],
    grotto: [453,264,"blue"],
    terrace: [873,264,"sundial"],
    onsen: [1293,264,"vapour"],
    reef: [453,116,"seaArch"],
    fair: [873,116,"moonBridge"],
    falls: [1293,116,"iceCurtain"],
    creek: [138,617,"bridge"],
    glasshouse: [138,809,"roseWindow"],
    quay: [447,608,"pier"],
    square: [775,608,"neighbors"],
    road: [533,804,"letter"],
    pavilion: [1025,699,"bell"],
    ridge: [1333,834,"summit"],
  };
  function destination(area,s) {
    const [, ,id]=stops[area];
    if (s.thread?.done && !Seven.open(s,area)) return {area,action:"待赴约"};
    if (!s.found.includes(area))
      return {id,area,action:"指路"};
    if (s.area===area)
      return {area,action:"所在"};
    const target=Guide.resolve(s.guide,s);
    const place=target?.area===area ? target : Guide.resolve(id,s);
    const waiting=!s.together && Tale.canJoin(s) && s.wait.area===area;
    const x=waiting ? s.wait.x : place.x;
    return {area,x,action:"重访"};
  }
  function trace(s) {
    const route=new Set();
    let at=s;
    for (let i=0;i<Chapter.gates.length;i++) {
      const gate=Guide.next(at)?.step;
      if (!gate?.to) break;
      route.add(gate.area+"-"+gate.to);
      at={...at,area:gate.to,x:gate.y};
    }
    return route;
  }
  function paint(g,art,s) {
    g.save();
    g.setTransform(1,0,0,1,0,0);
    g.fillStyle="#fff5df";
    g.fillRect(0,0,1536,1024);
    g.globalAlpha=.23;
    g.drawImage(art.atlas,0,0,1536,1024);
    g.globalAlpha=1;
    g.textBaseline="middle";
    g.textAlign="center";
    function caption(x,y,text,size,color) {
      g.font="bold "+size+"px 'Noto Serif CJK SC',SimSun,serif";
      g.fillStyle=color;
      g.strokeStyle="#fff6dfd9";
      g.lineWidth=9;
      g.lineJoin="round";
      g.strokeText(text,x,y);
      g.fillText(text,x,y);
    }
    caption(173,154,"四 季 环 线",39,"#274b4a");
    caption(173,212,"已到访　"+s.found.length+" / "+Object.keys(stops).length,30,"#794d38");
    const path=trace(s);
    const drawn=new Set();
    for (const gate of Chapter.gates) {
      const a=gate.area,b=gate.to,key=a+"-"+b;
      if (drawn.has(key) || drawn.has(b+"-"+a)) continue;
      drawn.add(key);
      const [x,y]=stops[a], [u,v]=stops[b];
      const active=path.has(key)||path.has(b+"-"+a);
      const visited=s.found.includes(a) && s.found.includes(b);
      const ink=active?"#007467":visited?"#935635":"#957e60";
      const line=new Path2D();
      line.moveTo(x,y);
      if (key==="peak-ferry") {
        line.lineTo(1488,322);line.lineTo(1488,60);line.quadraticCurveTo(1488,25,1440,25);
        line.lineTo(72,25);line.quadraticCurveTo(36,25,36,69);
        line.lineTo(36,231);line.quadraticCurveTo(36,259,64,259);
        line.lineTo(u-25,259);line.quadraticCurveTo(u,259,u,284);
        line.lineTo(u,v);
      } else if (key==="ridge-road") {
        line.bezierCurveTo(1210,967,745,953,533,804);
      } else line.lineTo(u,v);
      g.lineCap="round";g.lineWidth=17;g.strokeStyle="#fff9e9";g.stroke(line);
      g.lineWidth=active?10:6;g.strokeStyle=ink;
      g.setLineDash(active?[24,11]:visited?[]:[5,12]);
      g.stroke(line);g.setLineDash([]);
      if (key==="ridge-road") {
        // This descent is the only one-way connection in the network.
        g.fillStyle=ink;
        g.fill(new Path2D("M866 911L905 896L900 931Z"));
        caption(894,966,"单向下山",26,ink);
      }
    }
    caption(1215,555,"四 季 湖",46,"#335d62");
    caption(1215,607,path.size?"青线 · 当前指路":"点未到访地点指路",28,"#325954");
    caption(266,953,"实线 · 两地均已到访",27,"#83502f");
    g.restore();
  }
  function render(root,g,art,s,visit,choose) {
    paint(g,art,s);
    root.replaceChildren();
    for (const [area,[x,y]] of Object.entries(stops)) {
      const {action}=destination(area,s);
      const button=document.createElement("button");
      button.type="button";
      button.dataset.area=area;
      button.style.left=x/1536*100+"%";
      button.style.top=y/1024*100+"%";
      button.style.setProperty("--shore",Shores.port(area).color);
      button.classList.toggle("known",s.found.includes(area));
      button.disabled=!!visit && action==="重访";
      if (area===s.area) button.setAttribute("aria-current","location");
      const name=area==="pavilion"?"旧灯亭":area==="road"?"樱花道路":Chapter.areas[area];
      const waiting=!s.together && Tale.canJoin(s) && s.wait.area===area;
      const extra=document.createElement("small");
      const notes=Shores.stops.filter(([a])=>a===area);
      const read=notes.filter(([,id])=>Shores.done(s,id)).length;
      extra.textContent=action+(waiting?" · 时屿":notes.length?" · "+read+"/"+notes.length:"");
      button.append(name,extra);
      button.title=waiting?"时屿在这里等你":action==="所在"?"查看当地步道":
        action==="重访"?"前往"+name:"步行前往"+name;
      button.onclick=()=>choose(destination(area,s));
      root.append(button);
    }
  }
  return {stops,trace,destination,render};
})();
