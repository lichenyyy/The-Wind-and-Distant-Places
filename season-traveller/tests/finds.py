"""Hit painted details at physical screen positions with a touch and keyboard."""
import os
import struct
import sys
from pathlib import Path
from roaming import OPEN
from browser import session, use_local_files
from record import CLOCK

paths="--paths" in sys.argv
out=Path(os.getenv("WIND_TEST_OUT","test-output"))/("path-finds" if paths else "finds")
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    page=browser.new_page(has_touch=True,viewport={'width':844,'height':390},is_mobile=True)
    if os.getenv('WIND_OFFLINE')=='1':use_local_files(page.context,url)
    errors=[]
    page.on('pageerror',lambda err:errors.append(err.stack))
    page.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    initial="""if(!localStorage.getItem("wind.seasons.dev.v2"))
        localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
          """ + OPEN + """,area:"glasshouse",x:1090,story:["meet"],together:true,
          finds:["fake",null],found:["glasshouse","reef","fair","falls"]
        }))"""
    if paths:
        initial=initial.replace('"glasshouse",x:1090','"creek",x:1130').replace(
            '["glasshouse","reef","fair","falls"]','["creek","grotto","terrace","onsen"]').replace(
            'finds:["fake",null]', 'finds:["fake",null,"can","can"]')
    page.add_init_script(initial)
    page.goto(url,timeout=120000)
    run=page.evaluate
    key=page.keyboard.press
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        page.wait_for_function('window.__windDebug?.().ready',polling=50)
        tick(4)
    def shot(name):
        page.screenshot(path=out/(name+'.jpg'),quality=95)
    def tap(selector):
        b=page.locator(selector).bounding_box()
        assert b,selector
        page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
    def count():
        return run("s.finds.length")-int(paths)
    def hit(x,y):
        b=page.locator('#panoramaView').bounding_box()
        # 2172 x 724 source, with top 1/1.32 displayed and both edges reachable.
        px=b['x']+b['width']/2+(x-1086-run("panorama.angle")*(1086-724*8/9/1.32))*b['height']*1.32/724
        py=b['y']+y*b['height']*1.32/724
        assert b['x']<px<b['x']+b['width'] and b['y']<py<b['y']+b['height']
        page.touchscreen.tap(px,py)
        tick()
    boot()
    assert count()==0
    places=[
        ('glasshouse',[(126,475),(1780,204),(2080,342)]),
        ('reef',[(331,270),(1341,264),(2045,287)]),
        ('fair',[(245,359),(1280,365),(1760,305)]),
        ('falls',[(293,280),(918,130),(2045,347)]),
    ]
    if paths:
        places=[
            ("creek",[(355,365),(1176,306),(1864,309)]),
            ("grotto",[(445,430),(1078,224),(1620,208)]),
            ("terrace",[(250,303),(997,437),(1944,402)]),
            ("onsen",[(272,156),(1311,324),(1788,392)]),
        ]
    for i,(area,points) in enumerate(places):
        if i:
            key('m')
            key('b')
            tap('#stopList [data-area='+area+']')
            page.wait_for_function("transition?.loaded",polling=50)
            tick(20)
        assert run("s.area")==area
        if not i:
            key("j")
            book=page.locator("#chapters details").filter(has_text="小路寻物" if paths else "沿途寻物").first
            book.locator(".findRoute").first.dispatch_event("click")
            tick(3)
            assert run("s.guideAction==='find'")
        if i==2:page.emulate_media(reduced_motion="reduce")
        key('e')
        tick(34)
        key('v')
        page.wait_for_function('!!panorama',polling=50)
        tick(3)
        if not i: assert run("panoramaTitle.textContent.includes('F 开始寻物')")
        tap('#findStart')
        assert run("panorama.search && !findPanel.hidden")
        hit(897,304)
        assert count()==i*3
        key('h')
        assert '左' in page.locator('#findTip').inner_text()
        for _ in range(3):key('a')
        tick(22)
        if not i:
            page.mouse.move(248,228)
            page.mouse.down()
            page.mouse.move(280,250,steps=3)
            page.mouse.up()
            assert count()==0 and run("findCursor.hidden")
        order=[2,1,0] if paths and not i else [0,1,2]
        for j,index in enumerate(order):
            x,y=points[index]
            if paths:
                for _ in range(6):key("a")
                for _ in range(index*3):key("d")
                tick(24)
            elif j:
                for _ in range(3 if j==1 and area!='glasshouse' else 6):key('d')
                tick(22)
            if i==3 and j==1:
                tap('#findHint')
                key('h')
                assert run("!findCursor.hidden")
                shot("hint")
                key("ArrowRight")
                key("ArrowLeft")
                key("e")
            else:hit(x,y)
            assert count()==3*i+j+1,(area,j,run("findTip.textContent"))
            if not i: assert run("!!s.guide")== (j<2)
            shot(area+str(j))
            hit(x,y)
            assert count()==3*i+j+1
            if i==0 and j==0:
                key('p')
                assert run("photoMode && findPanel.hidden && findCursor.hidden && !panorama.search")
                key('p')
                assert run("panorama.search")
                key('Space')
                assert run("paused && findPanel.hidden")
                key('Escape')
                assert run("panorama.search")
        key('Escape')
        assert run("panorama && !panorama.search && findPanel.hidden")
        assert not run("panoramaTitle.textContent.includes('F 开始寻物')")
        key('v')
        key('f')
        tick(16)
        print('PASS',area,'three finds, repeated taps, search and return')
    page.reload(timeout=120000)
    boot()
    assert count()==12
    assert run("Luggage.parse(Luggage.serialize(s),restoreJourney).finds.length")==12+int(paths)
    key('j')
    chapter=page.locator("#chapters details").filter(has_text="小路寻物" if paths else "沿途寻物").first
    chapter.locator("summary").dispatch_event("click")
    assert "12 / 12" in chapter.locator("summary").inner_text()
    if paths:
        assert run("s.finds.includes('can') && !document.querySelector('#saveFinds')")
    tick(4)
    shot("journal")
    with page.expect_download() as result:
        page.locator("#savePathFinds" if paths else "#saveFinds").dispatch_event("click")
    sheet=out/'finds.png'
    result.value.save_as(sheet)
    assert struct.unpack('>II',sheet.read_bytes()[16:24])==(1500,1830)
    assert run("Object.keys(art).filter(Shores.wide).length<=3 && !!art[s.area]")
    chapter.locator('.findRoute').first.dispatch_event("click")
    assert run("!reading && s.guide")==("bridge" if paths else "roseWindow") and not errors,errors
    print('PASS illustrated sheet, guided return, storage and portable save')
    page.close()
