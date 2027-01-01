"""Record W1 using a temporary copy of a seven.py checkpoint, never a live save."""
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
state=json.loads((root/"seven"/"tea1.json").read_text())["progress"]
assert state["thread"]["choices"]["first"]==10
sequence=[
    ("pair",29),("walkBack",46),("frost",40),("frost",41),("walkBack",25),
    ("walkBack",43),("hello",29),("hello",25),("hello",30),("firstSip",31),
    ("teaSwap",28),("teaSwap",28),("teaSwap",28),("teaLaugh",25),("teaLaugh",37),
    ("peonyLight",46)
]
with tempfile.TemporaryDirectory() as directory, session() as (browser,url):
    p=browser.new_page(viewport=dict(width=1024,height=576))
    p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/20"))
    p.add_init_script("localStorage.setItem('wind.seasons.dev.v2',%s)"%json.dumps(json.dumps(state)))
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.goto(url)
    ev=p.evaluate
    p.wait_for_function("window.__windDebug?.().ready&&!!art.winter",polling=50,timeout=120000)
    ev("stepFrames(25)")
    p.keyboard.press("e")
    p.wait_for_function('art.dawn&&art["view-shiyu"]&&art.packing&&art.residents',polling=50,timeout=90000)
    ev("stepFrames(2)")
    index=0

    def capture():
        global index
        ev("stepFrames(1)")
        p.screenshot(path=Path(directory)/f"{index:04}.jpg",quality=91)
        if index in (152,369,389,418):print("frame",index,flush=True)
        index+=1

    for name,frames in sequence:
        current=ev("Director.active?.beat.art")
        assert current==name,(current,name,errors)
        if ev("Director.active.beat.key") in ("wave","approach"):
            p.keyboard.press("ArrowRight")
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
    assert index==sum(n for _,n in sequence) and ev("Seven.current(s).id==='W2'")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-n","-framerate","20",
                    "-i",str(Path(directory)/"%04d.jpg"),"-c:v","libx264","-pix_fmt","yuv420p",
                    "-threads","1","-crf","19","-preset","veryfast","-movflags","+faststart",
                    str(root/"Winter-Date.mp4")],check=True)
    print("PASS",index,"frames from the tea stall to the peonies")
