"""Drive real controls with a deterministic animation clock and a portable journey."""
import json, os, sys
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
out = Path(os.getenv("WIND_TEST_OUT","test-output")) / "seven"
touch="--touch" in sys.argv or os.getenv("SEVEN_TOUCH")=="1"
direct=touch or os.getenv("SEVEN_DIRECT")=="1"
if direct:out=out/("touch" if touch else "direct")
out.mkdir(parents=True,exist_ok=True)
key="wind.seasons.dev.v2"
stage=int(sys.argv[1]) if len(sys.argv)>1 else 1
end=int(sys.argv[2]) if len(sys.argv)>2 else stage
names=["","spring","summer","autumn","winter","final"]
def run(browser,url,variant):
    page=browser.new_page(viewport=dict(width=844,height=390) if touch else dict(width=1280,height=720),
                          has_touch=touch or bool(variant),is_mobile=touch)
    if touch:
        page.add_init_script("addEventListener('keydown',()=>{throw Error('keyboard in touch route')})")
        finger=page.context.new_cdp_session(page)
    if variant or direct:page.emulate_media(reduced_motion="reduce")
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(page.context,url)
    errors=[]
    page.on("pageerror",lambda e:errors.append(e.stack))
    page.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/13"))
    def load(file):
        page.add_init_script("""if (!sessionStorage.seeded) {
        sessionStorage.seeded="yes";
        localStorage.setItem('wind.seasons.mix.v1',JSON.stringify({mute:%s}));
        if(%s!==null)localStorage.setItem('wind.seasons.dev.v2',%s);
        }"""%("true" if variant or direct else "false","null" if file is None else "true",json.dumps(json.dumps(file))))
        page.goto(url)
        ready()
    def check():
        assert not errors,errors
    def ev(code):
        check()
        return page.evaluate(code)
    def step(n=1):
        ev(f"stepFrames({n})")
        check()
    def ready():
        page.wait_for_function('window.__windDebug?.().ready',polling=50,timeout=90000)
        step(2)
    def tap(locator):
        if touch:
            assert locator.is_visible(), (str(locator),ev("[s.area, s.thread.active, visit?.seq, visit?.stage]"))
            locator.evaluate('el=>el.scrollIntoView({block:"nearest"})')
        r=locator.bounding_box()
        page.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
    def click(selector):
        if touch:tap(page.locator(selector))
        else:page.locator(selector).dispatch_event("click")
    def press(key):
        if not touch:return page.keyboard.press(key)
        if key.isdigit():return click(f"#destinations button:nth-child({key})")
        if key=="e":
            if ev("!!Director.active"):
                return click("#beats button:first-child" if ev("!!Director.active.menu") else "#beatConfirm")
            return click("#accept" if ev("!!visit") else "#discovery")
        if key=="f":
            if ev("!!opening"):return click("#skipIntro")
            if ev("!!Director.active"):return click("#beatSkip")
            return click("#closeVerse" if ev("!!visit?.verse") else "#skip")
        if key=="Escape":
            for control in ["closeMap","closeBook","leave","pause"]:
                if page.locator("#"+control).is_visible():return click("#"+control)
            raise AssertionError("No visible exit")
        return click({"Enter":"#startIntro","j":"#book","m":"#mapButton","g":"#follow",
                      "c":"#company","ArrowRight":"#beats button:nth-child(3)"}[key])
    def walk(direction,frames):
        if touch:
            finger.send("Input.dispatchTouchEvent",dict(type="touchStart",
                touchPoints=[dict(x=200 if direction=="a" else 650,y=195)]))
            step(frames)
            finger.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
        else:
            page.keyboard.down(direction)
            step(frames)
            page.keyboard.up(direction)
    def shoot(label):
        step(2)
        page.screenshot(path=out/(label+str(variant)+'.jpg'),quality=88)
    def saved():
        return json.loads(ev("localStorage.getItem('wind.seasons.dev.v2')"))
    def travel():
        for _ in range(100):
            if not ev("!!transition"):break
            step(10)
            if ev("!!transition"):page.wait_for_timeout(70)
        assert not ev("!!transition")
        step(2)
    def follow(spot=None):
        press("j")
        if spot:
            ev(f'()=>{{const a=document.getElementById("guideChoice");a.value="{spot}";a.onchange()}}')
            page.locator("#guideStart").dispatch_event("click")
        else:click("#mainGoal")
        assert ev("!!s.guide"),ev("Seven.goal(s)")
        for _ in range(15):
            if ev("nearby()?.id===s.guide && Guide.resolve(s.guide,s).area===s.area"):break
            press("g")
            for _ in range(80):
                step(12)
                if ev("!following && !transition"):break
            check()
        assert ev("nearby()?.id===s.guide"),ev("[s.area,s.x,s.guide,nearby()?.id]")
    def enter(spot=None):
        follow(spot)
        press("e")
        step(2)
        assert ev("!!Director.active"),ev("[s.area,s.x,s.guide,nearby()?.id,s.thread.done]")
    def beat():
        return ev("""()=>{const a=Director.active; if(!a)return null;
          const b=a.beat;return [a.item?.id,b.art,b.key,b.target,a.index,!!a.menu]}""")
    frames=0
    def film(n):
        nonlocal frames
        if os.getenv("SEVEN_FILM")!="1":return
        for _ in range(n):
            step(3)
            page.screenshot(path=out/f'clip{stage}-{frames:04}.jpg',quality=86)
            frames+=1
    interrupts=set()
    vows=0
    def play(choices,shots):
        nonlocal vows
        for _ in range(120):
            state=beat()
            if not state or state[-1]:return
            node,art,field,target,i,_=state
            if variant and (art in ["received","photo"] and node in ["A3","A5"] or field in ["private","print"]):
                if (node,art) not in interrupts:
                    interrupts.add((node,art))
                    page.reload()
                    ready()
                    press("e")
                    step(2)
                    assert beat()[:5]==state[:5],(beat(),state)
            if node.startswith("F"):
                view,part,caption=ev("[s.thread.view,s.thread.part,document.getElementById('beatLine').textContent]")
                assert view==("shiyu" if node=="F3" else "xunzhi"),(node,view)
                if caption=="我一定会找到你！哪怕走遍四季！":vows+=1
                if variant and (node=="F3" and part in [1,8] or node=="F4" and art in ["quiet","packLetter","mitts","fadeAway","credits"]):
                    tag=(node,art,part)
                    if tag not in interrupts:
                        interrupts.add(tag)
                        page.reload()
                        ready()
                        assert beat()[0]==node and beat()[4]==i,(state,beat())
                        continue
                if not variant and stage==5:
                    film(14 if art=="fadeAway" else 9 if art in ("fall","tower","credits","alone","embrace") else 4)
                if art=="credits" and not variant:
                    step(112)
                    assert not beat()
                    return
                if art=="embrace":
                    step(16)
                    shoot("spoilerHold")
                if art=="fadeAway":
                    assert ev("Tale.solo(s.thread) && !s.together")
            if field:
                index=choices.get(field,0)
                if field in ["first","preview","replyCard"]:
                    for _ in range(12):
                        if ev("Director.active.slot")==index:break
                        press("ArrowRight")
                elif variant or touch:tap(page.locator("#beats button").nth(index))
                else:page.locator("#beats button").nth(index).dispatch_event("click")
            if target is not None:
                if variant or touch:
                    tap(page.locator("#beats button").nth(2))
                else:
                    for _ in range(18):
                        delta=ev("Director.active.beat.target-Director.active.position")
                        if abs(delta)<.046:break
                        press("ArrowRight" if delta>0 else "ArrowLeft")
                        if stage==5 and node=="F4":film(1)
                if node=="F4" and art=="packLetter":
                    assert ev("s.thread.letter.status==='sealed' && Director.active.pack!=null")
                    shoot("spoilerLatch")
                if node=="F4" and art=="mitts":
                    assert ev("s.thread.letter.status==='carried' && !Director.active.pack")
                    shoot("spoilerGloves")
            step(2)
            if not variant and stage==1 and node.startswith(("S4","S5")) and art in ("window","together","ticket","pass","laugh"):
                film(7)
            if (art in shots or field in shots):
                name=shots.pop(field if field in shots else art)
                step(14)
                shoot(name)
            if ev("document.querySelector('#beatConfirm').disabled"):step(42)
            if direct and ev("!document.querySelector('#beatSkip').hidden"):press("f")
            elif variant or touch:tap(page.locator("#beatConfirm"))
            else:press("e")
            check()
        raise AssertionError(beat())
    def checkpoint(n):
        data=saved()
        print(names[n],variant,data["area"],data["thread"]["done"],data["thread"]["choices"],flush=True)
        (out/f'{names[n]}{variant}.json').write_text(json.dumps(data))
        check()
    def nextday():
        assert beat()[-1]
        press("e")
        travel()
    def coast(n,expected):
        press('m')
        press(str(n))
        travel()
        assert ev("s.area")==expected,ev("[s.area,s.thread.done,s.thread.partner]")
    if touch:assert variant==0, "Touch starts at the prologue and follows the direct route"
    if stage==1:
        if direct:
            load(None)
            press("Enter")
            step(4)
            press("f")
            step(15)
            assert ev("!opening && !s.thread.done.length && !s.pictures.length")
            press("m")
            press("3")
            assert ev("mapping && s.area==='road'")
            press("Escape")
            for stop in ["shop","xu","station","summit"]:
                follow()
                assert ev("nearby()?.id")==stop
                press("e")
                step(29)
                if stop=="shop":
                    press("e")
                    step(41)
                    assert ev("s.story.includes('flower')")
                if stop=="station":
                    for _ in range(65):
                        if ev("visit?.parked"):break
                        step(12)
                    assert ev("visit.parked")
                press("f")
                step(18)
                if ev("mapping || !!visit"):
                    press("Escape")
                    step(20)
                if stop=="station":
                    assert ev("Seven.has(s,'S1')")
                    press("c")
                print("PASS new game",stop,flush=True)
            assert ev("s.story.includes('summit') && s.together && !visit && !mapping")
            (out/"newgame.json").write_text(json.dumps(saved()))
        else:
            load(dict(version=4,area="peak",x=1100,together=True,story=["meet","summit","beacon"],found=["peak"],cards=["樱花道路"]))
            assert ev("s.area==='road' && s.found.includes('peak') && s.thread.done.join()==='S1'")
            press("m")
            press("3")
            assert ev("mapping && s.area==='road'")
            press("Escape")
        for name in ["S2","S3","S4-bridge","S4","S5-ticket","S5"]:
            enter()
            assert beat()[0]==name,beat()
            play(dict(window=variant,mountain=variant,berry=variant*2),
                 dict(summit="mountain",cake="cake",child="child",window="window",together="arms",**{"pass":"boat"}))
            if name=="S3":nextday()
        nextday()
        assert ev("s.thread.day===3 && s.area==='summer'")
        if not variant:film(10)
        shoot("arrive")
        checkpoint(1)
    elif os.getenv("SUMMIT_ONLY"):load(json.loads((out/f"travel{variant}.json").read_text())["progress"])
    else:load(json.loads((out/f'{names[stage-1]}{variant}.json').read_text()))
    def visit(node,choices={},shots={},spot=None):
        if node in ("A4-bag","W1","W4","R7"):
            follow(spot)
            step(13)
            if node=="A4-bag":
                assert ev("s.area==='fair' && nearby()?.id==='chestnuts' && Seven.current(s).id==='A4-bag'")
                (out/f'fair{variant}.json').write_text(ev("Luggage.serialize(s)"))
            elif node=="W1":
                assert ev("s.area==='winter' && nearby()?.id==='stove' && Seven.current(s).id==='W1'")
                (out/f'tea{variant}.json').write_text(ev("Luggage.serialize(s)"))
            elif node=="W4":
                assert ev("Seven.current(s).id==='W4' && nearby().id==='iceCurtain'")
                (out/f'ice{variant}.json').write_text(ev("Luggage.serialize(s)"))
            else:
                assert ev("nearby().id==='moonBridge' && !s.thread.dates.includes('R7')")
                (out/f'bridge{variant}.json').write_text(ev("Luggage.serialize(s)"))
            press("e")
            step(2)
        else:enter(spot)
        if node=="answers":
            assert beat()[-1]
            press("e")
        assert beat()[0]==node,(node,beat())
        play(choices,shots)
    def later():
        if touch:click("#beats button:nth-child(2)")
        else:
            press("ArrowRight")
            press("e")
        assert not beat()
    def tomorrow():
        press("j")
        click("#mainGoal")
        nextday()
    if stage<=2<=end:
        visit("H1",{},dict(giant="lamp"))
        visit("H2",dict(dog=variant,touch=variant),dict(puppy="ears",belch="dog"))
        visit("H3",dict(invite=variant),dict(invite="invite"))
        later()
        if not direct:
            coast(1,"road")
            visit("R1",{},dict(display="display"),"roseWindow")
            press("c")
            coast(2,"summer")
            page.reload()
            ready()
            assert ev("!s.together && s.thread.day===3 && s.thread.tomorrow===4 && s.thread.dates.includes('R1')")
            press("c")
        tomorrow()
        visit("H4",dict(peek=variant,laugh=variant,print=2*variant,crop=variant+1),dict(crop="smile",reefFrame="reef"))
        assert ev("Tale.validPhoto(s.thread.face)")
        visit("H5-water",dict(wet=variant,chase=variant),dict(shoes="shoes"))
        assert ev("Sandbar.walking(s)")
        assert not beat(),beat()
        assert ev("!s.guide && !following")
        step(2)
        assert ev("document.getElementById('discovery').hidden")
        (out/f"sandbar{variant}.json").write_text(ev("Luggage.serialize(s)"),encoding="utf-8")
        if variant:
            page.reload()
            ready()
            assert ev("Sandbar.walking(s) && s.thread.choices.wet===1")
            step(62)
            tap(page.locator("#discovery"))
        else:
            walk("d",24)
            step(10)
            shoot("sand")
            walk("a",5)
            step(3)
            assert ev("Sandbar.turned && s.x>1170")
            shoot("turn")
            press("e")
        assert beat()[1]=="sand" and beat()[4]==1,beat()
        play(dict(chase=variant),dict(shoes="shoes"))
        assert ev("Sandbar.leading(s)")
        walk("d",19)
        shoot("lead")
        visit("H5",dict(look=variant),dict(look="glance"))
        nextday()
        assert ev("s.thread.day===5 && s.area==='autumn'")
        checkpoint(2)
    if stage<=3<=end:
        first=10 if variant else 3
        visit("A1",dict(preview=first,shield=variant),dict(card="cards"))
        visit("A2",dict(height=variant),dict(basket="basket"))
        visit("A3",dict(first=first),dict(handover="before",received="after",palm="palm",reread="chestnutHint"))
        assert ev("s.thread.notebook.holder==='shiyu' && s.thread.choices.first")==first
        press("j")
        assert ev("document.getElementById('chapters').textContent.includes(Letters[11][1])")
        press("Escape")
        if not direct:visit("answers",dict(first=8),{},"ladder")
        assert ev("s.thread.choices.first")==first
        visit("A4-bag",dict(nut=2*variant),dict(queue="queue",sack="sack",lastNut="lastNut"))
        visit("A4",dict(hand=variant,beside=variant),dict(again="open",seventh="seventh",measure="palms",glance="glance"))
        visit("A5",dict(photo=variant),dict(photo="chosen",draft="draft",sealLetter="seal"))
        later()
        if not direct:
            coast(2,"summer")
            visit("R4",{},dict(tracing="trace"),"seaArch")
            visit("R3",{},{},"blue")
            coast(1,"road")
            visit("R2",{},{},"bench")
            visit("R5",{},{},"tea")
            coast(2,"summer")
            coast(3,"autumn")
        coast(4,"winter")
        assert ev("s.thread.day===6 && s.thread.letter.status==='sealed' && Tale.validPhoto(s.thread.letter.photo)")
        checkpoint(3)
    if stage<=4<=end and not os.getenv("SUMMIT_ONLY"):
        visit("W1",dict(approach=variant,wave=variant),dict(frost="scarf",wave="wave",teaSwap="cups",peonyLight="peonyLight"))
        visit("W2",dict(private=variant,spin=variant),dict(spin="lampStreet",lampPair="shadows"))
        visit("W3",dict(sugar=variant),dict(sugar="sugar"))
        visit("W4-hut",{},dict(broom="broom"))
        visit("W4",dict(draw=variant,lean=variant),dict(lean="hands"))
        visit("W5",dict(order=variant),dict(order="promise"))
        later()
        assert ev("s.thread.tomorrow===7 && !Seven.open(s,'peak')")
        if not direct:
            coast(3,"autumn")
            visit("R6",{},{},"harvest")
            visit("R7",dict(moon=variant),dict(moonWake="moonWake"),"moonBridge")
            assert ev("s.thread.choices.moon===s.thread.choices.lean && s.thread.dates.includes('R7')")
            coast(2,"summer")
            coast(1,"road")
            coast(2,"summer")
            coast(3,"autumn")
            coast(4,"winter")
            visit("R8",dict(drink=variant),{},"stove")
        assert ev("s.thread.day===6 && !Seven.open(s,'peak')")
        (out/f"travel{variant}.json").write_text(ev("Luggage.serialize(s)"))
    if stage<=4<=end:
        tomorrow()
        assert ev("Seven.open(s,'peak') && !!localStorage.getItem(K+'.mountain')")
        if variant:follow("vapour")
        visit("W6-hut",dict(glove=variant),dict(glove="mitts"))
        visit("W6",{},dict(joined="summitTogether",poem="winterPoem"))
        assert ev("s.thread.day===7 && s.area==='peak' && s.thread.done.at(-1)==='W6' && s.together")
        checkpoint(4)
    if stage<=5<=end:
        enter()
        assert beat()[-1]
        if not touch:
            press("f")
            assert beat()[-1]
        press("e")
        assert not beat()
        press("e")
        if touch:click("#beats button:nth-child(2)")
        else:
            press("ArrowRight")
            press("e")
        assert beat()[0]=="F1"
        play(dict(consent=1,embrace=variant),dict(search="spoilerSearch",departure="spoilerDeparture",credits="spoilerCredits"))
        assert vows==1 and ev("!s.together && !s.thread.firstStep && s.thread.ending==='creditsDone' && s.thread.letter.status==='carried'"),beat()
        step(12)
        assert ev("s.x===1230 && !following && !Tale.canJoin(s)")
        shoot("spoilerDescending")
        page.reload()
        ready()
        walk("a",11)
        if touch:assert page.locator("#company").is_hidden()
        else:press("c")
        assert ev("s.x<1230 && !s.together && s.thread.firstStep && !Tale.canJoin(s) && !!localStorage.getItem(K+'.alone')")
        if direct:assert ev("!s.thread.dates.length && !s.pictures.length && s.thread.pages.length===4")
        checkpoint(5)
    if stage<=4 and end==5:
        assert ev("mountainSaved() && JSON.parse(localStorage.getItem(K+'.mountain')).progress.thread.day===6")
        press("Escape")
        click("#restorePeak")
        assert ev("!document.getElementById('travelControls').hidden")
        with page.expect_navigation(timeout=120000):
            click("#replaceTravel")
        ready()
        assert ev("s.together && s.thread.day===6 && s.thread.tomorrow===7 && !Seven.open(s,'peak')")
        press("Escape")
        click("#restoreSolo")
        with page.expect_navigation(timeout=120000):
            click("#replaceTravel")
        ready()
        assert ev("Tale.solo(s.thread) && s.thread.firstStep && !Tale.canJoin(s)")
        print("PASS paired mountain and solo restores",variant,flush=True)
    page.close()
with session() as (browser,url):
    for variant in map(int,os.getenv("SEVEN_PATHS","0" if direct else "01")):run(browser,url,variant)
