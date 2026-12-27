"""Compare eye regions in the live canvas and the actual P portrait."""
import os
from browser import session, use_local_files
from record import CLOCK

with session() as (browser, url):
    p = browser.new_page(viewport={"width": 1280, "height": 720})
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(p.context, url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2', JSON.stringify({
      version:4, area:"road", x:510, wait:{area:"road", x:460}, together:true,
      introSeen:true, story:["meet"], quality:"high"
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready && !!art.crew", polling=50)
    run = p.evaluate
    key = p.keyboard.press
    run("""()=>{
      window.faces = () => {
        function pixels(x,y) {
          return Array.from(g.getImageData(Math.floor(x*1.5),Math.floor(y*1.5),30,26).data);
        }
        return [pixels(s.x-cam-4,497),pixels(s.wait.x-cam-4,465)];
      };
      stepFrames(1);
    }""")
    for frame, actor in [(22, 1), (131, 0), (192, None)]:
        run("n=>stepFrames(n)", frame - run("Math.round(sim*60)"))
        t, live = run("[sim, faces()]")
        key("p")
        exposure = run("faces()")
        assert run("photoMode && !!framing.frame()")
        run("stepFrames(15)")
        assert run("sim") == t and run("faces()") == exposure
        key("p")
        assert run("faces()") == live
        changed = [i for i in range(2) if live[i] != exposure[i]]
        print(round(t, 3), changed)
        assert changed == ([] if actor is None else [actor])
    print("PASS staggered eyelids, open-eyed portraits, frozen frame and resume")
