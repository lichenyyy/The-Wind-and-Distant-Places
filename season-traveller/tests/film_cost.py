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
          const times=[[],[]],images=[[],[]];
          const quality=width===1280?'low':'high';
          const poses=[.68,2.74,3.33,4.21,7.41,22.45,30,40.3,50.2,60.12,69.12,73.89];
          for(const fast of [0,1]){
            const film=OpeningArt.create(g,art,quality,!!fast);
            for(const t of poses){
              for(let j=0;j<6;j++){
                const start=performance.now();
                film.draw(t+j/60,0,false,false);
                g.getImageData(0,0,1,1);
                if(j>0)times[fast].push(performance.now()-start);
              }
              const data=g.getImageData(0,0,c.width,c.height).data;
              const sample=[];
              for(let i=0;i<data.length;i+=4*41)sample.push(data[i],data[i+1],data[i+2]);
              images[fast].push(sample);
            }
            film.dispose();
          }
          const diffs=images[0].map((sample,j)=>{
            let d=0;
            for(let i=0;i<sample.length;i++)d+=Math.abs(sample[i]-images[1][j][i]);
            return +(d/sample.length).toFixed(3);
          });
          const ms=times.map(a=>poses.map((t,i)=>+a.slice(i*5,i*5+5).sort((a,b)=>a-b)[2].toFixed(1)));
          return {width,ms,diffs};
        }""",width)
        print(result,flush=True)
        assert max(result['diffs'])<1
        assert result['diffs'][:2]==[0,0] and result['diffs'][-2:]==[0,0]
