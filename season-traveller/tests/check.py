"""Real keyboard traversal and screen captures. See README.md for environment variables."""
import base64
import json
import os
from pathlib import Path
import struct
import tempfile

from browser import ROOT, session, use_local_files

output = Path(os.environ.get('WIND_TEST_OUT') or tempfile.mkdtemp(prefix='wind-check-'))
output.mkdir(parents=True, exist_ok=True)
READY = 'window.__windDebug?.().ready'
NAMES = ['樱花道路', '湖滨观景点', '湖畔街巷', '乡间车站']


def png(data, width, height):
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II', data[16:24]) == (width, height)


def state():
    return page.evaluate('__windDebug()')


def move(target, run=True):
    key = 'ArrowLeft' if target < state()['x'] else 'd'
    sign = -1 if key == 'ArrowLeft' else 1
    if run:
        keys.down('Shift')
    keys.down(key)
    page.wait_for_function(
        '([x,d])=>(__windDebug().x-x)*d>=0', arg=[target,sign],timeout=22000)
    keys.up(key)
    if run:
        keys.up('Shift')
    assert state()['face'] == sign
    page.wait_for_timeout(780)


def shoot(name):
    keys.press('p')
    assert state()['photoMode'] and page.locator('#hud').is_hidden()
    raw = page.evaluate("document.querySelector('canvas').toDataURL().split(',')[1]")
    data = base64.b64decode(raw)
    png(data,1280,720)
    (output / (name + '.png')).write_bytes(data)
    print(name, round(state()['x'], 2), state()['fps'], 'FPS snapshot')
    keys.press('Escape')


def visit(spot, repeat=False):
    assert state()['near'] == spot, state()
    keys.press('e')
    keys.press('e')  # Re-entry during approach must not create another interaction.
    page.wait_for_function("__windDebug().visit?.stage==='stay'", timeout=8000)
    v = state()['visit']
    assert v['id'] == spot and v['pose'] == 1
    assert page.locator('#visit').is_visible() and page.locator('#hud').is_hidden()
    if repeat:
        return
    keys.press('Space')
    frozen = state()
    page.wait_for_timeout(135)
    assert frozen['paused'] and frozen['sim'] == state()['sim']
    assert page.locator('#visit').is_hidden()
    keys.press('Escape')
    assert not state()['paused'] and state()['visit']['id'] == spot
    keys.press('p')
    shot = state()
    assert shot['photoMode'] and page.locator('#visit').is_hidden()
    page.wait_for_timeout(110)
    assert shot['sim'] == state()['sim']
    keys.press('Escape')
    assert state()['visit']['id'] == spot
    page.screenshot(path=str(output / (spot + '.png')))


def leave():
    keys.press('Escape')
    page.wait_for_function('!__windDebug().visit')
    assert page.locator('#hud').is_visible() and not state()['paused']


def revisit(spot):
    memories=state()['moments']
    leave()
    visit(spot, True)
    keys.press('e')
    assert state()['moments'] == memories
    leave()
    x=state()['x']
    keys.down('d')
    page.wait_for_function('x=>__windDebug().x>x+8', arg=x, timeout=3000)
    keys.up('d')
    print(spot, 'exit, re-entry, pause, photo, resumed movement PASS')


with session() as (browser, url):
    page = browser.new_page(viewport={'width':1280,'height':720},accept_downloads=True)
    keys = page.keyboard
    if os.getenv('WIND_OFFLINE') == '1':
        use_local_files(page.context, url)
    if os.getenv('WIND_FILE') == '1':
        url = (ROOT / 'index.html').as_uri()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # A streaming decoder may abort bytes=0- and issue a tail range for
    # duration. Require a finished request for the same URL AND validate
    # decoded playback for both tracks before each navigation.
    cancelled_media = set()
    completed_media = set()
    def finished(request):
        if request.resource_type == 'media':
            completed_media.add(request.url)
    page.on('requestfinished', finished)
    def failed(request):
        if (request.resource_type == 'media' and request.failure == 'net::ERR_ABORTED'
                and request.headers.get('range') and request.url.endswith(('.ogg','.mp3'))):
            print('Cancelled media range',request.url,request.headers['range'])
            cancelled_media.add(request.url)
            return
        errors.append((request.url[:140], request.failure))
    page.on('requestfailed', failed)
    page.on('response', lambda r: errors.append((r.url, r.status)) if r.status>=400 else None)
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    page.wait_for_function(READY)
    assert state()['assets'] == 29 and not state()['errors'], state()
    assert all(m['paused'] for m in state()['sound'].values())
    assert state()['opening'] and not state()['introSeen']
    keys.press('Enter')
    page.wait_for_function('__windDebug().narration.time > 0.7',timeout=8000)
    vo=state()['narration']
    assert abs(vo['duration'] - page.evaluate('Prologue.audioDuration')) < .13
    assert not (vo['error'] or vo['muted'] or vo['paused'])
    keys.press('Space')
    held = state()['narration']
    page.wait_for_timeout(180)
    assert held['paused'] and state()['narration']['time']==held['time']
    keys.press('Space')
    page.locator('#voiceToggle').click()
    assert state()['narration']['muted']
    page.locator('#voiceToggle').click()
    keys.press('e')
    page.wait_for_function("__windDebug().narration.time > 4")
    assert not state()['narration']['muted']
    # Sample both clocks together after the media element completes its seek.
    page.wait_for_function("""() => {
      const {opening, narration} = __windDebug();
      return opening && Math.abs(narration.time -
        opening.clock * Prologue.secondsPerSceneSecond) < .35;
    }""", timeout=5000)
    keys.press('f')
    page.wait_for_timeout(800)
    assert state()['narration']['paused'] and state()['narration']['time']==0
    print('PASS decoded Mandarin voice, toggle, pause, jump, skip')
    page.screenshot(path=str(output/'hud.png'))
    shoot('01-birth')
    keys.press('e')
    keys.press('e')
    assert state()['cards'] == NAMES[:1]
    page.wait_for_function('Object.values(__windDebug().sound).every(m=>m.time>0 && !m.error)')
    move(520,run=False)
    move(1076)
    shoot('02-road')
    move(1660)
    visit('bench')
    keys.press('Space')
    page.select_option('#quality','high')
    keys.press('Escape')
    assert state()['visit']['id'] == 'bench'
    keys.press('Space')
    page.select_option('#quality','low')
    keys.press('Escape')
    revisit('bench')
    move(1880)
    shoot('03-lake')
    visit('lake')
    assert state()['cards']==NAMES[:2]
    revisit('lake')
    page.wait_for_timeout(450)
    keys.press('Escape')
    before = state()
    assert before['paused']
    keys.down('d')
    page.wait_for_timeout(200)
    keys.up('d')
    assert state()['x'] == before['x'] and state()['sim'] == before['sim']
    page.check('#mute')
    assert all(s['paused'] for s in state()['sound'].values())
    page.uncheck('#mute')
    page.locator('#music').fill('50')
    page.locator('#ambience').fill('30')
    assert all(m["paused"] and m["volume"] == 0 for m in state()["sound"].values())
    page.screenshot(path=str(output/'pause.png'))
    print('Pause and audio PASS',state()['sound'])
    page.select_option('#quality','high')
    assert page.locator('#view').get_attribute('width') == '1920'
    page.click('#resume')
    page.wait_for_function("Math.abs(__windDebug().sound.music.volume-.5)<.005")
    assert abs(state()['sound']['ambience']['volume']-.117)<.005
    assert not state()['paused']
    page.set_viewport_size({'width':1920,'height':1080})
    page.wait_for_timeout(680)
    page.screenshot(path=str(output/'high.png'))
    page.click('#camera')
    frozen = state()
    keys.down('d')
    page.wait_for_timeout(140)
    keys.up('d')
    assert frozen['photoMode'] and frozen['sim']==state()['sim']
    with page.expect_download(timeout=20000) as download:
        keys.press('Space')
    path = output/'photo.png'
    download.value.save_as(str(path))
    png(path.read_bytes(),1920,1080)
    print('Camera and PNG PASS',path.stat().st_size)
    keys.press('Escape')
    assert not state()['photoMode']
    # Short looping water track can wrap between two snapshots.
    page.wait_for_function("Object.values(__windDebug().sound).every(m=>m.time>1 && !m.paused && !m.error)", timeout=5000)
    page.reload()
    page.wait_for_function(READY)
    assert state()['quality']=='high' and state()['cards']==NAMES[:2]
    assert abs(state()['x']-before['x'])<5
    assert page.input_value('#music')=='50' and page.input_value('#ambience')=='30'
    page.click('#pause')
    page.select_option('#quality','low')
    keys.press('Escape')
    page.set_viewport_size({'width':1280,'height':720})
    move(2726)
    shoot('04-town')
    visit('shop')
    assert state()['cards']==NAMES[:3]
    keys.press('e')
    page.wait_for_function('__windDebug().visit.gift>.22')
    keys.press('e')
    page.screenshot(path=str(output/'offering.png'))
    page.wait_for_function('__windDebug().visit.gift===1')
    assert state()['moments'].count('peony')==1
    revisit('shop')
    assert state()['moments'].count('peony')==1
    move(3210)
    visit("xu",True)
    keys.press("f")
    leave()
    assert "xu" in state()["story"]
    move(3496)
    shoot('05-station')
    visit('station')
    page.wait_for_function("__windDebug().train==='stopped'")
    page.screenshot(path=str(output/'train.png'))
    assert 'train' in state()['moments']
    keys.press('j')
    assert state()['reading'] and page.locator('#visit').is_hidden()
    assert page.locator('#collection button').count()==4
    page.locator('#collection button').first.click()
    assert page.locator('#caption').inner_text()==NAMES[0]
    page.screenshot(path=str(output/'journal.png'))
    keys.press('Escape')
    assert state()['visit']['id']=='station'
    page.wait_for_function("__windDebug().train==='departing'")
    assert state()['effects']['notes']==3 and state()['effects']['state']=='running'
    page.wait_for_function("__windDebug().train==='away'")
    revisit('station')
    page.wait_for_timeout(400)
    assert state()['visits']==NAMES
    move(3640)
    visit('post')
    keys.press('e')
    page.wait_for_function('__windDebug().visit.post>.18')
    leave()
    assert not state()['posted'], 'cancelled before insertion'
    visit('post', True)
    keys.press('q')
    assert state()['visit']['card']==NAMES[1]
    page.screenshot(path=str(output/'pick.png'))
    keys.press('e')
    page.wait_for_function('__windDebug().visit.post>.36')
    keys.press('q')
    keys.press('e')
    page.screenshot(path=str(output/'posting.png'))
    page.wait_for_function('__windDebug().visit.post===1')
    assert state()['posted']==NAMES[1:2]
    keys.press('e')
    keys.press('j')
    assert '已寄 · 湖滨观景点' in page.locator('#notes').inner_text()
    keys.press('Escape')
    leave()
    assert state()['posted']==NAMES[1:2]
    move(3800)
    visit('platform')
    leave()
    before_reload=state()
    page.reload()
    page.wait_for_function(READY)
    for field in ('cards','visits','moments','posted'):
        assert state()[field]==before_reload[field]
    assert not state()['visit'] and not state()['reading']
    assert state()['moments']==['seat','look','flower','peony','rail','train']
    assert state()['cards']==NAMES
    move(3920)
    assert state()['x']==3920
    move(3760,run=False)
    page.click('#pause')
    page.click('#reset')
    assert state()['x']==400 and not state()['paused'] and state()['cards']==NAMES
    # Alternate keys while rotating and cancel a seat as the character approaches.
    for k in ['a','d','a','d','a']:
        keys.down(k)
        page.wait_for_timeout(54)
        keys.up(k)
    page.wait_for_function("__windDebug().motion.state==='idle'")
    move(290,run=False)
    keys.press('e')
    keys.press('Escape')
    page.wait_for_function('!__windDebug().visit')
    visit('shade')
    keys.down('a')
    page.wait_for_function('!__windDebug().visit && __windDebug().x<255')
    keys.up('a')
    move(80)
    assert state()['x']==80
    # Inject a legacy save or broken bytes after the outgoing pagehide handler.
    page.add_init_script("""if(sessionStorage.fixture)
        localStorage.setItem('wind.seasons.dev.v2',sessionStorage.fixture)""")
    # Short looping water track can wrap between two snapshots.
    page.wait_for_function("Object.values(__windDebug().sound).every(m=>m.time>1 && !m.paused && !m.error)", timeout=5000)
    for fixture, expected, cards in [
        (json.dumps({'x':5000,'cards':['乡间车站（暂定）','外部','乡间车站']}),3920,[NAMES[3]]),
        ('{bad',400,[])
    ]:
        page.evaluate('s=>sessionStorage.fixture=s',fixture)
        page.reload()
        page.wait_for_function(READY)
        assert state()['x']==expected and state()['quality']=='low' and state()['cards']==cards
        assert state()['moments']==[] and state()['posted']==[]
    # An empty mailbox must not create a card. A legacy station name may
    # be restored, but injected or duplicate entries cannot create notes.
    page.evaluate("""()=>sessionStorage.fixture=JSON.stringify({x:3685,posted:['x'],moments:['unknown']})""")
    page.reload()
    page.wait_for_function(READY)
    visit('post',True)
    assert state()['visit']['card'] is None and page.locator('#send').is_hidden()
    keys.press('e')
    assert not state()['posted'] and not state()['moments']
    leave()
    print('Mailbox cancellation, posting, persistence, empty state and platform PASS')
    assert not cancelled_media - completed_media, cancelled_media - completed_media
    assert not errors, errors
    print('PASS: 5 views, both boundaries, persistence, migration, malformed save, network, console',output)
