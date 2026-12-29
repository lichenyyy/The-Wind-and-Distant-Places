"""A five-stage delivery carried between the four detours. No edits to live game state."""
from pathlib import Path
import os
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv('WIND_TEST_OUT', 'test-output')) / 'relay'
out.mkdir(exist_ok=True, parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1':
        use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem("wind.seasons.dev.v2"))
        localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
         """ + OPEN + """, area:'grotto', x:408, story:['meet','snowPost','irisReturn'], together:false
        }))""")
    p.goto(url,timeout=90000)
    key=p.keyboard.press

    def tick(n=1):
        p.evaluate("n=>stepFrames(n)",n)
        assert not errors,errors

    def state():
        assert not errors,errors
        return p.evaluate("__windDebug()")

    def ready():
        p.wait_for_function("window.__windDebug?.().ready",polling=50)
        tick(3)

    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=91,animations="disabled")

    def move(x):
        direction=1 if x>state()["x"] else -1
        k="a" if direction<0 else "d"
        p.keyboard.down("Shift")
        p.keyboard.down(k)
        for _ in range(65):
            if direction*(x-state()["x"])<36: break
            tick(2)
        p.keyboard.up(k)
        p.keyboard.up("Shift")
        tick(9)
        assert abs(state()['x']-x)<44

    def arrive(area):
        transfers(p,tick)
        p.wait_for_function("transition?.loaded",polling=50)
        tick(19)
        assert state()["area"]==area and not state()['transition'],state()

    def direct(n,area):
        key("m")
        key(n)
        arrive(area)

    def gate(area):
        assert state()['near']=='to-'+area,state()
        key("e")
        arrive(area)

    def count():
        return p.evaluate('Relay.count(s)')
    def talk(seq,n,cancel=False):
        assert p.locator('#chat').is_visible()
        p.wait_for_function("!!art.couriers",polling=50)
        if cancel:
            key("q")
            tick(35)
            key("Escape")
            tick(15)
            assert seq not in state()['story']
        box=p.locator('#chat').bounding_box()
        p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        tick(38)
        assert state()['visit']['seq']==seq,state()
        shot(seq)
        key("f")
        tick(15)
        assert state()['story'].count(seq)==1 and count()==n
        print("PASS",seq,n,flush=True)
    def journal():
        key('j')
        p.locator('#chapters summary').filter(has_text='四季回信　').dispatch_event('click')
        tick(3)
    def guide(seq):
        journal()
        assert p.locator('#saveLetter').count()==0
        p.locator('[data-relay]').last.dispatch_event('click')
        tick(3)
        assert p.evaluate("s.guide")==seq and not state()['reading']
    ready()
    assert count()==0 and 'snowPost' not in state()['story']
    talk("sailPostEarly",0)
    guide('irisPost')
    direct('1','road')
    move(600)
    gate('creek')
    move(1790)
    key('m')
    tick(3)
    shot('creek-map')
    key('Escape')
    key('e')
    tick(36)
    assert state()['visit']['seq']=='iris'
    key('f')
    tick(14)
    assert count()==0 and p.evaluate("s.guide==='irisPost'")
    talk('irisPost',1,True)
    talk('irisPost',1)
    p.reload()
    ready()
    assert count()==1
    key('c')
    for n,(port,turn,area,x,seq) in enumerate([
        ('summer',780,'grotto',408,'sailPost'),
        ('autumn',1400,'terrace',1845,'fruitPost'),
        ('winter',785,'onsen',344,'snowPost')
    ],2):
        guide(seq)
        direct(str(n),port)
        move(turn)
        gate(area)
        move(x)
        key('m')
        tick(3)
        shot(area+'-map')
        b=p.locator('#mapPage').bounding_box()
        x=p.evaluate("area=>Atlas.position(area,Math.min(Relay.people[area].x,1660))[0]",area)
        p.touchscreen.tap(b['x']+b['width']*x/1536,b['y']+b['height']*810/1024)
        tick(3)
        assert p.evaluate("s.guide")==seq and not state()['mapping']
        talk(seq,n,True)
        assert state()['together'] and p.evaluate("!s.guide")
    guide('irisPost')
    key('m')
    key('b')
    p.locator('#stopList [data-area=creek]').dispatch_event('click')
    arrive('creek')
    assert state()['near']=='iris'
    talk('irisReturn',5)
    talk('irisReturn',5)
    journal()
    with p.expect_download() as dl:
        p.locator('#saveLetter').dispatch_event('click')
    assert dl.value.suggested_filename=='四季旅人-四季回信.png'
    dest=out/'letter.png'
    dl.value.save_as(dest)
    import struct
    assert struct.unpack(">II",dest.read_bytes()[16:24])==(1520,1800)
    assert p.evaluate("Relay.count(Luggage.parse(Luggage.serialize(s),restoreJourney))===5")
    assert not errors,errors
    print('PASS journal, route, five stages, letter 1520 × 1800, portable save')
    p.close()
