"use strict";
// A freehand stroke lives only in this shot. Store the same three motifs as
// the keyboard controls, so an interrupted page and an old journal still work.
const Ice=(()=>{
  const ease=Journey.ease;
  function stroke(f,e,rect,choose) {
    const x=(e.clientX-rect.left)*1280/rect.width;
    const y=(e.clientY-rect.top)*720/rect.height;
    if(e.type==="pointerdown" && x>=108 && x<=1172 && y>=116 && y<=464 && !f.stroke)
      f.stroke={id:e.pointerId,points:[]};
    const pen=f.stroke;
    if(!pen || pen.id!==e.pointerId)return;
    const points=pen.points;
    const last=points.at(-1);
    if(!last || Math.hypot(x-last.x,y-last.y)>3){
      if(points.length>=256)pen.points=points.filter((_,i)=>i%2===0);
      pen.points.push({x:Math.max(117,Math.min(1163,x)),y:Math.max(125,Math.min(455,y))});
    }
    if(e.type!=="pointerup")return;
    const xs=pen.points.map(p=>p.x),ys=pen.points.map(p=>p.y);
    const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
    const size=Math.max(w,h);
    const closed=Math.hypot(x-xs[0],y-ys[0])<size*.67;
    const shape=size<27 ? 2 : closed && Math.min(w,h)>size*.33 ? 1 : 0;
    choose(shape);
    // Keep the player's line or loop on the rail as he completes the picture.
    const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
    if(shape!==2 && w>20)f.sketch=pen.points.map(p=>[
      (p.x-cx)*(shape?154:230)/w,(p.y-cy)*(shape?136/h:Math.min(.5,42/(h||1)))
    ]);
  }
  // The squirrel crossed the far step in short bounds. His broom follows
  // the edge of that ridge, leaving the entire row of prints in place.
  function sweep({g,f,b,art,t,still,layer,oval,line,box,hand}) {
    const moving=b.target!=null;
    const progress=moving?Math.max(0,Math.min(1,(f.position-.18)/.66)):0;
    const edge=x=>263+55*Math.exp(-(((x-595)/175)**2));
    const x=222+832*progress;
    const y=edge(x)+80;
    // First a profile, then a view down at his hands. The wood stays
    // clear if the player draws the broom back for a second pass.
    f.cleared=Math.max(x,f.cleared||0);
    g.save();
    if(!moving) {
      g.translate(8,116);
      g.scale(.74,.82);
    }
    function board(top,h){
      const wood=g.createLinearGradient(0,top,0,top+h);
      wood.addColorStop(0,"#d39866");wood.addColorStop(.54,"#a56442");wood.addColorStop(1,"#744633");
      box(58,top,1164,h,10,wood);
      for(let n=0;n<60;n++){
        const x=70+n*139%957,y=top+n*13%(h-6);
        line(n%2?"#62372266":"#ffc08752",1+n%3,x,y,x+94,y+1,x+175,y-2);
      }
      for(let i=0;i<6;i++)oval(118+i*209,top+h-13,4,3,"#5b3d31");
      line("#5b372a",7,62,top+h-3,1216,top+h-3);
    }
    board(226,101);board(328,99);board(428,63);
    const snow=g.createLinearGradient(0,209,0,465);
    snow.addColorStop(0,"#fffef4");snow.addColorStop(1,"#bed7ea");
    box(60,184,1157,66,21,snow);
    // Reveal the grain under the bristles. The scalloped edge is also the
    // boundary used to place the tracks and guide the broom head.
    g.save();
    g.beginPath();g.moveTo(48,201);g.lineTo(1230,201);g.lineTo(1230,446);
    for(let px=1230;px>=43;px-=6){
      const h=px>f.cleared-10?446:edge(px);
      g.lineTo(px,h+2.7*Math.sin(px*.14)+4*Math.sin(px*.039));
    }
    g.closePath();g.fillStyle=snow;g.fill();g.clip();
    for(let n=0;n<260;n++)oval(56+n*83%1160,196+n*49%239,1+n%4,1.8,n%2?"#fff":"#8fb1cc59");
    g.restore();
    for(let n=0;n<7;n++){
      const px=241+n*122,py=edge(px)-43;
      const angle=Math.atan2(edge(px+24)-edge(px-24),48);
      layer(px,py,1,angle,()=>{
        for(const side of [-1,1])for(const rear of [true,false]){
          const dx=rear?17:-12,dy=side*(rear?14:8);
          const size=rear?1:.72;
          layer(dx,dy,size,side*.16,()=>{
            oval(-2,2,10,6,"#fff");oval(-2,0,10,5.5,"#7191ad");
            for(let j=-1;j<=1;j++)oval(12-Math.abs(j)*2,j*5,3,2,"#698cad");
          });
        }
      });
    }
    g.restore();
    if(!moving){
      const nod=still?0:Math.sin(Math.PI*ease(f.age/2.07));
      if(art["view-shiyu"])layer(1014,69+nod*9,.87,-.12-.075*nod,()=>{
        g.translate(-206,0);
        g.drawImage(art["view-shiyu"],0,0,396,1008);
        Traveller.profileExpression(g,.65*nod,.5,still?0:Traveller.blink(t,true));
      });
      hand(710-50*nod,312+8*nod,false,.53,-.83,true);
      return;
    }
    const dust=still?0:Math.sin(t*4)*2;
    for(let n=0;n<35;n++)oval(x+21+n*29%61,y+58+n*11%37+dust,8+n%11,5+n%8,n%3?"#f7fbff":"#cddfec");
    layer(x,y,1,.28-.33*progress,()=>{
      line("#533320",20,0,8,0,-251);
      line("#ba7340",15,0,8,0,-251);
      line("#f7ce82",3,-4,8,-4,-248);
      for(let i=-25;i<=25;i++){
        line(i%4?"#c49450":"#805333",5,i,0,i*2.85,71+3*Math.cos(i*4));
        line("#ffda8c",1.5,i,3,i*2.85,68);
      }
      for(let i=0;i<3;i++)line(i===1?"#ec9766":"#914535",6,-32,9+i*5,32,9+i*5);
      line("#563c32",3,-53,46,53,46);
      for(let i=-5;i<=5;i++)line("#704738",2,i*10-4,42,i*10,51);
      hand(32,-170,false,.54,-3.13);
    });
  }
  function rail({g,f,b,v,still,kind,box,layer,oval,line,hand}) {
    const prints=kind==="printHands";
    const u=still?1:ease(f.age/1.26);
    const gradient=g.createLinearGradient(0,114,0,472);
    gradient.addColorStop(0,"#fffef2");gradient.addColorStop(.68,"#e6f3fc");gradient.addColorStop(1,"#b9d4e6");
    box(48,369,1184,140,15,"#5b3c30");
    for(let i=0;i<30;i++){
      const x=51+i*119%998,y=451+i*23%56;
      line("#b4754d70",2+i%5,x,y,x+154,y-3);
    }
    box(82,131,1116,355,49,"#7691b1");
    box(82,108,1116,360,49,gradient);
    for(let i=0;i<245;i++)oval(115+i*87%1050,126+i*53%319,1+i%3,.75,i%2?"#ffffffba":"#6299b733",-.27);
    function trace(path,width=12) {
      for(const [dy,color] of [[4,"#ffffff"],[-2,"#678caa"],[1,"#9abbd1"]]){
        g.save();g.translate(0,dy);g.strokeStyle=color;g.lineWidth=width;g.stroke(path);g.restore();
      }
    }
    if(f.stroke){
      const a=f.stroke.points;
      const path=new Path2D();
      path.moveTo(a[0].x,a[0].y);
      for(const p of a)path.lineTo(p.x+.05,p.y);
      trace(path,16);
      return;
    }
    if(prints){
      for(const side of [-1,1]){
        const press=still?1:ease((f.age-(side<0?.04:.28))/.45);
        layer(640+side*151,329+side*8,side<0?.92:1.03,side*.14,()=>{
          g.scale(side,1);
          const print=()=>{
            oval(0,0,62,71,g.fillStyle);
            oval(-67,-22,18,52,g.fillStyle,-.65);
            for(let i=0;i<4;i++)oval(-48+i*33,-100+[0,-17,-8,12][i],13,60-i*2,g.fillStyle,(i-1.5)*.047);
          };
          g.globalAlpha=press;
          for(const [offset,color] of [[5,"#fff"],[-4,"#7399b5"],[0,"#abc9df"]]){
            g.save();g.translate(0,offset);g.fillStyle=color;print();g.restore();
          }
          line("#799cb864",3,-40,-13,-9,-6,29,-25);
          line("#799cb864",3,-43,-34,-27,-2,-24,26);
        });
      }
      return;
    }
    layer(640,293,1,0,()=>{
      const shape=v.draw, mark=new Path2D();
      if(f.sketch && shape!==2){
        const a=f.sketch;
        for(const [x,y] of a)mark.lineTo(x,y-(shape?0:57));
        if(shape)mark.closePath();
      } else if(shape===1)mark.ellipse(0,0,77,68,0,0,Math.PI*2);
      else if(shape===2)mark.arc(0,-13,13,0,Math.PI*2);
      else {mark.moveTo(-115,-57);mark.lineTo(115,-57);}
      trace(mark,shape===2?20:13);
      if(!b.finish)return;
      const lines=shape===0?
        [[[115,-57],[115,56],[-115,56],[-115,-57]],[[0,-57],[0,56]],[[-141,81],[141,81]]]:
        shape===1?[[[-45,-53],[-84,-118],[-64,-133],[-21,-69]],[[15,-66],[-22,-126],[0,-142],[39,-57]],
          [[-28,-3],[-28,2]],[[28,-3],[28,2]],[[-12,23],[0,31],[12,23]]]:
        [[[0,9],[0,71],[-34,113]],[[0,71],[35,113]],[[-38,20],[0,37],[45,7]],[[45,18],[45,-75]]];
      let tip=[0,0];
      lines.forEach((points,i)=>{
        const progress=Math.min(1,u*lines.length-i);
        if(progress<0)return;
        const path=new Path2D();
        let [x,y]=points[0];path.moveTo(x,y);
        for(let j=1;j<points.length;j++){
          const q=Math.min(1,progress*(points.length-1)-j+1);
          if(q<0)break;
          x+=(points[j][0]-x)*q;y+=(points[j][1]-y)*q;
          path.lineTo(x,y);tip=[x,y];
        }
        trace(path,10);
      });
      if(shape===2 && u>.65){
        g.save();g.globalAlpha=ease((u-.65)/.35);
        g.fillStyle="#e5a32d";g.beginPath();g.ellipse(8,-68,107,62,0,Math.PI,Math.PI*2);g.fill();
        g.fillStyle="#ffe47c";g.beginPath();g.ellipse(8,-68,48,62,0,Math.PI,Math.PI*2);g.fill();
        g.restore();
      }
      const withdraw=still?1:ease((f.age-1.27)/.54);
      if(withdraw<1)hand(tip[0]+175*withdraw,tip[1]+433*withdraw,false,.65,-.56,true);
    });
  }
  function closeup({g,art,b,f,still,t,v,layer,oval,hand,box}) {
    const age=f.phase-f.holdStart;
    const rise=(start,len)=>still?1:ease((age-start)/len);
    const lean=!!v.lean, settle=rise(.13,1.17), tuck=rise(.75,.61);
    const breathe=Math.sin(2.15*t), nod=still?0:Math.sin(Math.PI*ease(f.age/1.23));
    const speaking=still?0:ease(((b.line?.length||0)*.14+.25-f.age)/.31);
    const lips=speaking*Math.max(0,.54*Math.sin(14*f.age)+.47*Math.sin(22*f.age));
    const reply=b.who==="时屿";
    const warmth=g.createRadialGradient(610,208,68,640,265,592);
    warmth.addColorStop(0,"#fff4c234");warmth.addColorStop(1,"#16264446");
    box(0,0,1280,720,0,warmth);
    if(!lean && (b.hands || b.action)){
      // His hand is under hers. Her fingers close first, then his thumb
      // settles over the knuckle. The grip survives each cut back to it.
      const close=rise(.34,.82);
      const squeeze=still?0:Math.sin(Math.PI*ease((f.age-.32)/1.07));
      layer(640,301+3*breathe,.96,-.12+.04*close,()=>{
        const x=114-232*settle, y=-50-71*settle;
        layer(x,y,.97,-.53+.19*close,()=>{
          hand(0,0,false,1,0,false,true);
          // His rolled linen sleeve continues past the cuff of the cutout.
          const cloth=g.createLinearGradient(94,0,346,0);
          cloth.addColorStop(0,"#92603f");cloth.addColorStop(.42,"#ffe6b9");cloth.addColorStop(1,"#ba7950");
          g.fillStyle=cloth;
          g.fill(new Path2D("M100 495 Q210 420 328 490 L417 906 H134Z"));
          g.strokeStyle="#87563c";g.lineWidth=3;
          g.stroke(new Path2D("M100 495 Q210 420 328 490 M148 493 L160 646 M279 491 L312 573"));
        });
        hand(-139+252*close,-25-52*settle+5*squeeze,true,.86,.16+.37*close+.014*squeeze,false,true);
      });
    }else{
      const drop=lean?settle:0, relax=lean?rise(1.14,.81):0;
      const gap=185-(lean?104:30)*settle;
      const herX=640-gap, herY=116+drop*83+1.8*breathe+(reply?0:nod*5);
      const hisX=640+gap, hisY=83+relax*14-1.8*breathe+(reply?nod*8:0);
      const look=still?0:Math.sin(Math.PI*ease(age/2.4));
      if(art["view-shiyu"])layer(hisX,hisY,.84,-.047*nod-.063*look+.08*relax,()=>{
        if(lean)g.scale(-1,1);
        g.translate(-206,0);
        g.drawImage(art["view-shiyu"],0,0,396,1008);
        Traveller.profileExpression(g,.85*look,.28*settle+.66*(reply?1:relax),
          still?0:Math.max(Traveller.blink(t,true),.45*relax));
        if(reply && lips>.04)oval(96,229,10,4*lips,"#8c432e",-.13);
      });
      if(art.dawn)layer(herX,herY,.84,lean?-.13*drop:.034*nod+.045*look,()=>{
        g.drawImage(art.dawn,0,0,724,724,-362,0,724,724);
        const close=Math.max(lean?.96*relax:0,still?0:Traveller.blink(t));
        Traveller.eyelid(g,close,98,176,2.03);
        Traveller.eyelid(g,close,137,174,1.03);
        if(!reply && b.who && lips>.04)oval(119,228,10,3.7*lips,"#8b4335",.08);
        const tint=g.createRadialGradient(79,205,0,79,205,32);
        tint.addColorStop(0,"rgba(211,73,51,"+.21*settle+")");tint.addColorStop(1,"#d3493300");
        oval(79,205,33,29,tint);
      });
      if(lean && !still && age<2.1){
        const lift=rise(.35,.53)-rise(1.34,.76);
        hand(821-162*lift,653-247*lift+30*tuck,false,.4,-.54,false,true);
      }
    }
    for(let i=0;i<49;i++){
      const x=(97+i*371+Math.sin(t*.91+i)*21)%1280;
      const y=(i*101+t*(24+i%7))%616-30;
      if(x<438 || x>846 || y<113)oval(x,y,1+i%4,.94+i%4,"#fffef5aa");
    }
  }
  return {stroke,sweep,rail,closeup};
})();
StoryArt.painters.push(kit=>{
  const {f,kind}=kit;
  if(kind==="broom")Ice.sweep(kit);
  if(f.item?.id!=="W4")return;
  if(kind==="snow"||kind==="printHands")Ice.rail(kit);
  if(kind==="joined"||kind==="lean")Ice.closeup(kit);
});
