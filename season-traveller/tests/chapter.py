"""Drive chapter one with real key events. WIND_FILM captures Canvas frames."""
import os
import base64
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv('WIND_TEST_OUT','test-output'))/'chapter'
out.mkdir(exist_ok=True,parents=True)
film = os.getenv('WIND_FILM') == '1'
frames=0

def run(browser,url):
    global frames
    page=browser.new_page(viewport={'width':1280,'height':720})
    if os.getenv('WIND_OFFLINE')=='1':
        use_local_files(page.context,url)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    # Drive 20 simulation frames per second, also the movie sampling rate.
    page.add_init_script(CLOCK.replace("frame*1000/60", "frame*1000/20"))
    page.goto(url)
    keys=page.keyboard
    key=keys.press
    def state():
        assert not errors,errors
        return page.evaluate('__windDebug()')
    def step(n,save=False):
        global frames
        while film and save and n>=3:
            data=page.evaluate("""()=>{stepFrames(1);return document.getElementById('view').toDataURL('image/jpeg',.92).split(',')[1]}""")
            (out/f'{frames:04d}.jpg').write_bytes(base64.b64decode(data))
            n-=3
            frames+=1
        if n:page.evaluate('n=>stepFrames(n)',round(n/3))
        assert not errors,errors
    def ready():
        page.wait_for_function('window.__windDebug?.().ready',polling=40)
        step(6)
    def shot(name):
        page.screenshot(path=str(out/(name+'.png')))
        print(name,frames,state()['area'],round(state()['x']),state()['story'],flush=True)
    def move(x,save=False,walk=False):
        sign=1 if x>state()['x'] else -1
        k='d' if sign==1 else 'a'
        if not walk:keys.down('Shift')
        keys.down(k)
        for _ in range(95):
            if (x-state()['x'])*sign<(12 if walk else 32): break
            step(6,save)
        keys.up(k)
        if not walk:keys.up('Shift')
        step(26,save)
        assert abs(state()['x']-x)<36,state()
    def visit(name,save=False):
        assert state()['near']==name,state()
        key('e')
        for _ in range(38):
            step(6,save)
            if state()['visit']['stage']=='stay':return
        raise AssertionError(state())
    def leave(save=False):
        key('Escape')
        step(51,save)
        assert not state()['visit'],state()
    def gate(to):
        assert state()['near']=='to-'+to,state()
        key('e')
        for _ in range(80):
            step(12)
            if not state()['transition']:break
            page.wait_for_timeout(25)
        assert state()['area']==to,state()
        assert not state()['errors']
    def skip():
        key('f')
        step(55)
    ready()
    assert not state()['opening']['started']
    key('Enter')
    step(15)
    skip()
    assert state()['day']==1 and state()['wind']=='human' and not state()['opening']
    shot('start')
    visit('letter',True)
    step(84,True)
    shot('letter')
    skip()
    move(2744)
    visit('shop')
    key('e')
    step(65,True)
    shot('shop')
    step(72,True)
    assert 'flower' in state()['story']
    leave()
    move(3210)
    visit('xu')
    step(60)
    shot('xu')
    skip()
    key('q')
    step(86,True)
    shot('gift')
    step(99,True)
    skip()
    assert 'deliver' in state()['story']
    move(3460)
    visit('station')
    step(100)
    leave()
    assert 'meet' not in state()['story']
    step(660)
    visit('station',True)
    step(270,True)
    shot('repair')
    step(159,True)
    shot('recognition')
    step(207,True)
    shot('met')
    step(612,True)
    shot('promise')
    for _ in range(160):
        if state()['visit']['finished']: break
        step(15,True)
    assert state()['effects']['paper']==2
    assert state()['effects']['whistle']==2
    assert state()['visit']['finished'],state()
    leave()
    assert 'meet' in state()['story']
    key('c')
    assert state()['together']
    move(3100,True,True)
    move(page.evaluate("Chapter.roadEntries.square"),True)
    shot('duo')
    gate('square')
    key('c')
    assert not state()['together']
    move(319)
    visit('tea')
    step(230)
    shot('tea')
    leave()
    move(730)
    page.locator('#company').dispatch_event('click')
    assert state()['together'] and abs(state()['wait']['x']-state()['x'])<=55
    visit('neighbors',True)
    step(122,True)
    shot('neighbors')
    step(94,True)
    skip()
    move(1290)
    gate('quay')
    move(550)
    visit('boat',True)
    step(171,True)
    shot('fold')
    step(261,True)
    shot('sailing')
    skip()
    move(960)
    visit('pier')
    step(80)
    leave()
    assert 'pier' not in state()['story']
    visit('pier')
    step(427,True)
    shot('pier')
    step(95,True)
    skip()
    assert 'pier' in state()['story']
    move(150)
    gate('road')
    move(1692)
    visit('bench',True)
    step(131,True)
    shot('seat')
    key("m")
    page.wait_for_function("!!art.local",polling=50)
    shot('map')
    key('Escape')
    key('p')
    with page.expect_download() as dl:key('Space')
    assert state()['pictures']==1
    key("Escape")
    leave(True)
    key("c")
    assert not state()['together']
    move(1900)
    move(1690)
    key("c")
    assert state()['together']
    move(1900)
    visit('lake',True)
    step(103,True)
    shot('lake')
    if state()['visit']['verse']:key('e')
    skip()
    move(page.evaluate("Chapter.roadEntries.grove"))
    gate('pavilion')
    move(720)
    visit('bell')
    step(65,True)
    shot('pavilion')
    skip()
    move(1290)
    gate('ridge')
    move(745)
    visit('summit',True)
    step(126,True)
    shot('summit')
    for _ in range(150):
        if state()['mapping']: break
        step(15)
    step(7)
    assert state()['mapping'] and state()['worldMap'],state()
    page.wait_for_function('!!art.atlas',polling=50)
    shot('world')
    key('Escape')
    step(55)
    page.reload()
    ready()
    assert state()['together'] and state()['area']=='ridge'
    assert 'summit' in state()['story'] and state()['pictures']==1
    key('j')
    shot('journal')
    assert page.evaluate("document.querySelector('#journal article').getBoundingClientRect().bottom")<720
    key('Escape')
    move(1290)
    gate('road')
    move(page.evaluate("Chapter.roadEntries.shortcut"))
    gate('quay')
    key('c')
    move(550)
    visit('boat')
    step(181)
    skip()
    assert state()['story'].count('boat')==1
    assert not errors and len(state()['found'])==5,state()
    print('PASS chapter one, return loop, reload, both maps, optional visits',frames,flush=True)
    page.close()

with session() as (browser,url):
    run(browser,url)
