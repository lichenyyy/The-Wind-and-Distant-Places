"""All twenty route buttons, shortcuts, companion and map races."""
from pathlib import Path
import os
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"circuit"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1': use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))localStorage.setItem('wind.seasons.dev.v2',
      JSON.stringify({""" + OPEN + """,area:'road',x:400,found:['winter','summer','mill','ridge','quay'],story:['meet'],together:false,wait:{area:'winter',x:580}}))""")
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
    def stop(area):
        return p.locator('#stopList [data-area="'+area+'"]')
    def go(area):
        box=stop(area).bounding_box()
        p.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        tick(1)
    def arrived(area,x):
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=40)
        tick(18)
        assert p.evaluate('s.area')==area and abs(p.evaluate('s.x')-x)<1
        assert p.evaluate('!mapping && !transition')
    boot()
    key('m')
    key('b')
    tick(4)
    assert p.locator('#stopList button').count()==20
    assert p.evaluate("""() => [...stopList.children].every(button=>{
      const b=button.getBoundingClientRect();
      return button.clientWidth>=button.scrollWidth-1 &&
        button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    })""")
    shot('small')
    assert '时屿' in stop('winter').inner_text()
    assert '指路' in stop('onsen').inner_text()
    go('onsen')
    assert p.evaluate('s.guide==="vapour" && !mapping && s.area==="road"')
    key('m')
    tap('circuitPage')
    p.set_viewport_size({"width":1440,"height":810})
    tick(3)
    shot('route')
    go('winter')
    arrived('winter',580)
    assert p.evaluate('!s.together && s.wait.x===580 && s.guide==="vapour"')
    key('m')
    key('b')
    go('winter')
    assert p.evaluate('mapping && !worldMap && !circuitMap')
    key('b')
    go('summer')
    arrived('summer',1150)
    key('e')
    tick(36)
    key('m')
    key('b')
    assert stop('winter').is_disabled()
    assert not stop('grotto').is_disabled()
    go('grotto')
    assert p.evaluate('s.guide==="blue" && !mapping && visit.stage==="stay"')
    key('Escape')
    tick(18)
    key('m')
    key('b')
    key('q')
    assert p.evaluate('worldMap && !circuitMap && stopList.hidden')
    key('b')
    assert p.evaluate('!worldMap && circuitMap')
    key('Escape')
    key('c')
    key('m')
    key('b')
    stop('quay').focus()
    key('Enter')
    arrived('quay',960)
    assert p.evaluate('s.together && s.wait.area==="quay"')
    print('PASS 20 touch targets, guide overlay, return to waiting companion, visit lock, keyboard, party')
    p.close()
