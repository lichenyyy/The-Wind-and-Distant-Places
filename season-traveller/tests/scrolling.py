"""Compare scrolling landscapes with and without the far scenery cache."""
from browser import session,use_local_files
from record import CLOCK
import os

with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720})
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2', JSON.stringify({
        version:4,area:'road',x:400,introSeen:true}))""")
    p.goto(url)
    p.wait_for_function('window.__windDebug?.().ready',polling=50)
    for width in [1280,1920]:
        result=p.evaluate("""width=>{
          const canvas=document.createElement("canvas");
          canvas.width=width;canvas.height=width*9/16;
          const ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
          const state={...s,quality:width===1280?'low':'high'};
          const native=window.OffscreenCanvas;
          const render=(cam,t)=>{
            Spring.draw(ctx,art,cam,t,state,motion,null);
            ctx.getImageData(0,0,1,1);
          };
          const times=[[],[]];
          let delta=0,peak=0;
          const captured=[];
          class Trace extends native {
            transferToImageBitmap(){
              const image=super.transferToImageBitmap();
              if ([2004,2070,1476].includes(image.width*1280/width)) captured.push(image);
              return image;
            }
          }
          try {
            window.OffscreenCanvas=Trace;
            Spring.draw(ctx,art,0,0,{...s,area:"square"},motion,null);
            render(0,0);
            for(const x of [0,760,1540,2510]){
              const shots=[];
              for(const fast of x%3?[0,1]:[1,0]){
                window.OffscreenCanvas=fast?Trace:undefined;
                for(let j=0;j<28;j++){
                  const t=performance.now();
                  render(x+j*7.77,21+j/45);
                  if(j>=3)times[fast].push(performance.now()-t);
                  if(j===21)shots[fast]=ctx.getImageData(0,0,width,canvas.height).data;
                }
              }
              const [a,b]=shots;
              let sum=0;
              for(let i=0;i<a.length;i+=4){
                const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
                sum+=d; peak=Math.max(peak,d);
              }
              delta=Math.max(delta,sum*4/(3*a.length));
            }
          } finally {window.OffscreenCanvas=native}
          // A small camera change must not snap a distant layer to a whole
          // pixel. Observe drawImage source windows independently of flowers.
          const origins=[];
          const draw=ctx.drawImage.bind(ctx);
          ctx.drawImage=(image,...args)=>{
            if (captured.includes(image)) origins.push(args[0]);
            draw(image,...args);
          };
          render(1222.1,4);
          render(1222.3,4);
          if (origins.length!==6 || !origins.slice(-3).every(n=>n%1!==0))
            throw Error("fractional scroll "+origins);
          if (captured.length!==3) throw Error("unexpected allocation count");
          Spring.draw(ctx,art,0,0,{...s,area:"square"},motion,null);
          if (captured.some(image=>image.width)) throw Error("scrolling bitmap retained");
          // Compare actual pixels on the path as the camera moves a tenth
          // of a physical pixel at a time. An integer crop caused one large
          // jump at 0.5 while the boot and contact shadows moved smoothly.
          const scale=width/1280;
          const path=[];
          for(let i=0;i<=10;i++) {
            Spring.draw(ctx,art,814+i/10/scale,0,{...state,print:true},null,null);
            path.push(ctx.getImageData(506*scale,606*scale,110*scale,60*scale).data);
          }
          const difference=(a,b)=>{
            let diff=0;
            for(let i=0;i<a.length;i+=4)
              diff+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
            return diff*4/(3*a.length);
          };
          const full=difference(path[0],path[10]);
          const worst=Math.max(...path.slice(1).map((a,i)=>difference(a,path[i])));
          if(full<1 || worst>0.35*full)
            throw Error("ground judder "+[full,worst]);
          const stats=times.map(a=>({
            median:+a.sort((x,y)=>x-y)[50].toFixed(1),
            trimmed:+(a.slice(5,95).reduce((x,y)=>x+y)/90).toFixed(1)
          }));
          return {width,groundPeak:+(worst/full).toFixed(3),direct:stats[0],cached:stats[1],delta:+delta.toFixed(3),peak};
        }""",width)
        print(result,flush=True)
        assert result['delta']<1.0 and result['peak']<300
