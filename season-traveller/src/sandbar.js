"use strict";
// The beach stays on the walking map. Only the decision and the close-up
// are durable. The tide and tracks belong to this visit, never to a save.
const Sandbar = (() => {
  let time=0, start=null, turned=false;
  const walking=s=>s.area==="shoal" && s.together &&
    s.thread.active==="H5-water" && s.thread.beat===1;
  const leading=s=>s.area==="shoal" && s.together &&
    s.thread.sections?.includes("H5-water") && !s.thread.done.includes("H5");
  function step(s,m,dt) {
    if(!walking(s)) {
      start=null; time=0; turned=false;
    } else {
      start??=s.x;
      time+=dt;
      if(time>.48 && Math.abs(s.x-start)>30 && m.face*(s.wait.x-s.x)>0) turned=true;
    }
  }
  function paint(g,s,cam,t) {
    if(s.area!=="shoal" || s.print)return;
    const wet=walking(s)&&!s.thread.choices.wet;
    g.save();
    g.translate(-cam,0);
    if(wet) {
      const sea=g.createLinearGradient(0,579,0,700);
      sea.addColorStop(0,"#90eee314");sea.addColorStop(1,"#276f9373");
      g.fillStyle=sea;g.strokeStyle="#e6fcff85";g.lineWidth=1.4;
      for(let i=0;i<2;i++) {
        g.beginPath();
        for(let x=0;x<2200;x+=10)
          g.lineTo(x,588+7*i+7*Math.sin(x/66+t*1.3)+1.6*Math.sin(x/15-t));
        g.stroke();
        if(!i){g.lineTo(2200,720);g.lineTo(0,720);g.fill();}
      }
    }
    g.restore();
  }
  function shoes(g,t,m) {
    g.save();
    g.rotate(.12*Math.sin(3*t)+.24*m.amount*Math.sin(m.phase*6.28));
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*6, y=17+3*(i%2)+4*(i>1);
      g.strokeStyle="#efd29d";g.lineWidth=1.3;
      g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
      g.save();g.translate(x,y);g.rotate(-.45+.29*i);
      g.fillStyle=i<2?"#ad6542":"#314850";g.strokeStyle="#382e31";
      g.beginPath();g.roundRect(-4,-4,8,15,3);g.fill();g.stroke();
      g.fillStyle="#ffda98";g.fillRect(-3.5,7.6,7,1.6);g.restore();
    }
    g.restore();
  }
  function foot(g,near) {
    g.fillStyle=near?"#ffca96":"#d49271";
    g.strokeStyle="#925547";g.lineWidth=.7;
    g.beginPath();g.moveTo(-3,-5);g.lineTo(3,-5);g.quadraticCurveTo(5,0,12,0);
    g.quadraticCurveTo(17,4,9,4);g.lineTo(-2,4);g.quadraticCurveTo(-6,3,-3,-5);
    g.fill();g.stroke();
  }
  return {walking,leading,step,paint,shoes,foot,
    get noticed(){return turned||time>4;},get turned(){return turned;}};
})();
