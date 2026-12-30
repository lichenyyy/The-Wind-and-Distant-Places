"""Station prerequisites, first recognition and replay while the train pulls in."""
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"departure"
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    page=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(page.context,url)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    page.goto(url)
    page.wait_for_function("window.__windDebug?.().ready",polling=40)
    def step(n=1):
        page.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors
        return page.evaluate("__windDebug()")
    def shot(name):
        page.screenshot(path=str(out/(name+".jpg")), quality=91)
    key=page.keyboard.press
    step()
    key('Enter')
    # Stop on the last subtitle before the horn rather than jumping past it.
    for _ in range(30):
        if page.evaluate('__windDebug().opening.line')==20:break
        key('e')
    assert page.evaluate('__windDebug().opening.line')==20
    assert page.evaluate('__windDebug().effects.horn')==0
    step(round(68*page.evaluate("Prologue.secondsPerSceneSecond")))
    assert page.evaluate('__windDebug().effects.horn') == 1
    key('f')
    assert step(24)['train']=='away'
    key('j')
    assert "花店" in page.locator("#goal").text_content()
    shot('goal')
    key('Escape')
    page.keyboard.down('Shift')
    page.keyboard.down('d')
    step(184)
    page.keyboard.up('d')
    page.keyboard.up('Shift')
    s=step(27)
    assert s['near']=='station' and not s['story'] and not s['poems']
    assert s['train']=='away' and s['partner']=='unmet'
    key('e')
    assert not step(8)['visit'] and "花店" in page.locator("#toast").text_content()
    def follow(spot):
        key("j")
        page.locator("#mainGoal").dispatch_event("click")
        key("g")
        for _ in range(30):
            if not page.evaluate("following"):break
            step(10)
        assert step(3)["near"]==spot, page.evaluate("[s.guide,s.x,nearby()?.id,visit?.stage,reading,mapping,following]")
    follow("shop")
    key("e")
    step(47)
    key("e")
    assert "flower" in step(65)["story"]
    key("Escape")
    step(36)
    follow("xu")
    key("e")
    step(46)
    key("f")
    assert "xu" in step(34)["story"]
    if page.evaluate("!!visit || mapping"):
        key("Escape")
        step(28)
    follow("station")
    shot('station')
    key('e')
    s=step(54)
    assert s['train']=='arriving'
    key('j')
    page.locator("#replayOpening").dispatch_event("click")
    assert step(20)['opening']['replay']
    key('Escape')
    restored=page.evaluate("__windDebug()")
    for field in ('visit','train','story','cam','sim','x','area','partner'):
        assert s[field]==restored[field],field
    s=step(62)
    assert s['train']=='stopped'
    key('e')
    step()
    assert page.locator("#line").text_content()=="……时屿？时屿！"
    shot('recognition')
    key('e')
    step()
    assert page.locator("#line").text_content()=="我叫时屿。我们以前见过吗？"
    shot('reply')
    key('e')
    step()
    assert page.locator("#line").text_content().startswith("我是寻枝呀")
    key('f')
    assert step(20)['story']==['flower','xu','meet']
    print("PASS horn, early station refusal, flower and directions, replay during arrival, first recognition and introductions")
