"""Play a new game using a single contact only, including the first step after credits."""
import os
from pathlib import Path
from browser import session, use_local_files
from record import CLOCK

out = Path(os.getenv('WIND_TEST_OUT', 'test-output'))/'onehand'
out.mkdir(exist_ok=True, parents=True)
with session() as (browser, url):
    p = browser.new_page(viewport={'width':844,'height':390}, is_mobile=True,
                         has_touch=True, reduced_motion="reduce")
    if os.getenv('WIND_OFFLINE') == '1':
        use_local_files(p.context, url)
    errors=[]
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/13'))
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50,timeout=90000)
    ev=p.evaluate
    def step(n=1):
        ev("n=>stepFrames(n)", n)
        assert not errors,errors
    def shot(name):
        p.screenshot(path=out/(name+'.jpg'),quality=92)
    def tap(selector):
        button=p.locator(selector)
        assert button.count()==1,selector
        x,y,hit=button.evaluate("""el=>{
          const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
          const at=document.elementFromPoint(x,y);
          return [x,y,at && el.contains(at) ? 'ok' : at?.outerHTML.slice(0,100)];
        }""")
        assert hit=='ok',(selector,x,y,hit)
        p.touchscreen.tap(x,y)
        step()
    def arrive():
        for _ in range(100):
            if ev("!transition && !following"):break
            step(12)
            if ev("!!transition"):p.wait_for_timeout(50)
        assert ev("!transition && !following")
        step(2)
    def enter():
        tap('#book')
        tap('#mainGoal')
        assert ev("!!s.guide")
        for _ in range(15):
            if ev("nearby()?.id===s.guide && Guide.resolve(s.guide,s).area===s.area"):break
            tap('#follow')
            arrive()
        assert ev("nearby()?.id===s.guide")
        tap('#discovery')
    def play(node):
        assert ev("Director.active?.item?.id")==node,node
        for _ in range(130):
            state=ev("""()=>{const f=Director.active;
              if(!f||f.menu)return null;
              return [f.item.id,f.beat.key,f.beat.target,f.beat.art,f.index]}""")
            if not state:return
            name,key,target,art,i=state
            if target is not None:tap('#beats button:nth-child(3)')
            if key=='consent':tap('#beats button:nth-child(2)')
            if key in ('window','wet','lean','photo','first','private'):
                if key=='first':
                    for _ in range(3):tap('#beats button:nth-child(3)')
                shot(key)
            if ev("!document.getElementById('beatSkip').hidden"):
                tap('#beatSkip')
            else:
                tap('#beatConfirm')
            if name=='F4' and art=='packLetter':
                assert ev("s.thread.letter.status==='carried' && s.together")
        raise AssertionError(state)
    def proceed():
        tap('#beats button:first-child')
        arrive()
    def journey():
        step(3)
        assert ev("matchMedia('(pointer:coarse)').matches && !!opening")
        tap('#startIntro')
        step(6)
        tap('#skipIntro')
        step(20)
        for stop in ['shop','xu','station','summit']:
            enter()
            step(27)
            if stop=='shop':
                tap('#accept')
                step(41)
            if stop=='station':
                for _ in range(65):
                    if ev("visit?.parked"):break
                    step(12)
            if ev('visit?.verse'):tap('#closeVerse')
            elif ev('visit?.seq'):tap('#skip')
            step(18)
            if ev('mapping'):tap('#closeMap')
            elif ev('!!visit'):tap('#leave')
            step(17)
            if stop=='station':tap('#company')
            print("PASS",stop,flush=True)
        for node in ['S2','S3','S4-bridge','S4','S5-ticket','S5','H1','H2','H3','H4',
                     'H5-water','H5','A1','A2','A3','A4-bag','A4','A5','W1','W2',
                     'W3','W4-hut','W4','W5','W6-hut','W6','F1']:
            enter()
            if node=='F1':tap('#beats button:nth-child(2)')
            play(node)
            if node=='H5-water':
                assert ev('Sandbar.walking(s)')
                step(62)
                tap('#discovery')
                play(node)
            if node in ('S3','S5','H3','H5','A5','W5'):proceed()
            print('PASS',node,flush=True)
        assert ev("s.thread.ending==='creditsDone' && !s.thread.firstStep")
        touch=p.context.new_cdp_session(p)
        touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=160,y=240)]))
        step(15)
        touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        step(8)
        assert ev("s.thread.day===7 && s.thread.pages.length===4 && s.thread.firstStep && !s.together && !s.pictures.length && s.thread.done.at(-1)==='F5'")
        print("PASS single touch, day 1 to day 7 with four memories and solo first step")
    try:
        journey()
    except Exception:
        print(ev("[s.area,s.guide,nearby()?.id,visit?.seq,Director.active?.item?.id,Director.active?.index,document.body.innerText.slice(0,300)]"))
        shot('blocked')
        raise
