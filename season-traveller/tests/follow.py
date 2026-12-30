"""Walk to both glasshouse doors, interrupt, then continue to all four shores."""
import os
from pathlib import Path
from roaming import OPEN
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"follow"
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True)
    offline=os.getenv("WIND_OFFLINE")=="1"
    if offline:use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/15"))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'creek',x:405,story:['meet'],together:true,guide:'wateringCan',skies:true
      }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    run=p.evaluate
    key=p.keyboard.press
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
        tick(3)
        assert run("!following && !document.querySelector('#follow').hidden")
    def tap(selector):
        b=p.locator(selector).bounding_box()
        p.touchscreen.tap(b["x"]+b["width"]/2,b["y"]+b["height"]/2)
        tick()
    def goal(name):
        key("j")
        p.locator("#guideChoice").select_option(name)
        tap("#guideStart")
        assert run("id=>s.guide===id && !following",name)
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=94)
    def walk(area,spot,paths,action="E"):
        tap("#follow")
        assert run("following")
        p.keyboard.down("Shift")
        gates=[]
        for _ in range(125):
            tick(8)
            if run("!!transition"):
                crossed=run("Seven.coast(s.area)!==Seven.coast(transition.gate.to)")
                gates.append(run("[transition.gate.to,transition.gate.y]"))
                p.wait_for_function("transition?.loaded",polling=40)
                tick(10)
                if crossed:
                    # Every new shore is a stopping point. Only a fresh tap
                    # may continue the same guide across the next footpath.
                    assert run("!following && !!s.guide && !transition")
                    x=run("s.x")
                    tick(5)
                    assert run("s.x")==x
                    tap("#follow")
                    assert run("following")
            if not run("following"): break
        p.keyboard.up("Shift")
        tick(12)
        print(area,spot,gates,flush=True)
        assert [a for a,x in gates]==paths
        assert run("[s.area,nearby()?.id,!!visit,following,motion.speed]")==[area,spot,False,False,0]
        assert action in p.locator("#guideStep").inner_text() and p.locator("#follow").is_hidden()
        shot(spot)
        return gates
    p.goto(url)
    boot()
    shot("west")
    key("g")
    tick(5)
    assert run("following && s.x>405")
    key("a")
    tick(5)
    assert run("!following")
    key("g")
    tick(4)
    tap("#view")
    assert run("!following")
    key("g")
    tick(3)
    key("p")
    assert run("photoMode && !following")
    shot("photo")
    key("g")
    assert run("!following && document.querySelector('#finder').classList.contains('thirds')")
    key("g")
    assert run("!document.querySelector('#finder').classList.contains('thirds')")
    key("p")
    tick()
    key("g")
    tick(3)
    key("m")
    assert run("!following && mapping")
    key("Escape")
    tick()
    key("g")
    tick(3)
    p.reload()
    boot()
    assert run("s.guide==='wateringCan' && !('following' in JSON.parse(localStorage.getItem(K)))")
    if not offline:
        p.route("**/glasshouse.webp*",lambda route:route.abort())
        key("g")
        tick(35)
        p.wait_for_function("transition?.loaded",polling=40)
        tick(25)
        assert run("!transition && !following && s.area==='creek' && !!s.guide")
        p.unroute("**/glasshouse.webp*")
    assert walk("glasshouse","wateringCan",["glasshouse"])[0][1]==130
    goal("irisPost")
    walk("creek","iris",["creek"],"Q")
    goal("bouquet")
    assert walk("glasshouse","bouquet",["glasshouse"])[0][1]==2030
    goal("drops")
    key("m")
    key("2")
    p.wait_for_function("transition?.loaded",polling=40)
    tick(15)
    walk("grotto","drops",["grotto"],"R")
    goal("moonBridge")
    walk("fair","moonBridge",["shoal","autumn","terrace","fair"])
    goal("iceCurtain")
    walk("falls","iceCurtain",["terrace","mill","winter","onsen","falls"])
    key("e")
    tick(42)
    assert run("!s.guide && !!visit && !following")
    print("PASS follow, manual takeover, reloading, west and east gates, Q, R, E")
