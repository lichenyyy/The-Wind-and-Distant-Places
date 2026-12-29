"""Visit the travelling stall by keyboard and touch, through actual crossings."""
from pathlib import Path
import os
from roaming import OPEN
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'sign'
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720},has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1':
        use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem("wind.seasons.dev.v2"))
        localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
         """ + OPEN + """, area:'road', x:883, story:['meet','fishLight'], together:false, fishInk:'plum'
        }))""")
    p.goto(url,timeout=90000)
    key=p.keyboard.press
    run=p.evaluate
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def ready():
        p.wait_for_function("window.__windDebug?.().ready",polling=50)
        tick(4)
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=94)
    def journal():
        key('j')
        p.locator('#chapters summary').filter(has_text='会打哈欠的鱼　').dispatch_event('click')
        tick(3)
    def guide(stop):
        journal()
        if stop=='sketch':
            p.locator('[data-ink=plum]').dispatch_event("click")
            tick(3)
            assert run('s.fishInk==="plum"')
        p.locator('[data-sign='+stop+']').dispatch_event('click')
        tick(3)
        assert run('s.guideAction==="sign" && !reading')
    def travel(port,area):
        key('m')
        key(str(port))
        p.wait_for_function("transition?.loaded",polling=50)
        tick(20)
        assert run('s.area')==area
        key('g')
        for _ in range(36):
            tick(10)
            if not run('following'): break
        tick(8)
        assert run('nearby()?.id===s.guide && !following'),run('__windDebug()')
    ready()
    assert run('Fish.count(s)===0 && !s.story.includes("fishLight") && s.fishInk==="tide"')
    assert run('!Fish.available(s,"halt") && !Fish.available(restoreJourney({story:[]}),"bloom")')
    guide('bloom')
    assert 'C' in p.locator('#guideStep').text_content()
    key('q')
    tick()
    assert run('!visit && chat.hidden')
    key('c')
    tick(6)
    assert run('s.together && !chat.hidden')
    key('q')
    tick(36)
    key('Escape')
    tick(18)
    assert run('!Fish.count(s) && s.guideAction==="sign" && !s.poems.length')
    key('e')
    tick(34)
    assert run('!!visit.verse && s.guideAction==="sign"')
    key('Escape')
    tick(16)
    for i,(area,stop,seq) in enumerate(zip(['road','summer','autumn','winter'],
             ['bloom','sketch','halt','lanterns'],['fishPaper','fishWood','fishChime','fishLight'])):
        if i:
            guide(stop)
            if i==1:
                p.reload()
                ready()
                assert run('s.guideAction==="sign" && s.fishInk==="plum"')
            travel(i+1,area)
        assert p.locator('#chat').is_visible()
        shot(area+'-prompt')
        p.tap('#chat')
        tick(44)
        assert run('visit.seq')==seq,run('__windDebug()')
        key('e')
        tick(14)
        if i:
            for _ in range(3):
                key('e')
                tick()
            tick(30)
        shot(area)
        if i==2:
            p.set_viewport_size({'width':844,'height':390})
            tick(2)
            shot('mobile')
            p.set_viewport_size({'width':1280,'height':720})
        if i==3:
            for _ in range(5): key('e'); tick()
        else: key('f')
        tick(18)
        assert run('!s.guide && !visit && Fish.count(s)')==i+1,run('__windDebug()')
        assert run('s.story').count(seq)==1
        print('PASS',seq)
    key('q')
    tick(36)
    assert '回看' in p.locator('#speaker').text_content()
    key('f')
    tick(18)
    assert run('s.story').count('fishLight')==1
    assert run('Fish.count(Luggage.parse(Luggage.serialize(s),restoreJourney))===4')
    p.reload()
    ready()
    assert run('Fish.count(s)===4 && s.fishInk==="plum"')
    shot('installed')
    journal()
    shot('journal')
    with p.expect_download() as dl:
        p.locator('#saveFish').dispatch_event('click')
    dest=out/'fish.png'
    dl.value.save_as(dest)
    assert dest.read_bytes()[16:24]==bytes.fromhex('00000780000003b0')
    assert not errors,errors
    print('PASS cancel, poem, guide, reload, tint, replay and 1920 × 944 print')
    key('Escape')
    tick(3)
    key('p')
    key('c')
    tick()
    assert '鱼灯合影已入镜' in p.locator('#focusShot').inner_text()
    shot('framed')
    with p.expect_download() as photo:
        key('Space')
    photo.value.save_as(out/'photo.png')
    saved=run('s.fishPhoto')
    assert saved and run('Tale.validPhoto(s.fishPhoto) && s.pictures.at(-1).duo')
    assert run('''async()=>{const im=new Image(); im.src=s.fishPhoto; await im.decode(); return im.width}''')==768
    for _ in range(9): key('=')
    assert '未拍全' in p.locator('#focusShot').inner_text()
    with p.expect_download(): key('Space')
    assert run('s.fishPhoto')==saved
    key('Escape')
    p.reload()
    ready()
    assert run('Luggage.parse(Luggage.serialize(s),restoreJourney).fishPhoto')==saved
    assert run('!restoreJourney({...s,story:["meet","fishPaper","fishLight"]}).fishPhoto')
    journal()
    p.wait_for_function("document.querySelector('.fishPrint canvas')?.height===820",polling=50)
    shot('album')
    with p.expect_download() as dl:
        p.locator('#saveFish').dispatch_event('click')
    dest=out/'album.png'
    dl.value.save_as(dest)
    assert dest.read_bytes()[16:24]==bytes.fromhex('0000078000000668')
    assert not errors,errors
    print('PASS custom framing, cropped retake and personal 1920 × 1640 album')
