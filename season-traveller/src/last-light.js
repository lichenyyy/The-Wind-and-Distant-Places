"use strict";
// The two close-ups have different painted eyelines. Bind the eyelids,
// lip corners and catchlights to the face, including when a head tilts.
const LastLight = (() => {
  const ease=Journey.ease;
  function faces({g,f,art,layer,still}) {
    const b=f.beat, kind=b.art, age=f.age, time=still?0:f.phase;
    const rise=(start,length)=>still?1:ease((age-start)/length);
    const away=kind==="fadeAway", alone=kind==="alone";
    const hug=kind==="embrace"&&!f.values.embrace;
    const late=kind==="daylight";
    const hour=late?(b.hour??0):4;
    const first=f.item.id==="F1";
    const quiet=kind==="quiet";
    const soft=late && hour<4;
    const beat=still?0:Math.sin(Math.PI*rise(.09,1.36));
    const from=late && b.action && hour>0?hour-1:hour;
    const mix=rise(0,.86);
    const rest=n=>n>=1 && n<=3?1:0;
    const seated=(rest(from)*(1-mix)+rest(hour)*mix)*(late?1:0);
    const near=late?((from===3?1:0)*(1-mix)+(hour===3?1:0)*mix):0;
    const reaching=rise(.02,1.07);
    const gap=quiet?204:hug?209-182*reaching:177-92*near;
    const cx=b.target!=null?256+768*f.position:640;
    const waiting=alone && !b.last;
    const press=still?0:Math.sin(Math.PI*rise(.06,.88));
    const breath=still||alone?0:1.85*Math.sin(2.1*time);
    const y=128+seated*89+(waiting?45:0)+(b.last?45*(1-rise(.03,.84)):0);
    const girlSpeaking=b.who==="寻枝", boySpeaking=b.who==="时屿";
    const syllable=still?0:Math.max(0,Math.sin(age*15.6)*.62+Math.sin(age*9.3)*.48)*
      ease((.31+(b.line?.length||0)*.13-age)/.24);
    const tight=b.resolve||b.last;
    const down=beat*(b.resolve ? .04 : .058);
    const tear=first ? 0 : soft ? .29 : 1;
    const lowered=b.resolve ? .02 : soft ? .07 : .12;
    function oval(x,y,rx,ry,color){
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
    }
    function curve(x,y,xc,yc,xe,ye,color,size) {
      g.strokeStyle=color;g.lineWidth=size;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(xc,yc,xe,ye);g.stroke();
    }
    // Replace just the upturned corners. Keep the cheek, nose and contour
    // of each portrait intact. Both mouths close when their own line ends.
    function lips(boy) {
      const opening=(boy?boySpeaking:girlSpeaking)?syllable:0;
      const a=boy?29:30, d=boy ? -.03 : .018;
      g.save();g.translate(boy?85:468,boy?229:228);g.rotate(d);
      g.save();
      g.translate(boy?23:8,boy?-4:-2);
      g.scale(1,.49);
      const tint=g.createRadialGradient(0,0,3,0,0,23);
      tint.addColorStop(0,boy?"#f8b782":"#ffcfaa");
      tint.addColorStop(.62,boy?"#f9bd8e":"#ffd2a4");
      tint.addColorStop(1,"#ffc99700");
      g.fillStyle=tint;g.fillRect(-23,-23,46,46);g.restore();
      const droop=(soft||first?1:-3.7)-(tight?1.1:0);
      curve(1,0,16,droop+2,a,0,"#d5876580",4.1);
      curve(1,0,16,droop,a,0,"#894631",1.8);
      if(opening>.06)oval(15,droop/2+1,10,2.8*opening,"#853f2b");
      curve(11,5,15,6,20,5,"#ffe5c4ab",1.6);
      g.restore();
    }
    function eyes(boy) {
      const blink=still?0:Traveller.blink(time,boy);
      const close=hug?rise(.41,.39):near*.95;
      const lid=Math.max(blink,close,lowered+(!tight && (boy?boySpeaking:girlSpeaking) ? .13*beat : 0));
      const x=boy?123:459, y=boy?163:176;
      g.save();g.translate(x,y);if(boy)g.scale(-1,1);
      Traveller.eyelid(g,lid,0,0,boy?1.87:2.08);
      if(!boy)Traveller.eyelid(g,lid,40,-2,1.02);
      if(tear && lid<.85){
        g.globalAlpha*=tear*(1-lid);
        curve(-11,6,-1,14,9,10,"#ffc095",2.2);
        curve(-10,6,1,13,9,10,"#ffffe9",1.55);
        oval(-6,9,2.6,1.9,"#fffceb");
        if(!boy && !soft){
          const dist=quiet?20*rise(.42,1.7):6;
          curve(-7,10,-9,10+dist*.55,-7,10+dist,"#e4ffff99",1.7);
          oval(-7,11+dist,1.8,3.5,"#faffffb3");
        }
      }
      g.restore();
    }
    const gx=cx-gap,gy=y+breath+(girlSpeaking?5*press:0)+(hug?47*reaching:0);
    const tilt=hug ? .16*reaching : near*.13+(girlSpeaking ? .024*beat : down)-(tight ? .028 : 0);
    if(art.dawn)layer(gx,gy,.74,tilt,()=>{
      g.translate(-362,0);
      g.drawImage(art.dawn,alone?1448:0,0,724,724,0,0,724,724);
      if(!alone){eyes(false);lips(false);}
      else{
        if(!still)Traveller.eyelid(g,Traveller.blink(time),484,156,1.86);
        curve(473,163,477,171,494,171,"#fffbd4d0",1.3);
        curve(476,166,473,189,479,206,"#fffffdaa",1.9);
        oval(479,206,2,3,"#fff9d9eb");
      }
    });
    if(!alone && art["view-shiyu"]){
      const bend=hug ? -.14*reaching : near*.072+(boySpeaking ? -.037*beat : -down);
      const by=y-25-breath+(boySpeaking?6*press:0)+(hug?13*reaching:0);
      layer(cx+gap,by,.74,bend,()=>{
        g.translate(-206,0);
        // Flatten first so nothing on the face remains after the silhouette.
        if(away){
          if(!f.farewell){
            const sheet=document.createElement("canvas");
            sheet.width=396;sheet.height=1008;
            sheet.getContext("2d").drawImage(art["view-shiyu"],0,0);
            // Share the portrait coordinates without changing the stage's
            // drawing context or its transform.
            const stage=g;
            g=sheet.getContext("2d");
            g.lineCap="round";
            try {eyes(true);lips(true);} finally {g=stage;}
            f.farewell=sheet;
          }
          g.globalAlpha*=1-rise(.36,2.14);
          g.drawImage(f.farewell,0,0);
        } else {
          g.drawImage(art["view-shiyu"],0,0);
          eyes(true);lips(true);
        }
      });
    }
  }
  return {faces};
})();

StoryArt.painters.push(kit=>{
  const {g,f,b,kind,art,still,layer,box,oval,line,hand}=kit;
  if(kind==="packLetter" && art.packing) {
    f.pack??=OpeningArt.create(g,art,"low",false);
    const p=Journey.ease((f.position-.07)/.72);
    layer(640,321,.79,0,()=>{
      g.translate(-640,-313);
      f.pack.letter(p,()=>{
        box(-209,-106,418,221,6,"#ffeed4");
        line("#b77856",3,-202,-101,0,36,202,-101);
        oval(0,29,29,29,"#ac3d32");
        kit.text("屿",0,39,24,"#fff5e6");
      });
    });
    return;
  }
  if(!["embrace","daylight","fadeAway","alone"].includes(kind))return;
  const hour=b.hour??(kind==="daylight"?0:4);
  const mix=still?1:Journey.ease(f.age/.86);
  const sun=Math.max(0,hour-(kind==="daylight" && b.action && !b.target?1-mix:0))/4;
  // Keep the sun on the painted ridge. The snow slowly takes on the colour
  // of the sky and the upper sky cools as the day passes.
  const dusk=g.createLinearGradient(0,0,0,570);
  dusk.addColorStop(0,"rgba(15,18,63,"+(.62*sun)+")");
  dusk.addColorStop(.46,"rgba(233,90,54,"+(.21*sun)+")");
  dusk.addColorStop(1,"rgba(31,28,73,"+(.69*sun)+")");
  g.fillStyle=dusk;g.fillRect(0,0,1280,720);
  const ticket=kind==="embrace" && f.values.embrace;
  if(!ticket && hour!==2)LastLight.faces(kit);
  if(kind==="embrace"){
    const reach=still?1:Journey.ease((f.age-.12)/.94);
    if(!ticket) {
      // Her sleeve passes in front of the waistcoat, ending on his shoulder.
      hand(624+159*reach,551-155*reach,true,.37,.64,false,true);
    } else {
      // Cut to their hands. The ticket stays visible between their fingers.
      layer(640,359-65*reach,1.36,-.1,()=>{
        box(-99,-48,200,98,8,"#fae6b6");
        kit.text("湖光号　10:10",0,-3,22);
        line("#ad7846",2,-76,16,77,16);
        hand(85,6,false,.65,-.19);
        hand(-138+186*reach,81-53*reach,true,.61,.26);
      });
    }
  }
  if(hour===2) {
    const n=still?1:Journey.ease(f.age/1.1);
    layer(706-104*n,297,1.67,.04-.08*n,()=>{
      hand(-172+130*n,22,true,.55,.33);
      const glaze=g.createLinearGradient(-51,0,51,0);
      glaze.addColorStop(0,"#b96637");glaze.addColorStop(.32,"#ffe0a0");
      glaze.addColorStop(1,"#c47c47");
      box(-51,0,102,82,16,glaze);
      oval(0,0,51,13,"#ffe7ac");oval(0,.8,47,10,"#83421f");
      line("#fff1c4",2,-50,11,0,18,50,11);
      for(let j=0;j<3;j++)for(let i=0;i<12;i++)
        oval(-22+21*j+6*Math.sin(i*.31+kit.t),-20-i*6,3+i*.5,7,"#ffffed38");
      hand(37+85*n,22+50*n,false,.52,-.15);
    });
  }
  if(b.call){
    const lower=still?0:Journey.ease((f.age-1.24)/.76);
    hand(580-23*lower,332+185*lower,true,.36,-.14+lower*.14,true);
  }
});
