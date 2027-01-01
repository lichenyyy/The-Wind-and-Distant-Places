"""Turn the paper lamp, then open the keepsake and replay without changing the first projection."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"winter"
out.mkdir(parents=True,exist_ok=True)

def play(browser,url,choice):
    mobile=choice==1
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       is_mobile=mobile,has_touch=mobile)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    if mobile:
        p.emulate_media(reduced_motion="reduce")
        p.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard on touch route')})")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    state=dict(version=5,area="winter",x=1740,wait=dict(area="winter",x=1692),together=True,
               quality="low",story=["meet","summit"],thread={**THREAD,"day":6,
               "done":THREAD["done"][:16],"sections":[],"dates":[],"choices":{"dog":choice,"window":choice,"crop":0,"laugh":0}})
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
        assert info()[0]=="W2",info()
    def disabled():return p.locator("#beatConfirm").is_disabled()
    p.goto(url)
    ready()
    sequence=[]
    for _ in range(20):
        old=info()
        if not old:break
        _,kind,swap,key,target,cp=old
        sequence.append(cp)
        if cp==5:
            p.reload()
            ready()
            assert info()==old
        if key:
            sel=f"#beats button:nth-child({choice+1})"
            if mobile:tap(sel)
            else:p.locator(sel).click()
            step(4)
            assert ev("Director.active.slot")==choice
        if target is not None:
            assert disabled()
            if mobile:tap("#beats button:nth-child(3)")
            else:
                p.keyboard.press("f")
                assert info()==old
                for _ in range(11):p.keyboard.press("ArrowRight" if target>.5 else "ArrowLeft")
                step(6)
                if cp in [5,6]:
                    assert ev("Director.active.dateStep.at>Director.active.dateStep.follow")
                    shot("follow"+str(cp))
            step(23)
            assert not disabled(),old
        else:step(23 if disabled() or cp in [4,11] else 8)
        shot(kind+str(cp))
        go()
    assert sequence==[0,20,*range(1,12)],sequence
    assert ev("Seven.current(s).id==='W3' && !Seven.open(s,'peak')")
    assert ev("s.thread.signs.includes('W2')")==bool(not choice)
    assert ev("[s.thread.choices.private,s.thread.choices.spin]")==[choice,choice]
    before=ev("s.thread")
    if mobile:tap("#book")
    else:p.keyboard.press("j")
    step(3)
    d=p.locator('#chapters details').filter(has_text="保存灯影")
    assert d.count()==1
    d.locator('summary').dispatch_event("click")
    with p.expect_download() as result:d.get_by_text("保存灯影",exact=True).dispatch_event("click")
    result.value.save_as(out/f'paper-{choice}.png')
    d.get_by_text("再转一次纸灯",exact=True).dispatch_event("click")
    step(4)
    assert ev("Director.active.read && Director.active.item.id==='W2'")
    if mobile:tap("#beatExit")
    else:p.keyboard.press("Escape")
    step(3)
    assert ev("s.thread")==before
    print("PASS drum",choice,sequence)
    p.close()

with session() as (browser,url):
    for choice in [0,1]:play(browser,url,choice)
