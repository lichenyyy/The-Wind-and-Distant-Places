"""Trigger, frame and replay all four optional vista scenes."""
from roaming import OPEN
from browser import session,use_local_files
from record import CLOCK
from pathlib import Path
import os

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"moments"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    if os.getenv('WIND_OFFLINE')=='1':use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1540,story:['meet'],together:true,found:['ferry','shoal','autumn','peak']
    }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    key=p.keyboard.press
    run=p.evaluate
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def tap(sel):
        b=p.locator(sel).bounding_box()
        assert b,sel
        p.touchscreen.tap(b["x"]+b["width"]/2,b["y"]+b["height"]/2)
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=95)
    def layer():
        return run("""()=>{
          const page=document.createElement('canvas');
          page.width=1280;page.height=720;
          const ctx=page.getContext('2d');
          const state={...s,still:reducedMotion.matches};
          for (const front of [true,false]) Moments.paint(ctx,visit.spot.cam,state,visit,front);
          return page.toDataURL();
        }""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
    tick(5)
    for i,(area,id,name) in enumerate([("ferry","wake","听潮"),("shoal","firefly","引萤"),
                                      ("autumn","harvest","迎风"),("peak","firstLight","追光")]):
        if i:
            if i==2:p.set_viewport_size({"width":1440,"height":810})
            key("m")
            key("b")
            tap("#stopList [data-area="+area+"]")
            p.wait_for_function("transition?.loaded",polling=50)
            tick(24)
        assert run("nearby().id")==id
        key("e")
        tick(28)
        assert run("visit.stage==='stay' && !moment.hidden && visit.moment==null")
        assert name in p.locator("#moment").inner_text()
        empty=layer()
        before=run("s.story.slice()")
        shot(area+"-controls")
        if i%2:tap("#moment")
        else:key("x")
        tick(39)
        assert run("s.story")==before
        composed=layer()
        assert composed!=empty
        key("p")
        tick(5)
        assert run("photoMode") and layer()==composed
        with p.expect_download() as link:key("Space")
        link.value.save_as(out/(area+".png"))
        key("Escape")
        key("Space")
        assert run("paused")
        tick(6)
        assert layer()==composed
        key("Escape")
        key("x")
        tick(39)
        assert layer()==composed,run("[visit.time-visit.moment,cam,s.x,s.wait.x]")
        assert run("s.together && Math.abs(s.wait.x-s.x-64)<3.1")
        tick(58)
        assert layer()==empty
        p.emulate_media(reduced_motion="reduce")
        key("x")
        tick()
        still=layer()
        assert still!=empty
        tick(7)
        assert layer()==still
        p.emulate_media(reduced_motion="no-preference")
        key("Escape")
        tick(18)
        assert run("!visit && !photoMode && !paused")
        print("PASS",area,"replay, capture, pause, reduced motion")
