"""Alternate direct puffs with the hot spring cache at identical camera positions."""
from roaming import OPEN
from browser import session,use_local_files
from record import CLOCK
import os
with session() as (browser,url):
    p=browser.new_page()
    p.add_init_script(CLOCK)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1035,story:['meet'],together:true,skies:true}))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.goto(url)
    p.wait_for_function('window.__windDebug?.().ready',polling=50)
    # OffscreenCanvas may be unavailable. Confirm both fallback drawing and
    # that a successful cache updates only the slow layer at 20 Hz.
    assert p.evaluate("""() => {
        const native=window.OffscreenCanvas;
        const canvas=document.createElement("canvas");
        const g=canvas.getContext("2d");
        let clears=0,allocations=0;
        window.OffscreenCanvas=class extends native {
          constructor(w,h) {
            super(w,h);
            if(w!==468 || h!==120) throw Error("unexpected size");
            allocations++;
            const layer=this.getContext('2d'), clear=layer.clearRect.bind(layer);
            layer.clearRect=(...args)=>{clears++;clear(...args)};
          }
        };
        try {
          for(const t of [0,0,0.016,0.034,0.051,0.066,0.109,0.109])
            ShoreLife.scene(g,"onsen",t,0,true);
          return clears===3 && allocations===1;
        } finally {window.OffscreenCanvas=native}
    }""")
    for width in (1280,1920):
        result=p.evaluate("""width=>{
          const canvas=document.createElement('canvas');
          canvas.width=width;canvas.height=width*9/16;
          const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
          const native=window.OffscreenCanvas;
          const times=[[],[]],stats=[];
          const scale=width/1280;
          ctx.scale(scale,scale);
          const render=(time,cam)=>{
            ctx.fillStyle='#314357';
            ctx.fillRect(0,0,1280,720);
            ShoreLife.scene(ctx,'onsen',time,cam,false);
            ctx.getImageData(width/2,canvas.height/2,1,1);
          };
          const capture=()=>ctx.getImageData(0,0,width,canvas.height).data;
          let diff=0,worst=0;
          try {
            for(let i=0;i<6;i++){
              const cam=[0,440,880][i%3];
              const images=[];
              for(const fast of [i%2,1-i%2]){
                window.OffscreenCanvas=fast?native:undefined;
                for(let j=0;j<28;j++){
                  const start=performance.now();
                  render(i*2+j/60,cam);
                  if(j>2)times[fast].push(performance.now()-start);
                  if(j===11)images[fast]=capture();
                }
              }
              const [a,b]=images;
              let delta=0;
              for(let k=0;k<a.length;k+=4){
                const d=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]);
                delta+=d;
                worst=Math.max(worst,d);
              }
              diff=Math.max(diff,delta*4/(3*a.length));
            }
          } finally {window.OffscreenCanvas=native}
          for (const list of times){
            list.sort((a,b)=>a-b);
            stats.push({median:+list[75].toFixed(2),mean:+(list.slice(10,140).reduce((a,b)=>a+b,0)/130).toFixed(3)});
          }
          return {width,stats,delta:+diff.toFixed(4),worst};
        }""",width)
        print(result)
        assert result['delta']<1 and result['worst']<48
        assert not errors,errors
