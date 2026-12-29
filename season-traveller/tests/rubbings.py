"""Trace, cancel and keep the four rubbings. Only the initial save and clock are injected."""
from pathlib import Path
import os
import struct
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'rubbings'
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(has_touch=True,viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'creek',x:442,rubbings:['junk'],story:['meet'],together:true,cards:['樱花渡']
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
    p.goto(url,timeout=90000)
    boot()
    def open_plate():
        assert p.locator('#rub').is_visible()
        key('r')
        p.wait_for_function("rubRow.disabled===false",polling=50)
    def progress():
        return p.locator('#rubProgress').evaluate('e=>e.value')
    def collection():
        return p.evaluate("JSON.parse(localStorage.getItem(K)).rubbings")
    def finish():
        for _ in range(6):
            if progress()==100:break
            key('Space')
        assert progress()==100
    def tap(selector):
        box=p.locator(selector).bounding_box()
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    def journal():
        key('j')
        p.locator('#chapters summary').filter(has_text='四季拓印').dispatch_event("click")
        tick(3)
    assert p.evaluate("s.rubbings.length===0 && !art.plates")
    if not os.getenv('WIND_OFFLINE'):
        p.route('**/plates.webp*',lambda r:r.abort())
        key('r')
        p.wait_for_function("rubStatus.textContent.includes('重试')",polling=50)
        key('Escape')
        p.unroute('**/plates.webp*')
    journal()
    assert p.locator('#rubSave').count()==0
    p.locator('.sideCard').filter(has_text="紫藤过桥").dispatch_event("click")
    tick(3)
    assert p.evaluate("s.guide==='dipper' && guideTo instanceof Function && !reading")
    assert p.evaluate("s.guideAction==='rub'")
    key("e")
    tick(40)
    key("f")
    tick(20)
    assert p.evaluate("s.guideAction==='rub' && !visit")
    shot('site')
    open_plate()
    initial=state()['x']
    p.keyboard.down('d')
    for k in ['m','j','e','p','q']:key(k)
    tick(16)
    p.keyboard.up('d')
    assert state()['x']==initial and p.evaluate('rubbing.paused() && !mapping && !reading && !visit && !photoMode')
    b=p.locator('#rubPaper').bounding_box()
    def drag():
        y=b['y']+b['height']*.5
        p.mouse.move(b['x']+10,y)
        p.mouse.down()
        p.mouse.move(b['x']+b['width']-10,y,steps=5)
        p.mouse.up()
    drag()
    value=progress()
    assert 0<value<86,value
    drag()
    assert progress()==value
    shot('half')
    key('Escape')
    assert collection()==[]
    p.set_viewport_size({"width":812,"height":375})
    tap('#rub')
    p.wait_for_function("!rubRow.disabled",polling=50)
    assert progress()==0
    tap('#rubPaper')
    key('ArrowRight')
    tap('#rubRow')
    assert progress()>0
    shot("phone")
    finish()
    assert collection()==['dipper'] and not p.evaluate("!!s.guide")
    tap('#rubExit')
    tick(3)
    open_plate()
    finish()
    key('Escape')
    assert collection()==['dipper']
    print('PASS discard, touch, arrows, duplicate coverage, modal, replay')
    p.set_viewport_size({"width":1280,"height":720})
    for i,(origin,gate,area,x,plate) in enumerate([
        ('summer',780,'grotto',1650,'drops'),
        ('autumn',1400,'terrace',350,'drying'),
        ('winter',785,'onsen',1670,'spout')
    ],2):
        key('m')
        enter(origin,str(i))
        walk(gate)
        enter(area)
        walk(x)
        assert state()['near']==plate
        open_plate()
        finish()
        shot(area)
        key('Escape')
        assert len(collection())==i and collection()[-1]==plate
    p.reload()
    boot()
    journal()
    p.wait_for_function('document.querySelectorAll(".rubPreview[data-drawn]").length===4',polling=50)
    with p.expect_download() as dl:
        p.locator('#rubSave').dispatch_event("click")
    dest=out/'rubbings.png'
    dl.value.save_as(dest)
    assert struct.unpack(">II",dest.read_bytes()[16:24])==(1600,1940)
    assert not errors,errors
    print('PASS 4 plates, journal, reload, PNG 1600 × 1940')
    p.close()
