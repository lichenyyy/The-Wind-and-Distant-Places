"use strict";
// Two pieces of paper share the desk. Only the practice sheet turns over.
const MillLetter=(()=>{
  const {sin,PI}=Math,ease=Journey.ease;
  function desk(k){
    const {g,box,line,oval}=k;
    const shade=g.createLinearGradient(0,251,0,500);
    shade.addColorStop(0,"#68352600");shade.addColorStop(.33,"#863d20cb");shade.addColorStop(1,"#52241b");
    box(0,251,1280,390,0,shade);
    for(let i=0;i<47;i++)line("#ffc37c50",1,i*161%1290,362+i*4,i*161%1290+40+i%6*29,361+i*4);
    oval(676,443,345,43,"#411b204d");
  }
  function sheet(k,x,y,scale,angle) {
    k.layer(x,y,scale,angle,()=>{
      k.box(-145,-162,308,354,8,"#44201957");
      k.box(-154,-174,308,354,7,"#fff6dd");
      for(let i=0;i<7;i++)k.line("#eec898",1.4,-127,-111+38*i,127,-111+38*i);
      k.text("四 季 岛",0,-129,17,"#a75938");
    });
  }
  function postman(k){
    const {g,art,b,layer,hand,u,t}=k;
    if(art.residents)layer(854,79+3*sin(t*2),.76,.028*sin(u*PI),()=>{
      g.drawImage(art.residents,895,0,332,887,-166,0,332,887);
    });
    desk(k);
    if(!b.sheets){
      k.box(355,284,276,150,5,"#fff8df");
      k.line("#d79e6a",2,357,287,493,389,629,287);
      hand(385,386,true,.58,.54,false,true);
    }else{
      sheet(k,630-154*u,255,.82,-.08-.11*u);
      sheet(k,678,293,.79,.096);
      hand(778,309,false,.55,-.47,false,true);
      hand(396+155*(1-u),349,true,.66,.49,false,true);
    }
  }
  function wheel(k,x,y,q,scale){
    const {g,layer,line,oval}=k;
    layer(x,y,scale,q*PI*2,()=>{
      for(let i=0;i<12;i++)layer(0,0,1,i*PI/6,()=>{
        line("#5e3024",17,0,6,0,-142);
        line("#eb9e53",6,4,-5,4,-145);
        line("#5a3023",23,0,-143,72,-124);
        line("#b36e38",13,0,-143,72,-124);
        line("#f6c681",3,0,-149,69,-131);
        line("#492b22",19,-12,-154,11,-173);
        line("#c48046",12,-12,-155,11,-174);
        oval(0,-145,5,5,"#ffd87e");
      });
      oval(0,0,29,29,"#683227");oval(0,0,21,21,"#cc773e");oval(0,0,14,14,"#754831");
    });
    for(let i=0;i<25;i++){
      const fall=(q*6+i*.49)%1;
      const dx=sin(i*11)*61;
      oval(x+(125+dx*fall)*scale,y+scale*(48+140*fall*fall),3*scale,8*scale,"#fff5baaa",.2*dx/21);
    }
  }
  function bell(k,x,y,p,scale){
    const {g,layer,line,oval,box}=k;
    layer(x,y,scale,.05*sin(3*PI*p),()=>{
      line("#332c30",34,-380,111,-97,115,114,116,378,80);
      line("#d69947",14,-380,104,-97,108,114,109,378,73);
      box(-27,56,54,91,14,"#382d31");
      line("#f3bf73",5,-14,82,-14,142);
      layer(-37,53,1,-.53*p,()=>{
        line("#352631",21,-72,0,-171,-14);
        box(-196,-35,49,53,10,"#573931");
        for(let i=0;i<4;i++)line("#b7713d",3,-190+i*10,-26,-190+i*10,8);
      });
      oval(0,40,115,64,"#5d3324");
      const gold=g.createRadialGradient(-47,-67,6,-8,-40,138);
      for(const [i,color] of [[0,"#fffcdb"],[.29,"#ffd47f"],[.64,"#be6a28"],[.77,"#8a4a22"],[1,"#edbc62"]])gold.addColorStop(i,color);
      oval(0,0,113,93,gold);
      oval(-51,-44,28,11,"#fff9cdcc",-.72);
      oval(0,-89,15,8,"#462e26");oval(-2,-92,10,6,"#ffefbf");
      oval(6,35,38,17,"#ffc25688");
    });
  }
  function photo(k,x,y,scale,angle){
    const {layer,art,box,f,g}=k;
    layer(x,y,scale,angle,()=>{
      box(-172,-105,357,238,3,"#33182166");
      box(-180,-116,360,238,3,"#fffef5");
      if(f.photo?.naturalWidth)g.drawImage(f.photo,-168,-104,336,189);
      else if(art.crew){
        box(-168,-104,336,189,0,"#6498a2");
        g.drawImage(art.crew,490,0,170,194,-83,-104,166,189);
      }
    });
  }
  function wait(k){
    const {kind,pos,v,t,hand,art,layer,g,still}=k;
    const pick=kind==="waitMail",choice=v.wheel||0;
    const q=pick?0:ease((pos-.18)/.47);
    const x=pick?400:633;
    desk(k);
    if(pick && art["view-shiyu"])layer(881,113,.57,-.138+.012*sin(4*t),()=>{
      g.drawImage(art["view-shiyu"],-206,0,396,1008);
      g.translate(-206,0);
      Traveller.profileExpression(g,.92,.25,still?0:Traveller.blink(t,true));
    });
    if(pick) {
      sheet(k,881,439,.59,-.85);
      const a=785+38*sin(1.48*t)+6*sin(13*t);
      k.line("#583129",9,a,404,a+132,310);
      k.line("#f5be71",4,a,404,a+132,310);
      hand(a+63,351,false,.42,-.99,false,true);
    }
    if(choice===0){
      wheel(k,x,249,pick?.03*t:ease((pos-.07)/.67),pick?.81:1);
    }else if(choice===1){
      const p=pick?.085*sin(3*t):q;
      bell(k,x,252,p,pick?.87:1.1);
      if(!pick)hand(x-227+30*p,286+83*p,true,.61,.45,false,true);
    }else{
      const shift=pick?0:q;
      for(const [i,name] of ["mill","fair"].entries())layer(x-25+60*i-207*shift,246+46*i,.7,.17*i-.1,()=>{
        k.box(-196,-130,392,271,4,"#ffecc7");
        if(art[name])g.drawImage(art[name],0,0,art[name].width*.68,art[name].height,-184,-118,368,212);
        else k.text(i?"丰收夜市":"银杏水车坊",0,0,29);
      });
      const a=pick?x:x+345-326*q;
      photo(k,a,295,pick?.74:.94,.15-.12*shift);
      if(!pick)hand(a+140,357,false,.53,-.28,false,true);
    }
  }
  function seal(k){
    const {g,layer,box,pos,hand,line,oval,text}=k;
    desk(k);
    const slide=ease((pos-.11)/.384),shut=ease((pos-.494)/.188);
    const x=640,y=350;
    layer(x,y,1,-.032,()=>{
      box(-229,-110,458,229,6,"#bc8154");
      const flap=new Path2D("M-229 -109L0 -245L229 -109Z");
      function fold(){
        layer(0,-109,1,0,()=>{
          g.scale(1,1-2*shut);g.translate(0,109);
          g.fillStyle=shut>.5?"#ffedcf":"#fbe6c1";g.fill(flap);
          g.strokeStyle="#c08b5d";g.lineWidth=2;g.stroke(flap);
        });
      }
      if(shut<.5)fold();
      photo(k,0,-163+160*slide,.92,-.043*(1-slide));
      box(-229,-110,458,228,6,"#fff8e4");
      line("#c18454",2,-228,115,-25,-18,25,-18,228,115);
      if(shut>=.5)fold();
      if(shut>.79){
        oval(0,17,31,31,"#b14631");oval(0,17,26,26,"#963823");text("屿",0,27,27,"#ffe9bc");
      }
      hand(-216,45,true,.58,.41,false,true);
      hand(128+78*shut,-243+133*slide+123*shut,false,.5,-.6,false,true);
    });
  }
  function draft(k){
    const {g,f,b,pos,layer,box,line,text,hand,oval,still}=k;
    const marks=b.marks||0,done=marks===2;
    const q=done?0:ease((pos-.08)/.619);
    const turn=marks||still?1:ease(f.age/.55);
    desk(k);
    layer(636,263,1,-.071+.04*turn,()=>{
      g.scale(1,Math.max(.04,Math.abs(1-2*turn)));
      box(-302,-161,629,366,8,"#501f1966");
      box(-314,-177,628,362,8,"#fff4d5");
      if(turn<.5)return;
      for(let i=0;i<6;i++)line("#eac9a1",1.4,-281,-102+i*51,281,-102+i*51);
      text("明天和我去约会，好吗",-44,-54,37);
      text("明天和我去约会，好吗",-44,49,18.5);
      oval(-238,133,11,9,"#ae6d3930");oval(-256,144,8,6,"#ae6d3922");
      let x=0,y=0;
      for(let i=0;i<2;i++){
        const u=marks>i?1:i===marks?q:0;
        if(marks<i)break;
        const cx=i?108:202,cy=i?39:-73;
        const down=Math.min(1,u/.31),up=Math.max(0,(u-.31)/.69);
        x=cx-17+17*down+36*up;
        y=cy+21*down-45*up;
        if(u>0)line("#246768",6,cx-17,cy,cx-17+17*down,cy+21*down,x,y);
      }
      if(!done){
        line("#542320",12,x+16,y-13,x+136,y-113);
        line("#c64925",8,x+16,y-14,x+136,y-114);
        line("#de9a51",7,x+2,y-2,x+16,y-14);
        line("#38273a",3,x,y,x+5,y-4);
        hand(x+58,y-54,false,.55,-.72,false,true);
      }else hand(-283,96,true,.57,.31,false,true);
    });
  }
  function paint(k){
    if(k.f.item?.id!=="A5")return;
    switch(k.kind){
      case "postman":return postman(k);
      case "waitMail":case "listenMill":case "bikeBell":case "contactSheet":return wait(k);
      case "sealLetter":return seal(k);
      case "draft":return draft(k);
    }
  }
  return {paint};
})();
StoryArt.painters.push(MillLetter.paint);
