"""Exercise each first-person visit, including its photo and return path."""
import json
import os
from pathlib import Path
import struct

from browser import session, use_local_files
from record import CLOCK

OUT = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "panoramas"
OUT.mkdir(exist_ok=True, parents=True)
OFFLINE = os.getenv("WIND_OFFLINE") == "1"
POEMS = {
    "spring": ("春谷", "千花漫谷随风起，春絮沾衣落旧痕。\n年少并肩寻常处，光阴温柔不负人。"),
    "lake": ("四季湖", "湖色常年承晓色，清风岁岁渡归人。\n旧年碎影沉波底，静待相逢又一春。"),
}


def start(browser, url, area, x, *, mobile=False, fail_art=False, together=True, poems=()):
    page = browser.new_page(
        viewport={"width": 800 if mobile else 1280, "height": 450 if mobile else 720},
        has_touch=mobile, is_mobile=mobile, reduced_motion="reduce" if mobile else "no-preference",
    )
    if OFFLINE:
        use_local_files(page.context, url)
    if fail_art:
        page.route("**/view-lake.webp*", lambda route: route.abort())
    saved = dict(version=4, area=area, x=x, quality="low", introSeen=True,
                 story=["meet"], together=together, poems=poems, wait=dict(area=area, x=x-50))
    page.add_init_script(CLOCK)
    page.add_init_script("if (!localStorage.getItem('wind.seasons.dev.v2')) "
                         "localStorage.setItem('wind.seasons.dev.v2', " + json.dumps(json.dumps(saved)) + ");")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_function("window.__windDebug?.().ready", polling=40)
    page.evaluate("stepFrames(3)")
    assert page.locator("#panorama").is_hidden()
    stay(page)
    return page, errors


def stay(page):
    page.keyboard.press("e")
    page.evaluate("stepFrames(134)")
    assert state(page)["visit"]["stage"] == "stay"


def state(page):
    return page.evaluate("__windDebug()")


def assert_poem(page, key):
    title, lines = POEMS[key]
    verse = page.locator("#verse")
    assert verse.is_visible() and verse.get_attribute("data-place") == key
    assert page.locator("#poemPlace").text_content() == title
    assert page.locator("#poemLines").text_content() == lines


def tap(page, name):
    box = page.locator("#" + name).bounding_box()
    assert box, name
    page.touchscreen.tap(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)


with session() as (browser, url):
    for name, area, x in [("lake", "road", 1900), ("summit", "ridge", 745), ("pier", "quay", 960)]:
        page, errors = start(browser, url, area, x, mobile=name == "pier")
        assert page.locator("#scenic").is_visible()
        before = state(page)
        if name == "lake":
            assert before["poems"] == ["lake"]
            assert_poem(page, "lake")
        else:
            assert page.locator("#verse").is_hidden()
        if name == "pier":
            tap(page, "scenic")
        else:
            page.keyboard.press("v")
        page.wait_for_function("!!__windDebug().panorama", polling=40)
        page.evaluate("stepFrames(14)")
        assert page.locator("#visit").is_hidden()
        assert page.locator("#panoramaTitle").is_visible()
        assert state(page)["panorama"]["spot"] == name
        page.screenshot(path=OUT / f"{name}.jpg", quality=93)
        old_pixels = page.locator("#panoramaView").evaluate("(canvas) => canvas.toDataURL()")
        page.evaluate("stepFrames(60)")
        new_pixels = page.locator("#panoramaView").evaluate("(canvas) => canvas.toDataURL()")
        assert (old_pixels == new_pixels) == (name == "pier")
        page.keyboard.press("e")
        if name == "pier":
            tap(page, "lookRight")
        else:
            page.keyboard.press("ArrowRight")
        right = state(page)["panorama"]["target"]
        assert right > .4
        page.evaluate("stepFrames(24)")
        assert state(page)["panorama"]["angle"] > .36
        if name == "lake":
            page.mouse.move(730, 375)
            page.mouse.down()
            page.mouse.move(960, 375, steps=5)
            page.mouse.up()
            assert state(page)["panorama"]["target"] < 0
            page.keyboard.press("Space")
            assert state(page)["paused"]
            page.keyboard.press("Escape")
            assert not state(page)["paused"] and state(page)["panorama"]
        if name == "pier":
            touch = page.context.new_cdp_session(page)
            touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 400, "y": 220}]})
            touch.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 540, "y": 220}]})
            touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            assert state(page)["panorama"]["target"] < 0

        for _ in range(4):
            page.keyboard.press("ArrowRight")
        page.evaluate("stepFrames(80)")
        endpoint = state(page)["panorama"]
        assert endpoint["target"] == 1 and endpoint["angle"] > .99 and endpoint["companion"]
        if name == "lake":
            page.screenshot(path=OUT / "shiyu.jpg", quality=93)
        page.keyboard.press("p")
        assert page.locator("#photoHint").is_visible() and page.locator("#panoramaControls").is_hidden()
        with page.expect_download() as exported:
            page.keyboard.press("Space")
        if os.getenv("WIND_SCENIC_PHOTOS") == "1":
            exported.value.save_as(OUT / f"{name}-right.png")
        with exported.value.path().open("rb") as f:
            header = f.read(24)
            assert header.startswith(b"\x89PNG") and struct.unpack(">II", header[16:24]) == (1920, 1080)
        page.keyboard.press("Escape")
        assert not state(page)["photoMode"] and state(page)["panorama"]
        page.keyboard.press("Escape")
        back = state(page)
        assert back["panorama"] is None and page.locator("#visit").is_visible()
        for key in ("area", "x", "visit", "story", "poems", "portrait", "together", "wait", "quality"):
            assert before[key] == back[key], (key, before[key], back[key])
        assert back["pictures"] == before["pictures"] + 1
        page.keyboard.press("Escape")
        page.evaluate("stepFrames(72)")
        assert not state(page)["visit"] and not errors, errors
        page.close()
        print("PASS", name, "first-person, motion preference, right end with companion, 1080p photo and return")

    page, errors = start(browser, url, "road", 1900, together=False, poems=("lake",))
    assert state(page)["poems"] == ["lake"]
    assert_poem(page, "lake")
    page.keyboard.press("v")
    page.wait_for_function("!!__windDebug().panorama", polling=40)
    for _ in range(3):
        page.keyboard.press("ArrowRight")
    page.evaluate("stepFrames(90)")
    endpoint = state(page)["panorama"]
    assert endpoint["angle"] > .99 and not endpoint["companion"] and not errors
    page.keyboard.press("Escape")
    page.keyboard.press("j")
    assert page.get_by_text("题诗 · 四季湖", exact=True).is_visible()
    page.close()
    print("PASS solo right end and returning poem in the journal")

    for key, x, other in [("spring", 883, "lake"), ("lake", 1900, "spring")]:
        page, errors = start(browser, url, "road", x, together=False, poems=(other,))
        assert_poem(page, key)
        page.keyboard.press("f")
        page.evaluate("stepFrames(72)")
        assert not state(page)["visit"] and page.locator("#verse").is_hidden()
        stay(page)
        assert_poem(page, key)
        page.reload()
        page.wait_for_function("window.__windDebug?.().ready", polling=40)
        page.evaluate("stepFrames(3)")
        assert page.locator("#verse").is_hidden()
        stay(page)
        assert_poem(page, key)
        assert state(page)["poems"] == [other, key]
        page.keyboard.press("j")
        for title, _ in POEMS.values():
            entry = page.get_by_text("题诗 · " + title, exact=True)
            assert entry.count() == 1 and entry.is_visible()
        assert not errors, errors
        page.close()
        print("PASS", key, "correct poem on first visit, revisit and reload; one journal entry")

    if not OFFLINE:
        page, errors = start(browser, url, "road", 1900, fail_art=True)
        page.keyboard.press("v")
        page.wait_for_function("!document.getElementById('toast').hidden", polling=40)
        assert "风景未能载入" in page.locator("#toast").inner_text()
        assert page.locator("#scenic").is_enabled() and not state(page)["panorama"]
        assert not state(page)["errors"] and not errors
        page.keyboard.press("Escape")
        page.evaluate("stepFrames(72)")
        assert not state(page)["visit"]
        print("PASS failed image leaves the original visit available")
