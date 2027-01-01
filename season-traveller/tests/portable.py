"""Check the bytes shipped to the player using the actual import and backup UI."""
import json
import sys
import zipfile
from browser import session, use_local_files, ROOT
from record import CLOCK

if len(sys.argv)!=2 or ROOT.name!="dist":
    sys.exit("WIND_ROOT=dist python tests/portable.py <game.zip>")
with session() as (browser,url), zipfile.ZipFile(sys.argv[1]) as z:
    assert z.read('index.html')==(ROOT/'index.html').read_bytes() and z.testzip() is None
    p=browser.new_page(viewport={"width":1280,"height":720})
    use_local_files(p.context,url)
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    errors=[]
    p.on("pageerror",lambda e: errors.append(e.stack))
    key,ev=p.keyboard.press,p.evaluate
    def boot():
        p.wait_for_function("window.__windDebug?.().ready", polling=50,timeout=90000)
        ev("stepFrames(5)")
        assert ev("!navigator.onLine")
        assert not errors,errors
    def click(x):p.locator('#'+x).dispatch_event('click')
    p.goto(url)
    boot()
    key('Enter')
    ev('stepFrames(8)')
    key('f')
    ev('stepFrames(24)')
    files=sorted(x for x in z.namelist() if x.endswith('.json'))
    expected=['Seven-Day4-Sandbar.json','Seven-Day6-B.json','Seven-Day6-Explore.json','Seven-Day6.json']
    if "Seven-Day5-Fair.json" in files:expected.append("Seven-Day5-Fair.json")
    if "Seven-Day6-Tea.json" in files:expected.append("Seven-Day6-Tea.json")
    if "Seven-Day6-Ice.json" in files:expected.append("Seven-Day6-Ice.json")
    if "Seven-Day6-Bridge.json" in files:expected.append("Seven-Day6-Bridge.json")
    assert files==sorted(expected)
    for filename in files:
        data=z.read(filename)
        before=json.loads(data)['progress']['thread']
        key("Escape")
        with p.expect_file_chooser() as chooser:click('importTravel')
        chooser.value.set_files(dict(name=filename,mimeType='application/json',buffer=data))
        p.wait_for_function("!document.querySelector('#travelControls').hidden",polling=40)
        with p.expect_navigation(timeout=120000):click("replaceTravel")
        boot()
        if filename=='Seven-Day4-Sandbar.json':
            assert ev("s.thread.day===4 && s.together && Sandbar.walking(s) && !s.guide")
            assert ev("s.thread.face")==before["face"] and before["face"]
            assert ev("document.getElementById('discovery').hidden")
            ev("stepFrames(75)")
            assert ev("!document.getElementById('discovery').hidden && !Seven.open(s,'autumn')")
            p.locator("#discovery").dispatch_event("click")
            assert ev("Director.active?.item.id==='H5-water' && Director.active.index===1")
            key("Escape")
            ev("stepFrames(3)")
            print("PASS",filename,"day 4, companion, shoal and portrait")
            continue
        if filename=="Seven-Day5-Fair.json":
            assert ev("s.area==='fair' && s.together && s.thread.day===5 && nearby().id==='chestnuts'")
            assert ev("Seven.current(s).id==='A4-bag' && s.thread.notebook.holder==='shiyu' && !Seven.open(s,'winter')")
            assert ev("s.thread.choices.first")==before["choices"]["first"]
            key("e")
            ev("stepFrames(8)")
            assert ev("Director.active?.beat.art==='queue' && s.thread.choices.nut==null")
            key("Escape")
            ev("stepFrames(3)")
            assert ev("!Director.active && !s.thread.sections.includes('A4-bag')")
            print("PASS",filename,"fair, no chestnut chosen, leave")
            continue
        if filename=="Seven-Day6-Tea.json":
            assert ev("s.area==='winter' && s.together && nearby().id==='stove' && Seven.current(s).id==='W1'")
            assert ev("s.thread.choices.first===10 && s.thread.choices.approach==null && s.thread.day===6")
            assert ev("s.thread.letter.photo")==before["letter"]["photo"]
            key("e")
            ev("stepFrames(4)")
            key("f")
            ev("stepFrames(4)")
            assert ev("Director.active.beat.away && s.thread.beat===20 && document.querySelector('#beatConfirm').disabled")
            key("Escape")
            ev("stepFrames(3)")
            assert ev("!Director.active && !Seven.has(s,'W1') && s.thread.choices.approach==null")
            print("PASS",filename,"tea stall, eleventh card, leave")
            continue
        if filename=="Seven-Day6-Bridge.json":
            assert ev("s.area==='fair' && s.together && nearby().id==='moonBridge' && !Seven.open(s,'peak')")
            assert ev("s.thread.tomorrow===7 && !s.thread.dates.includes('R7') && s.thread.choices.moon==null")
            assert ev("s.thread.letter.photo")==before["letter"]["photo"]
            key("e")
            ev("stepFrames(16)")
            assert ev("Director.active?.item.id==='R7' && Director.active.beat.art==='moonAsk'")
            key("e")
            ev("stepFrames(4)")
            assert ev("Director.active.beat.key==='moon' && Director.active.slot===0")
            key("Escape")
            ev("stepFrames(3)")
            assert ev("!Director.active && s.thread.choices.moon==null")
            print("PASS",filename,"bridge, choice and leave")
            continue
        if filename=="Seven-Day6-Ice.json":
            assert ev("s.together && s.area==='falls' && Seven.current(s).id==='W4' && nearby().id==='iceCurtain'")
            assert ev("s.thread.choices.lean==null && !s.holding && !Seven.open(s,'peak')")
            assert ev("s.thread.letter.photo")==before["letter"]["photo"]
            key("e")
            ev("stepFrames(3)")
            assert ev("Director.active?.beat.key==='draw'")
            key("Escape")
            ev("stepFrames(3)")
            assert ev("!Director.active && !s.thread.done.includes('W4')")
            print("PASS",filename,"ice rail, free choice, checkpoint")
            continue
        assert ev("s.area==='winter' && s.thread.tomorrow===7 && s.thread.day===6 && s.together && s.thread.pages.length===4 && !Seven.open(s,'peak') && !mountainSaved()")
        assert ev('s.thread.letter.photo')==before['letter']['photo']
        assert len(ev("s.thread.dates"))==(0 if 'Explore' in filename else 8)
        assert ev('s.thread.choices.first')==before['choices']['first']
        key("j")
        ev('stepFrames(2)')
        # The ceramic tile story can remain on this shelf after R1–R8.
        pending=ev("""()=>{
          const shelf=[...document.querySelectorAll('#chapters details')]
            .find(item=>item.querySelector('summary')?.textContent==='回去看看');
          const entries=[...shelf.querySelectorAll('button.sideCard')].map(el=>el.textContent);
          return Seven.extras.filter(it=>/^R[1-8]$/.test(it.id) && entries.includes(it.name)).map(it=>it.id);
        }""")
        print("remaining dates",filename,pending)
        assert len(pending)==(8 if 'Explore' in filename else 0)
        click("mainGoal")
        if 'Explore' in filename:
            ev("""()=>{window.realWrite=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
              if(k.endsWith('.mountain'))throw new DOMException('quota','QuotaExceededError');
              return realWrite.call(this,k,v)}}""")
            key("e")
            assert ev("s.thread.day===6 && document.getElementById('beatTitle').textContent==='保存同行旅程'")
            with p.expect_download() as d:
                p.locator("#beats button").nth(1).dispatch_event("click")
            assert json.loads(d.value.path().read_bytes())['progress']['thread']['day']==6
            ev('()=>{Storage.prototype.setItem=realWrite}')
            key('e')
            key('j')
            click("mainGoal")
        key('e')
        ev('stepFrames(4)')
        assert ev("s.thread.day===7 && Seven.open(s,'peak') && mountainSaved()")
        assert ev("JSON.parse(localStorage.getItem(K+'.mountain')).progress.thread.choices.first")==before['choices']['first']
        assert not errors,errors
        print("PASS",filename, len(before['dates']),"dates, photo, day 6 backup, playable day 7")
