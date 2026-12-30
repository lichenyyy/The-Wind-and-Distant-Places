"""Real audio clocks, fallback and independent score/ambience levels."""
import os
from roaming import OPEN
from browser import session, use_local_files

offline=os.getenv('WIND_OFFLINE')=='1'
with session() as (browser,url):
    page=browser.new_page()
    if offline:use_local_files(page.context,url)
    errors=[]
    page.on("pageerror",lambda e:errors.append(e.stack))
    page.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
      """ + OPEN + """,area:'road',x:400,story:['meet'],found:['road','creek','grotto','terrace','onsen']
    }))""")
    page.goto(url)
    wait=page.wait_for_function
    wait('window.__windDebug?.().ready')
    key=page.keyboard.press
    def sound():
        assert not errors,errors
        return page.evaluate('__windDebug().sound')
    def arrive(area,via=()):
        key('m')
        key('b')
        page.locator('#stopList [data-area="'+area+'"]').click()
        for stop in via:
            assert page.locator("#beatTitle").text_content()=="分段行程"
            key("e")
            wait("a=>!transition && onward && s.area===a",arg=stop)
            page.locator("#nextShore").click()
        wait('area=>!__windDebug().transition && __windDebug().area===area',arg=area)
    def playing(track,volume):
        wait("""([name,v])=>{
          const bus=__windDebug().sound[name];
          return bus && !bus.error && !bus.paused && bus.time>0 && Math.abs(bus.volume-v)<.001
        }""",arg=[track,volume])
    def slider(name,value):
        key("Escape")
        assert all(m['paused'] and not m['volume'] for m in sound().values())
        page.locator('#'+name).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}",value)
        key("Escape")
    assert not any(t.endswith('-air') for t in sound())
    if not offline:
        page.route("**/grotto-air.ogg*",lambda r:r.abort())
        arrive('grotto')
        wait("!!__windDebug().sound['grotto-air']?.error")
        playing('water',.48*.37)
        playing('summer',.30)
        page.unroute("**/grotto-air.ogg*")
        print("PASS cave ambience unavailable, water and music still audible")
    for area,theme in [('creek','piano'),('grotto','summer'),('terrace','autumn'),('onsen','winter')]:
        arrive(area)
        track=area+'-air'
        playing(track,.48*(.49 if area=='terrace' else .79))
        playing(theme,.30)
        wait("!__windDebug().sound.water.volume && !__windDebug().sound.ambience.volume")
        for name,item in sound().items():
            if name.endswith('-air') and name!=track:
                assert item['paused'] and not item['volume']
        if area=='onsen':
            slider('ambience',0)
            playing('winter',.30)
            assert sound()[track]['paused'] and sound()[track]['volume']==0
            slider('ambience',70)
            playing(track,.70*.79)
            slider('music',0)
            playing(track,.70*.79)
            assert sound()['winter']['paused']
        print('PASS',area,'ambient fade independent of',theme)
    arrive('road',via=('autumn','summer'))
    playing('ambience',.70*.39)
    assert all(m['paused'] and not m['volume'] for n,m in sound().items() if n.endswith('-air'))
    page.close()
