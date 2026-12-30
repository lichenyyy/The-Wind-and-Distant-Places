"""Exercise solo portraits, lens rendering, live weather and unmarked saves."""
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK
from roaming import OPEN

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "portraits"
out.mkdir(exist_ok=True, parents=True)
with session() as (browser, url):
    p = browser.new_page(viewport={"width": 1280, "height": 720})
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(p.context, url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
      """ + OPEN + """,area:'road',story:['meet'],together:false,wait:{area:'quay',x:800},x:490,introSeen:true,quality:'high'
    }))""")
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready", polling=50)
    key = p.keyboard.press
    run = p.evaluate
    run("""()=>{
      window.pixelCheck=()=>{
        const ctx=framing.frame().getContext("2d");
        const target=soloPortrait().compose;
        const x=Math.min(1280-1280/3, Math.max(0,(target.left+target.right)/2-640/3));
        const y=Math.min(720-720/3, Math.max(0,(target.top+target.bottom)/2-360/3));
        const scaled=document.createElement("canvas");
        scaled.width=1920; scaled.height=1080;
        const b=scaled.getContext("2d",{willReadFrequently:true});
        b.drawImage(c,x*1.5,y*1.5,640,360,0,0,1920,1080);
        const left=Math.floor((s.x-cam-x-22)*4.5),top=Math.floor((484-y)*4.5);
        const region=surface=>surface.getImageData(left,top,200,212).data;
        const sharpness=surface=>{
          const pix=region(surface);
          let sum=0;
          for(let i=4;i<pix.length-4;i+=4)
            sum+=Math.abs(pix[i-4]+pix[i+4]-2*pix[i]);
          return sum;
        };
        const before=sharpness(b),after=sharpness(ctx);
        return [before,after];
      };
      window.fingerprint=()=>framing.frame().toDataURL("image/png").slice(-8192);
      stepFrames(6);
    }""")
    for index, area in enumerate(["road", "summer", "autumn", "winter"]):
        if index:
            key("m")
            key(str(index+1))
            p.wait_for_function("transition?.loaded", polling=40)
            run("stepFrames(56)")
        assert run("s.area") == area
        if index == 1:
            key("t")
            run("stepFrames(88)")
        p.keyboard.down("d")
        if index % 2:
            p.keyboard.down("Shift")
        run("stepFrames(48)")
        key("p")
        p.keyboard.up("d")
        p.keyboard.up("Shift")
        assert run("photoMode && !focusShot.hidden && !photoSubject()")
        assert "寻枝已入镜" in p.locator("#focusShot").inner_text()
        clock = run("sim")
        base = run("fingerprint()")
        key("c")
        assert run("zoomLevel.textContent==='3×' && framing.contains(soloPortrait())")
        before, after = run("pixelCheck()")
        print(area, "edge strength vs bitmap crop", round(after/before, 2))
        assert after > before * 1.1
        with p.expect_download() as save:
            key("Space")
        save.value.save_as(out/(area+".png"))
        assert run("!s.pictures.at(-1).duo && !s.thread.portrait")
        assert run("s.pictures.at(-1).data===thumbnail(photoFrame())")
        key("0")
        assert run("fingerprint()") == base
        key("p")
        assert run("sim") == clock and not errors, errors
    print("PASS solo auto-compose, zoom detail, export, reset and resume")
