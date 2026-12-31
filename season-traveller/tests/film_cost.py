"""Replay identical opening frames with and without the stationary light pass."""
from browser import session,use_local_files
from record import CLOCK
import os

with session() as (browser,url):
    p=browser.new_page()
    if os.getenv('WIND_OFFLINE')=='1':use_local_files(p.context,url)
    p.add_init_script(CLOCK)
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready && !!opening",polling=50)
    for width in [1280,1920]:
        result=p.evaluate("""width=>{
          const c=document.createElement("canvas");
          c.width=width;c.height=width*9/16;
          const g=c.getContext("2d",{alpha:false,willReadFrequently:true});
          const times=[[],[]],diffs=[];
          const quality=width===1280?'low':'high';
          const poses=[.68,2.74,3.33,4.21,7.41,22.45,30,40.3,50.2,60.12,69.12,73.89];
          // Alternate the order to limit warmup and CPU bias. At most two
          // full frames are held. A one-pixel fringe can escape sparse sampling.
          const films=[false,true].map(cache=>OpeningArt.create(g,art,quality,cache));
          for(const [index,t] of poses.entries()){
            const frames=[];
            for(let j=0;j<6;j++){
              for(const fast of (index+j)%2?[1,0]:[0,1]){
                const start=performance.now();
                films[fast].draw(t+j/60,0,false,false);
                g.getImageData(0,0,1,1);
                if(j>0)times[fast].push(performance.now()-start);
                if(j===5)frames[fast]=g.getImageData(0,0,c.width,c.height).data;
              }
            }
            const [a,b]=frames;
            let d=0,peak=0;
            for(let i=0;i<a.length;i+=4)for(let j=i;j<i+3;j++){
              const error=Math.abs(a[j]-b[j]);
              d+=error;peak=Math.max(peak,error);
            }
            diffs.push({mean:+(d*4/(3*a.length)).toFixed(4),peak});
          }
          for(const film of films)film.dispose();
          const ms=times.map(a=>poses.map((t,i)=>+a.slice(i*5,i*5+5).sort((a,b)=>a-b)[2].toFixed(1)));
          return {width,ms,diffs};
        }""",width)
        print(result,flush=True)
        diff=result['diffs']
        assert max(d["mean"] for d in diff)<1
        # Bright sky, then the moving flare with the actor in shot, then
        # the return to the wide lens. No change in the night or walk.
        assert all(diff[i]["mean"]<.2 and diff[i]["peak"]<=5 for i in (0,1,6))
        assert all(diff[i]["peak"]==0 for i in (7,10,11))
