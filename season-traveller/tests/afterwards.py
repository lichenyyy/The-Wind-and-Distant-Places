"""Check a completed seven.py route with real input. Replays never restore the companion."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"seven"
initial=json.loads((out/"final0.json").read_text())
assert initial['thread']['firstStep'] and 'F5' in initial['thread']['done']
with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720})
    if os.getenv("WIND_OFFLINE")=='1':use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/13"))
    p.add_init_script("""if(!sessionStorage.tested){
      localStorage.setItem('wind.seasons.dev.v2',%s);
      sessionStorage.tested='yes';
    }"""%json.dumps(json.dumps(initial)))
    p.goto(url)
    ev=p.evaluate
    press=p.keyboard.press
    def step(n):
        ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def ready():
        p.wait_for_function('window.__windDebug?.().ready',polling=50,timeout=90000)
        step(5)
    def intact():
        assert ev("Tale.solo(s.thread) && !Tale.canJoin(s) && !s.together && !Director.active")
        assert ev("s.thread") == before
        assert ev("s.thread.letter.photo") == initial['thread']['letter']['photo']
        if ev("s.area")==initial["area"]:assert ev("s.x")==initial["x"]
    def nearby(spot):
        press('j')
        ev("""id=>{
            const select=document.getElementById('guideChoice');
            select.value=id;
            select.onchange();
        }""",spot)
        p.locator('#guideStart').dispatch_event('click')
        assert ev("s.guide")==spot
        for _ in range(25):
            if ev("nearby()?.id===s.guide && s.area===Guide.resolve(s.guide,s).area"):break
            press("g")
            for _ in range(100):
                step(12)
                if ev('!transition && !following'):break
                if ev('!!transition'):p.wait_for_timeout(35)
        assert ev("nearby()?.id")==spot, ev("[s.area,s.x,s.guide]")
        press("e")
        step(3)
    ready()
    before=ev("s.thread")
    assert before['letter']['status']=='carried' and len(before['pages'])==4
    for chapter in ["A3","A4-bag","A4","A5","R4","W1","W2","W4-hut","W4","R7","F3","F4"]:
        press("j")
        assert ev("document.querySelector('#mainGoal').hidden")
        assert ev("!document.getElementById('chapters').textContent.includes('回去看看')")
        name=ev("id=>Seven.stories.get(id).name",chapter)
        p.get_by_role("button",name=name,exact=True,include_hidden=True).last.dispatch_event("click")
        step(4)
        assert ev("Director.active.read && !Director.active.locked && Director.active.item.id")==chapter
        for _ in range(99):
            if ev("!Director.active"):break
            if ev("Director.active.beat.target!=null"):
                p.locator("#beats button").nth(2).dispatch_event("click")
            if ev("Director.active.beat.options") is not None:press("ArrowRight")
            step(2)
            if ev("document.querySelector('#beatConfirm').disabled"):step(50)
            if ev("!document.querySelector('#beatSkip').hidden"):press("f")
            else:press("e")
        intact()
        print("PASS unchanged after replay",chapter)
    p.reload()
    ready()
    intact()
    for spot in ("pattern","wheel","stars","roseWindow"):
        nearby(spot)
        assert ev("Director.active?.item?.solo && Director.active.read"),spot
        if spot=="pattern":
            press("ArrowRight")
            press("e")
        if spot=="wheel":
            assert ev("Director.active.beat.art==='unfoldBag' && document.querySelector('#beatConfirm').disabled")
            p.locator("#beats button").nth(2).dispatch_event("click")
            step(5)
            press("e")
            assert ev("Director.active.beat.art==='price'")
        step(15)
        p.screenshot(path=out/("spoilerSolo-"+spot+".jpg"),quality=88)
        press("e")
        step(3)
        press("c")
        intact()
        print("PASS revisit",spot,ev("s.area"))
    # Old completed saves with R3 already have the bill. These encounters
    # work without a travelling partner and must leave the letter untouched.
    for origin,prop in [("sundial","sunLadder"),("blue","playbill")]:
        nearby(origin)
        assert ev("visit?.spot.id")==origin
        step(32)
        press("Escape")
        step(25)
        assert ev("!visit")
        p.keyboard.down("d")
        for _ in range(36):
            step(2)
            if ev("nearby()?.id")==prop:break
        p.keyboard.up("d")
        step(12)
        assert ev("nearby()?.id")==prop,ev("[s.area,s.x,nearby()?.id]")
        press("e")
        step(3)
        assert ev("Director.active?.read && Director.active.item.id")==prop
        for _ in range(5):
            if ev("!Director.active"):break
            if ev("Director.active.beat.target!=null"):
                p.locator("#beats button").nth(2).dispatch_event("click")
            step(18)
            press("e")
        step(4)
        intact()
        print("PASS resident",prop,"after credits")
    nearby("station")
    step(31)
    assert ev("!s.together && !Tale.canJoin(s) && visit?.seq!=='meet'")
    print("PASS ordinary station after credits")
