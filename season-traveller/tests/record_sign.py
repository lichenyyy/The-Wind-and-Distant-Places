"""Capture the four sign conversations without HUD, 96 frames per chapter."""
import base64
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

root=Path(os.getenv("WIND_TEST_OUT","test-output"))/"sign-film"
root.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    history=["meet"]
    for i,(area,x,seq) in enumerate([
        ("road",883,"fishPaper"),("summer",1150,"fishWood"),
        ("autumn",1760,"fishChime"),("winter",1120,"fishLight")]):
        p=browser.new_page(viewport={"width":1280,"height":720})
        if os.getenv("WIND_OFFLINE")=="1": use_local_files(p.context,url)
        errors=[]
        p.on("pageerror",lambda e:errors.append(e.stack))
        p.add_init_script(CLOCK.replace("frame*1000/60","frame*1000/24"))
        save=dict(version=4,area=area,x=x,story=history,together=True,
                  wait=dict(area=area,x=x-62),introSeen=True,fishInk="plum")
        p.add_init_script("localStorage.setItem('wind.seasons.dev.v2',"+json.dumps(json.dumps(save))+")")
        p.goto(url)
        p.wait_for_function("window.__windDebug?.().ready && !!art.crew",polling=50)
        p.evaluate("stepFrames(5)")
        p.keyboard.press("q")
        p.evaluate("stepFrames(32)")
        assert p.evaluate("visit?.seq")==seq,errors
        if i:
            for _ in range(3):
                p.keyboard.press("e")
                p.evaluate("stepFrames(1)")
        for j in range(96):
            if j==18: p.keyboard.press("e")
            frame=p.evaluate("""()=>{stepFrames();return document.querySelector("#view").toDataURL("image/jpeg",.95).split(",")[1]}""")
            (root/f"{i*96+j:04}.jpg").write_bytes(base64.b64decode(frame))
        assert not errors and not p.evaluate("__windDebug().errors"),errors
        print("PASS",area,seq)
        history.append(seq)
        p.close()
