"use strict";
// Every counter is derived from a saved collectible or a completed scene.
// Walking to a book entry never grants its stamp, photo or dialogue.
const Exploration=(()=>{
  function rows(s,port) {
    const local=area=>Shores.port(area)===port;
    const notes=Shores.stops.filter(([a])=>local(a)).map(([area,id])=>({
      id,area,action:"note",name:Shores.scenes[id][0],done:Shores.done(s,id)
    }));
    const cards=Shores.cards.filter(card=>local(card.area));
    const tasks=cards.map(({area,id,name})=>({
      id,area,name:"明信片 · "+name,done:s.cards.includes(name)
    }));
    for (const {area,id} of cards) {
      if (Shores.stamps.some(p=>p.id===id)) {
        tasks.push({id,area,action:"bird",name:"观鸟 · "+Birds.name(id),done:!!s.birds[id]});
      } else {
        const count=Finds.progress(s,id);
        tasks.push({id,area,action:"find",name:"寻物 · "+Shores.areas[area],count:count+"/3",done:count===3});
      }
    }
    const plate=Rubbings.ids.find(id=>local(Guide.resolve(id,s).area));
    const stop=Guide.resolve(plate,s);
    tasks.push({id:plate,area:stop.area,action:"rub",name:"拓印 · "+Shores.areas[stop.area],
      done:s.rubbings.includes(plate)});
    const [area,npc]=Object.entries(Lantern.residents).find(([a])=>local(a));
    tasks.push({id:npc.id,area,action:"lamp",name:"灯材 · "+npc.item,done:s.story.includes(npc.id)});
    const toy=Wind.toys.find(p=>local(p.area));
    tasks.push({area:toy.area,id:Wind.target(s,toy),action:"wind",name:"纸偶 · "+toy.name,
      done:s.toys.includes(toy.start)});
    const animal=Wildlife.byArea.get(Shores.detours.find(card=>local(card.area)).area);
    tasks.push({id:animal.id,area:animal.area,action:"animal",name:"生灵 · "+animal.name,
      done:!!s.wildlife[animal.id]});
    return {notes:notes.filter(p=>Seven.open(s,p.area)),tasks:tasks.filter(p=>Seven.open(s,p.area))};
  }
  function nearest(s,items) {
    const cost=Guide.costsFrom(s);
    let pick,best=Infinity;
    for (const item of items) {
      if (item.done) continue;
      const d=cost(item.id);
      const waiting=item.action==="wind" && Wind.byArea.get(item.area).end===item.id;
      if (d<best || (waiting && d===best && Number.isFinite(d))) {
        best=d;
        pick=item;
      }
    }
    return pick;
  }
  function render(root,s,port,choose,route,unfinished) {
    let suggestion;
    root.replaceChildren();
    const el=(tag,cls,label)=>{
      const node=document.createElement(tag);
      node.className=cls;
      if (label) node.textContent=label;
      return node;
    };
    const tabs=el("div","seasons");
    tabs.setAttribute("role","group");
    tabs.setAttribute("aria-label","选择季节");
    const columns=el("div","lists");
    root.append(tabs,columns);
    function column(title,items,notes) {
      const section=el("section","checklist");
      const count=items.filter(item=>item.done).length;
      const heading=el("h3","",title);
      heading.append(el("small","",count+" / "+items.length));
      section.append(heading);
      if (unfinished && count===items.length) section.append(el("p","allDone","✓　"+title+"已集齐"));
      for (const item of items) {
        if (unfinished && item.done) continue;
        const button=el("button",item.done?"complete":"");
        button.dataset.spot=item.id;
        if (item===suggestion) button.classList.add("suggested");
        const location=Shores.areas[item.area];
        const status=item.done?"✓":item.count||"○";
        button.append(el("i","",status),el("b","",item.name));
        if (notes) button.append(el("small","",location));
        button.setAttribute("aria-label",location+"，"+item.name+"，"+
          (item.done?"已完成":item.count||"未完成")+"，点击指路");
        button.title=location+" · "+Guide.resolve(item.id,s).label;
        button.onclick=()=>route(item.id,item.action);
        section.append(button);
      }
      columns.append(section);
    }
    for (const [i,p] of Shores.ports.entries()) {
      const {notes,tasks}=rows(s,p);
      const all=notes.concat(tasks);
      const count=all.filter(item=>item.done).length;
      const selected=p===port;
      const button=el("button","");
      button.dataset.port=p.area;
      button.style.setProperty("--color",p.color);
      button.setAttribute("aria-pressed",String(selected));
      const icon=el("canvas","");
      icon.width=icon.height=112;
      Passport.seal(icon.getContext("2d"),i,56,56,51,true);
      const label=el("b","",p.name);
      label.append(el("small","",count+" / "+all.length));
      button.append(icon,label);
      button.onclick=()=>choose(p);
      tabs.append(button);
      if (selected) {
        suggestion=nearest(s,all);
        root.style.setProperty("--accent",p.color);
        column("环湖小记",notes,true);
        column("沿途收藏",tasks,false);
      }
    }
    return suggestion;
  }
  return {rows,render,nearest};
})();
