"""W4 from the rail to the path. Drive the game with its real input handlers."""
import base64
import json
import math
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"hands"
out.mkdir(parents=True,exist_ok=True)
film=os.getenv("WIND_FILM")=="1"
offline=os.getenv("WIND_OFFLINE")=="1"

def visit(browser,url,area,mobile=False):
    hut=area=="hut"
    if hut:area="falls"
    scene=area=="falls"
    x=364 if hut else 1110 if scene else 605
    s=dict(version=5,area=area,x=x,quality="high" if scene else "low",together=True,
           story=["meet","summit"],wait=dict(area=area,x=x-45),
           thread={**THREAD,"day":6,"done":THREAD["done"][:18 if scene else 20],
                   "choices":{} if scene else {"lean":0},"sections":["W4-hut"] if scene and not hut else [],"dates":[]})
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       has_touch=mobile,is_mobile=mobile)
    if mobile:p.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard on touch route')})")
    if offline:use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    p.add_init_script("""if(!sessionStorage.seeded){
      sessionStorage.seeded="yes";localStorage.setItem('wind.seasons.dev.v2',%s);
    }"""%json.dumps(json.dumps(s)))
    ev=p.evaluate
    key=p.keyboard.press
    frames=0
    recording=False
    def step(n=1):
        nonlocal frames
        if recording:
            for _ in range(n):
                frame=ev("""()=>{
                  stepFrames(1);
                  const cv=document.createElement('canvas');
                  cv.width=480;cv.height=270;
                  const x=Math.round(((s.x+s.wait.x)/2-cam)*1.5);
                  cv.getContext('2d').drawImage(c,x-240,675,480,270,0,0,480,270);
                  return cv.toDataURL().split(',')[1];
                }""")
                (out/f"{frames:04}.png").write_bytes(base64.b64decode(frame))
                frames+=1
        else:ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && art.crew && art.poses",polling=50,timeout=90000)
        step(12)
        assert ev("s.area")==area
        if offline:assert ev("!navigator.onLine")
    def tap(selector):
        r=p.locator(selector).bounding_box()
        assert r,selector
        p.touchscreen.tap(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
    def go():
        if not mobile:key("e")
        else:tap("#beatConfirm" if ev("!!Director.active") else "#discovery")
        step()
    def shoot(label):
        p.screenshot(path=out/(label+".jpg"),quality=92)
    def check(side,low):
        h=ev("Company.grip(s,motion,sim)")
        assert h and h["reach"]==1 and h["side"]==side and h["lower"]==low,h
    p.goto(url,timeout=90000)
    boot()
    if hut:
        go()
        assert ev("Director.active?.item.id==='W4-hut'")
        p.wait_for_function('art.packing && art["view-shiyu"]',polling=50)
        step(9)
        shoot("tracks")
        go()
        for _ in range(5):key("ArrowRight")
        step(3)
        shoot("sweep")
        clear=ev("Director.active.cleared")
        key("ArrowLeft")
        step(3)
        assert ev("Director.active.cleared")==clear
        assert ev("document.getElementById('beatConfirm').disabled")
        key("Escape")
        step(4)
        assert ev("Seven.current(s).id==='W4-hut'")
        go()
        assert ev("Director.active.index===1")
        for _ in range(9):key("ArrowRight")
        step(4)
        go()
        assert ev("Seven.current(s).id==='W4' && s.thread.sections.includes('W4-hut')")
        print("PASS sweep, reverse, interrupt, resume")
        p.close()
        return
    if scene:
        assert ev("!s.holding && document.getElementById('takeHand').hidden")
        go()
        p.wait_for_function('art.dawn && art["view-shiyu"] && art.packing',polling=50)
        assert ev("Director.active.item.id==='W4'")
        if mobile:
            box=p.locator("#closeup").bounding_box()
            p.touchscreen.tap(box["x"]+box["width"]*.39,box["y"]+box["height"]*.45)
            step()
            assert ev("Director.active.slot===2")
            go()
            step(38)
            shoot("umbrella")
        else:
            p.mouse.move(550,233)
            p.mouse.down()
            p.mouse.move(758,241,steps=9)
            p.mouse.up()
            step()
            assert ev("Director.active.slot===0 && Director.active.sketch.length>4")
            key("Escape")
            step(4)
            assert ev("!Director.active && s.thread.choices.draw==null")
            go()
            p.mouse.move(721,275)
            p.mouse.down()
            for i in range(1,31):
                a=i*math.pi/15
                p.mouse.move(640+81*math.cos(a),275+67*math.sin(a))
            p.mouse.up()
            step()
            assert ev("Director.active.slot===1 && Director.active.sketch.length>12")
            go()
            step(15)
            shoot("drawing")
            step(22)
            shoot("rabbit")
            p.reload()
            boot()
            go()
            assert ev("Director.active.index===1 && Director.active.values.draw===1")
            p.wait_for_function('art.dawn && art["view-shiyu"] && art.packing',polling=50)
        go()
        step(15)
        assert ev("Director.active.beat.key==='lean'")
        if mobile:tap("#beats button:nth-child(2)")
        shoot("snow-touch" if mobile else "snow")
        go()
        step(5)
        go()
        step(12)
        go()
        step(22 if mobile else 28)
        start=ev("Director.active.holdStart")
        assert start is not None
        shoot("tuck" if mobile else "clasp")
        go()
        step(17)
        shoot("lean" if mobile else "smile")
        for _ in range(8):
            if ev("!!Director.active.beat.action"):break
            assert ev("Director.active.holdStart")==start
            go()
            step(4)
        assert ev("Director.active.beat.action==='一起走'")
        recording=film and not mobile
        go()
        step(24)
        assert ev("s.thread.done.at(-1)==='W4' && !Director.active")
        assert ev("s.thread.choices.lean")==int(mobile)
        if mobile:
            assert ev("!s.holding && document.getElementById('takeHand').hidden")
            p.reload()
            boot()
            assert ev("!s.holding && s.thread.choices.lean===1 && !Company.offer(s,motion)")
            print("PASS touch, point, shoulder, reload")
            p.close()
            return
    else:
        assert ev("!s.holding && Company.offer(s,motion)")
        if mobile:tap("#takeHand")
        else:key("h")
        step(16)
    check(1,0)
    if mobile:
        p.emulate_media(reduced_motion="reduce")
        tap("#takeHand")
        step(3)
        assert ev("!s.holding")
        tap("#takeHand")
        step(2)
        check(1,0)
    before=ev("[s.cards,s.thread.choices,s.thread.letter,s.thread.done]")
    if mobile:
        finger=p.context.new_cdp_session(p)
        finger.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[dict(x=634,y=215)]))
    else:p.keyboard.down("d")
    step(12)
    check(1,1)
    step(26)
    check(1,1)
    assert ev("motion.speed===170 && s.holding")
    shoot(area)
    if not scene:
        if mobile:finger.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
        else:p.keyboard.up("d")
        step(9)
        if mobile:tap("#takeHand")
        else:key("h")
        step(6)
        assert ev("!s.holding && !Company.grip(s,motion,sim)")
        print("PASS",area,"walk and release")
        p.close()
        return
    p.keyboard.up("d")
    step(15)
    check(1,1)
    p.keyboard.down("a")
    step(36)
    check(-1,1)
    step(20)
    p.keyboard.up("a")
    step(15)
    key("h")
    step(15)
    assert ev("!s.holding && !Company.grip(s,motion,sim)")
    key("h")
    step(20)
    check(-1,0)
    p.keyboard.down("a")
    step(19)
    p.keyboard.down("Shift")
    step(12)
    assert ev("motion.speed===330 && !s.holding")
    p.keyboard.up("a")
    p.keyboard.up("Shift")
    recording=False
    step(32)
    key("h")
    step(12)
    assert ev("s.holding")
    key("p")
    assert ev("photoMode && !s.holding && !Company.grip(s,motion,sim)")
    key("p")
    step(6)
    key("h")
    step(17)
    assert ev("s.holding")
    key("c")
    step(6)
    assert ev("!s.together && !s.holding")
    key("c")
    step(21)
    key("h")
    step(16)
    assert ev("s.holding")
    p.reload()
    boot()
    assert ev("!s.holding && Company.offer(s,motion)")
    # Reverse once more before the companion has completed his pivot.
    key("h")
    step(14)
    for direction,duration in [("d",7),("a",27),("d",9),("a",42)]:
        p.keyboard.down(direction)
        step(duration)
        p.keyboard.up(direction)
        assert ev("s.holding")
    check(-1,1)
    assert ev("motion.speed===170")
    assert before==ev("[s.cards,s.thread.choices,s.thread.letter,s.thread.done]")
    print("PASS redraw, cancel, checkpoint, grip, pivot, run, photo, wait and reload",frames)
    p.close()

with session() as (browser,url):
    visit(browser,url,"falls")
    visit(browser,url,"falls",True)
    visit(browser,url,"hut")
    for area in ["road","summer","autumn","winter"]:
        visit(browser,url,area,area=="summer")
