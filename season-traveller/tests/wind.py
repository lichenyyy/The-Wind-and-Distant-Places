"""Follow four toys between real stops, reload in flight, then collect and replay."""
import os
import struct
from pathlib import Path
from roaming import OPEN, transfers
from browser import session,use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"wind"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem("wind.seasons.dev.v2"))
      localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        """ + OPEN + """,area:"glasshouse",x:336,story:["meet"],together:true,skies:true,
        toys:["__proto__"],flying:["bad",null],found:["glasshouse","reef","fair","falls"]
      }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    key=p.keyboard.press
    run=p.evaluate
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
        tick(5)
    def tap(selector):
        b=p.locator(selector).bounding_box()
        assert b,selector
        p.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
        tick()
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=94)
    def point(area):
        key("j")
        assert p.locator("#saveToys").count()==int(run("s.toys.length===4"))
        p.locator('[data-wind='+area+']').dispatch_event("click")
        tick()
        assert run("!reading && s.guideAction==='wind'")
    def arrive(area):
        key("m")
        key("b")
        tap('#stopList [data-area='+area+']')
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=50)
        tick(23)
        assert run("s.area") == area
    def chase(area):
        key("g")
        p.keyboard.down("Shift")
        tick(28)
        shot(area+"-moving")
        for _ in range(16):
            if not run("following"):break
            tick(6)
        p.keyboard.up("Shift")
        tick(8)
        assert run("!following && s.guide===nearby().id && !windToy.hidden")
        shot(area+"-landing")
    p.goto(url)
    boot()
    assert run("!s.toys.length && !s.flying.length")
    for i,area in enumerate(["glasshouse","reef","fair","falls"]):
        if i==3:p.emulate_media(reduced_motion="reduce")
        if i==0:
            key("m")
            key("l")
            p.locator('.checklist [data-spot="wateringCan"][aria-label*="纸偶"]').dispatch_event('click')
            tick()
            key("e")
            tick(31)
            key("x")
            assert run("!!visit && !s.flying.length && s.guideAction==='wind'")
            key("Escape")
            tick(20)
        else:
            point(area)
            arrive(area)
        assert "唤风" in p.locator("#windToy").inner_text()
        shot(area+"-start")
        if i%2:key("x")
        else:tap("#windToy")
        tick(5)
        key("x")
        assert run("s.flying.length===1 && windToy.hidden && s.guideAction==='wind'")
        assert run("Luggage.parse(Luggage.serialize(s),restoreJourney).flying.length===1")
        if i==1:
            key("p")
            t=run("sim")
            tick(5)
            assert run("sim")==t
            key("Escape")
        if i==2:
            p.reload()
            boot()
            assert run("s.guideAction==='wind' && s.flying.length===1 && !flight")
        if i==3:assert run("reducedMotion.matches")
        if i==1:
            tap("#guide")
            assert run("!s.guide && s.flying.length===1")
            point(area)
            assert run("s.guide==='outrigger' && s.guideAction==='wind'")
        chase(area)
        assert "收好" in p.locator("#windToy").inner_text()
        assert run("""()=>{
          const a=windToy.getBoundingClientRect();
          return document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)===windToy;
        }""")
        tap("#windToy")
        key("x")
        assert run("!s.flying.length && !s.guide && !s.guideAction")
        assert run("s.toys.length")==i+1
        print("PASS",area,"flight, walking, pickup",i+1)
    point("glasshouse")
    arrive("glasshouse")
    key("x")
    chase("again")
    key("x")
    assert run("s.toys.length===4 && !s.flying.length")
    assert run("Luggage.parse(Luggage.serialize(s),restoreJourney).toys.length===4")
    key("j")
    page=p.locator('#chapters details').filter(has_text="唤风纸偶").first
    assert "4 / 4" in page.locator("summary").inner_text()
    assert page.locator('canvas').count()==4
    page.locator("summary").dispatch_event("click")
    tick(5)
    shot("journal")
    if os.getenv("WIND_OFFLINE")!="1":
        # Reopening the book should not allow a late download from the old page.
        held=[]
        missing=run("Wind.toys.find(toy=>!art[toy.area]).area")
        pattern="**/"+missing+".webp*"
        seen=[]
        p.on('download',lambda download:seen.append(download.suggested_filename))
        p.route(pattern,lambda route:held.append(route))
        p.locator("#saveToys").dispatch_event("click")
        for _ in range(40):
            if held:break
            p.wait_for_timeout(25)
        assert held and run("saveToys.disabled")
        key("Escape")
        held.pop().continue_()
        p.unroute(pattern)
        p.wait_for_function("name=>!!art[name]",arg=missing,polling=50)
        assert not seen,seen
        key("j")
        page.locator("summary").dispatch_event("click")
        tick(2)
    with p.expect_download() as download:
        p.locator("#saveToys").dispatch_event("click")
    if os.getenv("WIND_OFFLINE")!="1":assert len(seen)==1,seen
    target=out/"bookmarks.png"
    download.value.save_as(target)
    assert struct.unpack(">II",target.read_bytes()[16:24])==(2100,2970)
    assert run("!!art.glasshouse && shoreScenes.size<=3 && !saveToys.disabled")
    assert not errors,errors
    print("PASS printable bookmarks and bounded scenery cache")
    print("PASS replay, mobile, keyboard, reload, four journal icons and portable save")
