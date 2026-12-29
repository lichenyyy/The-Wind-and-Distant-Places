"""Check physical input, full resolution capture and subject cropping."""
from roaming import OPEN
from browser import session, use_local_files
from record import CLOCK
from pathlib import Path
import os
import struct

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'framing'
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(page.context,url)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/20'))
    page.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'ferry',x:1540,story:['meet'],together:true,cards:['樱花渡']
    }))""")
    key=page.keyboard.press
    run=page.evaluate
    def tick(frames):
        run("n=>stepFrames(n)",frames)
        assert not errors,errors
    def tap(selector):
        box=page.locator(selector).bounding_box()
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    def capture(tag,w,h):
        with page.expect_download() as exported:key('Space')
        f=out/(tag+'.png')
        exported.value.save_as(f)
        assert struct.unpack(">II",f.read_bytes()[16:24])==(w,h)
        assert run("thumbnail(photoFrame())===s.pictures.at(-1).data")
        assert not errors,errors
        return f.read_bytes()
    def fingerprint():
        return run("""() => Array.from(photoFrame().getContext('2d').getImageData(267,203,8,8).data)""")
    page.goto(url)
    page.wait_for_function('window.__windDebug?.().ready && !!art.edges',polling=50)
    tick(5)
    tap('#camera')
    assert run("photoMode && framing.frame().width===1280")
    assert "双人合照已入镜" in page.locator("#focusShot").inner_text()
    base=fingerprint()
    time=run('sim')
    key('=')
    assert run("zoomLevel.textContent==='1.25×'") and fingerprint()!=base
    a=fingerprint()
    key('ArrowRight')
    assert fingerprint()!=a
    key('0')
    assert fingerprint()==base
    touch=page.context.new_cdp_session(page)
    def pinch(phase,d=None):
        points=[] if not d else [{'id':i,'x':422+sign*d,'y':185} for i,sign in enumerate([-1,1])]
        touch.send('Input.dispatchTouchEvent',dict(type='touch'+phase,touchPoints=points))
    pinch('Start',68)
    pinch('Move',136)
    pinch('End')
    assert run("parseFloat(zoomLevel.textContent)>1.8")
    tap('#gridLines')
    page.screenshot(path=out/'mobile.jpg',quality=92)
    a=capture('grid',1280,720)
    key('g')
    assert a==capture('plain',1280,720)
    for _ in range(10):key('=')
    assert run("zoomLevel.textContent==='3×'")
    page.mouse.move(215,87)
    page.mouse.down()
    page.mouse.move(805,346,steps=6)
    page.mouse.up()
    capture('trees',1280,720)
    assert run('!s.pictures.at(-1).duo')
    assert "未拍全" in page.locator("#focusShot").inner_text()
    tap("#focusShot")
    assert "已入镜" in page.locator("#focusShot").inner_text()
    capture("together",1280,720)
    assert run('s.pictures.at(-1).duo')
    tap('#zoomLevel')
    assert fingerprint()==base
    capture('pair',1280,720)
    assert run('s.pictures.at(-1).duo')
    tick(12)
    assert run('sim')==time
    key('p')
    assert run('!photoMode && !framing.frame()')
    print('PASS pinch, keyboard, drag, limits, clean 720p, group portrait and clock')
    key("j")
    page.locator('[data-bird="wake"]').dispatch_event("click")
    tick(3)
    assert run("s.guideAction==='bird' && document.getElementById('guideStep').textContent.includes('V 观鸟')")
    assert run("Luggage.parse(Luggage.serialize(s),restoreJourney).guideAction==='bird'")
    key('e')
    tick(52)
    assert run("s.guide==='wake' && scenic.textContent.includes('观鸟')")
    key('v')
    page.wait_for_function('!!panorama?.birds',polling=50)
    for _ in range(3):key('a')
    tick(25)
    assert '入镜' in page.locator('#panoramaTitle').inner_text()
    key('p')
    for _ in range(8):key('=')
    for _ in range(9):key('Shift+ArrowUp')
    capture('sky',1920,1080)
    assert run("!s.birds.wake && s.guideAction==='bird'")
    assert "绣眼鸟未拍全" in page.locator("#focusShot").inner_text()
    key("c")
    assert "绣眼鸟已入镜" in page.locator("#focusShot").inner_text()
    assert run("parseFloat(zoomLevel.textContent)>2 && !s.birds.wake")
    page.screenshot(path=out/"composed.jpg",quality=95)
    # Keep the eye and feet in the crop but lose just the beak.
    for _ in range(5): key("Shift+ArrowLeft")
    assert "未拍全" in page.locator("#focusShot").inner_text()
    capture("beak",1920,1080)
    assert run("!s.birds.wake")
    key('0')
    page.mouse.move(320,200)
    page.mouse.wheel(0,-110)
    page.wait_for_function("zoomLevel.textContent==='1.2×'",polling=50)
    capture('bird',1920,1080)
    assert run('s.birds.wake===s.pictures.at(-1).data && !s.guide && !s.guideAction')
    key('Escape')
    assert run('!!panorama && !photoMode')
    print('PASS wheel, 1080p, cropped bird skipped, framed bird accepted')
    page.close()
