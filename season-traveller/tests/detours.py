"""Walk both sets of four side paths. Only the initial save and clock are injected."""
import sys
from pathlib import Path
import os
import struct
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

hidden='--hidden' in sys.argv
out=Path(os.getenv('WIND_TEST_OUT','test-output'))/('hidden' if hidden else 'detours')
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'road',x:400,story:['meet'],together:true,cards:['樱花渡']
      }))""")
    key=p.keyboard.press
    def state():
        assert not errors,errors
        return p.evaluate('__windDebug()')
    def tick(n):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function('window.__windDebug?.().ready',polling=50,timeout=90000)
        tick(3)
    def shot(tag):
        p.screenshot(path=out/(tag+'.jpg'),quality=93)
    def walk(x):
        k='d' if state()['x']<x else 'a'
        p.keyboard.down('Shift')
        p.keyboard.down(k)
        for _ in range(70):
            if abs(x-state()['x'])<32:break
            tick(2)
        p.keyboard.up(k)
        p.keyboard.up("Shift")
        tick(8)
        assert abs(state()['x']-x)<50,state()
    def enter(area,button='e'):
        if button=='e':assert state()['near']=='to-'+area,state()
        key(button)
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=50)
        tick(18)
        assert state()['area']==area and not state()['transition']
        assert p.evaluate("""() => {
            const scenes=Object.keys(art).filter(Shores.wide);
            return scenes.length<=3 && (!Shores.wide(s.area) || scenes.includes(s.area)) &&
                scenes.every(id=>loaded.has(id) && art[id].naturalWidth>0);
        }""")
    p.goto(url,timeout=90000)
    boot()
    routes=[
      ("road",600,"creek","ferry"),
      ("summer",780,"grotto","shoal"),
      ("autumn",1400,"terrace","mill"),
      ("winter",785,"onsen","peak")]
    for i,(origin,start,area,end) in enumerate(routes):
        if i:
            key('m')
            enter(origin,str(i+1))
        walk(start)
        if hidden:
            enter(area)
            west,new_area,east=[
              (760,'glasshouse',1450),(750,'reef',1400),
              (795,'fair',1460),(750,'falls',1410)][i]
            origin,area,end=area,new_area,area
            key('m')
            tick(3)
            shot(origin+'-map')
            key('Escape')
            walk(west)
        shot(area+'-gate')
        enter(area)
        assert state()['x']==130
        enter(origin)
        if hidden:assert state()['x']==west
        enter(area)
        for j,(_,id,x,*_) in enumerate(p.evaluate("a=>Shores.stops.filter(([area])=>area===a)",area)):
            walk(x)
            assert state()['near']==id,state()
            if hidden:shot(area+'-spot'+str(j))
            if j==1:
                shot(area)
                if hidden:
                    key('t')
                    tick(24)
                    assert p.evaluate("skyAmount===1")
                    shot(area+'-sky')
                key('m')
                tick(2)
                shot(area+'-map')
                key('Escape')
            key('e')
            if id=="ladder":
                assert p.evaluate("!!Director.active?.menu")
                p.get_by_role("button",name="寻找梯边的刻痕",exact=True).dispatch_event("click")
            tick(34)
            visit=state()['visit']
            assert visit['stage']=='stay'
            if j==1:
                assert len(state()['cards'])==i+2
                assert p.evaluate("Passport.count(s)")==1
                key('v')
                p.wait_for_function("!!__windDebug().panorama",polling=50)
                key('d')
                tick(8)
                assert not p.evaluate('!!panorama.birds')
                shot(area+'-view')
                key('Escape')
            key('f')
            tick(14)
            assert visit['seq'] in state()['story']
            if hidden and j==1:
                key('t')
                tick(24)
                assert p.evaluate("!skyAmount")
        walk(2030)
        enter(end)
        if hidden:assert state()['x']==east
        enter(area)
        assert state()['x']==2030
        assert state()['together'] and state()['wait']['area']==area
        print("PASS",area,"gate pair, three stops, panorama, optional postcard")
    peak=p.evaluate("""() => Object.keys(art).filter(Shores.wide)
        .reduce((bytes,k)=>bytes+4*art[k].naturalWidth*art[k].naturalHeight,0)""")
    assert 0<peak<=3*2172*724*4
    print('PASS final cached RGBA bytes',peak)
    p.reload(timeout=90000)
    boot()
    assert state()["area"]==area and len(state()['cards'])==5
    key('j')
    assert p.locator('#saveSouvenir').is_hidden()
    p.locator('#chapters summary').filter(has_text='四季秘境' if hidden else '小路拾遗').dispatch_event("click")
    tick(3)
    save='#saveHidden' if hidden else '#saveDetours'
    p.wait_for_function("id=>document.querySelector(id)?.offsetWidth>0",arg=save,polling=50)
    shot('album')
    with p.expect_download() as dl:
        p.locator(save).dispatch_event("click")
    dest=out/'side.png'
    dl.value.save_as(dest)
    assert struct.unpack(">II",dest.read_bytes()[16:24])==(1920,1280)
    assert p.evaluate("Object.keys(art).filter(Shores.wide).length<=3 && !!art[s.area]")
    p.locator("details[open] .sideCard").first.dispatch_event("click")
    tick(3)
    assert p.evaluate("!reading && s.guide")==('roseWindow' if hidden else 'bridge')
    print("PASS independent 1920 x 1280 print and walking route")
    p.close()
