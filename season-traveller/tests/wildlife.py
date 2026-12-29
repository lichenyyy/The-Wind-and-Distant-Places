"""Whistle at the actual lookout. Check crop, journal and re-entry."""
from roaming import OPEN
from browser import session,use_local_files
from record import CLOCK
from pathlib import Path
import os
import struct

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'wildlife'
out.mkdir(parents=True,exist_ok=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2'))
      localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'creek',x:1130,story:['meet'],together:true,
        found:['creek','grotto','terrace','onsen'],wildlife:{blue:'bad',unknown:'bad'}
      }))""")
    key=p.keyboard.press
    run=p.evaluate
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function("window.__windDebug?.().ready && !!art.wildlife",polling=50)
        tick(5)
    def tap(selector):
        b=p.locator(selector).bounding_box()
        assert b,selector
        p.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
        tick()
    def shot(name):
        p.screenshot(path=out/(name+".jpg"),quality=94)
    def snap(name):
        with p.expect_download() as exported:key("Space")
        exported.value.save_as(out/(name+".png"))
        assert run("thumbnail(photoFrame())===s.pictures.at(-1).data")
        assert not errors,errors
    p.goto(url)
    boot()
    assert run("!alertAnimal && !Object.keys(s.wildlife).length")
    for i,(area,id) in enumerate([("creek","bridge"),("grotto","blue"),("terrace","sundial"),("onsen","vapour")]):
        if i==2:
            p.set_viewport_size({"width":1440,"height":810})
            p.emulate_media(reduced_motion="reduce")
        if i==0:
            key("m")
            key("l")
            p.locator('[data-spot=bridge][aria-label*="生灵"]').click()
        else:
            key("j")
            assert not p.locator("#saveWildlife").count()
            p.locator("[data-animal="+id+"]").dispatch_event("click")
            key("m")
            key("b")
            tap("#stopList [data-area="+area+"]")
            p.wait_for_function("transition?.loaded",polling=50)
            tick(24)
        assert run("!mapping && s.guideAction==='animal' && !whistle.hidden && nearby().id===s.guide")
        shot(area+"-rest")
        if i==0:
            key("p")
            snap("rest")
            key("Escape")
            assert run("s.guide==='bridge' && !s.wildlife.bridge")
        if i%2:key("x")
        else:tap("#whistle")
        assert run("alertAnimal===s.guide && !photoMode")
        x=run("s.x")
        tick(32)
        assert run("Company.motion.face===1 && Company.motion.attention===1")
        assert run("motion.face===1 && motion.attention===1 && motion.state==='idle'")
        assert run("s.x")==x
        shot(area+"-alert")
        if i%2:key("p")
        else:tap("#whistle")
        assert run("photoMode && !focusShot.hidden && !focusShot.disabled")
        key("c")
        assert run("parseFloat(zoomLevel.textContent)>2 && framing.contains(photoSubject())")
        if i==0:
            for _ in range(8):key("Shift+ArrowUp")
            assert "未拍全" in p.locator("#focusShot").inner_text()
            snap("cropped")
            assert run("!s.wildlife.bridge && s.guideAction==='animal'")
            tap("#focusShot")
        assert "已入镜" in p.locator("#focusShot").inner_text()
        shot(area+"-composed")
        snap(area)
        assert run("!s.guide && !s.guideAction && s.wildlife[alertAnimal]===s.pictures.at(-1).data")
        assert run("s.pictures.at(-1).duo")
        key("Escape")
        tick()
        assert run("Object.keys(s.wildlife).length")==i+1
        print("PASS",area,id)
    p.reload()
    boot()
    assert run("!alertAnimal && Object.keys(s.wildlife).length===4")
    assert run("Object.keys(Luggage.parse(Luggage.serialize(s),restoreJourney).wildlife).length===4")
    key("j")
    assert p.locator("[data-animal]+img").count()==4
    assert run("""async()=>{for(const im of document.querySelectorAll('[data-animal]+img')){
      await im.decode();if(im.naturalWidth!==384)return false;
    }return true}""")
    print("PASS four personal snapshots restored from local and portable saves")
    def open_album():
        page=p.locator("#chapters details").filter(has=p.locator("#saveWildlife"))
        page.locator("summary").dispatch_event("click")
        tick(3)
        return page
    def album(name):
        with p.expect_download() as link:
            p.locator("#saveWildlife").dispatch_event("click")
        assert link.value.suggested_filename=="四季旅人-小路生灵.png"
        path=out/(name+".png")
        link.value.save_as(path)
        data=path.read_bytes()
        assert struct.unpack(">II",data[16:24])==(1600,1920)
        return data
    book=open_album()
    original=album("album")
    # Reject a corrupt photograph and leave the album available for a retry.
    book.locator("img").last.evaluate("im=>im.src='data:image/jpeg;base64,/9j/'")
    p.locator("#saveWildlife").dispatch_event("click")
    p.wait_for_function("saveWildlife.textContent.includes('雪狐的照片无法读取')",polling=50)
    key("Escape")
    key("j")
    open_album()
    # Hold the PNG encoder, then close the book while it is still working.
    seen=[]
    p.on("download",lambda f:seen.append(f.suggested_filename))
    run("""()=>{
      const real=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(callback,...params){
        HTMLCanvasElement.prototype.toBlob=real;
        real.call(this,blob=>window.finishAlbum=()=>callback(blob),...params);
      };
    }""")
    p.locator("#saveWildlife").dispatch_event("click")
    p.wait_for_function("!!window.finishAlbum",polling=50)
    key("Escape")
    run("finishAlbum()")
    tick()
    assert not seen,seen
    key("x")
    key("p")
    snap("new-fox")
    key("Escape")
    key("j")
    open_album()
    assert album("new-album")!=original
    assert seen==["wind-traveller.png","四季旅人-小路生灵.png"],seen
    print("PASS album, corrupted image, late encoder, retake")
