"""Four independent errands and the spring lamp. No edits to live game state."""
from pathlib import Path
import os
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv('WIND_TEST_OUT', 'test-output')) / 'lantern'
out.mkdir(exist_ok=True, parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1':
        use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem("wind.seasons.dev.v2"))
        localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
         """ + OPEN + """, area:'pavilion', x:1025, story:['meet','fourLights'], together:false
        }))""")
    p.goto(url,timeout=90000)
    key=p.keyboard.press

    def tick(n=1):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors

    def state():
        assert not errors,errors
        return p.evaluate("__windDebug()")

    def ready():
        p.wait_for_function("window.__windDebug?.().ready",polling=50)
        tick(3)

    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=91,animations="disabled")

    def move(x):
        direction=1 if x>state()["x"] else -1
        k="a" if direction<0 else "d"
        p.keyboard.down("Shift")
        p.keyboard.down(k)
        for _ in range(65):
            if direction*(x-state()["x"])<36: break
            tick(2)
        p.keyboard.up(k)
        p.keyboard.up("Shift")
        tick(9)
        assert abs(state()['x']-x)<44

    def arrive(area):
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=50)
        tick(19)
        assert state()["area"]==area and not state()['transition'],state()

    def direct(n,area):
        key("m")
        key(n)
        arrive(area)

    def gate(area):
        assert state()['near']=='to-'+area,state()
        key("e")
        arrive(area)

    def chat(id, first=False):
        assert p.locator('#chat').is_visible()
        p.wait_for_function("!!art.residents",polling=60)
        shot(id+"-street")
        if first:
            key("m")
            key("l")
            p.locator('#explore [data-spot="bamboo"]').dispatch_event("click")
            tick(2)
            assert p.evaluate("s.guideAction==='lamp'")
            key("q")
            tick(42)
            key("Escape")
            tick(14)
            assert id not in state()['story'] and p.evaluate("s.guide==='bamboo'")
        box=p.locator('#chat').bounding_box()
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        tick(42)
        assert state()['visit']['seq']==id,state()
        shot(id)
        key("f")
        tick(14)
        assert state()['story'].count(id)==1,state()
        if first: assert p.evaluate("!s.guide && !s.guideAction")
        print("PASS",id,flush=True)

    ready()
    assert "fourLights" not in state()["story"] and state()['near'] is None
    direct('4','winter')
    move(1740)
    chat('bamboo',True)
    key("c")
    direct('2','summer')
    move(405)
    chat("wick")
    chat("wick")
    move(130)
    gate("ferry")
    move(465)
    chat("ticketCut")
    direct('3','autumn')
    move(2030)
    gate('mill')
    move(1450)
    chat("tassel")
    key("j")
    assert "四季灯　4 / 4" in p.locator("#chapters").inner_text()
    key("Escape")
    direct('1','road')
    move(1090)
    gate('pavilion')
    move(1025)
    assert state()['near']=='fourLights'
    key('e')
    tick(45)
    key('e')
    tick(4)
    key('Escape')
    tick(14)
    assert "fourLights" not in state()["story"]
    key("e")
    tick(44)
    for _ in range(3):
        key("e")
        tick(5)
    shot("hang")
    key("e")
    tick(19)
    assert state()["story"].count("fourLights")==1
    p.reload(timeout=90000)
    ready()
    assert state()["story"].count("fourLights")==1 and state()["area"]=="pavilion"
    key("p")
    shot("return")
    key("Escape")
    move(720)
    assert state()["near"]=="bell"
    assert not errors
    print("PASS out of order, repeat, cancel, touch and keyboard, lamp persists, bell accessible")
    p.close()
