"""Touch-sized layout, seasonal mail, stamp sheet and an actual PNG download."""
import os
import struct
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "passport"
out.mkdir(exist_ok=True, parents=True)
with session() as (browser, url):
    p = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True,
                         is_mobile=True, reduced_motion="reduce")
    offline = os.getenv("WIND_OFFLINE") == "1"
    if offline:
        use_local_files(p.context, url)
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60", "frame*1000/20"))
    p.add_init_script("""if (!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        version:4, area:'mill', x:1758, story:['meet'], together:true,
        cards:['樱花渡','流萤入夜','麦浪寄语','雪岭初明']
      }))""")
    def tick(n):
        p.evaluate('n=>stepFrames(n)', n)
        assert not errors, errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
        tick(3)
    def state():
        return p.evaluate('__windDebug()')
    def tap(selector):
        # The manual RAF clock does not advance during Playwright's stability wait.
        box = p.locator(selector).bounding_box()
        assert box,selector
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    def shot(name):
        p.screenshot(path=out/(name+'.png'), animations="disabled")
    p.goto(url, timeout=90000)
    boot()
    assert state()['near']=='millBox'
    if not offline:
        p.route("**/shores/ferry.webp*",lambda route: route.abort())
    tap("#discovery")
    tick(38)
    if not offline:
        p.wait_for_function("visit?.preview==='failed'",polling=50)
        tick(2)
        assert not state()["posted"] and p.locator("#postAction").inner_text() == "重试"
        p.unroute("**/shores/ferry.webp*")
        tap("#send")
    p.wait_for_function("visit?.preview==='ready'",polling=50)
    tick(2)
    tap("#switchCard")
    p.wait_for_function("visit?.preview==='ready'",polling=50)
    tick(2)
    shot("post")
    tap("#send")
    tick(12)
    shot("post-flight")
    tick(22)
    assert state()["posted"]==["流萤入夜"],state()
    tap("#leave")
    tick(18)
    p.reload(timeout=90000)
    boot()
    assert state()['posted']==['流萤入夜']
    tap("#book")
    tick(2)
    p.wait_for_function("!!art.peak",polling=50)
    shot("journal")
    assert p.locator("#seals button").count() == 4
    p.locator("#seals button").first.dispatch_event("click")
    assert "风邮渡口" in p.locator("#stampHint").inner_text()
    with p.expect_download() as dl:
        p.locator("#saveSouvenir").dispatch_event("click")
    dl.value.save_as(out / "souvenir.png")
    assert struct.unpack(">II", (out/"souvenir.png").read_bytes()[16:24]) == (1920,1280)
    assert state()["pictures"] == 0
    tap("#closeBook")
    tap("#mapButton")
    tick(1)
    shot("map")
    assert p.evaluate("document.querySelector('#destinations').scrollWidth<=document.querySelector('#destinations').clientWidth")
    tap("#worldMap")
    tick(1)
    shot("world")
    box=p.locator("#mapPage").bounding_box()
    p.touchscreen.tap(box["x"]+1334*box["width"]/1536,box["y"]+375*box["height"]/1024)
    p.wait_for_function("transition?.loaded",polling=50, timeout=5000)
    tick(20)
    assert state()["area"]=="summer" and state()['together']
    tap("#mapButton")
    tap("#destinations button:nth-child(4)")
    p.wait_for_function("transition?.loaded",polling=50)
    tick(20)
    assert state()["area"]=="winter" and not errors
    shot("winter")
    print("PASS touch map and travel, postcard preview and delivery, reload, seal route, 1920 x 1280 souvenir")
    p.close()
