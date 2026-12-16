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


def discover(name):
    keys.press('e')
    keys.press('e')
    assert state()['cards'].count(name) == 1, state()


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
                and request.headers.get('range') and request.url.endswith('.ogg')):
            print('Cancelled media range',request.url,request.headers['range'])
            cancelled_media.add(request.url)
            return
        errors.append((request.url[:140], request.failure))
    page.on('requestfailed', failed)
    page.on('response', lambda r: errors.append((r.url, r.status)) if r.status>=400 else None)
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    page.wait_for_function(READY)
    assert state()['assets'] == 23 and not state()['errors'], state()
    assert all(m['paused'] for m in state()['sound'].values())
    page.wait_for_timeout(800)
    page.screenshot(path=str(output/'hud.png'))
    shoot('01-birth')
    discover(NAMES[0])
    page.wait_for_function('Object.values(__windDebug().sound).every(m=>m.time>0 && !m.error)')
    move(520,run=False)
    move(1076)
    shoot('02-road')
    move(1896)
    shoot('03-lake')
    discover(NAMES[1])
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
    page.wait_for_function("Math.abs(__windDebug().sound.music.volume-.21)<.005")
    assert abs(state()['sound']['ambience']['volume']-.126)<.005
    page.screenshot(path=str(output/'pause.png'))
    print('Pause and audio PASS',state()['sound'])
    page.select_option('#quality','high')
    assert page.locator('#view').get_attribute('width') == '1920'
    page.click('#resume')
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
    assert all(m['time']>1 and not m['error'] for m in state()['sound'].values())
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
    discover(NAMES[2])
    move(3496)
    shoot('05-station')
    discover(NAMES[3])
    assert state()['cards']==NAMES
    move(3920)
    assert state()['x']==3920
    move(3760,run=False)
    page.click('#pause')
    page.click('#reset')
    assert state()['x']==400 and not state()['paused'] and state()['cards']==NAMES
    move(80)
    assert state()['x']==80
    # Inject a legacy save or broken bytes after the outgoing pagehide handler.
    page.add_init_script("""if(sessionStorage.fixture)
        localStorage.setItem('wind.seasons.dev.v2',sessionStorage.fixture)""")
    assert all(m['time']>1 and not m['error'] for m in state()['sound'].values())
    for fixture, expected, cards in [
        (json.dumps({'x':5000,'cards':['乡间车站（暂定）','外部','乡间车站']}),3920,[NAMES[3]]),
        ('{bad',400,[])
    ]:
        page.evaluate('s=>sessionStorage.fixture=s',fixture)
        page.reload()
        page.wait_for_function(READY)
        assert state()['x']==expected and state()['quality']=='low' and state()['cards']==cards
    assert not cancelled_media - completed_media, cancelled_media - completed_media
    assert not errors, errors
    print('PASS: 5 views, both boundaries, persistence, migration, malformed save, network, console',output)
