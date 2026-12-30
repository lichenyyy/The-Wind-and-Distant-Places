"use strict";
// These residents live between existing stops. Their props are derived from the
// journey, so looking again cannot start a new day or grant a second reward.
const Neighbors=(()=>{
  const fruit={
    id:"sunLadder",area:"terrace",x:1620,name:"帮秋禾推一把",resident:true,
    make:()=>[
      Script.move("sunSeat","秋禾　爸给梯脚安了小轮子。搭把手，咱们往太阳底下推。","把轮子卡稳",.77,{start:.13}),
      Script.act("sunSeat","秋禾　爸，坐这儿。手还挺有劲吧？","等他摊开手",{seated:true}),
      Script.act("sunSeat","秋禾爸爸　你们小时候，一人一个。今天也不许抢。","接过两个柿饼",{seated:true,offer:true,pause:1.16}),
      Script.say("sunSeat","秋禾","右边这个少了一口。爸，你又替我们尝甜不甜啦？",{seated:true,empty:true})
    ]
  };
  const cast={id:"playbill",area:"grotto",x:1260,name:"翻看歪歪的演员表",resident:true,
    make:()=>[Script.act("castList","墨迹还在，铅笔画的袜子倒是添了两双。","沿晾衣绳看过去",{hung:true,extra:true})]};
  function prop(s) {
    if(s.area===fruit.area && s.thread?.done?.includes("W1"))return fruit;
    if(s.area===cast.area && s.thread?.dates?.includes("R3"))return cast;
  }
  function nearby(s) {
    const item=prop(s);
    if(item && Math.abs(s.x-item.x)<79)return item;
  }
  const red="#9f3c27", wood="#653327",cloth="#36555d",indigo="#243948";
  function ladder(g,roll) {
    const plank=(x,y,w,h)=>{
      g.fillStyle=wood;g.fillRect(x-3,y-3,w+6,h+6);
      g.fillStyle=red;g.fillRect(x,y,w,h);
      g.fillStyle="#fcab52";g.fillRect(x,y,w,3);
      g.fillStyle="#df7550";g.fillRect(x+2,y,2,h);
    };
    for(const side of [-1,1]){
      g.save();g.translate(83*side,0);g.transform(1,0,.059*side,1,0,0);
      plank(-8,-337,16,329);g.restore();
      g.save();g.translate(83*side,-13);g.rotate(roll);
      for(const [r,c] of [[16,wood],[12,"#db974f"],[6,indigo],[3,"#ffe3a2"]]){
        g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill();
      }
      g.fillStyle=wood;g.fillRect(-1,-13,2,9);g.restore();
    }
    for(let i=0;i<5;i++) {
      const w=165-6*i, y=-81-i*58;
      plank(-w/2,y,w,12);
      for(const sign of [-1,1]){
        g.fillStyle="#ffdc86";g.beginPath();g.arc(sign*(w/2-6),y+6,2.5,0,7);g.fill();
      }
    }
    plank(-98,-85,196,17);
  }
  function world(g,cam,s,t) {
    const item=prop(s);
    if(!item || Math.abs(item.x-cam-640)>740)return;
    g.save();g.translate(item.x-cam,556);
    if(item===fruit) {
      g.fillStyle="#69391c66";g.beginPath();g.ellipse(0,3,66,6,0,0,7);g.fill();
      g.rotate(.043);g.scale(.45,.45);ladder(g,0);
    }else {
      g.fillStyle=wood;g.fillRect(-3,-187,6,188);
      g.translate(0,-151);g.rotate(-.092+.022*Math.sin(t*2.6));
      g.fillStyle="#ffe7af";g.fillRect(-69,-39,138,82);
      g.textAlign="center";g.fillStyle=indigo;g.font="bold 15px serif";g.fillText("演 员 表",0,-14);
      g.font="bold 13px serif";g.fillText("寻枝　时屿",0,2);
      g.fillStyle=red;g.font="bold 16px serif";g.fillText("把雨挡住的人",0,25);
    }
    g.restore();
  }
  function paint(k) {
    if(k.kind==="sunSeat") orchard(k);
    if(k.kind==="cupShow") curtain(k);
    if(k.kind==="castList") poster(k);
  }
  function earth(g,y,light,dark) {
    const earth=g.createLinearGradient(0,y,0,590);
    earth.addColorStop(0,light);earth.addColorStop(1,dark);
    g.fillStyle=earth;
    g.beginPath();g.moveTo(0,y+8);
    for(let i=1;i<=128;i++)g.lineTo(i*10,y+6*Math.cos(i*.13)+2*Math.sin(i*2.4));
    g.lineTo(1280,720);g.lineTo(0,720);g.fill();
    for(let i=0;i<550;i++) {
      g.fillStyle=i%3?"#ffd99b55":"#462f355e";
      g.fillRect((i*53)%1280,y+10+(i*1337%176),1+i%8,1+i%2);
    }
  }
  function orchard({g,art,f,b,pos,t,u,box,oval,line,layer,still}) {
    const p=b.seated?1:Math.min(1,Math.max(0,(pos-.13)/.64));
    const cx=431+307*p;
    earth(g,382,"#db9453","#67342d");
    for(let j=0;j<95;j++){
      const h=(j*173)%1279;
      oval(h,390+Math.cos(j)*9,15+j%19,5+j%8,j%3?"#8b612d":"#ad712d");
      line("#dca737",2,h,390,h+12*Math.sin(j),354+j%29);
    }
    const sun=g.createRadialGradient(744,204,15,744,204,440);
    sun.addColorStop(0,"#fff1a6af");sun.addColorStop(1,"#ffc98100");
    g.fillStyle=sun;g.fillRect(0,0,1280,580);
    oval(732,446,293,22,"#ffe7a6b0",-.03);
    oval(cx-64,446,201,12,"#4c241d60");
    oval(cx-186,447,73,7,"#4c241d79");
    oval(cx+25,443,124,6,"#4c241d77");
    // Wheels travel the same distance as the handrail.
    layer(cx,443,1,0,()=>ladder(g,p*307/16));
    const seat=b.seated?(b.offer||b.empty?1:u):0;
    if(art.couriers)layer(cx-272,80,1,0,()=>{
      const body=()=>{
        g.save();g.translate(169,0);g.scale(-1,1);
        g.drawImage(art.couriers,866,0,405,887,0,0,169,370);
        g.restore();
      };
      // The basket stays under the other arm. Pivot the painted forearm
      // around the cuff and lower it as her father takes his seat.
      const arm=new Path2D("M134 158L145 217L165 224L165 152Z");
      g.save();
      const mask=new Path2D(arm);mask.rect(0,0,169,370);
      g.clip(mask,"evenodd");body();g.restore();
      g.save();
      g.translate(143,157);g.rotate(-.988*(1-seat));g.translate(-143,-157);
      g.clip(arm);body();g.restore();
      if(!still && Math.sin(t*2.95+.42)>.989) {
        line("#efae78",5,82,45,90,45);
        line("#603626",1.6,82,46,86,47,90,45);
      }
    });
    const lift=b.offer?u:b.empty?1-u:0;
    const skin="#de9562",cheek="#fac187",edge="#683927";
    const x=932-194*seat, y=445;
    oval(x,y,76,8,"#4c241d66");
    layer(x,y,1,0,()=>{
      const twill=g.createLinearGradient(-60,0,55,0);
      for(const [at,color] of [[0,"#83593f"],[.14,"#596765"],[.5,"#3c5557"],[.9,"#244149"],[1,"#1a303d"]])twill.addColorStop(at,color);
      for(const d of [-1,1]) {
        const knee=33*d+seat*13, ankle=knee-10*seat;
        line(indigo,40,d*22,-122+39*seat,knee,-67,ankle,-19);
        line("#536574",5,knee-9,-74,ankle-9,-28);
        line("#101f315a",4,knee+11,-62,knee+2,-56,knee+8,-53);
        line("#83938c8a",3,knee-10,-73,knee-3,-69,knee+13,-69);
        line("#d7bd89",28,ankle,-22,ankle,-14);
        box(ankle-27,-17,43,17,8,"#432c24");
        line("#c39b6d",4,ankle-24,-2,ankle+13,-2);
      }
      layer(0,-119+38*seat,1,-.047+.026*Math.sin(t*2.3),()=>{
        box(-54,-111,108,126,28,indigo);
        box(-52,-111,99,117,24,twill);
        line("#25383a",3,6,-43,33,-47,33,-17,9,-17,6,-43);
        line("#9d9979",2,6,-43,33,-47);
        line("#9d9979",2,-46,-9,-23,-6,24,-10,47,-9);
        line("#9fa993",9,-30,-109,-10,-73,17,-108);
        line(indigo,4,-11,-70,-16,-7);
        for(let j=0;j<3;j++) line("#d1bc8a",4,-19,-56+18*j,-6,-55+18*j);
        // His eyes go from his daughter's face to his hands before he opens them.
        const down=b.offer?Math.sin(u*Math.PI):0;
        const chuckle=b.empty?Math.sin(u*Math.PI*3)*.09:0;
        layer(-7,-135,1,-.11-.18*down+chuckle,()=>{
          oval(37,5,11,14,skin);
          oval(0,1,41,47,edge);oval(0,1,39,45,skin);oval(-5,-4,35,39,cheek);
          oval(28,-14,11,19,"#8c7e69");
          oval(3,-29,48,22,indigo,-.08);oval(-19,-25,43,8,cloth,-.08);
          line("#c09858",3,-52,-22,-20,-25,20,-30);
          const shut=(!still && Math.sin(2.37*t)>.988)||b.empty;
          for(const e of [-26,4]) {
            line("#655448",5,e-6,-11,e+6,-13);
            if(shut)line(edge,3,e-5,2,e,-1,e+5,2);
            else oval(e-2+3*down,0+6*down,2.9,4.4,edge);
            line("#b97049",2,e-5,7,e+2,8);
          }
          line("#b66b46",2,-12,1,-18,12,-11,14);
          oval(-11,12,8,4,skin);
          for(const d of [-1,1])oval(-10+d*23,13,7,4,"#df785d77");
          const talk=b.offer&&!still && f.age<1.66 ? 4*Math.abs(Math.sin(12*t)) : 0;
          oval(-10,28,10,2+talk,edge);
          for(const d of [-1,1])oval(-10+d*12,21,15,5,"#96816a",d*.31);
        });
        for(const d of [-1,1]) {
          const a=b.offer ? (still?1:Journey.ease((f.age-(d>0?.29:.08))/.69)) : lift;
          const hx=d*(64+34*a), hy=18-80*a;
          line(indigo,34,d*41,-84,d*62,-32,hx,hy);
          line(twill,29,d*41,-84,d*62,-32,hx,hy);
          line("#a9ae91",18,hx,hy+7,hx+1,hy+14);
          layer(hx,hy,1,0,()=>{
            oval(0,-2,15+11*a,14,skin);
            for(let i=0;i<4;i++) {
              const end=d*(13+a*(21-i*1.7));
              line(skin,5,0,2+i*2,end,-5+i*4);
              line(cheek,3,0,1+i*2,end,-6+i*4);
            }
            oval(-d*7,-6,6,10,cheek,d*.66);
            if(b.offer && a>0)layer(3*d,-10-7*a,a,-d*.1,()=>{
              oval(0,0,21,13,edge);oval(0,-2,20,12,"#bf592b");
              oval(0,-5,17,8,"#e88641");oval(-5,-8,8,3,"#ffdb96");
              for(let j=0;j<11;j++)oval(Math.sin(j*4)*14,Math.cos(j)*7-2,1.6,1,"#ffecc4");
            });
          });
        }
      });
    });
    for(let i=0;i<13;i++)oval((73+i*241+22*Math.sin(i+t))%1280,81+(i*37)%351,5,2,"#ffde7dbf",t+i);
  }
  function poster({g,b,box,text,paper,line,oval,pos,t,layer,v,hand}) {
    const q=b.hung?1:Math.max(0,Math.min(1,(pos-.15)/.7));
    const n=b.extra?8:6,tip=332+616*q;
    layer(640,274,1,-.033+.008*Math.sin(t*1.7),()=>{
      line(wood,9,-500,-175,0,-160,520,-191);
      box(-382,-175,775,389,6,"#302c37aa");
      box(-387,-181,774,384,5,paper);
      for(let i=0;i<26;i++)line("#ca965728",1,-385,-163+14*i,385,-173+14*i);
      for(const d of [-1,1]) {
        line("#c5763e",21,308*d,-199,307*d,-143);
        line("#ffe8a4",4,308*d-5,-197,307*d-5,-145);
        oval(307*d,-174,4,4,wood);
      }
      text("蓝 潮 洞　·　演 员 表",0,-111,32,indigo);
      line("#b1724b",2,-300,-91,300,-91);
      text("狗 嘴　 寻枝　　　 两 只 左 耳　 时屿",0,-47,23,indigo);
      text("肚 子 叫　 阿澈　　　被 吃 掉 的　 "+(v.dog?"船长的帽子":"月亮"),0,-7,23,indigo);
      text("把雨挡住的人　夏栖",0,62,49,red);
      line("#ac5e43",2,-195,70,-11,77,130,70,197,76);
      line(cloth,3,-308,95,8,106,308,95);
      const chalk=["#b34c41","#467575","#76648f","#c58a35"];
      for(let j=0;j<n;j++) {
        const h=Math.max(0,Math.min(1,q*n-j));
        const x=-308+(j+.5)*616/n;
        if(h===0)continue;
        layer(x,105-8*(x/284)**2,h,(j%2?.2:-.12)+.06*Math.sin(t*2+j),()=>{
          if(j%2)g.scale(-1,1);
          line(indigo,24,0,7,0,46,-20,48);
          line(chalk[Math.floor(j/2)],19,0,7,0,46,-20,48);
          line("#ffedbd",4,-9,13,9,13);
          line("#ffedbd",4,-8,22,8,22);
          line(wood,6,-4,-4,-4,6);
        });
      }
    });
    if(!b.hung){
      line(indigo,13,tip+15,401,tip+99,523);
      line("#f4b847",8,tip+15,401,tip+99,523);
      line(wood,5,tip+9,393,tip+15,401);
      hand(tip+32,423,false,.52,-.26,false,true);
    }
  }
  function curtain({g,art,b,f,t,box,oval,line,layer,still,text,paper}) {
    const beat=b.knock||0,age=f.age,drop=beat===3;
    const open=drop?(still?1:Journey.ease((age-.61)/.62)):0;
    const pulse=at=>!still && beat && age>=at&&age<at+.18 ? Math.sin((age-at)*Math.PI/.18):0;
    const echo=pulse(.34)+pulse(.55);
    const sea="#224f68";
    box(0,0,1280,720,0,"#17335952");
    earth(g,393,"#e5ba82","#80543f");
    oval(660,458,437,32,"#16313a66");
    // Stagger the children. Their eyes track the falling edge before the laugh.
    for(let i=0;i<4;i++){
      const h=360+32*Math.sin(i*2),look=drop?Math.sin(open*Math.PI):0;
      const smile=drop&&open>.8;
      const dress=["#c96a44","#e3a34a","#547a6f","#407592"][i],hair=i%2?wood:"#362538";
      layer(360+147*i,449,1,0,()=>{
        oval(0,-1,58,7,"#16313a55");
        for(const sign of [-1,1]){
          line("#efb981",21,sign*18,-92,sign*21,-18);
          box(sign*21-19,-20,39,20,9,indigo);
        }
        const bounce=smile?4*Math.sin(9*t+i):0;
        const shirt=g.createLinearGradient(-44,0,44,0);
        shirt.addColorStop(0,"#453946");shirt.addColorStop(.12,dress);shirt.addColorStop(.79,dress);shirt.addColorStop(1,"#604446");
        box(-45,-h*.52+bounce,90,h*.52-58,22,shirt);
        line(indigo,14,-33,-62,33,-62);
        for(let k=0;k<2;k++)line("#ffecae",4,-7,-h*.52+60+k*16,7,-h*.52+60+k*16);
        line(paper,5,-39,-81,40,-81);
        layer(0,-h*.57+bounce,1,.081*Math.sin(2*t+i)+look*.11,()=>{
          oval(0,-12,54,57,hair);
          if(i%2)for(const d of [-1,1])oval(d*45,-19,17,19,hair);
          const warm=g.createRadialGradient(-4,4,8,0,0,53);
          warm.addColorStop(0,"#ffdeb3");warm.addColorStop(.8,"#f2bb86");warm.addColorStop(1,"#c87954");
          oval(0,3,49,47,warm);
          for(let j=0;j<3;j++)oval(-26+j*26,-31,23,12,hair,-.36);
          if(i===1||i===2) {
            oval(0,-40,53,25,i===1?"#d79c48":"#277881");
            oval(i===1?19:-10,-29,51,6,i===1?"#f5cc71":"#489495",i===1 ? .1 : -.05);
            line(paper,3,-45,-37,-4,-34,45,-39);
          }
          if(!i)oval(-32,-46,13,12,"#f5c354");
          for(const d of [-1,1]){
            const x=d*20;
            oval(d*32,16,10,5,"#df8075");
            line(hair,2,x-8,-7,x-1,-9,x+5,-8);
            if(smile)line(wood,4,x-6,5,x,0,x+6,5);
            else oval(x,4+look*6,4,6,wood);
            line(dress,23,d*40,61,d*56,90,d*45,42);
            oval(d*44,36,12,15,"#efaf7a");
          }
          for(let k=0;k<3;k++)oval(-24+24*k,13+k%2,1.5,1,"#b6744f");
          oval(0,24,9,smile?7:3,"#8e4242");if(smile)oval(0,27,6,3,"#f2907a");
        });
      });
    }
    const lean=beat===2?(still?1:Journey.ease((age-.47)/.37)):Number(drop);
    layer(981-42*lean,450,1,-.024*open,()=>{
      oval(0,-2,55,8,"#1f293a70");
      if(art.crew) {
        // Crop the forearms below the rolled cuffs before posing the palms.
        g.save();g.beginPath();g.moveTo(-60,-386);g.lineTo(56,-386);
        g.lineTo(56,-247);g.lineTo(28,-247);g.lineTo(30,-168);
        g.lineTo(49,-130);g.lineTo(49,0);g.lineTo(-53,0);
        g.lineTo(-53,-151);g.lineTo(-35,-169);g.lineTo(-33,-242);
        g.lineTo(-60,-242);g.closePath();g.clip();
        g.drawImage(art.crew,500,6,149,495,-60,-386,116,386);g.restore();
        if(open>.7) {
          const laugh=still?1:Journey.ease((age-1.05)/.46);
          for(const eye of [-8,9]) {
            line("#f7c595",4*laugh+.01,eye-3,-352,eye+3,-352);
            line(wood,1.5,eye-3,-352,eye,-352-laugh*2,eye+3,-352);
          }
          oval(1,-341,5,1+2.7*laugh,"#854132");
        }
      }
      for(const d of [-1,1]) {
        const yaw=.08*Math.sin(t*2+d);
        const handY=-284+13*d+6*Math.sin(t*1.7);
        const elbowX=d*48-2;
        line("#a57049",22,elbowX,-251,elbowX,-228,d*68,handY);
        line("#edba88",18,elbowX,-251,elbowX,-228,d*68,handY);
        line("#ffdab2",6,elbowX-4,-247,elbowX-4,-234,d*68-3,handY);
        line("#fff1cc",10,elbowX-10,-248,elbowX+10,-249);
        layer(d*68,handY,.84,d*.15+yaw,()=>{
          oval(0,1,20,24,"#f8ca96");
          for(let j=0;j<4;j++)line("#f8ca96",8,-13+j*9,-7,-18+j*12,-29-(j===1||j===2?9:0));
          line("#f8ca96",9,-10*d,10,-26*d,-9);
          oval(0,0,13,9,"#fff4da");oval(-3,0,6,7,indigo);oval(-5,-3,2,2,paper);
        });
      }
    });
    const y=65+410*open;
    layer(0,y,1,0,()=>{
      const height=330*(1-open)+29;
      box(182,0,937,height,12,"#fff2ce");
      for(let i=0;i<8;i++){
        const x=206+i*118,wave=Math.sin(t*1.8+i)*6+(i%2?11:-9)*echo;
        line("#dfc6998a",22,x,15,x+wave,height-19);
      }
      line("#b6915e",3,185,height-12,1116,height-12);
      line("#396d81",7,184,14,1116,14);
      line("#397382",5,184,21,1116,21);
      if(!drop && beat)for(const [i,at] of [.34,.55].entries()) {
        const q=still?1:Journey.ease((age-at)/.29);
        if(q>0)text("咚",578+i*122,137+22*i-12*q,32*q,sea);
      }
    });
    layer(197,465,1,.11*pulse(0),()=>{
      oval(0,16,78,15,"#0b314679");
      oval(55,-32,29,23,indigo);oval(55,-32,21,15,"#b19e74");
      box(-55,-81,110,97,28,paper);
      oval(0,-75,55,17,sea);oval(0,-75,47,13,"#a28561");
      line(sea,6,-48,-49,48,-49);
      line(sea,3,-48,-40,48,-40);
      line(wood,14,-167,-17,-74,-86+11*pulse(0));
      oval(-72,-85+11*pulse(0),15,15,"#cc8248");
    });
  }
  return {world,nearby,paint};
})();
