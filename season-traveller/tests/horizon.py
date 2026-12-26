"""Compare the stationary far plane and its fallback at both game resolutions."""
import os
from browser import session, use_local_files
from record import CLOCK

with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":
        use_local_files(p.context,url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        version:4,area:"road",x:400,introSeen:true
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50)
    for width in [1280,1920]:
        result=p.evaluate("""width=>{
          const height=width*9/16;
          const canvas=document.createElement('canvas');
          canvas.width=width; canvas.height=height;
          const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
          const state={...s,quality:width===1280?'low':'high'};
          const Native=window.OffscreenCanvas;
          const images=[];
          class Traced extends Native {
            transferToImageBitmap(){
              const image=super.transferToImageBitmap();
              if (this.width===width && this.height===570*width/1280) images.push(image);
              return image;
            }
          }
          const paint=(x,t)=>{
            Spring.draw(ctx,art,x,t,state,motion,null);
            ctx.getImageData(0,0,1,1);
          };
          const sample=()=>ctx.getImageData(0,0,width,height).data;
          const times=[[],[]];
          let delta=0,worst=0;
          try {
            paint(9,0);
            for(const x of [0,1330,2720]){
              const shots=[];
              for(const fast of (x===1330?[1,0]:[0,1])){
                window.OffscreenCanvas=fast?Traced:undefined;
                paint(x+3,0);
                for(let i=0;i<4;i++) paint(x,1);
                for(let i=0;i<21;i++){
                  const t=performance.now();
                  paint(x,1+i/60);
                  times[fast].push(performance.now()-t);
                  if(i===8)shots[fast]=sample();
                }
              }
              const [a,b]=shots;
              let sum=0;
              for(let i=0;i<a.length;i+=4){
                const error=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
                sum+=error;
                worst=Math.max(worst,error);
              }
              delta=Math.max(delta,sum*4/(3*a.length));
            }
            paint(1275,2);
            if(images.some(image=>image.width>0))throw Error('stale plane');
            const stats=times.map(list=>({
              median:+list.sort((a,b)=>a-b)[31].toFixed(1),
              mean:+(list.reduce((a,b)=>a+b,0)/list.length).toFixed(1)
            }));
            return {width, delta, worst, refresh:images.length, direct:stats[0], cached:stats[1]};
          } finally {window.OffscreenCanvas=Native}
        }""",width)
        print(result,flush=True)
        assert result["delta"]<0.5 and result["refresh"]==9,result
