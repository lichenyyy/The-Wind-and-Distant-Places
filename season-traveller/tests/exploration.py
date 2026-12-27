"""Season tabs, v4 progress, real route selection and collection under touch."""
from pathlib import Path
import os
from browser import session,use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"explore"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        version:4,area:"creek",x:1130,story:["meet","stubPair","ticketCut"],together:true,
        cards:["樱花渡"],rubbings:["dipper"],finds:["bambooSpout","stoneLamp","can","lavender","roses"]
    }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    key=p.keyboard.press
    run=p.evaluate
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def tap(selector):
        b=p.locator(selector).bounding_box()
        assert b,selector
        p.touchscreen.tap(b["x"]+b["width"]/2,b["y"]+b["height"]/2)
        tick()
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=96)
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50)
    tick(4)
    key("m")
    tap("#explorePage")
    assert run("!explore.hidden && mapPage instanceof Function && stopList.hidden")
    spring=p.locator('#explore [data-port="road"]')
    print("Spring",spring.inner_text())
    assert '5 / 17' in spring.inner_text()
    assert '2/3' in p.locator("#explore").inner_text()
    shot("spring")
    for i,area in enumerate(["road","summer","autumn","winter"]):
        if i:key("ArrowRight")
        tick(2)
        assert run("checklist.area")==area
        assert p.locator("#explore [data-spot]").count()==(17 if not i else 21)
        assert run("""[...explore.querySelectorAll('[data-spot]')].every(b=>
            Guide.resolve(b.dataset.spot,s) && b.scrollWidth<=b.clientWidth+1)""")
        shot(area)
    tap('[data-port="summer"]')
    tap('.checklist:last-child [data-spot="firefly"][aria-label*="观鸟"]')
    assert run("!mapping && !following && s.guide==='firefly' && s.guideAction==='bird'")
    key("m")
    key("l")
    key("b")
    assert run("!stopList.hidden && explore.hidden")
    key("l")
    key("q")
    assert run("worldMap && explore.hidden && !circuitMap")
    key("l")
    tap('.checklist:first-child [data-spot="bridge"]')
    assert run("!mapping && s.guide==='bridge'")
    assert run("s.guideAction==='note'")
    key("e")
    tick(38)
    assert run("s.guideAction==='note' && !!visit")
    key("Escape")
    tick(20)
    assert run("s.guideAction==='note' && !Shores.done(s,'bridge')")
    key("e")
    tick(38)
    key("f")
    tick(20)
    assert run("!visit && !s.guide && Shores.done(s,'bridge')")
    key("m")
    key("l")
    assert "7 / 17" in spring.inner_text()
    p.locator('#explore .checklist:first-child button').last.focus()
    assert run("""()=>{
      const b=document.activeElement.getBoundingClientRect();
      return document.activeElement.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    }""")
    key("ArrowLeft")
    key("ArrowRight")
    p.set_viewport_size({"width":1440,"height":810})
    tick(3)
    shot("earned")
    key("ArrowLeft")
    shot("winter-large")
    assert run("checklist.area==='winter'")
    key("Escape")
    assert run("!mapping && s.area==='creek'")
    print("PASS four shores, 80 goals, touch, keyboard, saved progress, two rewards")
