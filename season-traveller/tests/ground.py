"""Capture contact effects while moving, then check footprints after stopping."""
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import OPEN, transfers

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"ground"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":
        use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/30'))
    p.add_init_script("""localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        """ + OPEN + """,area:"road",x:250,story:["meet"],together:true,introSeen:true,
        found:["creek","shoal","onsen","falls","glasshouse"]
    }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50)
    key=p.keyboard.press
    run=p.evaluate
    def tick(n):
        run('n=>stepFrames(n)',n)
        assert not errors,errors
    def travel(area):
        key("m")
        if area in ["summer","autumn","winter"]:
            key(str(["road","summer","autumn","winter"].index(area)+1))
        else:
            key("b")
            p.locator('#stopList [data-area="'+area+'"]').dispatch_event("click")
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=40)
        tick(24)
        assert run("s.area")==area
        assert pixels()==0
    def pixels(still=False):
        return run("""still=>{
          const c=document.createElement("canvas");
          c.width=1280; c.height=720;
          const g=c.getContext("2d",{willReadFrequently:true});
          Weather.tracks(g,s.area,sim,cam,still);
          const rgba=g.getImageData(0,0,c.width,c.height).data;
          let count=0;
          for(let i=3;i<rgba.length;i+=4) if(rgba[i]>10) {
            const y=Math.floor(i/(4*c.width));
            if(y<501||y>672)throw Error("outside walkable ground: "+y);
            count++;
          }
          return count;
        }""",still)
    def stride(name,soft=False,active=True):
        direction="a" if run("s.x>1350") else "d"
        p.keyboard.down("Shift")
        p.keyboard.down(direction)
        tick(31)
        moving=pixels()
        reduced=pixels(True)
        print(name,moving,reduced)
        assert (moving>reduced if active else moving==reduced)
        assert (reduced>0)==soft
        p.screenshot(path=out/(name+".jpg"),quality=95)
        p.keyboard.up(direction)
        p.keyboard.up("Shift")
        tick(46)
        assert (pixels()>0)==soft
    tick(5)
    stride("spring")
    travel("creek")
    stride("creek")
    travel("summer")
    stride("dry",active=False)
    key("t")
    tick(40)
    stride("rain")
    travel("autumn")
    stride("leaves")
    travel("winter")
    stride("snow",soft=True)
    travel("shoal")
    stride("sand",soft=True)
    travel("onsen")
    stride("wood",active=False)
    travel("glasshouse")
    stride("shelter")
    p.emulate_media(reduced_motion="reduce")
    assert run("reducedMotion.matches")
    travel("falls")
    stride("ice",soft=True,active=False)
    tick(310)
    assert pixels()==0
    print("PASS contact, dry planks, showers, prints, reduced motion, expiry and scene changes")
