"""H5 from a mid-walk v5 save, including both choices, touch and interrupted playback."""
import json
import os
from pathlib import Path

from browser import session, use_local_files
from record import CLOCK
from roaming import THREAD

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "sandbar"
out.mkdir(parents=True, exist_ok=True)
film = os.getenv("WIND_FILM") == "1"


def route(browser, url, wait):
    width, height = (1920, 1080) if wait else (1280, 720)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True)
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(page.context, url)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    save = dict(version=5, area="shoal", x=1340, quality="high" if wait else "low",
                together=True, story=["meet"], wait=dict(area="shoal", x=1290),
                thread=dict(done=THREAD["done"][:9], active="H5-water", day=4,
                            beat=1, choices=dict(wet=wait)))
    page.add_init_script(CLOCK.replace("frame*1000/60", "frame*1000/15"))
    page.add_init_script("""if (!localStorage.getItem('wind.seasons.dev.v2'))
        localStorage.setItem('wind.seasons.dev.v2',%s)""" % json.dumps(json.dumps(save)))
    run = page.evaluate
    frame = 0
    recording = film

    def shot(name):
        page.screenshot(path=out/f"{name}{wait}.jpg", quality=92)

    def tick(n):
        nonlocal frame
        if recording:
            for _ in range(n):
                run("stepFrames(1)")
                page.screenshot(path=out/f"wave{wait}-{frame:03}.jpg", quality=90)
                frame += 1
        else:
            run("n=>stepFrames(n)", n)
        assert not errors, errors

    def ready():
        page.wait_for_function("window.__windDebug?.().ready", polling=50, timeout=90000)
        run("stepFrames(3)")
        assert run("s.thread.day===4 && s.together && !Seven.open(s,'autumn')")

    def tap(selector):
        rect = page.locator(selector).bounding_box()
        assert rect, selector
        page.touchscreen.tap(rect["x"]+rect["width"]/2, rect["y"]+rect["height"]/2)

    page.goto(url)
    ready()
    assert run("Sandbar.walking(s) && !s.guide && discovery.hidden && !nearby()")
    x = run("s.wait.x-cam")
    page.touchscreen.tap(x*width/1280, 530*height/720)
    page.wait_for_function("!!art.packing", polling=50)
    assert run("Director.active.index===1 && beatConfirm.disabled")
    baseline = run("__windDebug().effects.contacts")
    tick(2)
    shot("loose")
    tick(9)
    shot("loop")
    tick(13)
    shot("tied")
    tap("#beatConfirm")
    tick(10)
    shot("splash")
    tick(9)
    assert run("Director.active.beat.key==='chase'")
    shot("choice")
    if wait:
        tap("#beats button:nth-child(2)")
    tap("#beatConfirm")
    tick(26)
    assert run("Director.active.beat.land")
    assert run("s.thread.choices.chase") == wait
    assert run("__windDebug().effects.contacts") - baseline == (1 if wait else 3)
    shot("ashore" if wait else "catch")
    recording = False
    page.reload()
    ready()
    page.emulate_media(reduced_motion="reduce")
    tap("#discovery")
    page.wait_for_function("!!art.packing", polling=50)
    tick(2)
    assert run("Director.active.beat.land && !beatConfirm.disabled")
    assert run("s.thread.choices.chase") == wait
    run("window.frozen = closeup.toDataURL()")
    tick(5)
    assert run("window.frozen === closeup.toDataURL()")
    tap("#beatConfirm")
    tick(1)
    assert run("Director.active.beat.art==='flies'")
    shot("torch")
    page.emulate_media(reduced_motion="no-preference")
    tap("#beatConfirm")
    tick(2)
    assert run("Director.active.beat.poem==='summer'")
    run("window.firstLight = closeup.toDataURL()")
    tick(32)
    assert run("window.firstLight !== closeup.toDataURL()")
    shot("summer")
    tap("#beatConfirm")
    tick(1)
    assert run("""!Director.active && Sandbar.leading(s) && s.thread.day===4 &&
        s.thread.sections.join()==='H5-water' && s.poems.filter(p=>p==='summer').length===1 &&
        Seven.current(s).id==='H5' && !Seven.open(s,'autumn')""")
    tap("#book")
    tap("#mainGoal")
    tap("#follow")
    for _ in range(10):
        tick(6)
        if run("!following"):
            break
    assert run("nearby()?.id==='stars'")
    tap("#discovery")
    page.wait_for_function("!!art['view-shiyu'] && !!art.dawn", polling=50)
    tick(20)
    shot("brim")
    if wait:
        tap("#beats button:nth-child(2)")
    tap("#beatConfirm")
    assert run("!beatLine.textContent && beatConfirm.disabled")
    tick(21)
    shot("gaze")
    tap("#beatConfirm")
    assert run("beatLine.textContent==='时屿。'")
    print("PASS", height, "wait" if wait else "catch", "touch, reload and reduced motion")
    page.close()


with session() as (browser, url):
    for variant in (0, 1):
        route(browser, url, variant)
