"""Bookmark in the journal, walk two gates, reload and touch a map pin."""
from pathlib import Path
import os
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"guide"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1': use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))localStorage.setItem('wind.seasons.dev.v2',
      JSON.stringify({""" + OPEN + """,area:'road',x:1960,story:['meet'],together:false,wait:{area:'winter',x:580}}))""")
    p.goto(url,timeout=90000)
    def tick(n=1):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready",polling=40,timeout=90000)
        tick(3)
    def tap(name):
        b=p.locator('#'+name).bounding_box()
        p.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
        tick(2)
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=93)
    key=p.keyboard.press
    hint=lambda:p.locator("#guideStep").inner_text()
    def move_to(name):
        assert "向右" in hint() or "到了" in hint(),hint()
        p.keyboard.down("d")
        for _ in range(45):
            tick(2)
            if p.evaluate("__windDebug().near")==name: break
        p.keyboard.up("d")
        tick(3)
        assert p.evaluate("__windDebug().near")==name,hint()
    def cross(area):
        assert "按 E" in hint(),hint()
        key("e")
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=40)
        tick(18)
        assert p.evaluate("s.area")==area
    boot()
    key("m")
    p.wait_for_function("!!art.local",polling=40)
    tick(2)
    box=p.locator("#mapPage").bounding_box()
    p.touchscreen.tap(box["x"]+768/1536*box["width"],box["y"]+275/1024*box["height"])
    tick(2)
    assert p.evaluate("s.guide==='summit' && !mapping")
    key("m")
    tick(2)
    shot("spring")
    key("Escape")
    tap('book')
    p.locator('#guideChoice').evaluate("el=>{el.value='ticketCut'; el.dispatchEvent(new Event('change'))}")
    shot("book")
    tap('guideStart')
    assert "旧码头" in hint(),hint()
    move_to("to-quay")
    cross("quay")
    assert "风邮渡口" in hint()
    shot('quay')
    p.reload(timeout=90000)
    boot()
    assert "风邮渡口" in hint()
    move_to("to-ferry")
    cross("ferry")
    move_to("stub")
    assert "Q" in hint(),hint()
    shot("arrive")
    tap('chat')
    tick(44)
    key('f')
    tick(15)
    assert p.evaluate("!s.guide && s.story.includes('ticketCut')")
    assert p.locator('#guide').is_hidden()
    key("m")
    tick(2)
    box=p.locator("#mapPage").bounding_box()
    p.touchscreen.tap(box["x"]+1054/1536*box["width"],box["y"]+876/1024*box["height"])
    tick(3)
    assert p.evaluate("s.guide==='wake' && !mapping")
    key('m')
    tick(2)
    shot("pin")
    key('4')
    transfers(p,tick)
    p.wait_for_function("transition?.loaded",polling=40)
    tick(19)
    assert p.evaluate("s.area==='winter' && s.guide==='wake' && s.wait.x===580")
    shot("reroute")
    tap('guide')
    assert p.evaluate("!s.guide") and not errors,errors
    print('PASS bookmark, two on-foot transfers, restore, Q, map touch, reroute, cancel')
    p.close()
