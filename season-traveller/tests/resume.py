"""Cold start on a remote shore and cross to the spring road on demand."""
import os
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

with session() as (browser,url):
    page=browser.new_page(viewport={"width":1280,"height":720})
    offline=os.getenv("WIND_OFFLINE")=="1"
    if offline:use_local_files(page.context,url)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    page.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))localStorage.setItem('wind.seasons.dev.v2',
       JSON.stringify({""" + OPEN + """,area:'falls',x:1110,story:['meet'],together:true,cards:['冻住的瀑布']}))""")
    page.goto(url,timeout=120000)
    run=page.evaluate
    key=page.keyboard.press
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        page.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
        tick(4)
    boot()
    assert run("s.area==='falls' && s.together")
    print("Cold start",run("Object.keys(art)"))
    if not offline:
        print("Requested art and voice",run("""performance.getEntriesByType('resource').filter(
          r=>r.name.includes('.webp')||r.name.includes('xunzhi.mp3')).map(r=>r.name.split('/').at(-1))"""))
    assert run("Object.keys(art).sort().join(',')==='atlas,crew,edges,falls,poses'")
    assert run("!performance.getEntriesByType('resource').some(r=>r.name.includes('xunzhi.mp3'))")
    if not offline:
        page.route("**/spring/shops.webp*",lambda route:route.abort())
    key("m")
    key("1")
    assert transfers(page,tick)==[2,1]
    if not offline:
        page.wait_for_function("transition?.loaded",polling=50)
        tick(20)
        assert run("s.area==='summer' && !transition")
        page.unroute("**/spring/shops.webp*")
        print('PASS spring travel retry from adjacent shore')
        key('m')
        key('1')
    page.wait_for_function("transition?.loaded",polling=50)
    tick(20)
    assert run("s.area==='road' && Spring.layers.every(n=>!!art[n]) && !art.dawn")
    if not offline:
        # A held replay request must not take over when the journal was closed.
        held=[]
        page.route("**/spring/dawn.webp*",lambda route:held.append(route))
        key('j')
        page.locator('#replayOpening').dispatch_event('click')
        for _ in range(100):
            if held:break
            page.wait_for_timeout(25)
        assert held and run("replayOpening.disabled")
        key('Escape')
        held.pop().continue_()
        page.wait_for_function("!replayOpening.disabled",polling=50)
        tick(2)
        assert run("!reading && !opening && s.area==='road'")
        print("PASS closed journal ignores late replay")
    key('j')
    page.locator('#replayOpening').dispatch_event('click')
    page.wait_for_function("!!opening",polling=50)
    tick(4)
    assert run("art.packing && art.dawn && opening.state().replay")
    key("Escape")
    tick(2)
    assert run("!reading && !opening && s.area==='road' && s.together && s.cards.includes('冻住的瀑布')")
    print('PASS on demand road, replay, return, preserved cards and companion')
    page.close()
