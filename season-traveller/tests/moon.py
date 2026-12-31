"""Moon Bridge. Real drags, opting out, replay, and the two phases of the wake."""
import json
import os
from pathlib import Path

from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"moon"
out.mkdir(parents=True,exist_ok=True)

def visit(browser,url,mobile):
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       has_touch=mobile,is_mobile=mobile)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    if mobile:
        p.emulate_media(reduced_motion="reduce")
        p.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard on touch route')})")
    # Both journeys are still in the middle of W5. The side trip must leave
    # that checkpoint and the choice made on the snowy path intact.
    state=dict(version=5,area="fair",x=1220,wait=dict(area="fair",x=1265),together=True,
               quality="low" if mobile else "high",story=["meet","summit"],
               thread={**THREAD,"day":6,"done":THREAD["done"][:19],"active":"W5","beat":2,
                       "dates":[],"choices":{"lean":int(mobile)}})
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    p.add_init_script("""if(!sessionStorage.seeded){
        sessionStorage.seeded="yes";localStorage.setItem('wind.seasons.dev.v2',%s)
    }"""%json.dumps(json.dumps(state)))
    ev=p.evaluate
    def step(n=1):
        ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def ready():
        p.wait_for_function("window.__windDebug?.().ready && !!art.fair",polling=50,timeout=90000)
        step(30)
        assert ev("nearby()?.id==='moonBridge' && !Seven.open(s,'peak')")
        if os.getenv("WIND_OFFLINE")=="1":assert ev("!navigator.onLine")
    def tap(selector):
        r=p.locator(selector).bounding_box()
        assert r,selector
        p.touchscreen.tap(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
    def go():
        if mobile:tap("#beatConfirm" if ev("!!Director.active") else "#discovery")
        else:p.keyboard.press("e")
        step()
    def aim(pos):
        r=p.locator("#closeup").bounding_box()
        x=r["x"]+r["width"]*(.2+.6*pos)
        y=r["y"]+r["height"]*.49
        if mobile:p.touchscreen.tap(x,y)
        else:
            p.mouse.move(r["x"]+r["width"]*.24,y)
            p.mouse.down()
            p.mouse.move(x,y,steps=8)
            p.mouse.up()
        step()
    def shot(name):
        p.screenshot(path=out/(name+("-touch" if mobile else "")+".jpg"),quality=90)
    def enter():
        go()
        p.wait_for_function('art.dawn && art["view-shiyu"] && art.packing',polling=50)
        assert ev("Director.active.item.id==='R7'")
        if not mobile:
            go()
            assert ev("Director.active.index===0")
        step(16)
        go()
        assert ev("Director.active.slot")==int(mobile)
    def intact():
        assert ev("s.thread.active==='W5' && s.thread.beat===2 && s.thread.day===6 && !s.holding")
        assert ev("s.thread.choices.lean")==int(mobile)
        assert ev("!Seven.open(s,'peak')")
    def disabled():return p.locator("#beatConfirm").is_disabled()
    p.goto(url)
    ready()
    enter()
    # Try the opposite answer, then leave the scene at the rail.
    aim(1-int(mobile))
    go()
    assert ev("Director.active.beat.art")==("moonReach" if mobile else "moonWatch")
    aim(.99)
    assert not disabled()
    shot("alternate")
    if mobile:tap("#beatExit")
    else:p.keyboard.press("Escape")
    step(2)
    intact()
    assert ev("!s.thread.dates.length && s.thread.choices.moon==null")
    p.reload()
    ready()
    enter()
    go()
    assert disabled()
    aim(.99)
    assert not disabled() and ev("Director.active.position===Director.active.beat.target")
    aim(.25)
    assert disabled()
    if mobile:tap("#beats button:nth-child(3)")
    else:
        for _ in range(8):p.keyboard.press("ArrowRight")
    step(8)
    shot("rail")
    go()
    for _ in range(2):
        assert ev("Director.active.beat.art==='moonRest'")
        step(16)
        go()
    step(17)
    assert ev("Director.active.beat.art==='moonTogether'")
    shot("together")
    go()
    assert disabled()
    aim(.8)
    assert disabled()
    aim(.46)
    assert not disabled()
    go()
    assert ev("Math.abs(Director.active.bow-.46)<.01")
    if not mobile:
        go()
        assert ev("Director.active.beat.art==='moonWake'")
    step(31)
    # Read the central channel between the two halves. The lantern
    # passes to the right before the reflection is allowed to close.
    def lit():
        return ev("""()=>{
          const c=document.getElementById('closeup'), k=c.width/1280;
          const a=c.getContext('2d').getImageData(620*k,364*k,40*k,28*k).data;
          let gold=0;
          for(let i=0;i<a.length;i+=4)if(a[i]>183&&a[i+1]>139)gold++;
          return gold*4/a.length;
        }""")
    split=lit()
    shot("wake")
    go()
    step(60)
    whole=lit()
    shot("whole")
    assert split<.25 and whole>.75,(split,whole)
    go()
    step(55)
    intact()
    assert ev("s.thread.dates.join()==='R7' && Director.active==null")
    assert ev("s.thread.choices.moon")==int(mobile)
    assert ev("Company.motion.face===motion.face && !Company.motion.turn")
    shot("return")
    p.reload()
    ready()
    intact()
    assert ev("s.thread.dates.join()==='R7'")
    go()
    assert ev("!Director.active && visit.spot.id==='moonBridge'")
    print("PASS", "touch + reduced" if mobile else "keyboard + drag",
          "split/whole",split,whole,"cancel, reload, W5 checkpoint and return")
    p.close()

with session() as (browser,url):
    for mobile in [False,True]:visit(browser,url,mobile)
