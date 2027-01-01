"use strict";
// The slider is a destination. The figure walks the distance, even if a
// single tap moved the handle across the whole street. Never move s.x.
const SnowDate=(()=>{
  const {sin,cos,PI}=Math,ease=Journey.ease;
  const mix=(a,b,q)=>a+(b-a)*q;
  function step(f,dt,still) {
    const b=f.beat,m=f.dateStep;
    const range=Math.abs(b.target-b.start);
    const goal=Math.min(1,Math.max(0,(f.position-b.start)*Math.sign(b.target-b.start)/(range-.105)));
    const run=!b.away && f.values.approach===2;
    const duration=b.art==="walkBack"?(run?1.08:1.92):b.art==="frost"?1.56:b.art==="lampPair"?.73:.96;
    const delta=goal-m.at;
    const stride=dt/duration;
    m.at=still?goal:m.at+Math.sign(delta)*Math.min(Math.abs(delta),stride);
    if(dt>0){
      m.pace=mix(m.pace||0,Math.min(1,Math.abs(delta)/stride),1-Math.exp(-18*dt));
      if(Math.abs(delta)>.001)m.face=Math.sign(delta);
      m.follow=mix(m.follow,m.at,1-Math.exp(-4.8*dt));
    }
    if(still){m.follow=m.at;m.pace=0;}
  }
  function path(g,d,fill,edge,w=1.5){
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p);}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p);}
  }
  function grad(g,x,y,endX,endY,...tones){
    const a=g.createLinearGradient(x,y,endX,endY);
    tones.forEach((c,i)=>a.addColorStop(i/(tones.length-1),c));
    return a;
  }
  function glow(g,x,y,r,color){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+"00");
    g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function snow({t,oval},n){
    for(let i=1;i<=n;i++){
      const y=(i*179+t*(24+i%23))%700-32;
      const r=1+(i%7)*.31;
      oval(i*337%1280+sin(t+i)*15,y,r,r,"#f1f7ffab");
    }
  }
  function walk(k){
    const {g,art,b,f,v,layer,box,line,oval,t,still}=k;
    const m=f.dateStep,preview=!!b.options;
    const lane=b.away?0:v.approach, run=lane===2?1:0;
    const at=preview?.48:b.away?1-m.at:m.at;
    const arc=sin(at*PI),depth=lane===1?-1:lane===2?.85:.32;
    const x=218+588*at,ground=439+depth*arc*37,scale=1.97+depth*arc*.28;
    const traveller=Traveller.create();
    const weight=preview?1:Math.min(ease(m.at*10),ease((1-m.at)*10));
    traveller.face=(b.away?-1:1)*(preview?1:m.face||1);
    traveller.amount=weight*(preview||still?1:m.pace||0);
    traveller.run=run;
    traveller.speed=(run?330:170)*traveller.amount;
    const distance=Math.abs(x-(b.away?806:218));
    const gait=distance/((1.97+depth*.16)*(104+64*run));
    traveller.phase=(preview?.16:gait)%1;
    // A ridge of trampled snow separates the stall from the lamp stand.
    box(0,344,1280,290,0,grad(g,0,344,0,588,"#b5d4ff00","#b1c4e8","#6b82aa","#25324d"));
    for(let i=0;i<5;i++)glow(g,185+i*270,419,168,"#ffbe687a");
    function post(){
      oval(517,446,80,9,"#24304d77");
      for(const x of [490,539]){
        box(x,12,16,428,3,"#452b32");line("#ac5d38",3,x+5,24,x+5,425);
        box(x-8,393,32,49,5,"#674143");box(x-7,401,30,6,2,"#db974d");
      }
      box(417,52,211,17,6,"#6c3024");
      box(410,43,229,13,7,"#fff8ef");
      NightMarket.lantern(g,587,98,.76,v.dog,t);
      NightMarket.lantern(g,444,153,.68,!v.dog,t);
    }
    if(lane!==1)post();
    if(art.crew){
      oval(977,439,73,10,"#30375c87");
      const turn=!b.away&&at>.89;
      layer(977,439,.64,0,()=>{
        if(turn)g.scale(-1,1);
        g.drawImage(art.crew,turn?120:850,0,200,505,-100,-505,200,505);
      });
    }
    for(let i=0;i<11;i++){
      const a=(i+.5)/11;
      if(!preview && (b.away?a<at:a>at))continue;
      oval(218+a*588,439+depth*sin(a*PI)*37+5*(i%2),14,3,"#65638661",-.06);
    }
    layer(x,ground,scale,0,()=>{
      g.translate(0,-616);
      Traveller.draw(g,art.poses,0,traveller,t,(x,y,w,h,a)=>oval(x,y,w,h,"rgba(32,29,61,"+a+")"),null,false,false,{area:"winter"});
    });
    if(lane===1)post();
    if(art.crew){
      const drift=still?0:sin(t*.55);
      g.drawImage(art.crew,1247,523,177,502,43+drift*37,172,133,378);
      g.drawImage(art.crew,820,522,245,502,1084+drift*42,123,221,453);
    }
    snow(k,92);
  }

  function boy(k,x,y,scale,{tilt=0,gaze=0,smile=0,talk=0,loose=0,wave=0,roll=0,tuck=false}={}){
    const {g,art,layer,oval,t,still,line}=k;
    if(!art["view-shiyu"])return;
    layer(x,y,scale,tilt,()=>{
      g.translate(-206,0);
      g.drawImage(art["view-shiyu"],0,0,396,1008);
      Traveller.profileExpression(g,gaze,smile,still?0:Traveller.blink(t,true));
      if(talk>.01)oval(96,229,9,4*talk,"#934230",-.1);
      if(smile)oval(146,194,30,15,"rgba(221,88,53,"+smile*.18+")");
      // The same saffron strip unwinds around the collar. The stitched
      // hem, fringe and hand all follow the free end, not the camera.
      layer(124,395+8*loose,1,loose*.84,()=>{
        path(g,"M-3 -9Q-70 6 -86 146Q-47 116 4 66L23 10Z",
          grad(g,-73,40,17,77,"#8d411e","#d78724","#ffcf5b","#a05219"),"#87401c",2);
        line("#ffe584",3,-76,119,-43,88,-15,72);
        for(let i=0;i<7;i++)line("#e8aa48",2.5,-82+5*i,137-4*i,-89+5*i,150-4*i);
      });
      g.save();g.translate(0,loose*25);
      path(g,"M100 385Q136 335 225 318Q311 270 330 335Q255 330 184 390Q119 453 100 385Z",
        grad(g,203,313,232,391,"#923e17","#ffd568","#cc7523","#914016"),"#783615",2);
      path(g,"M118 385Q233 299 306 311M147 393Q256 322 301 324",null,"#fff2af88",4);
      oval(122,396,29,22,"#8c4218",-.47);oval(120,393,26,20,"#e6a037",-.47);
      line("#ffe297",5,103,399,112,385,125,379);g.restore();
      if(wave||tuck){
        const cx=tuck?140-55*loose:14-90*wave+roll*28;
        const cy=tuck?450+14*loose:362-183*wave;
        const angle=tuck?-.45:-.18-.13*wave+roll*.24;
        // The elbow stays joined to the shoulder while the wrist rolls.
        const ex=cx-187*sin(angle),ey=cy+187*cos(angle);
        line("#75442d",94,297,461,273,549,ex,ey);
        line("#deaa72",90,297,461,273,549,ex,ey);
        line("#ffe3b2",62,284,452,260,540,ex,ey);
        // Folded linen, sampled from his own sleeve, follows the forearm.
        const dx=ex-267,dy=ey-547,len=Math.hypot(dx,dy);
        layer(267,547,1,Math.atan2(-dx,dy),()=>{
          g.beginPath();g.roundRect(-43,-41,86,len+81,39);g.clip();
          g.drawImage(art["view-shiyu"],251,433,96,200,-44,-42,88,len+85);
        });
        line("#bb835b",5,250,523,264,548,299,557);
        NightMarket.palm(k,cx,cy,.46,angle,{cloth:true,back:true,curl:tuck?.98:.39*(1-wave),wave:roll});
      }
    });
  }
  function frost(k){
    const {g,layer,box,line,oval,f,b,t}=k;
    const q=f.dateStep.at,loose=1-ease(q),wave=b.rehearse?.18+.82*ease((q-.16)*1.34):0;
    const roll=sin(q*PI*3.5);
    box(0,0,1280,720,0,"#17385986");
    glow(g,683,274,374,"#ffb561bf");
    NightMarket.lantern(g,982,125,.93,false,t);
    boy(k,728,48,b.rehearse?.81:.74,{tilt:b.rehearse?-.025*wave:.085*loose,gaze:b.rehearse?.06:.99,
      smile:b.rehearse?.43:.09,loose:b.rehearse?0:loose,tuck:!b.rehearse,wave,roll});
    // Reflected light and frost lie above the figure but behind the bevels.
    box(0,0,1280,545,0,grad(g,0,0,0,542,"#91e3ff45","#8eceff0b","#ccefff54"));
    for(const [x,w] of [[106,69],[242,19],[919,58],[972,9],[1270,33]]){
      line("#bbedff34",w,x,33,x-306,535);
    }
    for(let j=0;j<110;j++){
      const x=(j*239)%1280;
      oval(x,519-33*sin(j*2.7),12+j%31,9+j%14,"#e4f7ff30",-.51);
    }
    for(const x of [36,325,1056,1255]){
      box(x-19,-2,41,546,0,grad(g,x-19,0,x+22,0,"#251d33","#944527","#deb477","#6c3729","#321b28"));
      line("#ffd1a6",2,x-12,0,x-12,520);
    }
    box(0,513,1280,58,0,grad(g,0,513,0,571,"#fff2cb","#9a472b","#411d21","#191e32"));
    layer(133,179,.7,-.12,()=>{
      if(k.art.dawn)g.drawImage(k.art.dawn,1448,0,724,724,-362,0,724,724);
    });
    snow(k,77);
  }

  function reply(k){
    const {g,art,f,still}=k;
    // Swing the forearm around the elbow sewn into the rolled cuff.
    g.translate(-1086,0);
    const cut=new Path2D(OpeningArt.forearm);
    cut.rect(724,0,724,724);
    const draw=()=>g.drawImage(art.dawn,724,0,724,724,724,0,724,724);
    g.save();g.clip(cut,"evenodd");draw();g.restore();
    const sweep=still?.44:.13+.68*ease(f.age*2.1)+.26*sin(f.age*8)*ease(2-f.age);
    g.translate(1269,182);g.rotate(sweep);g.translate(-1269,-182);
    g.clip(OpeningArt.forearm);draw();
  }
  function faces(k){
    const {g,art,layer,oval,still,t,f,b,v,kind,u}=k;
    const sip=kind==="firstSip",laugh=kind==="teaLaugh";
    const q=sip?f.dateStep.at:0;
    const big=b.joke||(b.key==="wave"&&v.wave)||laugh&&b.who==="时屿";
    const breath=sin(t*2)*2.4,tilt=big?-.05*sin(PI*u):sip?.074*q:0;
    const delay=b.who==="时屿"&&!laugh?.4:0;
    const age=f.age-delay;
    const talk=still?0:ease(age*9)*ease(((laugh?1.84:.46)-age)*6)*Math.max(0,sin(16*age));
    glow(g,477,248,405,"#ffcc774a");
    if(sip){
      // Tighten the camera above the straps. In this shot she is holding
      // the cup, so neither original hand may remain on the pack.
      layer(268,12+breath,1.62,tilt,()=>{
        if(!art.dawn)return;
        g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
        const blink=still?0:Math.max(Traveller.blink(t),sin(PI*ease((q-.55)/.45)));
        Traveller.eyelid(g,blink,98,176,2.03);Traveller.eyelid(g,blink,137,174,1.03);
      });
      boy(k,1021,65-breath,.89,{gaze:.94,smile:.55});
      cup(k,890,426,.67,0,false,1);
      cup(k,mix(736,492,q),mix(442,379+breath,q)-32*sin(PI*q),.82,-.26*q,true,-1);
      snow(k,30);
      return;
    }
    layer(382,big?140+breath:115+breath,.8,tilt,()=>{
      if(!art.dawn)return;
      if(big)return reply(k);
      g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
      const blink=Math.max(still?0:Traveller.blink(t),0);
      Traveller.eyelid(g,blink,98,176,2.03);Traveller.eyelid(g,blink,137,174,1.03);
      if(b.who==="寻枝")oval(119,228,10,3.7*talk,"#8b4335",.08);
    });
    boy(k,867,78-breath,.76,{gaze:!laugh&&b.who==="时屿"?1-u:0,tilt:sin(PI*u)*.054,
      smile:laugh?.95:big?.81:.38*u,talk:b.who==="时屿"?talk:0});
    if(laugh){
      cup(k,738,490,.68,0,true,0);
      cup(k,542,490,.68,0,false,0);
    }
    snow(k,52);
  }
  function cup(k,x,y,scale,tilt,blue,side,grip=1){
    const {g,layer,line,oval,hand,t}=k;
    layer(x,y,scale,tilt,()=>{
      // Turn each handle through the back as the saucer changes hands.
      if(side>0)g.scale(-1,1);
      const rim=blue?"#185672":"#842d28",hue=blue?["#153250","#367891","#84c9ce","#3c8198","#173753"]:
        ["#6b242d","#be5134","#f2985a","#b84b32","#672127"];
      g.save();g.translate(68*(1-grip),0);
      oval(-78,56,46,43,rim);oval(-80,54,42,40,"#ffbf77");oval(-83,56,31,30,rim);
      oval(-86,55,24,23,"#673543");g.restore();
      oval(0,125,54,10,"#592833");
      path(g,"M-90 0 Q-91 98 -50 124 Q0 138 50 124 Q91 98 90 0Z",grad(g,-90,0,90,0,...hue),rim,3);
      path(g,"M-86 24 Q-4 58 86 24 M-62 108 Q-2 127 62 108",null,"#ffd283",3);
      path(g,"M-83 36 Q-73 94 -51 107",null,"#fff3be6e",5);
      if(blue){
        for(let j=0;j<6;j++)layer(0,79,.87,j*PI/3,()=>line("#e0ffff",3,0,0,0,-30,-1,-20,-9,-25,-1,-20,8,-25));
      }else Traveller.peony(g,0,79,5.5);
      oval(0,0,92,33,rim);oval(0,-2,90,32,"#ffdd90");oval(0,-3,84,27,"#ffe6bb");
      oval(0,-1,79,24,"#8e380e");
      oval(2,3,76,20,grad(g,0,-20,0,20,"#9c330a","#dc6112","#ffa628"));
      layer(18+6*sin(t),0,1,.06*cos(t),()=>{
        oval(0,0,33,13,"#ffc34a");oval(0,0,29,11,"#fff5b8");oval(0,0,26,10,"#ffa026");
        for(let i=0;i<9;i++)line("#ffeda5",1.3,0,0,25*cos(2*PI*i/9),10*sin(2*PI*i/9));
      });
      for(let j=0;j<5;j++)oval(-36-j*6,6-j*2,2+j%2,1.2,"#fffcc6");
      for(let j=0;j<3;j++) {
        g.beginPath();
        for(let i=0;i<28;i++)g.lineTo(j*35-42+sin(.26*i-2*t+j)*(i*.62+5),-9-i*5);
        g.strokeStyle=grad(g,0,-9,0,-148,"#fffde972","#fffce900");
        g.lineWidth=6+j*2;g.stroke();
      }
      // The thumb covers the handle. The two mugs keep their respective
      // glazes and decorations when crossing, even on the return pass.
      if(!side||grip<=0)return;
      layer(-78-97*(1-grip),39+800*(1-grip),.52,.28,()=>{
        // Continue the cuff of the existing pinch sprite off camera.
        path(g,"M-271 387Q-391 447 -584 1478L-122 1500Q-89 787 -108 474Z",
          grad(g,-405,660,-90,732,...(side===1?["#926043","#e7b980","#ffe9bf","#bd814a"]:
            ["#102b38","#245052","#47645b","#162f36"])),"#3e2d28",3);
        hand(0,0,true,1,0,false,true);
      });
    });
  }
  function tea(k){
    const {g,box,line,oval,f,b,layer}=k;
    const q=ease(f.dateStep.at),r=(q+b.swap)*PI;
    box(0,0,1280,540,0,"#2b254866");
    glow(g,621,282,510,"#ffc66fc4");
    box(0,279,1280,370,0,grad(g,0,279,0,560,"#844428","#e1924f","#9c4c2e","#461f29"));
    for(let j=0;j<29;j++)line("#ffdf983a",1.25,(j*71)%1150,283+j*8,(j*71)%1150+116,283+j*8.15);
    oval(640,384,437,103,"#542432");
    oval(640,377,435,100,"#f7c975");
    oval(640,378,427,96,grad(g,0,298,0,448,"#682c27","#ad5634","#722826"));
    for(const i of [-1,1]){
      const z=i*sin(r);
      layer(640+i*222*cos(r),379+69*z,.98+z*.09,0,()=>{
        oval(0,2,104,32,"#512333");oval(0,0,103,32,"#e5af63");
        oval(0,0,96,28,"#864227");oval(0,1,91,25,"#bc7544");
      });
    }
    // The back cup is lifted clear first. Swap drawing order only while
    // the hands are far apart to avoid reversing their depth mid-pass.
    for(const i of sin(r)>0?[-1,1]:[1,-1]){
      const z=i*sin(r),x=640+i*222*cos(r);
      const y=267+z*62;
      const side=Math.sign(i*cos(r));
      const grip=ease((Math.abs(cos(r))-.14)*1.9);
      cup(k,x,y,.88+.09*z,z*.084,i===-1,side,grip);
    }
    for(let j=0;j<3;j++){
      const x=609+31*j;
      oval(x,451,6,6,j<=b.swap?"#fff2b2":"#793128");
      if(j===b.swap)oval(x,451,3,3,"#a54127");
    }
  }
  function light(k){
    const {g,art,layer,v,t,f,still,box}=k;
    if(art.residents)g.drawImage(art.residents,1328,0,414,887,144,61,290,621);
    NightMarket.lantern(g,944,102,1.55,v.dog,t);
    for(let i=0;i<6;i++){
      const q=still?1:ease((f.age-i*.19)*2.7);
      const x=423+139*i,y=391+22*cos(i*.93);
      layer(x,y,q,.06*sin(i),()=>{
        glow(g,0,0,134,"#ffe494d5");g.scale(1,.55);
        Traveller.peony(g,0,0,10.5);
      });
    }
    snow(k,83);
  }
  function world(g,s,cam,t){
    if(!s.thread?.done?.includes("W1"))return;
    const left=1610-cam;
    if(left>1400||left< -520)return;
    NightMarket.lantern(g,left+95,212,.88,s.thread.choices.dog,t);
    for(let j=0;j<5;j++){
      g.save();g.translate(left+j*92,559+9*sin(j));g.scale(1,.42);
      glow(g,0,0,79,"#ffce8099");Traveller.peony(g,0,0,6.3);g.restore();
    }
  }
  // Printed paper is fixed in the drum. The yellow umbrella and living
  // reflection are only projected when she lends the view.
  function spring(k,x,y,scale){
    const {layer,oval,line,g,sail,snail,t,v}=k;
    layer(x,y,scale,0,()=>{
      if(v.private){
        path(g,"M-186 -99 Q-191 -119 -173 -136L184 -142L183 -99Q157 -85 182 -71L179 38L-181 42L-185 -72Q-156 -82 -186 -99Z",
          "#ffdfa6","#ad5a33",3);
        for(let j=0;j<11;j++)line("#aa5737",2,129,-124+j*14,129,-118+j*14);
        for(let j=0;j<5;j++)oval(-145+10*cos(1.257*j),-105+10*sin(1.257*j),6,8,"#bb5334",j);
      }else{
        const y=-104+6*sin(t*2.3);
        line("#995031",4,112,y-13,112,y+86,104,y+91,97,y+87);
        layer(112,y,1,-.09,()=>{
          path(g,"M-70 22 Q-50 -32 0 -14 Q50 -32 70 22 Q54 10 32 20 Q0 6 -30 20 Q-50 10 -70 22Z","#ffcc22","#9d5325",3);
          path(g,"M-30 19Q-28 -6 0 -14Q31 -9 32 20",null,"#f78a22",3);
        });
        for(let i=0;i<5;i++)oval(-100+i*51,15+7*sin(i+t),26,2.7,"#fff7c7bd");
      }
      const dx=v.private?-16:-22+48*sin(t*1.5);
      (v.window?sail:snail)(dx,-10+(v.private?0:sin(t*3)*4),1.12);
    });
  }
  function glass(k){
    const {g,b,v,art,f,oval,bowl,hand}=k;
    if(art.residents)g.drawImage(art.residents,1328,0,414,887,148,91,213,456);
    const q=b.dateMotion?f.dateStep.at:1;
    const x=385+255*q;
    glow(g,650,266,343,"#ffd875c4");
    NightMarket.lantern(g,941,92,.96,v.dog,k.t);
    g.save();g.translate(x-640,-29*q);
    bowl("#c5e9f1d9",b.borrow&&!v.private);
    if(b.borrow)spring(k,627,368,.93);
    if(b.dateMotion){
      oval(640,330,156,44,"#fffbe654");
      hand(444,352,true,.62,.21,false,true);
      hand(836,352,false,.62,-.21,false,true);
    }
    g.restore();
  }
  const mulberry="#5b2928";
  function paperDog(g,x,y,r,hat,reverse,t){
    const a=sin(t*7.1),leap=Math.abs(a);
    g.save();g.translate(x,y-9*leap*r);g.scale(r,r);
    // The two figures pass the same gate in opposite order. The dog
    // keeps its nose in the direction of motion even when it is chased.
    const dx=reverse?-194:194;
    g.save();g.translate(dx,-70+11*cos(t*3.55));g.rotate(.12*a);
    if(hat){
      path(g,"M-55 15L-64 -19L-17 -38L44 -30L65 -9L48 14Z","#fff5ce","#79362b",4);
      path(g,"M-56 2L47 3L75 13L48 24L-49 16Z","#32435b",mulberry,2);
      path(g,"M-4 -28V-4 M-12 -21H4 M-20 -16Q-6 8 13 -16",null,"#b05229",4);
    }else path(g,"M14 -51 A54 54 0 1 0 52 25Q-20 30 14 -51Z","#fffdeb","#be5b2b",3);
    g.restore();
    for(const i of [-1,1])for(const j of [-1,1]){
      g.save();g.translate(34*i,16);g.rotate(.62*i*j*a+.26*i);
      path(g,"M-13 -5 L15 -7 L7 25 L16 47 L32 51 L30 58 L4 58 L-10 28Z",j>0?"#ffedbf":"#ce7440",mulberry,3);
      g.restore();
    }
    path(g,"M-48 -7L-93 -19L-121 -52L-113 -12L-58 20L-30 37L19 34L51 20L74 -15L102 -31L98 -47L66 -51L39 -79L11 -61L-8 -77L-1 -39L10 -28Z","#fff7d4",mulberry,4);
    path(g,"M8 -26L39 -79L-2 -84L-17 -33ZM-51 -6L-24 23L15 34L-41 33Z","#c46437",mulberry,2);
    path(g,"M13 -25L62 -5L53 9L9 -9L-54 -29L-68 -43Z","#ab3527");
    path(g,"M46 -52a5 5 0 1 1 10 0a5 5 0 1 1 -10 0 M89 -49L104 -47L99 -36Z",mulberry);
    g.restore();
  }
  // Cache only two alpha cutouts from the original seated sprites. This is
  // also the source for the notebook, so the spacing and hat match the shot.
  const cutouts=new WeakMap();
  function silhouette(image,his){
    if(!image)return;
    if(!cutouts.has(image)){
      const c=document.createElement("canvas");
      c.width=304;c.height=398;
      const g=c.getContext("2d");
      if(his)g.drawImage(image,1200,3,287,500,34,0,230,398);
      else{
        const k=image.width/876;
        g.drawImage(image,664*k,0,212*k,360*k,30,-34,260,442);
      }
      g.globalCompositeOperation="source-in";
      g.fillStyle=grad(g,0,0,0,388,"#552529","#713329","#632525");
      g.fillRect(0,0,304,398);
      cutouts.set(image,c);
    }
    return cutouts.get(image);
  }
  function bridge(g,art,x,his,lean,solo,t){
    const near=sin(t*2.05)*1.3;
    g.save();
    path(g,"M84 476Q585 149 1198 476L1198 549Q654 252 84 549Z","#a64d30","#592327",7);
    for(let i=0;i<=16;i++){
      const x=128+i*63;
      const base=310+.00052*(x-628)**2;
      path(g,"M"+x+" "+(base-35)+"v47",null,"#693228",5);
    }
    path(g,"M107 414Q590 126 1150 401",null,"#743128",7);
    function sit(image,at,high,flip,angle){
      if(!image)return;
      g.save();g.translate(at,316+high);g.rotate(angle);
      g.scale(flip?-.63:.63,.63);
      g.drawImage(image,-142,-240,304,398);
      g.restore();
    }
    if(!solo)sit(silhouette(art.crew,true),his,near,-1,-.026-.11*lean);
    sit(silhouette(art.poses,false),x,-near,0,.025+.048*lean);
    g.restore();
  }
  function drum(g,art,v,t,scene){
    g.save();g.lineCap=g.lineJoin="round";
    const fig=scene.pair;
    const lamp="M237 72C82 102 83 419 224 459H1055C1192 419 1198 102 1042 72Z";
    glow(g,640,278,662,"#ffbd6080");
    path(g,lamp,grad(g,0,72,0,465,"#c4592c","#ffc971","#ffe587","#ffa338","#962b22"),"#802f22",9);
    g.save();g.clip(new Path2D(lamp));
    glow(g,637,240,450,"#fffdd2ff");
    for(let i=-7;i<=7;i++){
      const d=i*67;
      path(g,"M"+(640+d)+" 52q"+(d*.48)+" 198 0 430",null,"#9d38222f",4);
    }
    for(let i=0;i<200;i++){
      const x=i*293%1150,y=i*83%448;
      path(g,"M"+x+" "+y+"l"+(4+i%17)+" 3",null,"#fff7bc46",1.7);
    }
    for(let j=0;j<2;j++)for(let i=0;i<22;i++){
      g.save();g.translate(i*54+62, j?428:97);g.rotate(PI/4);
      g.strokeStyle="#9f372588";g.lineWidth=3;g.strokeRect(-9,-9,18,18);g.restore();
    }
    if(fig){
      bridge(g,art,scene.x,scene.his,scene.lean,scene.solo,t);
      if(!scene.solo)paperDog(g,v.spin?348:265,199,.4,v.dog,v.spin,t);
      if(!scene.solo){
        g.save();g.translate(932,216);g.rotate(.1);
        if(v.window)path(g,"M-48 6H54L33 24H-29ZM1 0V-58L-39 0ZM9 -39V0H40Z","#fffadb",mulberry,2.2);
        else path(g,"M-49 15H46L35 3L39 -18L22 2H16A30 30 0 1 0 -41 2Z M-12 -6Q-31 -32 -7 -30Q13 -26 12 -9",mulberry,"#ffdd8d",3);
        g.restore();
      }
    }else scene.print();
    g.restore();
    for(const y of [58,447]){
      g.fillStyle=grad(g,0,y,0,y+24,"#652025","#d46d2e","#70232a");
      g.beginPath();g.roundRect(219,y,847,24,10);g.fill();
      g.fillStyle="#ffcd77";g.fillRect(244,y+6,796,2);
    }
    g.restore();
  }
  function lamp(k){
    const {g,art,v,b,f,t,still,u}=k;
    if(b.art==="paperDog"){
      const travel=still?0:((f.age*173+502)%1240)-622;
      drum(g,art,v,t,{print(){
        if(b.window)spring(k,640+(v.spin?-1:1)*(1-u)*200,321,1.32);
        else{
          const reverse=!!v.spin;
          const x=(reverse?739:541)+travel;
          for(const offset of [-1240,0,1240])paperDog(g,x+offset,295,1.15,v.dog,reverse,t);
          // A child's shadow runs along the lower border after the light.
          if(art.crew){
            const c=x-177;
            for(const offset of [0,1240]){
              g.drawImage(art.crew,1250,523,176,500,c+offset,322-6*Math.abs(sin(t*7)),51,145);
            }
          }
        }
      }});
      return;
    }
    const moving=!!b.dateMotion,left=b.target===.32;
    const m=f.dateStep;
    const along=q=>left?757-286*q:471+256*q;
    const x=b.solo?640:moving?along(m.at):727;
    const close=b.close?u:0;
    const his=moving?Math.max(x+49,along(m.follow)+104):831-39*close+(b.action?sin(PI*u)*13:0);
    drum(g,art,v,t,{pair:true,x,his,solo:b.solo,lean:close});
  }
  function postcard(art,v){
    const card=document.createElement("canvas");
    card.width=1280;card.height=540;
    card.style.width="100%";
    card.setAttribute("aria-label","雪夜灯街，寻枝和时屿的影子同在一格暖光里");
    const g=card.getContext("2d");
    g.fillStyle=grad(g,0,0,1280,510,"#142b4b","#622c39","#0d293d");
    g.fillRect(0,0,1280,540);
    drum(g,art,v,0,{pair:true,x:727,his:792,lean:1});
    g.fillStyle="#ffe6aa";g.font="24px 'Noto Serif CJK SC',serif";g.textAlign="center";
    const other=v.dog?"船长帽":"月亮";
    g.fillText("冬灯岭　·　"+(v.spin?other+"追着小狗":"小狗追着"+other)+"　 / 　"+(v.window?"白帆巷":"蜗牛站"),640,512);
    return card;
  }
  function paint(k){
    switch(k.kind){
      case "paperDog":case "lampPair":return lamp(k);
      case "glass":return glass(k);
      case "walkBack":return walk(k);
      case "frost":return frost(k);
      case "hello":case "firstSip":case "teaLaugh":return faces(k);
      case "teaSwap":return tea(k);
      case "peonyLight":return light(k);
    }
  }
  return {paint,step,world,postcard};
})();
StoryArt.painters.push(SnowDate.paint);
