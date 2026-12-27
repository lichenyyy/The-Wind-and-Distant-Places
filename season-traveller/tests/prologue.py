"""Exercise the real prologue and all transitions without seeking its internal state."""
import csv
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv('WIND_TEST_OUT', 'test-output')) / 'opening'
out.mkdir(exist_ok=True, parents=True)
with (Path(__file__).resolve().parents[1]/'docs/voice.csv').open(encoding='utf-8-sig') as f:
    lines = list(csv.reader(f))[1:]
assert len(lines) == 24
save_key = "wind.seasons.dev.v2"


def load(browser, url, saved=None, touch=False):
    page = browser.new_page(viewport={"width":844 if touch else 1920 if saved else 1280,
                                      "height":390 if touch else 1080 if saved else 720},
                            has_touch=touch, is_mobile=touch)
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(page.context, url)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(CLOCK.replace("frame*1000/60", "frame*1000/20"))
    if saved:
        page.add_init_script("if (!localStorage.getItem('%s')) localStorage.setItem('%s',%s)" %
                             (save_key, save_key, json.dumps(json.dumps(saved))))
    page.goto(url)
    return page


def ready():
    page.wait_for_function("window.__windDebug?.().ready", polling=40, timeout=12000)
    step(2)


def state():
    assert not errors, errors
    return page.evaluate('__windDebug()')


def opening():
    return state()['opening']


def step(n=1):
    page.evaluate('n=>stepFrames(n)', n)
    assert not errors, errors


def film_step(n):
    # The test marks are scene seconds. Gameplay and pause checks keep real time.
    step(round(n * page.evaluate('Prologue.secondsPerSceneSecond')))


def shot(name):
    page.screenshot(path=str(out / (name + '.jpg')), quality=91)


def saved():
    return page.evaluate('k=>JSON.parse(localStorage.getItem(k))', save_key)


def tap(name):
    # Playwright's normal click waits for rAF geometry stability. Here the
    # clock is controlled, so use the actual touchscreen at the control centre.
    box = page.locator('#'+name).bounding_box()
    assert box, name
    page.touchscreen.tap(box['x']+box['width']/2, box['y']+box['height']/2)


def run_film(high):
    prefix = 'hd-' if high else ''
    key = page.keyboard.press
    if not high:
        assert saved()['introSeen'] is False
        page.reload()
        ready()
    assert not opening()['started']
    assert page.evaluate("document.getElementById('view').height") == (1080 if high else 720)
    shot(prefix+'00-cover')
    key('d')
    step(18)
    key('Space')
    before = opening()
    step(28)
    assert opening() == before and before['paused']
    assert all(m['paused'] for m in state()['sound'].values())
    key('Space')
    frames = [1.2,4.2,8,11.3,14.8,19.1,20,21.5,23.45,24.8,27.2,31.2,35,38.6,39.45,
              40.42,44,46.84,48.1,49.28,50.96,52.6,54.4,55.9,57.3,60.5,62.24,64,66.95,68.82,70.5,72.56,73.75]
    observed = set()
    for n,t in enumerate(frames, 1):
        step(round((t-opening()['clock'])*20*page.evaluate('Prologue.secondsPerSceneSecond')))
        o = opening()
        assert abs(o['clock']-t)<.04 and not state()['poems'] and state()['train']=='away', (t,o)
        if o['line']:
            observed.add(o['line'])
            assert page.locator('#voice').text_content()==lines[o['line']-1][4]
        shot(prefix+('%02d'%n))
        if o['waiting']:
            assert state()['narration']['paused']
            assert t == 39.45 and page.locator('#night').is_visible()
            step(42)
            assert opening()==o and not state()['effects']['whistle']
            key('e')
            assert not state()['narration']['paused']
            assert opening()['line']==13 and not opening()['waiting']
        if t == 49.28:
            assert not state()['effects']['latch']
        if t == 50.96:
            assert state()['effects']['latch'] == 1
        if t == 62.24:
            assert state()['effects']['latch'] == 1
            assert state()['effects']['horn']==1 and not o['line']
            key("Space")
            step(8)
            key("Space")
            assert abs(opening()['clock']-t)<.04
    assert observed == set(range(1,25)),observed
    assert page.locator('#filmTitle').is_visible()
    page.keyboard.down('d')
    film_step(8)
    end = state()
    assert not opening() and end['introSeen'] and end['day']==1 and end['wind']=='human'
    assert end['x']==400 and end['face']==1 and end['train']=='away'
    assert not any(end[k] for k in ('story','posted','poems','cards','together','visit'))
    for kind,count in (('horn',1),('whistle',1),('paper',8),('latch',1)):
        assert end['effects'][kind]==count, end['effects']
    assert saved()['thread']['notebook']['count']==12
    page.keyboard.up('d')
    shot(prefix+'34-land')
    result = saved()
    page.keyboard.down('d')
    step(14)
    assert state()['x']>475
    page.keyboard.up('d')
    shot(prefix+'35-walk')
    page.reload()
    ready()
    assert not opening() and saved()['introSeen']
    print('PASS',prefix or '720p', '24 subtitle windows, whistle hold, horn, title, landing, first walk, resume')
    return result


def jump_to(target):
    for _ in range(30):
        if opening()['line']==target: return
        page.keyboard.press('e')
    raise AssertionError(opening())


def compare_landing(reference):
    step(2)
    assert state()['narration']['paused'] and state()['narration']['time']==0
    assert not opening() and page.locator('#intro').is_hidden()
    assert not page.locator('#voice').text_content() and state()['train']=='away'
    assert saved()==reference, (saved(),reference)


with session() as (browser, url):
    errors=[]
    for high in (False,True):
        page=load(browser,url,{'quality':'high','x':400} if high else None)
        ready()
        reference=run_film(high)
        if not high: low=reference
        page.close()
    for frames in (0,54,66,85,107):
        page=load(browser,url)
        ready()
        page.keyboard.press("Enter")
        if frames:
            jump_to(20)
            film_step(frames)
        sound=state()['effects']
        assert sound['horn']==int(frames>=66)
        if frames==66: page.keyboard.press('Space')
        page.keyboard.press('f')
        compare_landing(low)
        step(16)
        assert state()['effects']['horn']==sound['horn']
        page.close()
    print('PASS start, before/during/after horn, paused skip and equivalent save')
    page=load(browser,url,touch=True)
    ready()
    tap('startIntro')
    step(18)
    tap('pauseIntro')
    assert opening()['paused']
    tap('pauseIntro')
    tap('nextIntro')
    assert opening()['line']==2
    shot('touch')
    for _ in range(11): tap('nextIntro')
    assert opening()['waiting']
    tap('callWind')
    assert state()['effects']['whistle']==1
    tap('skipIntro')
    compare_landing(low)
    assert page.evaluate("""() => {
        const book=document.getElementById("book");
        const b=book.getBoundingClientRect();
        return book.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
    }""")
    tap('book')
    assert state()['reading']
    assert '临湖站台' in page.locator('#goal').text_content()
    tap('replayOpening')
    step(20)
    assert opening()['replay']
    tap('skipIntro')
    assert not opening() and not state()['reading']
    page.close()
    print('PASS touch start, pause, advance, call wind, skip, journal replay and exit')
    old={'x':412,'version':4,'area':'square','quality':'high','story':['meet','sit'],
         'together':True,'wait':{'area':'square','x':360},'cards':['樱花道路'],
         'pictures':[{'area':'road','data':'data:image/jpeg;base64,/9j/AA=='}],
         'poems':['spring'],'posted':['樱花道路']}
    page=load(browser,url,old)
    ready()
    assert not opening() and state()['pictures']==1 and state()['together']
    page.evaluate("localStorage.setItem('wind.seasons.mix.v1',JSON.stringify({mute:true,music:17}))")
    page.reload()
    ready()
    for exit_early in (True,False):
        page.keyboard.press('j')
        before=state()
        page.locator('#replayOpening').dispatch_event('click')
        step(15)
        assert opening()['replay']
        if exit_early: page.keyboard.press('Escape')
        else:
            jump_to(24)
            film_step(93)  # 69.46 + 4.65 reaches the handoff.
        assert not opening() and not state()['reading']
        for field in ('story','poems','area','pictures','together','partner','wait','cards','posted','x','sim','cam','train','quality'):
            assert state()[field]==before[field], (field,state()[field],before[field])
        assert state()['narration']['paused'] and state()['narration']['muted']
        assert all(m['paused'] for m in state()['sound'].values()) and state()['effects']['whistle']==0
    assert not errors,errors
    print('PASS old save, muted replay and exit preserve companion, photos, mail, position and chapter')
