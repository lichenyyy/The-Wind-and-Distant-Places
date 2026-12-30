"""Walk to the orchard and the cave. Only the arrival save and clock are injected."""
import json, os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"neighbors"
out.mkdir(parents=True,exist_ok=True)
film=os.getenv("WIND_FILM")=="1"
def explore(browser,url,area,mobile):
    farm=area=="terrace"
    label="sunLadder" if farm else "playbill"
    s=dict(version=5,area=area,x=1521 if farm else 1015,story=["meet","summit"],together=True,
           quality="high" if mobile else "low",
           thread={**THREAD,"done":THREAD["done"][:-1],"day":6,"dates":[],"choices":{"dog":int(mobile)}})
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       has_touch=mobile,is_mobile=mobile)
    if mobile:p.emulate_media(reduced_motion="reduce")
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!sessionStorage.tested){
        localStorage.setItem('wind.seasons.dev.v2',%s);
        localStorage.setItem('wind.seasons.mix.v1',JSON.stringify({mute:%s}));
        sessionStorage.tested='yes';
    }"""%(json.dumps(json.dumps(s)), json.dumps(mobile)))
    p.add_init_script("""addEventListener("load",()=>{
        const cup=SpringSound.cup;window.knocks=[];
        SpringSound.cup=reply=>{knocks.push(reply);cup(reply)};
    })""")
    ev=p.evaluate
    press=p.keyboard.press
    frames=0
    recording=False
    def step(n=1):
        nonlocal frames
        if recording:
            for _ in range(n):
                ev("stepFrames(1)")
                p.screenshot(path=out/f"{area}-{frames:03}.jpg",quality=91)
                frames+=1
        else:ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def linger(n):
        if recording:step(n)
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && art.couriers",polling=50,timeout=90000)
        step(6)
    def shoot(name):
        p.screenshot(path=out/(name+("-touch" if mobile else "")+".jpg"),quality=92)
    def go():
        if mobile:
            button=p.locator('#beatConfirm' if ev("!!Director.active") else "#discovery")
            rect=button.bounding_box()
            assert rect and button.is_visible()
            p.touchscreen.tap(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2)
        else:press("e")
        step(2)
    def aim():
        assert ev("document.getElementById('beatConfirm').disabled")
        if mobile:
            rect=p.get_by_role("button",name="帮我对准").bounding_box()
            p.touchscreen.tap(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
        else:
            for _ in range(11):
                if ev("Director.active.position >= Director.active.beat.target-.035"):break
                press("ArrowRight")
                step()
        step()
        assert ev("!document.getElementById('beatConfirm').disabled")
    def walk(stop):
        p.keyboard.down("d")
        for _ in range(30):
            step(2)
            if ev("nearby()?.id")==stop:break
        p.keyboard.up("d")
        step(10)
        assert ev("nearby()?.id")==stop,ev("[s.x,nearby()?.id]")
    p.goto(url)
    boot()
    before=ev("s.thread")
    if farm:
        assert ev("!Neighbors.nearby({...s,x:1620,thread:{done:['A5']}})")
        walk(label)
        shoot("orchard")
        go()
        assert ev("Director.active?.item.id==='sunLadder'")
        shoot("push")
        aim()
        press("Escape")
        step(3)
        assert ev("s.thread")==before
        recording=film and not mobile
        go()
        linger(22)
        aim()
        linger(9)
        go()
        step(24)
        linger(10)
        shoot("sitting")
        go()
        step(24)
        shoot("persimmons")
        linger(11)
        go()
        linger(30)
        recording=False
        go()
        assert ev("!Director.active && nearby().id==='sunLadder' && s.thread.tomorrow===7")
        assert ev("s.thread")==before
        walk("ladder")
        assert ev("localGuest(nearby()).id==='fruitPost'")
        go()
        assert ev("!!Director.active.menu")
        p.get_by_role('button',name='寻找梯边的刻痕',exact=True).dispatch_event('click')
        step(30)
        assert ev("visit.spot.id==='ladder' && visit.stage==='stay'")
    else:
        assert ev("!Neighbors.nearby({...s,x:1260})")
        recording=film and not mobile
        go()
        linger(22)
        assert ev("Director.active.item.id==='R3'")
        for n in [1,2,3]:
            go()
            step(26 if n==3 else 14)
            assert ev("Director.active.beat.knock")==n
            if n==1:shoot("reply")
        assert ev("knocks")==[False,True,True]*3
        shoot("curtain")
        linger(19)
        go()
        linger(19)
        aim()
        shoot("writing")
        go()
        shoot("poster")
        linger(26)
        recording=False
        go()
        assert ev("!Director.active && s.thread.dates.join()==='R3'")
        before["dates"]=["R3"]
        assert ev("s.thread")==before
        p.reload()
        boot()
        walk(label)
        shoot("cave")
        go()
        assert ev("Director.active.item.id==='playbill'")
        assert ev("Director.active.values.dog")==int(mobile)
        shoot("socks")
        go()
        assert ev("s.thread")==before
        assert ev("!Director.active")
    assert not errors,errors
    p.close()
    print("PASS",area,frames,"film frames","reduced touch 1080p" if mobile else "keyboard 720p")
with session() as (browser,url):
    for mobile in [False,True]:
        for area in ["terrace","grotto"]: explore(browser,url,area,mobile)
