"""Exercise the night prompt. Built-in narration must never double the whistle."""
import os

from browser import session, use_local_files
from record import CLOCK

# Observe the live synth without changing the player's time or audio routing.
COUNT = """(() => {
  const create = AudioContext.prototype.createOscillator;
  window.oscillators = 0;
  AudioContext.prototype.createOscillator = function(...args) {
    window.oscillators++;
    return create.apply(this, args);
  };
})()"""

with session() as (browser, url):
    for narration in (True, False):
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        if os.getenv("WIND_OFFLINE") == "1":
            use_local_files(page.context, url)
        page.add_init_script(CLOCK)
        page.add_init_script(COUNT)
        page.goto(url)
        page.wait_for_function("window.__windDebug?.().ready", polling=50)
        page.evaluate("stepFrames(2)")
        page.keyboard.press("Enter")
        page.wait_for_function("__windDebug().narration.duration >= Prologue.audioDuration - .1", polling=50)
        if not narration:
            page.locator("#voiceToggle").dispatch_event("click")
        for _ in range(15):
            page.keyboard.press("e")
            if page.evaluate("__windDebug().opening.waiting"):
                break
        state = page.evaluate("__windDebug()")
        assert state["opening"]["waiting"] and state["narration"]["paused"]
        assert state["effects"]["whistle"] == 0
        before = page.evaluate("oscillators")
        page.keyboard.press("e")
        assert page.evaluate("__windDebug().narration.muted") != narration
        assert page.evaluate("__windDebug().effects.whistle") == 1
        assert page.evaluate("oscillators") - before == int(not narration)
        page.keyboard.press("Space")
        assert page.evaluate("__windDebug().narration.paused")
        page.keyboard.press("Space")
        page.keyboard.press("e")
        assert page.evaluate("__windDebug().effects.whistle") == 1
        page.close()
    print("PASS night prompt, single call, pause, advance and effect fallback")
