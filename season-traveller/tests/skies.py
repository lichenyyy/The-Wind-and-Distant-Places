"""Weather at all four shores with the real travel controls. Only the initial save and clock are injected."""
from pathlib import Path
import os
import struct
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'skies'
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(has_touch=True,viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1540,skies:'bad',story:['meet'],together:true,cards:['樱花渡']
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
    def check(area,label):
        assert state()['area']==area and p.evaluate('skyAmount===1 && s.skies')
        assert label in p.locator('#shoreName').inner_text()
        assert state()['effects']['breeze']
        shot(area)
    def look(area):
        key('e')
        tick(35)
        key('v')
        p.wait_for_function('!!panorama',polling=50)
        tick(10)
        assert p.evaluate('panorama.skyAmount===1')
        shot(area+'-wide')
        key('p')
        assert p.evaluate("framing.frame().width===1920")
        key('Escape')
        key('Escape')
        key('f')
        tick(18)
    assert p.evaluate('!s.skies && skyAmount===0')
    key('t')
    tick(6)
    assert p.evaluate("skyAmount>0 && skyAmount<1")
    tick(16)
    check('ferry','太阳雨')
    look('ferry')
    for area,label,gate,side,x in [
        ('summer','海上阵雨',780,'grotto',1015),
        ('autumn','枫叶风',1400,'terrace',1270),
        ('winter','极光飞雪',785,'onsen',1090)
    ]:
        key('m')
        enter(area,{'summer':'2','autumn':'3','winter':'4'}[area])
        walk(1015)
        check(area,label)
        walk(gate)
        enter(side)
        walk(x)
        check(side,'洞外听雨' if side=='grotto' else label)
        look(side)
        print('PASS travel, panorama and finder',area,side)
    key('m')
    enter('road','1')
    check('road','太阳雨')
    p.reload()
    boot()
    assert p.evaluate('s.skies && skyAmount===1')
    p.emulate_media(reduced_motion="reduce")
    p.set_viewport_size({"width":812,"height":375})
    def tap():
        box=p.locator('#skySwitch').bounding_box()
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        tick(1)
    tap()
    assert p.evaluate("!s.skies && !skyAmount && !__windDebug().effects.breeze")
    tap()
    check('road','太阳雨')
    assert p.evaluate("JSON.parse(localStorage.getItem(K)).skies && skySwitch.getAttribute('aria-pressed')==='true'")
    print('PASS migration, weather fade, ambient channel, saved switch, touch and reduced motion')
    p.close()
