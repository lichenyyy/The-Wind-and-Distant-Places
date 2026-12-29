"""Compare the original gradients with the light sprites at identical times."""
import os
from roaming import OPEN
from browser import session,use_local_files
from record import CLOCK
with session() as (browser,url):
    p=browser.new_page()
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,story:['meet'],area:'winter',x:450,introSeen:true}))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50)
    for width in (1280,1920):
        data=p.evaluate("""width=>{
          const canvas=document.createElement("canvas");
          canvas.width=width;canvas.height=width*9/16;
          const g=canvas.getContext("2d",{willReadFrequently:true,alpha:false});
          g.scale(width/1280,width/1280);
          const native=g.createRadialGradient.bind(g);
          let count=0;
          g.createRadialGradient=(...args)=>{count++;return native(...args)};
          const stats=[];
          for (const [area,cam] of [["shoal",640],["winter",400],["winter",880],["peak",0],["peak",880]]){
            const state={area,story:["beacon"]};
            const draw=(t,fast)=>{
              Weather.landmarks(g,state,null,cam,t,fast);
              Weather.paint(g,area,t,cam,true,false,fast);
            };
            const poses=[1.2,4.7,8.8];
            let changed=0,error=0,max=0,n=0;
            for (const t of poses) {
              const frame=fast=>{
                g.fillStyle="#214353";
                g.fillRect(0,0,1280,720);
                draw(t,fast);
                return g.getImageData(0,0,width,canvas.height).data;
              };
              const a=frame(false),b=frame(true);
              for (let i=0;i<a.length;i+=4) {
                const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
                max=Math.max(max,d);error+=d;n++;
                if(d)changed++;
              }
            }
            const ms=[[],[]],alloc=[0,0];
            for(let j=0;j<10;j++)for(const k of [j%2,1-j%2]){
              count=0;
              const start=performance.now();
              for(let i=0;i<15;i++) draw(1+(j*15+i)/30,!!k);
              g.getImageData(0,0,1,1);
              if(j)ms[k].push(performance.now()-start);
              alloc[k]+=count;
            }
            stats.push({area,cam,width,mean:+(error/n).toFixed(5),changed,max,alloc,
              ms:ms.map(values=>+(values.sort((a,b)=>a-b)[4]/15).toFixed(3))});
          }
          return stats;
        }""",width)
        for row in data:print(row,flush=True)

        for row in data:
            before,after=row['alloc']
            if row['area']=='shoal':
                assert row['mean']<.03 and row['max']<=15,row
                assert after*20<before,row
            else:
                assert row['changed']==0,row
                if row['area']=='winter':
                    assert after==(600 if row['cam']==400 else 0),row
                else:
                    assert after==(300 if row['cam']==880 else 0),row
