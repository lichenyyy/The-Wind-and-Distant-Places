"""Capture identical high-quality gameplay inputs on four shores, with a partner.

WIND_TEST_OUT selects the frame directory. With WIND_SAMPLE=1, save just the
contact sheet samples for QA. As with record.py, this is a fixed clock replay.
"""
import base64
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

AREAS = ["road", "summer", "autumn", "winter"]
PLAN = {12: "+d", 84: "+Shift", 154: "-Shift", 178: "-d +a",
        213: "+Shift", 248: "-a -Shift"}
FRAMES = 288
SAMPLES = {5, 46, 83, 101, 132, 156, 182, 188, 200, 224, 250, 264, 287}
CROP = """() => {
  stepFrames();
  const view = document.querySelector('#view');
  const {x,cam,wait,motion,area,together,errors}=__windDebug();
  const c = window.cropPair ??= document.createElement('canvas');
  c.width=480;
  c.height=312;
  const cx = Math.round(((x+wait.x)/2-cam)*1.5);
  c.getContext('2d').drawImage(view, Math.max(0, Math.min(1440,cx-240)), 666,
    480, 312, 0, 0, 480, 312);
  return [area, together, errors, [x,wait.x,motion.state], c.toDataURL().split(',')[1]];
}"""


def capture():
    root = Path(os.environ.get("WIND_TEST_OUT", "test-output/pair"))
    sample = os.environ.get("WIND_SAMPLE") == "1"
    with session() as (browser, url):
        for area in AREAS:
            out = root / area
            out.mkdir(exist_ok=True, parents=True)
            page = browser.new_page(viewport={"width": 1920, "height": 1080})
            if os.getenv("WIND_OFFLINE") == "1":
                use_local_files(page.context, url)
            errors = []
            page.on("pageerror", lambda e: errors.append(e.stack))
            page.add_init_script(CLOCK)
            save = dict(version=4, area=area, x=510, story=["meet"], together=True,
                        wait=dict(area=area, x=460), quality="high", introSeen=True)
            page.add_init_script("localStorage.setItem('wind.seasons.dev.v2',"
                                 + json.dumps(json.dumps(save)) + ")")
            page.goto(url)
            page.wait_for_function("window.__windDebug?.().ready", polling=50)
            page.evaluate("stepFrames(8)")
            assert page.evaluate("document.querySelector('#view').width") == 1920
            states = []
            for i in range(FRAMES):
                for action in PLAN.get(i, "").split():
                    key = page.keyboard.down if action[0] == "+" else page.keyboard.up
                    key(action[1:])
                if sample and i not in SAMPLES:
                    page.evaluate("stepFrames()")
                    continue
                scene, together, faults, state, png = page.evaluate(CROP)
                assert not errors and not faults, (errors, faults)
                assert area == scene and together, (area, scene, together)
                states.append(state)
                (out / f"{i:04}.png").write_bytes(base64.b64decode(png))
            assert states[-1][2] == "idle" and max(r[0] for r in states) > 1020
            assert {"run", "walk", "turn"}.issubset({r[2] for r in states})
            (out / "path.json").write_text(json.dumps(states), encoding="utf8")
            print("PASS", area, len(states), "frames")
            page.close()


if __name__ == "__main__":
    capture()
