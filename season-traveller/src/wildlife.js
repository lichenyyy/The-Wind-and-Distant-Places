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
  // Each print uses the player's four stored 16:9 frames, with the resting
  // pose in the margin for comparison with the animal in the photograph.
  function album(photos,sheet) {
    const page=document.createElement("canvas");
    page.width=1600;page.height=1920;
    const g=page.getContext("2d");
    const text=(value,x,y,size,ink,bold=false)=>{
      g.fillStyle=ink;
      g.font=(bold?"bold ":"")+size+'px "Noto Serif CJK SC",SimSun,serif';
      g.fillText(value,x,y);
    };
    g.fillStyle="#faf6e9";g.fillRect(0,0,1600,1920);
    g.fillStyle="#285348";g.fillRect(0,0,1600,18);
    g.fillStyle="#b08c52";g.fillRect(0,22,1600,3);
    text("小路生灵",92,151,82,"#214840",true);
    text("寻枝的四季手账",1114,126,32,"#355b51",true);
    text("风与远方    /    四季湖",1114,171,26,"#775d3a");
    for (let i=0;i<4;i++) Passport.seal(g,i,578+98*i,119,40,true);
    for (const [i,animal] of animals.entries()) {
      const {area,name,note}=animal;
      const port=Shores.ports[i],ink=port.color;
      const y=218+410*i;
      const photoX=i%2?859:88, x=i%2?97:814;
      g.save();
      g.strokeStyle="#aa8b5e95";g.lineWidth=2;
      g.setLineDash([6,10]);
      g.beginPath();g.moveTo(87,y);g.lineTo(1513,y);g.stroke();
      g.translate(photoX+328,y+205);
      g.rotate(i%2?.016:-.016);
      g.shadowColor="#553c2250";g.shadowBlur=14;g.shadowOffsetY=5;
      g.fillStyle="white";g.fillRect(-332,-191,664,382);
      g.shadowColor="transparent";
      g.drawImage(photos[i],-320,-180,640,360);
      for (const dir of [-1,1]) {
        g.save();g.translate(313*dir,-165*dir);g.rotate(.73);
        g.fillStyle=ink+"8c";g.fillRect(-54,-16,108,32);g.restore();
      }
      g.restore();
      text("0"+(i+1)+"     "+port.name+"  /  "+Shores.areas[area],x,y+73,28,ink,true);
      text(name,x,y+151,49,"#243f36",true);
      const [u,v,w,h]=animal.frames[0];
      const k=Math.min(197/w,136/h);
      g.drawImage(sheet,u,v,w,h,x+558-w*k/2,y+170-h*k,w*k,h*k);
      let line="",row=0;
      for (const c of note) {
        line+=c;
        if ("。，".includes(c) && (line.length>=12 || c==="。")) {
          text(line,x,y+227+row*48,31,"#554430");
          line="";row++;
        }
      }
      if (line) text(line,x,y+227+row*48,31,"#554430");
    }
    g.fillStyle="#285348";g.fillRect(86,1867,1428,3);
    return page;
  }
  function journal(s,entry,route,load,download) {
    const chapter=entry("小路生灵　"+Object.keys(s.wildlife).length+" / 4",
      ["点地名指路。走到观景点，按 X 吹口哨。等它抬头，按 P 取景、C 构图，再按空格拍照。离开前可以重拍。"]);
    const photos=[];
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
        photos.push(image);
      }
    }
    if (photos.length!==animals.length) return;
    const save=document.createElement("button");
    save.id="saveWildlife";
    save.className="saveDeck";
    save.textContent="保存四季生灵合影页";
    chapter.append(save);
    const active=()=>save.isConnected && chapter.open && !chapter.closest('[hidden]');
    save.onclick=async()=>{
      save.disabled=true;
      try {
        const sheet=await load("wildlife",true);
        if (!active()) return;
        if (!sheet) {
          save.textContent="动物插图未载入，点此重试";
          return;
        }
        for (const photo of photos) {
          try { await photo.decode(); }
          catch {
            save.textContent=photo.alt+"的照片无法读取，请重新拍摄";
            return;
          }
          if (!active()) return;
        }
        save.textContent="保存四季生灵合影页";
        download(album(photos,sheet),"四季旅人-小路生灵.png",active);
      } finally {save.disabled=false;}
    };
  }
  return {byArea,byId,paint,subject,journal,restore};
})();
