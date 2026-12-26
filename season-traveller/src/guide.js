"use strict";
// Plan walks entirely over real area exits. An arrival is a distinct point
// from the gate used to enter the area, including the one-way ridge descent.
const Guide = (() => {
  const places = [
    ...Journey.stops.map(p=>({...p,area:"road"})),
    ...Chapter.stops,
    {id:"millBox", area:"mill", x:1758, label:"银杏树下的邮筒"},
    {id:"fourLights", area:"pavilion", x:1025, label:"挂起四季灯"},
  ];
  for (const [area,guest] of Object.entries(Lantern.villagers)) {
    const parent=places.find(p=>p.id===guest.stop);
    places.push({area,x:parent.x,id:guest.id,chat:parent.id,label:guest.name+" · "+guest.item});
  }
  const catalogue=new Map(places.map(p=>[p.id,p]));
  function resolve(id,s) {
    if (id==="fourLights" && !Lantern.completed(s)) return;
    return catalogue.get(id);
  }
  // Crossing the fade costs about the same time as running 200 units.
  // Propagate minimum remaining costs backward once per chosen destination.
  let cached, costs;
  function distances(target) {
    if (cached===target) return costs;
    cached=target;
    costs=new Map();
    const gates=Chapter.gates;
    for (const a of gates)
      costs.set(a,a.to===target.area?200+Math.abs(a.y-target.x):Infinity);
    for (let n=0;n<gates.length;n++) {
      let changed=false;
      for (const a of gates) {
        for (const b of gates) {
          if (a.to!==b.area) continue;
          const via=200+Math.abs(a.y-b.x)+costs.get(b);
          if (via<costs.get(a)) {
            costs.set(a,via);
            changed=true;
          }
        }
      }
      if (!changed) break;
    }
    return costs;
  }
  function next(s) {
    const target=resolve(s.guide,s);
    if (!target) return;
    const cost=distances(target);
    let best=s.area===target.area?Math.abs(s.x-target.x):Infinity;
    let step=target;
    for (const gate of Chapter.gates) {
      if (gate.area!==s.area) continue;
      const total=Math.abs(gate.x-s.x)+cost.get(gate);
      if (total<best) {
        step=gate;
        best=total;
      }
    }
    return {target,step};
  }
  function describe(s,spot) {
    const route=next(s);
    if (!route) return "";
    const {step,target}=route;
    if (!step.to && spot?.id===(target.chat||target.id))
      return "到了　·　"+(target.chat?"Q 聊聊":Rubbings.ids.includes(target.id)?"R 拓印 · E 停留":"E 停留");
    const label=step.to ? step.title : target.label;
    if (step.to && spot?.to===step.to && spot.x===step.x) return "按 E　·　"+label;
    return (s.x<step.x?"向右 →　":"← 向左　")+label;
  }
  function choices(select,s) {
    select.replaceChildren(new Option("选择步行目的地",""));
    for (const [area,title] of Object.entries(Chapter.areas)) {
      const group=document.createElement("optgroup");
      group.label=title;
      const options=places.filter(p=>p.area===area && resolve(p.id,s)).sort((a,b)=>a.x-b.x);
      for (const p of options) group.append(new Option(p.label,p.id));
      select.append(group);
    }
    select.value=s.guide||"";
  }
  return { resolve, next, describe, choices, places };
})();
