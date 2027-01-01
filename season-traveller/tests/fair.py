"""Day five. Three chestnuts, reverse drag, consent, old and new checkpoints."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"fair"
out.mkdir(parents=True,exist_ok=True)

def play(browser,url,nut,legacy=False):
    mobile=nut==1
    p=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),
                       is_mobile=mobile,has_touch=mobile)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    if mobile:
        p.emulate_media(reduced_motion="reduce")
        p.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard on touch route')})")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    state=dict(version=5,area="fair",x=365,guide="chestnuts",wait=dict(area="fair",x=415),together=True,
               quality="low",story=["meet","summit"],thread={**THREAD,"day":5,
               "done":THREAD["done"][:13],"sections":[],"dates":[],"choices":{"first":5,"dog":nut%2}})
    if legacy:
        state.update(x=1220,wait=dict(area="fair",x=1172))
        state["thread"].update(active="A4",beat=4,sections=["A4-bag"],choices=dict(first=5,nut=2,hand=1,beside=1))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    p.add_init_script("""if(!sessionStorage.seeded){
        sessionStorage.seeded="yes";localStorage.setItem('wind.seasons.dev.v2',%s)
    }"""%json.dumps(json.dumps(state)))
    ev=p.evaluate
    def step(n=1):
        ev("n=>stepFrames(n)",n)
        assert not errors,errors
    def shot(name):
        if not legacy:p.screenshot(path=out/f'{name}-{nut}.jpg',quality=90)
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
          const b=a.beat;return [a.item.id,b.art,b.checkpoint,b.key,b.target,a.position]}""")
    def ready():
        p.wait_for_function("window.__windDebug?.().ready && !!art.fair",polling=50,timeout=90000)
        step(20)
        if os.getenv("WIND_OFFLINE")=="1":assert ev("!navigator.onLine")
        if not info():go()
        p.wait_for_function('art.dawn&&art["view-shiyu"]&&art.packing&&(Director.active?.item.id==="A4"||art.couriers)',polling=50)
        step(2)
    def aim(start,end):
        r=p.locator("#closeup").bounding_box()
        y=r["y"]+r["height"]*.48
        def x(q):return r["x"]+r["width"]*(.2+.6*q)
        if mobile:p.touchscreen.tap(x(end),y)
        else:
            p.mouse.move(x(start),y)
            p.mouse.down()
            p.mouse.move(x(end),y,steps=5)
            p.mouse.up()
        step(2)
    def disabled():return p.locator("#beatConfirm").is_disabled()
    def scene():
        seen=[]
        for _ in range(27):
            if not info():break
            node,kind,cp,key,target,pos=info()
            seen.append(kind)
            if not legacy and ((nut==0 and kind in ("queue","peel","withdraw") and target)
                               or (nut==2 and kind in ("saveNut","repeatPalm"))):
                p.reload()
                ready()
                assert info()[:3]==[node,kind,cp],(node,kind,cp,info())
            if key:
                choice=dict(nut=nut,hand=int(nut>0),beside=int(nut>0))[key]
                selector=f"#beats button:nth-child({choice+1})"
                if mobile:tap(selector)
                else:p.locator(selector).click()
                step(2)
                assert ev("Director.active.slot")==choice
            if target is not None:
                assert disabled(),kind
                reverse=kind=="withdraw"
                end=0 if reverse else 1
                aim(pos,1-end)
                assert disabled()
                aim(1-end,(pos+target)/2)
                shot(kind+"-half")
                aim((pos+target)/2,end)
                assert not disabled() and info()[-1]==target,info()
            if kind=="again":shot("opening")
            if kind=="lastNut":step(4);shot("first-bite")
            if kind=="glance" and cp==8 and not mobile:
                go()
                assert info()[2]==8
            step(29 if disabled() or kind in ("glance","bridgeLight") else 5)
            if kind=="roundMoon":step(28)
            shot(kind+str(cp))
            go()
        assert not info(),info()
        return seen
    p.goto(url)
    ready()
    if legacy:assert info()[:3]==["A4","again",4],info()
    else:
        assert info()[:3]==["A4-bag","queue",10],info()
        bag=scene()
        assert set(bag)=={"queue","sack","lastNut"}|[{"peel","snapshot"},{"pocket"},{"saveNut"}][nut],bag
        assert ev("s.thread.choices.nut")==nut
        assert ev("Seven.current(s).id==='A4' && s.thread.sections.includes('A4-bag')")
        if mobile:
            tap("#book")
            p.locator("#mainGoal").evaluate('el=>el.scrollIntoView({block:"nearest"})')
            tap("#mainGoal")
            tap("#follow")
        else:
            p.keyboard.press("j")
            p.locator("#mainGoal").dispatch_event("click")
            p.keyboard.press("g")
        walk=[]
        for _ in range(135):
            step(3)
            x=ev("s.x")
            if not mobile and not walk and 490<x<561:shot("offer");walk.append(x)
            if ev("!following"):break
        step(15)
        assert ev("nearby()?.id==='moonBridge'"),ev("[s.x,s.guide,nearby()?.id]")
        shot("bridge")
        go()
        step(2)
        assert info()[0]=="A4",info()
    bridge=scene()
    assert ("splitNut" in bridge)==(nut==2 and not legacy)
    assert "repeatPalm" in bridge and "roundMoon" in bridge
    assert ev("s.thread.choices.beside")==int(nut>0)
    assert ev("s.thread.choices.hand")==int(nut>0)
    assert ev("Seven.current(s).id==='A5' && !s.thread.sections.length && !s.thread.dates.includes('R7')")
    print("PASS",nut,"touch" if mobile else "mouse", "v5 resume" if legacy else bag,bridge)
    p.close()

with session() as (browser,url):
    for nut in [0,2,1]:play(browser,url,nut)
    play(browser,url,2,True)
