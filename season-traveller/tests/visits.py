"""Record the actual route, with an uninterrupted shop-to-platform walk.

Use a clean WIND_TEST_OUT directory. Encode %04d.jpg at 20 fps, without
interpolation. As with record.py, never use this controlled clock for FPS.
"""
import base64
import os
from pathlib import Path
from browser import session
from record import CLOCK


def record():
    out = Path(os.getenv("WIND_TEST_OUT", "test-output/visits"))
    out.mkdir(parents=True, exist_ok=True)
    with session() as (browser, url):
        page = browser.new_page(viewport={"width":1280, "height":720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(CLOCK)
        page.goto(url)
        page.wait_for_function("window.__windDebug?.().ready", polling=40)
        if page.evaluate("__windDebug().opening"):
            page.keyboard.press("Enter")
            page.keyboard.press("f")
        page.evaluate("stepFrames(10)")
        keys = page.keyboard
        capture = page.context.new_cdp_session(page)
        frame = 0

        def state():
            return page.evaluate("__windDebug()")

        def wait(count, save=True):
            nonlocal frame
            for _ in range(count):
                page.evaluate("stepFrames(3)")
                assert not errors, errors
                if save:
                    shot = capture.send("Page.captureScreenshot", {
                        "format":"jpeg", "quality":93, "optimizeForSpeed":True})
                    (out / f"{frame:04}.jpg").write_bytes(base64.b64decode(shot["data"]))
                    frame += 1

        def visit(name, target):
            keys.down("d")
            keys.down("Shift")
            for _ in range(120):
                x = state()["x"]
                if x >= target - 42:
                    break
                wait(1, x > target - 174 or name in ("station","post","platform"))
            keys.up("d")
            keys.up("Shift")
            wait(8)
            assert state()["near"] == name, state()
            print(frame, name, flush=True)
            keys.press("e")
            for _ in range(74):
                wait(1)
                if state()["visit"]["stage"] == "stay":
                    return
            raise AssertionError(state())

        def leave():
            keys.press("Escape")
            wait(18)
            assert state()["visit"] is None

        keys.press("e")
        visit("bench", 1692)
        wait(84)
        leave()
        visit("lake", 1900)
        wait(43)
        keys.press("p")
        wait(10)
        keys.press("Escape")
        wait(9)
        leave()
        visit("shop", 2744)
        wait(18)
        keys.press("e")
        wait(57)
        assert "peony" in state()["moments"]
        leave()
        visit("station", 3460)
        for count, stage in [(83, "stopped"), (105, "departing"), (64, "away")]:
            wait(count)
            assert state()["train"] == stage
        leave()
        visit("post", 3655)
        wait(10)
        keys.press("q")
        wait(14)
        keys.press("e")
        wait(43)
        assert state()["posted"] == ["湖滨观景点"]
        leave()
        visit("platform", 3836)
        wait(46)
        leave()
        keys.press("j")
        wait(44)
        print(frame, "frames", state()["moments"], state()["posted"])


if __name__ == "__main__":
    record()
