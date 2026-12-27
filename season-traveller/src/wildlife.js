"use strict";
// A whistle keeps the animal's attention until the player leaves the lookout.
// Its pose is temporary. Only a complete photograph goes in the field notes.
const Wildlife=(()=>{
  const animals=[
    {id:"bridge",name:"花耳兔",y:654,width:66,frames:[[6,64,206,118],[9,219,181,208]],
      note:"我刚吹了半声，它就把两只耳朵竖起来了。剩下的半声，留着下次见面。"},
    {id:"blue",name:"小斑海豹",y:637,width:110,frames:[[222,80,220,99],[222,259,220,159]],
      note:"我对着海螺听潮声，它对着我听口哨。我们都把头偏向了同一边。"},
    {id:"sundial",name:"红松鼠",y:640,width:57,frames:[[458,12,198,184],[458,230,201,198]],
      note:"它停下来听我吹口哨。爪子里的橡子还在慢慢地转。"},
    {id:"vapour",name:"雪狐",y:642,width:91,frames:[[675,55,206,138],[700,219,176,212]],
      note:"雪地里多了一对耳朵。它坐起来的时候，背上的雪悄悄落了。"}
  ];
  const byArea=new Map();
  const byId=new Map();
  for (const animal of animals) {
    const card=Shores.detours.find(c=>c.id===animal.id);
    animal.area=card.area;
    animal.x=card.x+203;
    byArea.set(card.area,animal);
    byId.set(animal.id,animal);
  }
  function restore(saved) {
    const notes={};
    for (const {id} of animals) if (Tale.validPhoto(saved?.[id])) notes[id]=saved[id];
    return notes;
  }
  function frame(animal,cam,awake) {
    const [u,v,w,h]=animal.frames[Number(awake)];
    const scale=animal.width/animal.frames[0][2];
    const width=w*scale,height=h*scale;
    const x=animal.x-cam,y=animal.y;
    return {u,v,w,h,x,y,width,height,left:x-width/2,right:x+width/2,top:y-height,bottom:y};
  }
  function subject(id,cam) {
    const animal=byId.get(id);
    if (animal) return {...frame(animal,cam,true),name:animal.name};
  }
  function paint(g,image,s,cam,t) {
    const animal=byArea.get(s.area);
    if (!animal || !image || s.print) return;
    const awake=s.alertAnimal===animal.id;
    const f=frame(animal,cam,awake);
    if (f.right<0 || f.left>1280) return;
    g.save();
    g.translate(f.x,f.y);
    const light=s.area==="onsen"?"#333d6b":"#462e26";
    g.fillStyle=light+"45";
    g.beginPath();g.ellipse(0,-3,f.width*.52,5,0,0,7);g.fill();
    g.fillStyle=light+"50";
    g.beginPath();g.ellipse(0,-2,f.width*.38,2.5,0,0,7);g.fill();
    const breath=s.still?0:.45+.45*Math.sin(t*3.7);
    g.drawImage(image,f.u,f.v,f.w,f.h,-f.width/2,-f.height+breath,f.width,f.height-breath);
    g.restore();
  }
  function journal(s,entry,route) {
    const chapter=entry("小路生灵　"+Object.keys(s.wildlife).length+" / 4",
      ["点地名指路。走到观景点，按 X 吹口哨。等它抬头，按 P 取景、C 构图，再按空格拍照。离开前可以重拍。"]);
    for (const {id,name,area,note} of animals) {
      const photo=s.wildlife[id];
      const label=document.createElement("button");
      label.className="sideCard";
      label.dataset.animal=id;
      label.textContent=(photo?"✓ ":"○ ")+Shores.areas[area]+"　"+name;
      label.onclick=()=>route(id,"animal");
      chapter.append(label);
      if (photo) {
        const image=new Image();
        image.alt=name;
        image.src=photo;
        image.style.width="100%";
        const caption=document.createElement("p");
        caption.textContent=note;
        chapter.append(image,caption);
      }
    }
  }
  return {byArea,byId,paint,subject,journal,restore};
})();
