"""Real visits, photo mode and two view sizes on a completed walking save."""
import os
from pathlib import Path
from browser import session, use_local_files
from roaming import OPEN
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"gazes"
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":
        use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
        localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1540,together:true,story:['meet'],
        found:['ferry','shoal','autumn','peak']
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50,timeout=90000)
    key=p.keyboard.press
    def tick(n):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors
    def shot(name):
        p.screenshot(path=out/(name+'.jpg'),quality=91)
    tick(3)
    for i,area in enumerate(['ferry','shoal','autumn','peak']):
        if i:
            key('m')
            key('b')
            p.locator('#stopList [data-area='+area+']').dispatch_event('click')
            p.wait_for_function("transition?.loaded",polling=50)
            tick(24)
        assert p.evaluate('s.area')==area
        if i==2:
            key('Escape')
            p.locator('#quality').select_option('high',force=True)
            key('Escape')
            p.set_viewport_size({"width":1920,"height":1080})
        key('e')
        tick(32)
        if p.evaluate("!!visit.verse"):key("e")
        key("v")
        p.wait_for_function("!!panorama?.companion",polling=50)
        for _ in range(3):key("d")
        tick(20)
        assert p.evaluate("panorama.angle>.95 && panorama.lookTime>.75")
        # Same camera and time, only time spent in his line of sight differs.
        # Compare the actual portrait rather than asserting just a timer.
        changes=p.evaluate("""()=>{
          const canvas=document.createElement("canvas");
          canvas.width=c.width;canvas.height=c.height;
          const ctx=canvas.getContext("2d",{willReadFrequently:true});
          const k=c.width/1280;
          const pixels=(lookTime,time=1,photo=true)=>{
            Panorama.paint(ctx,{...panorama,angle:1,time,lookTime},false,null,photo);
            return ctx.getImageData(795*k,141*k,278*k,184*k).data;
          };
          const diff=(a,b)=>a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>12),0);
          const start=pixels(0),mid=pixels(1),end=pixels(2.5);
          return [diff(start,mid),diff(mid,end),diff(start,end),
                  diff(pixels(1,.36,false),pixels(1,.36,true))];
        }""")
        first,second,lasting,blink=changes
        assert blink>0, changes
        if area=="ferry":
            assert first==second==lasting==0, changes
        elif area=="shoal":
            assert first>0 and second>0 and lasting==0, changes
        else:
            assert first>0 and second==0 and lasting>0, changes
        key("p")
        timer=p.evaluate("panorama.lookTime")
        tick(3)
        assert p.evaluate("photoMode && !!panorama.companion && panorama.lookTime")==timer
        shot(area)
        key("Escape")
        if area=="shoal":
            for _ in range(3):key("a")
            tick(12)
            assert p.evaluate("panorama.lookTime===0")
            for _ in range(3):key("d")
            tick(12)
            assert p.evaluate("panorama.lookTime>.3 && panorama.lookTime<1")
        key("Escape")
        key("Escape")
        tick(21)
        assert p.evaluate("!visit && !panorama && s.together")
        print("PASS view",area,p.evaluate("c.height"))
    p.close()
