"""Portable save round trip, cancellation, invalid files and rollback."""
import json
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv("WIND_TEST_OUT","test-output")) / "luggage"
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    page=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(page.context,url)
    key = page.keyboard.press
    errors=[]
    page.on("pageerror",lambda e:errors.append(e.stack))
    page.add_init_script(CLOCK)
    page.add_init_script("""if(!localStorage.getItem('wind.seasons.dev.v2')){
        const canvas=document.createElement('canvas');
        const jpeg=canvas.toDataURL('image/jpeg');
        localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
            area:'mill', x:1460, version:5, thread:{day:7,done:"S1 S2 S3 S4 S5 H1 H2 H3 H4 H5 A1 A2 A3 A4 A5 W1 W2 W3 W4 W5 W6".split(" ")}, story:['meet','ticketCut','wick','tassel','bamboo','fourLights'],
            cards:['乡间车站（暂定）','樱花渡'],posted:['樱花渡'], poems:['autumn'],
            pictures:[{area:'summer',data:jpeg,duo:true}],birds:{harvest:jpeg},
            wait:{area:'summer',x:950},together:false
        }))
    }""")
    def boot(area):
        page.wait_for_function('window.__windDebug?.().ready',polling=50,timeout=90000)
        page.evaluate("stepFrames(3)")
        assert not errors,errors
        assert page.evaluate("s.area")==area
    def click(id):
        page.locator('#'+id).evaluate('el=>el.click()')
        assert not errors,errors
    def upload(data):
        page.locator("#loadFile").set_input_files(dict(name='test.json',mimeType='application/json',buffer=data))
        page.wait_for_function("document.querySelector('#travelStatus').textContent.length",polling=40)
    def load(data):
        page.locator("#loadFile").set_input_files(dict(name='test.json',mimeType='application/json',buffer=data))
        page.wait_for_function("!document.querySelector('#travelControls').hidden",polling=40)
    def restore(area):
        with page.expect_navigation(timeout=90000):
            click("replaceTravel")
        boot(area)
    page.goto(url,timeout=90000)
    boot('mill')
    key("j")
    assert page.locator("#saveBirds").count()==0
    page.locator('[data-bird="firstLight"]').dispatch_event("click")
    assert page.evaluate("s.guide==='firstLight' && !reading")
    page.locator("#guide").dispatch_event("click")
    key("Escape")
    page.screenshot(path=out/"settings.jpg")
    with page.expect_download() as d:
        click('exportTravel')
    content=d.value.path().read_bytes()
    backup=json.loads(content)
    assert backup['progress']['cards']==['乡间车站','樱花渡']
    assert 'fourLights' in backup["progress"]["story"]
    click('reset')
    page.wait_for_function("!!Director.active?.menu",polling=50)
    key("e")
    for shore in ["summer","road"]:
        page.wait_for_function("transition?.loaded",polling=50)
        page.evaluate("stepFrames(60)")
        assert page.evaluate("s.area")==shore
        if shore=="summer":click("nextShore")
    page.evaluate("stepFrames(3)")
    key("Escape")
    assert page.evaluate("s.area")=="road"
    for invalid in [b'no',b'{"data":0}',b'{"format":"wind.seasons.journey","revision":1,"progress":{"version":5}}',b'a'*3145729]:
        key("Escape")
        key("Escape")
        upload(invalid)
        assert page.locator('#travelControls').is_hidden()
        assert page.evaluate("s.area")=="road"
    load(content)
    assert '银杏水车坊' in page.locator('#travelStatus').inner_text()
    page.screenshot(path=out/"preview.jpg")
    click("keepTravel")
    assert page.evaluate("s.area")=="road"
    assert page.locator('#undoTravel').is_hidden()
    print('PASS export, old station, invalid data, large file, preview and cancel',flush=True)
    load(content)
    page.evaluate("""() => {
      window.originalWrite=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,val){
        if(key==='wind.seasons.dev.v2') throw new DOMException('blocked','QuotaExceededError');
        originalWrite.call(this,key,val);
      };
    }""")
    click("replaceTravel")
    assert "未载入" in page.locator("#travelStatus").inner_text()
    assert page.locator('#undoTravel').is_hidden()
    assert page.evaluate("JSON.parse(localStorage.getItem('wind.seasons.dev.v2')).area")=="road"
    page.keyboard.press("Shift")
    assert not page.locator("#saveWarning").is_hidden()
    page.evaluate("Storage.prototype.setItem=originalWrite;void 0")
    load(content)
    restore("mill")
    assert page.evaluate("s.wait.area==='summer' && !s.together && s.story.includes('fourLights') && s.posted.includes('樱花渡') && s.pictures.length===1 && s.birds.harvest===s.pictures[0].data")
    key('Escape')
    click('undoTravel')
    assert "春谷" in page.locator("#travelStatus").inner_text()
    restore("road")
    assert not errors,errors
    print('PASS storage failure, reload, guest progress, companion, bird, photo, undo',flush=True)
    page.close()
