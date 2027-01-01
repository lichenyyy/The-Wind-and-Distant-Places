"""Check the three things to do while waiting and the two separate promises."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"mill"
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
    state=dict(version=5,area="mill",x=460,wait=dict(area="mill",x=412),together=True,
               quality="low",story=["meet","summit"],thread={**THREAD,"day":5,
               "done":THREAD["done"][:14],"sections":[],"dates":[],"choices":{"first":5,"crop":0,"laugh":0}})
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
          const b=a.beat;return [a.item?.id,b.art,b.marks,b.key,b.target,s.thread.beat]}""")
    def ready():
        p.wait_for_function("window.__windDebug?.().ready && !!art.mill && !!art.crew",polling=50,timeout=90000)
        step(20)
        if os.getenv("WIND_OFFLINE")=="1":assert ev("!navigator.onLine")
        if not info():go()
        p.wait_for_function('art.dawn&&art["view-shiyu"]&&art.packing&&art.residents&&art.fair',polling=50)
        step(3)
        assert info()[0]=="A5",info()
    def disabled():return p.locator("#beatConfirm").is_disabled()
    p.goto(url)
    ready()
    photo=ev("s.thread.face")
    sequence=[]
    for _ in range(22):
        old=info()
        if not old or old[0]!="A5":break
        _,kind,marks,key,target,cp=old
        sequence.append(cp)
        assert ev("!Seven.open(s,'winter') && s.thread.letter.status!=='sealed'")
        if (choice==1 and cp==23) or (choice==0 and cp==12):
            p.reload()
            ready()
            assert info()==old,(old,info())
            assert ev("s.thread.choices.wheel")==choice
        if key:
            slot=choice if key=="wheel" else int(choice==1)
            selector=f"#beats button:nth-child({slot+1})"
            if mobile:tap(selector)
            else:p.locator(selector).click()
            step(2)
            assert ev("Director.active.slot")==slot
        if kind=="sealLetter":
            p.wait_for_function("Director.active.photo?.naturalWidth>0",polling=50)
            assert ev("Director.active.photo.src===s.thread.face")
            if photo and choice!=1:assert ev("s.thread.face")==photo
        if target is not None:
            assert disabled()
            if mobile:tap("#beats button:nth-child(3)")
            else:
                for _ in range(4):p.keyboard.press("ArrowRight")
                step(7)
                assert disabled()
                shot(kind+str(cp)+"-half")
                for _ in range(9):p.keyboard.press("ArrowRight")
            step(4)
            assert not disabled()
        step(23 if disabled() or cp==13 else 6)
        if choice==0 or kind in ("waitMail","listenMill","bikeBell","contactSheet","sealLetter","draft"):
            shot(kind+str(cp))
        go()
    assert sequence==[0,1,2,20+choice,3,4,23,5,6,7,8,9,10,11,12,13],sequence
    assert ev("Seven.open(s,'winter') && !Seven.open(s,'peak') && s.thread.letter.status==='sealed'")
    assert ev("s.thread.face && s.thread.face===s.thread.letter.photo && s.thread.day===5")
    assert ev("s.thread.choices.wheel")==choice
    assert ev("s.thread.choices.photo")==int(choice==1)
    print("PASS",choice,sequence,"sealed photo, day five, winter opens on second answer")
    p.close()

with session() as (browser,url):
    for choice in [0,1,2]:play(browser,url,choice)
