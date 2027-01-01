"use strict";
// The seventh card travels from the night market to the sea. Palm, print and
// shadow use the same five fingertips. Only the wrist position is interactive.
const NightMarket=(()=>{
  const {sin,cos,PI}=Math, ease=Journey.ease;
  function path(g,d,fill,edge,w=1.5) {
    const shape=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(shape);}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(shape);}
  }
  function ramp(g,x,y,xx,yy,...colors) {
    const grad=g.createLinearGradient(x,y,xx,yy);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  const fingers=[
    [-51,-29,22,84,-.17],[-20,-47,25,107,-.058],[13,-53,26,121,.025],[45,-48,26,107,.082]
  ];
  function palm(k,cx,cy,scale,angle,{flip=false,back=false,curl=0,wave=0,ink,cloth=false}={}) {
    const {g,layer,oval,line}=k;
    layer(cx,cy,scale,angle,()=>{
      if(flip)g.scale(-1,1);
      const edge=ink||"#874333", crease="#a8543c99";
      const skin=ink||ramp(g,-69,0,81,0,"#be6747","#ffbf89","#ffe3ae","#f4ac76","#b05838");
      const wrist="M-58 -34 Q-64 8 -48 53 Q-43 65 -45 86 L-64 356 H61 L39 81 Q38 65 49 52 Q65 30 67 -10 L55 -46 Q4 -79 -58 -34Z";
      if(!ink) {
        path(g,wrist,skin,edge,2);
        path(g,"M-42 56 Q-25 87 34 64 L41 95 Q-17 114 -44 84Z","#b34a2829");
        path(g,"M-34 84 Q0 97 32 78 M17 99 Q21 120 6 158",null,crease,1.1);
        const sleeve=cloth?["#64382d","#dfac61","#ffe2aa","#b56d3a"]:["#192c3a","#42635f","#497875","#1e3641"];
        path(g,"M-64 138 Q-11 115 58 145 L99 464 H-108Z",ramp(g,-75,0,83,0,...sleeve),"#48302b",2);
        path(g,"M-62 155 Q-24 128 61 156 L64 185 Q3 145 -62 155Z","#261a2d61");
        path(g,"M-64 150 Q-78 128 -60 115 Q-9 89 52 116 Q72 126 60 155 Q0 126 -64 150Z",
          ramp(g,-65,0,61,0,"#ae6b45","#ffe7b6","#fff1cd","#d49660"),"#603b2c",2);
        path(g,"M-64 141 Q-6 118 62 143 M-58 126 Q-9 97 46 119 M-46 157 Q-25 175 -49 238 M31 165 L54 262",null,"#572d265d",1.6);
        path(g,"M-62 122 Q-20 97 23 111 M-48 140 Q-4 125 44 139",null,"#fff7d4",2.8);
      }else path(g,"M-60 -36 Q-67 14 -45 50 Q-4 85 49 52 Q66 25 64 -29 Q9 -79 -60 -36Z",ink);
      for(const [i,[x,y,w,length,a]] of fingers.entries()) {
        // Bend the outer fingers first. The pad rolls towards the camera
        // as the distal joint closes, exposing the underside of the tip.
        const flex=ease(curl*(1.25-i*.082));
        const h=length*(1-flex*.62);
        layer(x,y,1,a+wave*(.035+i*.018)+flex*(1.5-i)*.09,()=>{
          const r=w/2;
          const fill=ink||ramp(g,-r,0,r,0,"#e39868","#ffdda2","#ffebbb","#eda36d");
          const tip="M"+(-r-2)+" 7 Q"+(-r+2)+" -13 "+(-r)+" "+(-h*.55)+
            " L"+(-r+1)+" "+(-h+r)+" Q"+(-r+3)+" "+(-h-2)+" 0 "+(-h)+
            " Q"+r+" "+(-h)+" "+(r-1)+" "+(-h+r)+" L"+r+" "+(-h*.42)+" Q"+(r-2)+" -13 "+(r+2)+" 5";
          path(g,tip,fill,ink?null:edge,1.55);
          if(ink)return;
          if(back || flex>.4){
            const top=-h+7;
            path(g,"M-8 "+(top+13)+" q-1 -9 1 -13 q7 -4 14 0 q3 9 0 14 Q1 "+(top+18)+" -8 "+(top+13)+"Z","#f4ae85","#c47652",.95);
            line("#fff1d1",1.8,-5,top,3,top-.5);
          } else oval(0,-h+16,w*.34,12,"#e2885f50",.2);
          for(const d of [.32,.61]){
            g.save();g.translate(0,-h*d);
            path(g,"M-9 -2 Q-2 2 7 0 M-4 2 Q3 4 8 2",null,"#aa49336c",1.05);
            g.restore();
          }
          if(flex>.01)oval(0,-h+14,10,14,"rgba(169,67,47,"+.43*flex+")");
          path(g,"M-8 -8 Q-3 -3 4 -5",null,"#9d4d344c",1);
        });
      }
      layer(41,5,1,.05-.63*curl+.055*wave,()=>{
        const thumb="M7 36 Q24 20 31 -1 Q36 -20 51 -37 C63 -54 60 -73 52 -74 Q43 -79 37 -65 Q28 -49 18 -43 Q5 -38 -3 -22 Q-17 -5 -16 13";
        path(g,thumb,ink||ramp(g,0,-43,40,-12,"#ed9963","#ffdfa2","#fac68c","#bf6540"),ink?null:edge,1.7);
        if(!ink) {
          path(g,"M24 -42 Q32 -36 39 -37 M7 -19 Q16 -22 26 -18",null,crease,1.2);
          if(back)oval(49,-62,6,10,"#fff0ca",.42);
        }
      });
      if(!ink){
        if(!back){
          path(g,"M-53 -8 Q-14 -21 16 -34 M-38 -28 Q14 -23 13 46 M-31 19 Q-9 13 17 -9 M-18 47 Q-9 37 -9 30",null,crease,1.38);
          path(g,"M-48 8 Q-2 -8 17 -27 M-43 37 Q-20 56 1 56",null,"#ffedbfaa",2.4);
          oval(30,21,17,31,"#f0825740",.41);
        }else{
          for(const x of [-42,-18,11,41]){
            oval(x,-24,10,6,"#c2573d33");
            line("#fff1bfa1",2,x,-12,x*.62,47);
          }
        }
      }
    });
  }
  function seventh(k,x,y,scale,angle,turn=0) {
    const {g,box,layer,text,line,oval}=k;
    layer(x,y,scale,angle,()=>{
      const side=cos(turn*PI);
      g.scale(Math.max(.013,Math.abs(side)),1);
      box(-164,-193,338,409,11,"#321e2977");
      box(-172,-204,344,408,9,ramp(g,-170,-196,160,199,"#fffde5","#ffedbf","#ecc089"));
      box(-158,-189,316,378,6,"#fff7d8");
      if(side<0) {
        text("寄 往",0,-108,19);
        for(let j=0;j<3;j++)line("#ac7244",1,-123,-34+j*51,123,-34+j*51);
        text("寻 枝",79,153,19);
        return;
      }
      text("第 07 张",0,-147,27,"#98462f");
      line("#d19e5c",1.5,-128,-125,128,-125);
      palm(k,-36,16,.65,-.14,{ink:"#c76643"});
      palm(k,66,24,.42,.23,{ink:"#247577",flip:true});
      for(let j=0;j<135;j++)oval((j*53)%231-118,(j*11.3)%134-85,1.35,.86,"#fff7d852");
      text("我学会画手了。",0,91,20);
      text("画你的时候，",0,120,20);
      text("还是画成六岁那么大。",0,149,20);
    });
  }
  function light({g,box,oval,t}) {
    const glow=g.createRadialGradient(684,202,50,664,233,840);
    glow.addColorStop(0,"#ffb4444a");glow.addColorStop(.76,"#270d2845");glow.addColorStop(1,"#100f2f7a");
    box(0,0,1280,720,0,glow);
    for(let i=0;i<31;i++){
      const x=(i*303.3+4*sin(i+t))%1280;
      if(x>333&&x<970)continue;
      oval(x,(929+i*79-t*(5+i%6))%534,3+i%6,3+i%6,"#ffc66652");
    }
  }
  function hands(k){
    const {g,b,v,pos,t,f,kind,still,hand,layer,box}=k;
    const again=kind==="again", take=kind==="withdraw", choose=kind==="compare";
    const open=still?1:ease((f.age-.22)/.72);
    const aside=!!v.beside;
    const q=choose?0:take?1-ease((.78-pos)/.465):again?0:ease((pos-.18)/.475);
    const breathe=sin(t*1.9);
    const fold=take?1-q:again||kind==="repeatPalm"?1:0;
    const cardX=238+54*fold;
    const cardY=270+34*fold;
    light(k);
    const plank=ramp(g,0,394,0,535,"#fac77d","#bd6c36","#683829","#361f24");
    box(0,401,1280,242,0,plank);
    box(0,405,1280,7,2,"#ffe198");
    for(let i=0;i<29;i++)box(i*167%1280,415+i*7%121,98+i%4*33,2,1,"#622e2444");
    seventh(k,cardX,cardY,.86,-.135+.17*fold,.24*fold);
    const flex=choose?.67:again?.42*(1-open):take?.4*fold:kind==="repeatPalm"?0:.67*(1-q);
    const hisX=836-47*q;
    const hisY=288+2.1*breathe+47*flex;
    palm(k,hisX,hisY,1.1,.17-.13*q,{flip:true,curl:flex,cloth:true});
    if(again) {
      hand(391-48*open,381+258*open,true,.51,.36,false,true);
      return;
    }
    const x=409+(aside?125:365)*q;
    const y=487-188*q-3*breathe;
    if(!aside && q>.56) {
      g.save();g.globalAlpha=ease((q-.56)/.44)*.29;
      palm(k,x+7,y+8,.97,-.07,{ink:"#6e201a",flip:true});
      g.restore();
    }
    if(take && q<.42){
      const pinch=1-ease(q/.42);
      g.save();g.globalAlpha=1-pinch;
      palm(k,x,y,.93,-.53+.48*q,{back:!aside,flip:!aside,curl:pinch});g.restore();
      g.save();g.globalAlpha=pinch;
      hand(387+115*q,381+77*q,true,.51,.36,false,true);g.restore();
    }else if(!choose||!v.hand){
      palm(k,x,y,.93,-.53+.48*q,{back:!aside,flip:!aside,curl:.35*(1-q)});
    }
  }
  function trace(k){
    const {g,layer,box,t,b,pos,still,oval}=k;
    const dx=b.target!=null?(pos-.56)*719:0;
    const wave=still?0:sin(t*4.34)*(b.target==null?1:.36);
    palm(k,645,314,1.09,.11*wave,{wave,cloth:true});
    layer(645+dx,271,1,-.03,()=>{
      box(-239,-189,478,389,8,"#fff7d34a");
      box(-237,-188,474,7,3,"#fffce6d6");
      box(-237,193,474,6,3,"#fffce6d6");
      g.strokeStyle="#fff4d395";g.strokeRect(-238,-187,476,384);
      g.globalAlpha=.76;
      palm(k,0,44,.65,.14*wave,{ink:"#1a6060",wave});
      g.globalAlpha=1;
      for(const i of [-1,1])oval(i*208,-157,7,7,"#ffe4a7");
    });
    k.hand(416+dx,411,true,.52,.34,false,true);
    k.hand(872+dx,418,false,.51,-.4,false,true);
    k.text("07",462+dx,157,28,"#fff9d6");
  }
  function reread(k){
    const {g,layer,box,text,hand,oval,v,pos,line}=k;
    const rest=Letters.map((_,i)=>i).filter(i=>![v.first,3,11,5].includes(i));
    rest.push(5);
    // The last card must be visible even at the very first valid drag position.
    const at=(rest.length-1)*Math.min(1,Math.max(0,(pos-.05)/.68));
    const n=rest[Math.floor(at)],end=n===5;
    const turn=end?0:sin(PI*(at%1));
    light(k);
    layer(635,275,1,-.045,()=>{
      box(-294,-156,594,335,12,"#663331");
      for(let i=0;i<5;i++)box(-288+i*3,-158-i*2,569,322,10,i%2?"#b57947":"#ffda94");
      layer(9-50*turn,-9-13*turn,1,-.07*turn,()=>{
        box(-277,-165,554,320,8,"#fff5d5");
        const [num,copy,doodle]=Letters[n];
        text("第 "+num+" 张　　　寄往　＿＿＿＿＿＿",0,-114,25);
        line("#be854c",2,-226,-88,226,-88);
        for(let i=0;i<3;i++)text(copy.slice(i*17,i*17+17),0,-38+i*42,25);
        if(end) {
          oval(138,99,26,23,"#c77e4026");
          oval(174,81,11,9,"#c77e4030");
        }else text(doodle,0,111,21,"#b76141");
      });
      hand(-269,116,true,.63,.66,false,true);
      hand(264-(end?145:22*turn),end?-21:65,false,.71,-.61,false,true);
    });
  }
  function faces(k,eating=false){
    const {g,f,b,art,t,layer,oval,still,kind}=k;
    const reply=b.checkpoint===8,ask=kind==="askPalm";
    const up=still?1:ease((f.phase-(f.glanceStart??0)-.35)/.83);
    const shy=reply?(still?1:ease((f.age-.21)/.66)):0;
    const down=ask?.68:1-up+.71*shy;
    const nod=still?0:sin(PI*ease(f.age/1.49));
    const breath=2*sin(2.36*t),he=b.who==="时屿",she=b.who==="寻枝";
    const speech=still?0:ease((1.15-f.age)/.33)*Math.max(0,.53*sin(17*f.age)+.47*sin(26*f.age));
    if(art["view-shiyu"])layer(eating?744:876,70-breath+5*nod*he,eating?1:.8,-.067*down-.025*nod*he,()=>{
      g.translate(-206,0);
      g.drawImage(art["view-shiyu"],0,0,396,1008);
      Traveller.profileExpression(g,.91*down,.22+.68*shy+(eating?.6:0),still?0:Traveller.blink(t,true));
      oval(132,204,26,13,reply?"#df503f38":"#df503f1f",-.19);
      if(he)oval(96,229,9,4*speech,"#894433",-.1);
    });
    if(!eating&&art.dawn)layer(393,115+breath+4*nod*she,.78,.075*down+.023*nod*she,()=>{
      g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
      const close=still?0:Math.max(Traveller.blink(t),reply?.85*sin(PI*shy):0);
      Traveller.eyelid(g,close,98,176,2.03);
      Traveller.eyelid(g,close,137,174,1.03);
      if(she)oval(119,228,10,3.6*speech,"#9b4c3a",.08);
      oval(84,207,30,14,"#de624532");
    });
  }
  function lantern(g,x,y,scale,captain,t){
    g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(.043*sin(1.4*t));
    g.lineCap="round";
    const halo=g.createRadialGradient(0,61,0,0,61,125);
    halo.addColorStop(0,"#fffcb9dd");halo.addColorStop(.52,"#ffac375d");halo.addColorStop(1,"#ff9a2800");
    g.fillStyle=halo;g.fillRect(-126,-63,252,252);
    path(g,"M0 -358V15M0 104V146",null,"#782d21",4);
    path(g,"M-8 148L-5 120H5L8 148Z","#d74a2a");
    path(g,"M-31 9C-77 16 -76 92 -31 104H31C76 92 77 16 31 9Z",
      ramp(g,-64,0,64,0,"#cb3923","#ffa745","#ffda6d","#ff9a3c","#c73325"),"#ffc975",2);
    path(g,"M-27 11Q-56 51 -26 103M26 11Q55 51 26 103",null,"#d544245e",2);
    for(const j of [5,103]){g.fillStyle="#832c21";g.fillRect(-33,j,66,8);}
    if(!captain)path(g,"M23 25A26 26 0 1 0 38 66Q3 67 23 25Z","#fff8bd");
    path(g,"M-26 48L-14 31L0 44L17 37L25 57L39 59L27 70L9 69L5 89L-16 89L-26 76L-41 60L-23 66Z","#fffbdf","#87432e");
    path(g,"M-14 31L0 44L-12 60Z M-22 71L5 89H-16Z","#c48452");
    g.fillStyle="#522321";g.beginPath();g.arc(14,54,3,0,2*PI);g.fill();
    if(captain){
      path(g,"M-14 37L-16 21L4 17L23 25L17 39Z","#fcf2d4","#395070");
      path(g,"M-14 34L25 37L17 43L-13 39Z","#27456a");
      path(g,"M2 23L2 32M-2 26H6M-4 29Q1 36 9 29",null,"#d58b2f",1.7);
    }
    g.restore();
  }
  function world(g,s,cam,t){
    if(s.thread?.done?.includes("A3"))lantern(g,505-cam,214,.78,s.thread.choices?.dog===1,t);
  }
  function queue(k){
    const {g,layer,oval,line,box,art,b,t,v,pos,text,still,f}=k;
    const away=b.turned?(still?1:ease(f.age/.9)):0;
    const walk=b.turned?1:ease(pos/.58);
    light(k);
    box(0,0,1280,53,0,"#57242188");
    lantern(g,930,48,1.27,v.dog===1,t);
    if(art.couriers)g.drawImage(art.couriers,866,0,405,887,944,103,213,466);
    const x=-178+476*walk-133*away;
    const bob=still?0:6*sin(44*walk+11*away);
    if(art["view-shiyu"])layer(x+97,124+bob,.48,.046*walk,()=>{
      if(away<.62)g.scale(-1,1);
      g.drawImage(art["view-shiyu"],-198,0,396,1008);
      Traveller.profileExpression(g,.4,.62,still?0:Traveller.blink(t,true));
    });
    if(art.dawn)layer(x-76,173-bob,.5,.083,()=>{
      g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
    });
    // Children in matching uniforms with satchels stand ahead of the pair.
    for(let i=2;i>=0;i--)layer(571+103*i,318-14*i+3*sin(t*2+i),1+.05*i,0,()=>{
      const bag=["#b54f35","#22757c","#b98939"][i];
      const hair=i===1?"#543429":"#362833";
      oval(0,194,54,6,"#2b13274d");
      for(const d of [-1,1]){
        line("#502f36",19,d*15,121,d*20,177);
        oval(d*20+5,182,16,8,"#28283b");
      }
      path(g,"M-18 37 Q-41 47 -33 127 L38 127 L28 54 L13 39Z",
        ramp(g,-35,20,36,10,"#40546a","#2e465c","#647788"),"#22263a");
      oval(4,1,41,44,"#ffcf94");
      oval(43,10,6,5,"#ffc585");
      path(g,"M-33 38 Q-66 -5 -34 -35Q-7 -61 26 -35L52 -9L33 -13L36 0L21 -12Q14 21 -2 26L-1 38Z",hair);
      if(!i)oval(-49,5,17,36,hair,.22);
      oval(30,7,3.2,5,hair);oval(23,17,9,4,"#e5785c77");
      oval(-3,13,7,9,"#f1ac76");
      path(g,"M10 42L31 32L24 53L6 72L-19 40Z","#f6f5e2");
      line("#f9e0aa",4,-26,54,-10,48,2,62);
      box(-52,52,52,70,11,bag);box(-51,79,50,6,2,"#ffdb94");box(-34,82,10,13,3,"#764431");
      line("#687c90",20,6,64,9,96,32,90);oval(36,89,10,9,"#ffcf94");
    });
    box(608,128,226,65,7,"#742b20");box(615,134,212,53,6,"#ffe09b");
    text("儿童半价　→",722,170,25,"#7b3529");
  }
  function nut(k,x,y,scale,angle=0,kernel=false,half=0){
    const {g,oval,layer}=k;
    layer(x,y,scale,angle,()=>{
      const fill=kernel?["#ffd460","#fff0a1","#f4ae3d","#c47920"]:["#6b251f","#d3763f","#8b3420","#411c20"];
      const shape="M-33 9Q-32 -12 -12 -26L0 -38Q8 -28 19 -21Q43 3 29 23C21 36 -31 38 -33 9Z";
      if(half){g.beginPath();g.rect(half<0?-42:0,-41,42,82);g.clip();}
      path(g,shape,ramp(g,-29,-22,26,22,...fill),kernel?"#c07128":"#52231d",1.6);
      if(!kernel){
        path(g,"M-29 19Q0 9 29 19Q24 34 -1 33Q-23 33 -29 19Z","#c07743");
        path(g,"M-23 21Q-3 12 24 19",null,"#ffbe6c",2);
      }
      for(let i=-2;i<=2;i++)path(g,'M'+i+' -31Q'+(i*15)+' -8 '+(i*10)+' 11',null,"#75321838",1);
      oval(-16,-9,5,10,"#fff2aa88",.59);
    });
  }
  function bag(k,x,y,scale,angle,level=0,fold=0){
    const {g,t,layer,oval,line,box,text}=k;
    layer(x,y,scale,angle,()=>{
      path(g,"M-109 -60L-76 -104L106 -102L122 -64L99 160L-84 147Z","#b66d39","#965029");
      path(g,"M-109 -60L-74 -89L102 -91L122 -64L102 13L-88 14Z","#613424");
      for(let i=0;i<9*level;i++){
        const col=i%3;
        nut(k,-57+col*62+7*sin(i),-51-16*Math.floor(i/3),.94+.08*sin(i),sin(i*3.4)*.68);
      }
      path(g,"M-109 -60L-54 -55L-49 -63L-35 -57L75 -60L122 -64L99 160L-76 156Z",
        ramp(g,-94,-18,111,31,"#d68743","#f4b962","#ffe196","#efa95a","#ffe09a"),"#a4602e",2);
      path(g,"M-109 -60L-75 -52L-52 139L-76 156Z","#b76830");
      path(g,"M-76 156L-50 136L96 147L99 160Z","#95442366");
      path(g,"M122 -64L101 13L99 160L119 -16Z","#c07337");
      line("#efab55",2,-45,-49,-22,130,77,144);
      line("#ffe098",2,-93,-53,-65,128,-70,146);
      oval(19,39,55,55,"#b44728");
      oval(19,39,50,50,"#ffd589");
      oval(19,39,47,47,"#b44728");
      text("栗",19,59,53,"#fff0ac");
      box(-21,105,82,3,1,"#b44728");
      if(fold)path(g,'M122 -64L'+(122-90*fold)+' -61L118 '+(-64+79*fold)+'Z',"#ca7637","#ffdb80");
      if(level>0)for(let i=0;i<3;i++){
        const a=(t*.42+i*.34)%1;
        g.save();g.globalAlpha*=.5*sin(PI*a);
        line("#fff3c4",5,-45+i*45,-115-71*a,-40+i*45+9*sin(8*a),-130-71*a,-45+i*45,-145-71*a);
        g.restore();
      }
    });
  }
  function sack(k){
    const {g,b,hand,pos,layer,t}=k;
    const pick=b.checkpoint===2;
    const p=pick?1:b.target!=null?ease((pos-.14)/.53):0;
    const x=573+62*p,y=340+6*sin(t*1.4);
    if(!pick) {
      layer(713+82*p,136-37*p,.92,.09-.72*p,()=>{
        path(g,"M127 -27L415 -55L414 -27L127 6Z","#803922","#461d1f",4);
        path(g,"M-131 -43L139 -35Q179 38 110 47L-119 40Z",
          ramp(g,0,-40,0,42,"#73767b","#413a3e","#91868a"),"#ffcc79",2);
        for(let i=0;i<9;i++){
          if(p*10>i)continue;
          nut(k,-97+(i%4)*60,4-24*Math.floor(i/4),.98,sin(i)*.44);
        }
        path(g,"M-128 19L158 12L137 50L-121 45Z","#665458","#f6cc8a",2.3);
      });
      for(let i=0;i<9;i++){
        const q=(10*p-i)/1.8;
        if(q>0&&q<1)nut(k,599-16*sin(i)+35*q,148+121*q*q,.9,q*3);
      }
    }
    bag(k,x,y,.98,-.07,p);
    hand(x-81,y+29,true,.68,.79,false,true);
    if(pick){
      nut(k,x+98,y-180,1.29,.15);
      hand(x+116,y-188,false,.59,-.87,false,true);
    }
  }
  function treat(k){
    const {g,v,f,kind,hand,pos,t,still,b,oval}=k;
    const last=kind==="lastNut",atBridge=kind==="bridgeLight";
    const rise=still?1:ease(f.age/.82);
    light(k);
    if(kind==="sack")return sack(k);
    if(kind==="peel"){
      const p=ease((pos-.12)/.5);
      const a=126*p;
      nut(k,640,256,3.08,0,true);
      for(const d of [-1,1]) {
        nut(k,640+d*a,256+84*p,3.17,d*p*.67,false,d);
        hand(640+d*(101+a),260+92*p,d===-1,.91,-d*.83,false,true);
      }
    }else if(kind==="snapshot"||last&&v.nut===0){
      faces(k,true);
      const bite=last?(still?1:ease(f.age/.58)):0;
      const retreat=last?(still?1:ease((f.age-.53)/.49)):0;
      const x=491+148*bite-107*retreat,y=341-42*bite+299*retreat;
      if(bite<.96)nut(k,x,y,.82-.23*bite,.34,true);
      hand(x-14,y+5,true,.52,.39,false,true);
      if(last){
        const flash=still?0:sin(PI*ease((f.age-.52)/.24));
        k.box(0,0,1280,720,0,'rgba(255,247,228,'+(.52*flash)+')');
        for(const i of [-1,1])for(const j of [-1,1]){
          const a=645+i*328,c=274+j*168;
          k.line("#fff4cb",4,a-51*i,c,a,c,a,c-j*36);
        }
        oval(925,137,8,8,"#fd6439");
      }
    }else if(kind==="pocket"||last&&v.nut===1){
      const open=last?1:b.target!=null?ease((pos-.13)/.51):0;
      bag(k,822,327,.74,.14);
      hand(888,304,false,.53,-.32,false,true);
      palm(k,524,409-123*open,1.14,-.25,{curl:1-open});
      if(last){
        bag(k,699,647-384*rise,.93,-.17,rise);
        hand(779,660-384*rise,false,.53,-.63,false,true);
      }
    }else if(kind==="saveNut"||last){
      const q=last?rise:0;
      bag(k,613,294,1.19,-.08,0,q);
      hand(508,358,true,.64,.49,false,true);
      if(q<.81)nut(k,730-19*q,145+80*q,1.07-q*.53,-.43);
      hand(754-56*q,150+94*q,false,.5,-.81,false,true);
    }else if(kind==="splitNut"||atBridge){
      const q=atBridge?1:ease((pos-.1)/.53);
      const give=atBridge?rise:0;
      palm(k,572,409-87*q,1.05,-.19,{curl:.41*(1-q)});
      const x=657-101*q;
      const y=227+83*q;
      nut(k,x,y,1.41,-.29,true,-1);
      const xx=657+114*q-161*give,yy=227-30*q+123*give;
      nut(k,xx,yy,1.02,.32,true,1);
      hand(xx+24+119*give,yy+7+168*give,false,.53,-.67,false,true);
    }
  }
  function unfold(k){
    const {g,pos,kind,layer,box,text,line,oval,hand}=k;
    const q=kind==="price"?1:ease((pos-.09)/.635);
    light(k);
    const a=114+206*q;
    layer(634,277,1,-.044,()=>{
      box(-a+7,-133,2*a,295,6,"#41202c70");
      box(-a,-146,2*a,290,6,ramp(g,-a,0,a,20,"#ce8848","#ffe1a0","#f7c079","#ffe6ac","#d08a46"));
      for(const d of [-1,1]){
        line("#8e431f55",3,112*d,-144,112*d,142);
        line("#fff0b4",2,115*d,-144,115*d,142);
        line("#80462360",2,114*d,49,a*d,132);
        oval(75*d,-99,21,15,"#a7571e16",.42);
      }
      g.save();g.globalAlpha=ease((q-.47)/.51);
      text("糖 炒 栗 子",0,-66,31,"#803d22");
      line("#ac572b",2,-157,-42,157,-42);
      text("小 袋　　　　三 元",0,11,25);
      text("大 袋　　　　五 元",0,68,25);
      g.restore();
      if(q<.65){
        const width=112*(1-q/.65);
        for(const d of [-1,1])layer(110*d,0,1,0,()=>{
          g.scale(d,1);
          box(-width,-145,width,288,3,ramp(g,-width,0,0,0,"#be6d35","#ffe3a0"));
        });
      }
      hand(-a+12,80,true,.65,.44,false,true);
      hand(a-16,76,false,.65,-.37,false,true);
    });
  }
  function paint(k){
    const {kind,hand,t,u,v,b}=k;
    switch(kind){
      case "unfoldBag":case "price":return unfold(k);
      case "reread":return reread(k);
      case "queue":return queue(k);
      case "bridgeLight":if(v.nut!==2)return MoonBridge.river(k);break;
      case "roundMoon":return MoonBridge.river(k);
      case "seventh":
      case "card":{
        if(kind==="card"&&(b.number??v[b.key]??v.first??v.preview)!==6)return;
        light(k);
        const y=275+45*(1-u)+3*sin(t);
        seventh(k,640,y,.93,-.065+.035*u);
        hand(484,y+93,true,.59,.26,false,true);hand(791,y+88,false,.59,-.28,false,true);
        return;
      }
      case "glance":case "askPalm":light(k);return faces(k);
      case "compare":case "measure":case "withdraw":case "again":case "repeatPalm":return hands(k);
      case "tracing":return trace(k);
      case "sack":case "peel":case "snapshot":case "pocket":case "saveNut":case "lastNut":case "splitNut":break;
      default:return;
    }
    treat(k);
  }
  // One bag in his near hand. Pass the rim to her far hand as he
  // catches up. World coordinates stay valid at all camera zoom levels.
  function share(g,s,cam,m) {
    if(!s.together || s.print || s.clean || !s.thread?.sections?.includes("A4-bag"))return;
    const dx=s.x-s.wait.x;
    const moving=s.still||m.turn?0:ease(m.amount)*(1-ease((m.speed-146)/95));
    const phase=((s.x-405)%438+438)%438;
    const beside=m.face*dx>0?ease((Math.abs(dx)-30)/12)*(1-ease((Math.abs(dx)-55)/13)):0;
    const offer=beside*moving*sin(PI*ease((phase-40)/177));
    const taste=moving*sin(PI*ease((phase-241)/165));
    const sway=moving*1.6*sin(m.phase*2*PI-.43);
    const x=s.wait.x+Math.sign(dx||1)*(11+16*offer+3*taste);
    const y=534+sway-12*offer-7*taste;
    const {a,b,c,d,e,f}=g.getTransform();
    function point(x,y,amount){
      x-=cam;
      return {px:a*x+c*y+e,py:b*x+d*y+f,amount,reach:amount};
    }
    return {his:point(x,y,1),hers:point(x+Math.sign(dx)*5,y-6,offer),taste,offer,sway};
  }
  function carry(g,parcel,upper,lower){
    g.save();g.translate(0,20);g.rotate(-upper-lower+.035*parcel.sway);
    path(g,"M-9 -7L9 -8L8 12L-6 13Z",ramp(g,-9,-7,10,13,"#d88039","#ffe39c","#ce8035"),"#673225",.64);
    path(g,"M-9 -7L-5 -9L6 -10L9 -8L4 -6Z","#7e3f24");
    path(g,"M-5 -8Q-5 -13 0 -12Q4 -15 6 -9L3 -7Z","#b75126","#713926",.53);
    path(g,"M-8 -7L-4 -6L-3 10L-6 13Z","#b1662d");
    g.fillStyle="#a9371f";g.beginPath();g.arc(2,4,4,0,PI*2);g.fill();
    path(g,"M0 5L2 2L4 5",null,"#ffdd7c",1);
    g.restore();
  }
  return {paint,world,share,carry,palm,lantern};
})();
StoryArt.painters.push(NightMarket.paint);
