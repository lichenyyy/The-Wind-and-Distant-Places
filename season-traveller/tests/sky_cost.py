"""Compare both weather renderers in one browser, alternating draw order."""
from roaming import OPEN
from browser import session
from record import CLOCK
import json

with session() as (browser,url):
    p=browser.new_page(viewport={'width':1920,'height':1080})
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'winter',quality:'high',x:1035,story:['meet'],together:true,
        cards:['樱花渡'],skies:true}))""")
    p.goto(url)
    p.wait_for_function('window.__windDebug?.().ready && !!art.edges',polling=50)
    for area in ['winter','ferry','shoal','mill','onsen','grotto']:
        costs=p.evaluate("""async area=>{
          await loadArea(area);
          s.area=area;
          const canvas=document.createElement('canvas');
          canvas.width=1920;canvas.height=1080;
          const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
          const baked=Skies.background(area,art[area],1);
          if (!baked || baked!==Skies.background(area,art[area],1)) throw Error('not cached');
          const draw=(time,backdrop)=>{
            Spring.draw(ctx,art,440,time,{...s,skyAmount:1,backdrop},motion,null);
            Skies.foreground(ctx,area,time,440,1,!!backdrop);
            ctx.getImageData(800,610,1,1);
          };
          const times=[[],[]];
          for(let i=0;i<35;i++){
            for(const fast of [i%2,1-i%2]){
              const t=performance.now();
              draw(13+i/60,fast?baked:null);
              if(i>=4) times[fast].push(performance.now()-t);
            }
          }
          const sample=image=>{
            draw(10,image);
            return ctx.getImageData(0,0,1920,1080).data;
          };
          const first=sample(null),second=sample(baked);
          let diff=0;
          for(let i=0;i<first.length;i+=68)
            diff+=Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2]);
          const medians=times.map(list=>+list.sort((a,b)=>a-b)[15].toFixed(2));
          Skies.background(area,art[area],0);
          if (baked.width) throw Error('stale image retained');
          return {area,direct:medians[0],reused:medians[1],mean_delta:+(diff*68/first.length/3).toFixed(2)};
        }""",area)
        print(json.dumps(costs),flush=True)
        assert not errors and costs['mean_delta']<10,errors
