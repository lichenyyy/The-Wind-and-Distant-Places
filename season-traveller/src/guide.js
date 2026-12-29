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
  // Several activities share one stop. Restore an activity only if this
  // destination actually supports it. Older saves contain just the stop.
  function select(s,id,action) {
    delete s.guide;
    delete s.guideAction;
    const target=resolve(id,s);
    if (!target || (s.thread?.done && !Seven.open(s,target.area))) return;
    s.guide=id;
    const view=Shores.vistas[id];
    if ((action==="wind" && Wind.goal(s,id)) ||
        (action==="sign" && Fish.available(s,id)) ||
        (action==="animal" && Wildlife.byId.has(id)) ||
        (action==="bird" && view?.bird) ||
        (action==="find" && Finds.supports(id)) ||
        (action==="rub" && Rubbings.ids.includes(id)) ||
        (action==="note" && Shores.stops.some(([,spot])=>spot===id)) ||
        (action==="lamp" && Lantern.residents[target.area]?.id===id))
      s.guideAction=action;
  }
  function finish(s,id,action) {
    if (!s.guide || s.guide!==id || s.guideAction!==action) return false;
    select(s);
    return true;
  }
  const actions={
    sign:"Q 画招牌",
    animal:"X 吹口哨 · P 摄影",bird:"E 停留 · V 观鸟 · P 摄影",find:"E 停留 · V 环顾 · F 寻物",
    rub:"R 拓印",note:"E 阅读小记",lamp:"Q 收集灯材"
  };
  function label(s,target) {
    if (s.guideAction==="sign") return "鱼招牌 · "+Fish.available(s,target.id).action;
    if (s.guideAction==="wind") {
      const toy=Wind.byArea.get(target.area);
      return (target.id===toy.start?"唤风":"收好")+" · "+toy.name;
    }
    if (s.guideAction==="animal") return "生灵 · "+Wildlife.byId.get(target.id).name;
    if (s.guideAction==="bird") return "观鸟 · "+Birds.name(target.id);
    if (s.guideAction==="find") return "寻物 · "+Finds.progress(s,target.id)+" / 3";
    if (s.guideAction==="note") return "小记 · "+Shores.scenes[target.id][0];
    if (s.guideAction==="rub") return "四季拓印";
    return target.label;
  }
  // Crossing the fade costs about the same time as running 200 units.
  // Propagate minimum remaining costs backward once per chosen destination.
  const crossing=200;
  let cached, costs, access;
  function distances(target,s) {
    const open=s.thread?.done ? Seven.limit(s)+Number(Seven.open(s,"peak")) : 4;
    if (cached===target && access===open) return costs;
    access=open;
    cached=target;
    costs=new Map();
    const gates=Chapter.gates.filter(g=>!s.thread?.done||Seven.open(s,g.to));
    for (const a of gates)
      costs.set(a,a.to===target.area?crossing+Math.abs(a.y-target.x):Infinity);
    for (let n=0;n<gates.length;n++) {
      let changed=false;
      for (const a of gates) {
        for (const b of gates) {
          if (a.to!==b.area) continue;
          const via=crossing+Math.abs(a.y-b.x)+costs.get(b);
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
    const cost=distances(target,s);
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
    return {target,step,cost:best};
  }
  // For a list of destinations, propagate from the walker once. Each gate
  // has its own landing position, even when two lead into the same area.
  function costsFrom(s) {
    const landings=new Map();
    const pending=[{to:s.area,y:s.x}];
    landings.set(pending[0],0);
    for (let i=0;i<pending.length;i++) {
      const from=pending[i];
      for (const gate of Chapter.gates) {
        if (s.thread?.done && !Seven.open(s,gate.to)) continue;
        if (gate.area!==from.to) continue;
        const cost=landings.get(from)+Math.abs(from.y-gate.x)+crossing;
        if (cost>=(landings.get(gate)??Infinity)) continue;
        landings.set(gate,cost);
        pending.push(gate);
      }
    }
    return id=>{
      const stop=resolve(id,s);
      let best=Infinity;
      if (stop) for (const [gate,cost] of landings) {
        if (gate.to===stop.area) best=Math.min(best,cost+Math.abs(stop.x-gate.y));
      }
      return best;
    };
  }
  function atStep(route,spot) {
    const {step,target}=route;
    return step.to ? spot?.to===step.to && spot.x===step.x :
      spot?.id===(target.chat||target.id);
  }
  function steering(route,spot,x) {
    if (!route) return 0;
    const {step}=route;
    // A gate can be used at its edge. For a stop, draw nearer before
    // braking so the player's last stride stays inside the usable zone.
    if (atStep(route,spot) && (step.to || Math.abs(step.x-x)<34)) return 0;
    return Math.sign(step.x-x);
  }
  function describe(s,spot) {
    const route=next(s);
    if (!route) return "";
    const {step,target}=route;
    if (!step.to && atStep(route,spot) && s.guideAction==="sign" && !s.together) return "到了　·　C 时屿跟随";
    if (!step.to && atStep(route,spot) && s.guideAction==="wind")
      return "到了　·　X "+label(s,target);
    if (!step.to && atStep(route,spot))
      return "到了　·　"+(actions[s.guideAction] || (target.chat?"Q 聊聊":Rubbings.ids.includes(target.id)?"R 拓印 · E 停留":"E 停留"));
    const destination=step.to ? step.title : target.label;
    if (step.to && atStep(route,spot)) return "按 E　·　"+destination;
    return (s.x<step.x?"向右 →　":"← 向左　")+destination;
  }
  function choices(select,s) {
    select.replaceChildren(new Option("选择步行目的地",""));
    for (const [area,title] of Object.entries(Chapter.areas)) {
      const group=document.createElement("optgroup");
      group.label=title;
      const options=places.filter(p=>p.area===area && Seven.open(s,area) && resolve(p.id,s)).sort((a,b)=>a.x-b.x);
      for (const p of options) group.append(new Option(p.label,p.id));
      select.append(group);
    }
    select.value=s.guide||"";
  }
  // The arrow and the walk controller refer to the same gate, even on
  // paths where both exits lead to different ends of the same area.
  function marker(g,route,cam,s,t) {
    const {step,target}=route;
    const resident=!step.to && target.chat && Lantern.villagers[s.area];
    const x=(resident?resident.x:step.x)-cam;
    if (x< -36 || x>1316) return;
    const landing=s.guideAction==="wind" && !step.to && Wind.byArea.get(s.area)?.end===step.id;
    const y=landing?282:s.area==="creek"?400:s.area==="square"?390:365;
    const pulse=Math.sin(t*3.2);
    g.save();
    g.translate(x,y+4*pulse);
    g.lineJoin="round";
    g.lineWidth=3;
    g.strokeStyle="#ffebb3";
    g.fillStyle="#133d3df5";
    g.beginPath();
    g.arc(0,0,23,0,Math.PI*2);
    g.fill();g.stroke();
    g.fillStyle="#ffdc84";
    g.beginPath();
    g.moveTo(-12,30);g.lineTo(0,44);g.lineTo(12,30);g.lineTo(0,34);
    g.closePath();
    g.strokeStyle="#244442";g.lineWidth=4;
    g.stroke();g.fill();
    g.strokeStyle="#ffe099";g.lineWidth=2;
    if (step.to) {
      // Compass rose for a transfer, lettered key cap at the final stop.
      g.rotate(.4);
      for (let i=0;i<4;i++) {
        g.beginPath();g.moveTo(0,-17);g.lineTo(5,0);g.lineTo(-5,0);g.closePath();
        g.fillStyle=i===0?"#ff916c":i===2?"#fff3c6":"#deb578";
        g.fill();g.rotate(Math.PI/2);
      }
      g.beginPath();g.arc(0,0,3.4,0,Math.PI*2);
      g.fillStyle="#153c38";g.fill();
    } else {
      g.font="bold 26px Georgia,serif";
      g.textAlign="center";
      let key="E";
      if (["animal","wind"].includes(s.guideAction)) key="X";
      else if (s.guideAction==="sign") key=s.together?"Q":"C";
      else if (target.chat) key="Q";
      else if (s.guideAction!=="note" && Rubbings.ids.includes(target.id)) key="R";
      g.fillText(key,0,9);
    }
    g.restore();
  }
  return { resolve, select, finish, label, next, costsFrom, atStep, steering, describe, choices, places, marker };
})();
