"use strict";
// Frame a frozen, clean render. All input, subject checks and the export use
// 1280 × 720 scene units, independent of the display or the PNG resolution.
const Framing = (() => {
  function install() {
    const by=id=>document.getElementById(id);
    const holder=by("finder"), paper=by("framed"), label=by("zoomLevel");
    const ctx=paper.getContext("2d",{alpha:false});
    const touches=new Map();
    const clip=(n,limit)=>Math.max(0,Math.min(n,limit));
    const focus=by("focusShot");
    let source=null,subject,render,x=0,y=0,zoom=1;
    function compose() {
      if (!source || !subject?.name) return;
      const {left,right,top,bottom}=subject.compose||subject;
      // Frame the whole silhouette and leave space for movement and scenery.
      zoom=Math.max(1,Math.min(3,920/(right-left),500/(bottom-top)));
      x=(left+right)/2-640/zoom;
      y=(top+bottom)/2-360/zoom;
      repaint();
    }
    focus.onclick=compose;
    function repaint() {
      if (!source) return;
      x=clip(x,1280-1280/zoom);
      y=clip(y,720-720/zoom);
      if (render && zoom > 1) {
        // Draw the frozen scene through a tighter lens. Keep the original
        // snapshot for reset and for panoramas, which use a different camera.
        ctx.save();
        try { render(ctx, {x,y,zoom}); } finally { ctx.restore(); }
      } else {
        const scale=source.width/1280;
        ctx.drawImage(source,x*scale,y*scale,source.width/zoom,source.height/zoom,
          0,0,paper.width,paper.height);
      }
      label.textContent=Number(zoom.toFixed(2))+"×";
      by("zoomOut").disabled=zoom===1;
      by("zoomIn").disabled=zoom===3;
      holder.classList.toggle("enlarged",zoom>1);
      focus.hidden=!subject;
      if (!subject) return;
      const complete=contains(subject);
      focus.disabled=!!subject.tip;
      focus.classList.toggle("cropped",!complete);
      const text=subject.tip || subject.name+(complete?"已入镜":"未拍全")+"　·　C 构图";
      if (focus.lastElementChild.textContent!==text) focus.lastElementChild.textContent=text;
    }
    function open(image,target,paint) {
      source=image;
      render=paint;
      subject=target;
      holder.hidden=false;
      paper.width=image.width;
      paper.height=image.height;
      x=y=0;zoom=1;
      repaint();
    }
    function close() {
      source=null;
      render=null;
      subject=null;
      focus.hidden=true;
      touches.clear();
      holder.hidden=true;
      paper.width=paper.height=1;
      x=y=0;zoom=1;
    }
    const center={x:640,y:360};
    function change(value,anchor=center,target=anchor) {
      const next=Math.max(1,Math.min(3,value));
      x+=anchor.x/zoom-target.x/next;
      y+=anchor.y/zoom-target.y/next;
      zoom=next;
      repaint();
    }
    function grid() {
      const active=holder.classList.toggle("thirds");
      by("gridLines").setAttribute("aria-pressed",String(active));
    }
    function key(e) {
      if (!source || e.metaKey || e.altKey || e.ctrlKey) return;
      const k=e.key.toLowerCase();
      if (!["arrowleft","arrowright","arrowup","arrowdown","=","+","-","0","g","c"].includes(k)) return;
      e.preventDefault();
      if (k==="c") compose();
      else if (k==="g") {
        if (!e.repeat) grid();
      } else if (k==="0") change(1);
      else if (k==="+" || k==="=" || k==="-") change(zoom+(k==="-"?-.25:.25));
      else {
        const step=(e.shiftKey?96:32)/zoom;
        x+=step*((k==="arrowright")-(k==="arrowleft"));
        y+=step*((k==="arrowdown")-(k==="arrowup"));
        repaint();
      }
    }
    function point(e) {
      const b=paper.getBoundingClientRect();
      return {x:(e.clientX-b.left)*1280/b.width,y:(e.clientY-b.top)*720/b.height};
    }
    function pinch() {
      const [a,b]=touches.values();
      if (!b) return {...a,d:1};
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    paper.onwheel=e=>{
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      change(zoom-Math.sign(e.deltaY)*.2,point(e));
    };
    paper.onpointerdown=e=>{
      if (e.button!==0 || touches.size>=2) return;
      paper.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,point(e));
    };
    paper.onpointermove=e=>{
      if (!touches.has(e.pointerId)) return;
      const a=pinch();
      touches.set(e.pointerId,point(e));
      const b=pinch();
      change(zoom*b.d/a.d,a,b);
    };
    paper.onlostpointercapture=e=>touches.delete(e.pointerId);
    by("zoomIn").onclick=()=>change(zoom+.25);
    by("zoomOut").onclick=()=>change(zoom-.25);
    label.onclick=()=>change(1);
    by("gridLines").onclick=grid;
    function contains(target) {
      return !!target && target.left>=x && target.right<=x+1280/zoom &&
        target.top>=y && target.bottom<=y+720/zoom;
    }
    return {open,close,key,contains,frame:()=>source && paper};
  }
  return {install};
})();
