"""Walk the four-shore loop. Inject only a W6 save and frame clock."""
import os
import struct
from pathlib import Path
from roaming import OPEN, transfers
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "shores"
out.mkdir(exist_ok=True, parents=True)
offline = os.getenv("WIND_OFFLINE") == "1"
ready = "window.__windDebug?.().ready"
with session() as (browser, url):
    p = browser.new_page(viewport={"width": 1280, "height": 720})
    if offline:
        use_local_files(p.context, url)
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.add_init_script(CLOCK.replace("frame*1000/60", "frame*1000/15"))
    p.add_init_script("""if (!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """, area:'quay',x:327,story:['meet','summit'], together:true,
        moments:['peony'], cards:['乡间车站（暂定）'],posted:['乡间车站'], poems:['spring']
      }))""")
    p.goto(url, timeout=90000)
    key = p.keyboard.press

    def state():
        assert not errors, errors
        return p.evaluate("__windDebug()")

    def tick(n=1):
        p.evaluate("n => stepFrames(n)", n)
        assert not errors, errors

    def boot():
        p.wait_for_function(ready, polling=50)
        tick(2)

    def shot(name):
        p.screenshot(path=out/(name + ".jpg"), quality=91, animations="disabled")

    def move(x):
        direction = 1 if x > state()["x"] else -1
        k = "d" if direction == 1 else "a"
        p.keyboard.down("Shift")
        p.keyboard.down(k)
        for _ in range(65):
            if (x - state()["x"]) * direction < 37:
                break
            tick(2)
        p.keyboard.up(k)
        p.keyboard.up("Shift")
        tick(6)
        assert abs(state()["x"] - x) < 44, state()

    def arrive(area):
        transfers(p,tick)
        for _ in range(120):
            tick(6)
            if not state()["transition"]:
                break
            p.wait_for_timeout(30)
        assert state()["area"] == area and not state()["transition"], state()
        assert not state()["errors"], state()
        assert p.evaluate("Object.keys(art).filter(Shores.wide).length<=3 && (!Shores.wide(s.area) || !!art[s.area])")

    def cross(area):
        assert state()["near"] == "to-" + area, state()
        key("e")
        arrive(area)

    def stop(id):
        count = state()["effects"]["landmarks"]
        train = state()["effects"]["horn"]
        assert state()["near"] == id, state()
        key("e")
        for _ in range(10):
            tick(5)
            if state()["visit"]["stage"] == "stay":
                break
        assert state()["visit"]["stage"] == "stay", state()
        if id in ("wake","breeze","westPost"):
            tick(9)
            shot(id+"-sound")
            assert state()["effects"]["landmarks"] == count+1
            assert state()["effects"]["horn"] == train
        else:
            assert state()["effects"]["landmarks"] == count

    boot()
    assert state()["posted"] == ["乡间车站"]
    if not offline:
        p.route("**/shores/ferry.webp*", lambda route: route.abort())
        key("e")
        arrive("quay")
        assert p.locator("#toast").is_visible()
        p.unroute("**/shores/ferry.webp*")
    cross("ferry")
    for area in ["ferry", "summer", "shoal", "autumn", "mill", "winter", "peak"]:
        spots = p.evaluate("id => Shores.stops.filter(([a])=>a===id)", area)
        for j, (_, id, x, *_) in enumerate(spots):
            move(x)
            if j == 1:
                tick(6)
                shot(area)
                key("m")
                assert state()["mapping"]
                shot(area + "-map")
                key("Escape")
            if id == "breeze":
                stop(id)
                key("Escape")
                tick(13)
                assert "breeze" not in state()["story"]
            if id == "caulk":
                stop(id)
                key("Escape")
                tick(13)
                assert "caulkPair" not in state()["story"]
            if id=="beacon":
                key("e")
                assert p.evaluate("!!Director.active?.menu && !s.thread.accepted")
                key("e")
                assert p.evaluate("!Director.active && !Seven.has(s,'F1')")
                continue
            stop(id)
            visit = state()["visit"]
            if visit["verse"]:
                shot(id + "-poem")
                key("e")
            if id in ["wake", "firefly", "harvest", "firstLight"]:
                key("v")
                p.wait_for_function("!!__windDebug().panorama", polling=40)
                assert "寻找" in p.locator("#panoramaTitle").inner_text()
                if id == "firefly":
                    p.emulate_media(reduced_motion="reduce")
                    tick(2)
                    canvas = "document.querySelector('#panoramaView').toDataURL('image/jpeg',.3)"
                    still = p.evaluate(canvas)
                    tick(7)
                    assert p.evaluate(canvas) == still
                    p.emulate_media(reduced_motion="no-preference")
                    tick(7)
                    assert p.evaluate(canvas) != still
                    shot("meteor")
                if id == "wake":
                    key("p")
                    assert p.locator("#focusShot").is_disabled() and "往左看" in p.locator("#focusShot").inner_text()
                    with p.expect_download():
                        key("Space")
                    key("Escape")
                    assert p.evaluate("Object.keys(s.birds)") == []
                pan = "a" if id in ("wake","firstLight") else "d"
                key(pan)
                key(pan)
                tick(12)
                assert "入镜" in p.locator("#panoramaTitle").inner_text()
                shot(id + "-panorama")
                key("p")
                key("c")
                assert "已入镜" in p.locator("#focusShot").inner_text()
                assert p.evaluate("parseFloat(zoomLevel.textContent)>1.5")
                shot(id+"-focus")
                with p.expect_download() as download:
                    key("Space")
                assert p.evaluate("id => s.birds[id] === s.pictures.at(-1).data", id)
                assert struct.unpack(">II", download.value.path().read_bytes()[16:24]) == (1920,1080)
                key("Escape")
                key("Escape")
                assert state()["visit"]["clock"] == visit["clock"]
            key("f")
            tick(14)
            assert visit["seq"] in state()["story"], state()

        move(2030)
        if area=="peak":
            assert state()["near"]=="transfer"
            key("e")
            arrive("road")
        else:
            cross({"ferry":"summer","summer":"shoal","shoal":"autumn","autumn":"mill",
               "mill":"winter","winter":"peak"}[area])
        assert state()["together"] and state()["wait"]["area"] == state()["area"]
        print("PASS", area, "walking, visits and exit", flush=True)
    assert state()["poems"] == ["spring","summer","autumn","winter"]
    assert len(state()["cards"]) == 5
    assert state()["pictures"] == 5
    key("c")
    key("m")
    key("q")
    shot("world")
    key("4")
    arrive("winter")
    p.reload(timeout=90000)
    boot()
    assert state()["wait"]["area"] == "road" and not state()["together"]
    assert state()["pictures"] == 5 and len(state()["cards"]) == 5
    key("j")
    p.wait_for_function("!!art.peak", polling=40)
    shot("journal")
    assert "观鸟册　4 / 4" in p.locator("#chapters").inner_text()
    assert p.evaluate("Object.keys(s.birds).length") == 4
    p.locator("#chapters details").filter(has_text="观鸟册").locator("summary").evaluate("el=>el.click()")
    p.wait_for_function("Array.from(document.querySelectorAll('#chapters details[open] img')).filter(a=>a.naturalWidth===384).length===4",polling=50)
    shot("birds")
    with p.expect_download() as book:
        p.locator("#saveBirds").dispatch_event("click")
    sheet=out/"birds.png"
    book.value.save_as(sheet)
    assert struct.unpack(">II",sheet.read_bytes()[16:24])==(1360,1200)
    p.locator('[data-bird="harvest"]').dispatch_event("click")
    assert p.evaluate("s.guide==='harvest' && !reading && !following")
    key("j")
    print("PASS four real bird captures, folio and return guidance",flush=True)
    key("m")
    key("3")
    arrive("autumn")
    assert not state()["reading"]
    move(1050)
    stop("harvest")
    assert state()["visit"]["seq"] == "myCopy"
    assert state()["poems"].count("autumn") == 1
    key("m")
    key("2")
    assert state()["mapping"] and not state()["transition"]
    key("Escape")
    key("Escape")
    tick(14)
    key("c")
    key("m")
    key("1")
    arrive("road")
    assert state()["together"] and state()["wait"]["area"] == "road"
    assert not errors
    print("PASS saves, remote wait, solo revisit, journal, return to spring")
    p.close()
