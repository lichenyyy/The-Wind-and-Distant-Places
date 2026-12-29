"""Real visits, photo mode and two view sizes on a completed walking save."""
import os
from pathlib import Path
from browser import session, use_local_files
from roaming import OPEN
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"gazes"
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":
        use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
        localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1540,together:true,story:['meet'],
        found:['ferry','shoal','autumn','peak']
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50,timeout=90000)
    key=p.keyboard.press
    def tick(n):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors
    def shot(name):
        p.screenshot(path=out/(name+'.jpg'),quality=91)
    tick(3)
    for i,area in enumerate(['ferry','shoal','autumn','peak']):
        if i:
            key('m')
            key('b')
            p.locator('#stopList [data-area='+area+']').dispatch_event('click')
            p.wait_for_function("transition?.loaded",polling=50)
            tick(24)
        assert p.evaluate('s.area')==area
        if i==2:
            key('Escape')
            p.locator('#quality').select_option('high',force=True)
            key('Escape')
            p.set_viewport_size({"width":1920,"height":1080})
        key('e')
        tick(32)
        if p.evaluate("!!visit.verse"):key("e")
        key("v")
        p.wait_for_function("!!panorama?.companion",polling=50)
        for _ in range(3):key("d")
        tick(20)
        assert p.evaluate("panorama.angle>.95 && panorama.lookTime>.75")
        key("p")
        tick(3)
        assert p.evaluate("photoMode && !!panorama.companion")
        shot(area)
        key("Escape")
        key("Escape")
        key("Escape")
        tick(21)
        assert p.evaluate("!visit && !panorama && s.together")
        print("PASS view",area,p.evaluate("c.height"))
    p.close()
