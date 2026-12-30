"""Replay the same keys on either checkpoint and save 570 canvas crops.

Run from season-traveller. Set WIND_ROOT to a separate baseline export when
capturing the old player. This controlled clock must never be used to measure FPS.
"""
import base64
import json
import os
from pathlib import Path

from browser import session

# Optional for long input routes on software-rendered CI. All simulation ticks,
# transitions, story closeups and the last visible frame of each batch still run.
# Never enable when capturing a film or timing requestAnimationFrame.
batch_draw = os.getenv("WIND_BATCH") == "1" and not (os.getenv("WIND_FILM") or os.getenv("SEVEN_FILM"))

# Advance the game's own animation callbacks. Do not change game state.
CLOCK = """(() => {
  let callbacks = new Map(), ticket = 0, frame = 0;
  window.requestAnimationFrame = fn => (callbacks.set(++ticket, fn), ticket);
  window.cancelAnimationFrame = id => callbacks.delete(id);
  window.stepFrames = (count=1) => {
    for (let i=0; i<count; i++) {
      const batch=callbacks;
      callbacks=new Map();
      frame++;
      const paint = __BATCH_DRAW__ && i+1<count && window.draw;
      const skip = paint && !panorama && !opening && !transition && !Director.active;
      if (skip) window.draw = () => {};
      try {
        for (const fn of batch.values()) fn(1000+frame*1000/60);
      } finally {
        if (skip) window.draw = paint;
      }
    }
  };
  const crop=document.createElement("canvas");
  crop.width=260;
  crop.height=174;
  const ctx=crop.getContext('2d');
  window.take = () => {
    const {cam,x}=__windDebug();
    ctx.drawImage(document.querySelector('#view'), Math.round(x-cam-130),
      462,260,174,0,0,260,174);
    return crop.toDataURL().split(',')[1];
  };
})()""".replace("__BATCH_DRAW__", json.dumps(batch_draw))
PLAN = {
    10: "+d", 145: "+Shift", 310: "-Shift", 362: "+a -d",
    402: "+Shift", 462: "-Shift -a", 506: "+d", 534: "-d",
}


def record():
    out = Path(os.getenv("WIND_TEST_OUT", "test-output/stride"))
    out.mkdir(parents=True, exist_ok=True)
    with session() as (browser, url):
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(CLOCK)
        page.goto(url)
        page.wait_for_function("window.__windDebug?.().ready", polling=40)
        if page.evaluate("__windDebug().opening"):
            page.keyboard.press("Enter")
            page.keyboard.press("f")
        page.evaluate("stepFrames(10)")
        states = []
        for i in range(570):
            for action in PLAN.get(i, "").split():
                key = page.keyboard.down if action[0] == "+" else page.keyboard.up
                key(action[1:])
            state, image = page.evaluate("()=>{stepFrames();return [__windDebug(),take()]}")
            assert not state["errors"] and not errors, (state["errors"], errors)
            states.append(state)
            (out / f"{i:04}.png").write_bytes(base64.b64decode(image))
        (out / "report.json").write_text(json.dumps(states), encoding="utf8")
        print(len(states), "frames written to", out)


if __name__ == "__main__":
    record()
