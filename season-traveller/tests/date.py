"""Play the date from the tea stall. Cover all three approaches, cancellation and old checkpoints."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"winter"
out.mkdir(parents=True,exist_ok=True)

def play(browser,url,choice):
    mobile=choice==2
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       is_mobile=mobile,has_touch=mobile)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    if mobile:
        p.emulate_media(reduced_motion="reduce")
        p.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard on touch route')})")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    state=dict(version=5,area="winter",x=450,wait=dict(area="winter",x=402),together=True,
               quality="low",story=["meet","summit"],thread={**THREAD,"day":6,
               "done":THREAD["done"][:15],"sections":[],"dates":[],"choices":{"first":10 if choice==1 else 3,"crop":0,"laugh":0}})
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!sessionStorage.seeded){
        sessionStorage.seeded="yes";localStorage.setItem('wind.seasons.dev.v2',%s)
    }"""%json.dumps(json.dumps(state)))
    ev=p.evaluate
    def step(n=1):
        ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def shot(name):p.screenshot(path=out/f'{name}-{choice}.jpg',quality=90)
    def tap(selector):
        r=p.locator(selector).bounding_box()
        assert r,selector
        p.touchscreen.tap(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
    def go():
        if mobile:tap("#beatConfirm" if ev("!!Director.active") else "#discovery")
        else:p.keyboard.press("e")
        step(2)
    def info():
        return ev("""()=>{const a=Director.active;if(!a)return [];
          const b=a.beat;return [a.item?.id,b.art,b.swap,b.key,b.target,s.thread.beat]}""")
    def ready():
        p.wait_for_function("window.__windDebug?.().ready && !!art.winter && !!art.crew",polling=50,timeout=90000)
        step(20)
        if os.getenv("WIND_OFFLINE")=="1":assert ev("!navigator.onLine")
        if not info():go()
        p.wait_for_function('art.dawn&&art["view-shiyu"]&&art.packing&&art.residents',polling=50)
        step(3)
        assert info()[0]=="W1",info()
    def disabled():return p.locator("#beatConfirm").is_disabled()
    p.goto(url)
    ready()
    origin=ev("[s.x,s.wait.x,s.thread.letter.photo]")
    h=int(choice==1)
    sequence=[]
    for _ in range(24):
        old=info()
        if not old:break
        _,kind,swap,key,target,cp=old
        sequence.append(cp)
        assert ev("!Seven.open(s,'peak') && !Seven.has(s,'W1')")
        if choice==0 and (cp==22 or swap==1):
            p.reload()
            ready()
            assert info()==old and disabled()
        if key:
            slot=choice if key=="approach" else h
            selector=f"#beats button:nth-child({slot+1})"
            if mobile:tap(selector)
            else:p.locator(selector).click()
            step(4)
            assert ev("Director.active.slot")==slot
            if choice==1 and key=="approach":
                p.keyboard.press("Escape")
                step(3)
                assert ev("[s.x,s.wait.x,s.thread.letter.photo]")==origin
                assert ev("s.thread.choices.approach==null && !Director.active")
                go()
                assert info()==old
                p.locator(selector).click()
                step(2)
        if target is not None:
            assert disabled()
            if mobile:tap("#beats button:nth-child(3)")
            else:
                p.keyboard.press("f")
                assert info()==old
                start=ev("Director.active.beat.start")
                rect=p.locator("#closeup").bounding_box()
                def point(u):
                    p.mouse.move(rect["x"]+rect["width"]*(.2+.6*(start+(target-start)*u)),rect["y"]+.49*rect["height"])
                point(0)
                p.mouse.down()
                point(.425)
                step(15)
                assert disabled()
                if not choice or kind=="walkBack":shot(kind+str(cp)+"-half")
                point(1.15)
                p.mouse.up()
            step(23)
            assert not disabled(),old
        else:step(23 if disabled() else 5)
        if choice==0 or key or cp==3:shot(kind+str(cp))
        go()
    assert sequence==[0,20,21,22,1,2,*range(3,5+h),23,*range(5+h,11+h)],sequence
    assert ev("Seven.current(s).id==='W2' && !Seven.open(s,'peak')")
    assert ev("[s.thread.choices.approach,s.thread.choices.wave]")==[choice,h]
    assert ev("[s.x,s.wait.x,s.thread.letter.photo]")==origin
    print("PASS tea stall",choice,sequence)
    p.close()

with session() as (browser,url):
    for choice in [0,1,2]:play(browser,url,choice)
