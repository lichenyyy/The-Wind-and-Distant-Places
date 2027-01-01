"""Record A4 using a temporary copy of a seven.py checkpoint, never a live save."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from browser import session
from record import CLOCK, batch_draw

if batch_draw:
    raise SystemExit("Record with WIND_BATCH unset or WIND_FILM=1.")
root=Path(os.getenv("WIND_TEST_OUT","test-output"))
state=json.loads((root/"seven"/"fair0.json").read_text())["progress"]
state.update(x=1210,wait=dict(x=1162,area="fair"),guide="moonBridge")
state["thread"].update(sections=["A4-bag"])
state["thread"]["choices"].update(nut=0)
sequence=[
    ("seventh",23),("askPalm",17),("compare",17),("measure",27),("withdraw",25),
    ("again",30),("repeatPalm",27),("glance",26),("glance",17),("glance",18),
    ("glance",32),("roundMoon",53)
]
with tempfile.TemporaryDirectory() as directory, session() as (browser,url):
    p=browser.new_page(viewport=dict(width=1024,height=576))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    p.add_init_script("localStorage.setItem('wind.seasons.dev.v2',%s)"%json.dumps(json.dumps(state)))
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.goto(url)
    ev=p.evaluate
    p.wait_for_function("window.__windDebug?.().ready&&!!art.fair",polling=50,timeout=120000)
    ev("stepFrames(25)")
    p.keyboard.press("e")
    p.wait_for_function('art.dawn&&art["view-shiyu"]&&art.packing',polling=50,timeout=90000)
    ev("stepFrames(30)")
    p.keyboard.press("e")
    index=0

    def capture():
        global index
        ev("stepFrames(1)")
        p.screenshot(path=Path(directory)/f"{index:04}.jpg",quality=91)
        index+=1

    for name,frames in sequence:
        current=ev("Director.active?.beat.art")
        assert current==name,(current,name,errors)
        target,start=ev("()=>{let a=Director.active;return [a.beat.target,a.position]}")
        if target is not None:
            def move(u):
                p.mouse.move((.2+.6*(start+(target-start)*u))*1024,273)
            move(0)
            p.mouse.down()
            for j in range(frames-5):
                move((j+1)/(frames-5))
                capture()
            p.mouse.up()
            for _ in range(5):capture()
        else:
            for _ in range(frames):capture()
        assert not p.locator("#beatConfirm").is_disabled() and not errors,(name,errors)
        p.keyboard.press("e")
    assert index==312 and ev("Seven.current(s).id==='A5'")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-n","-framerate","20",
                    "-i",str(Path(directory)/"%04d.jpg"),"-c:v","libx264","-pix_fmt","yuv420p",
                    "-threads","1","-crf","19","-preset","veryfast","-movflags","+faststart",
                    str(root/"Moon-Bridge-07.mp4")],check=True)
    print("PASS",index,"frames from the seventh card to the return of the moon")
