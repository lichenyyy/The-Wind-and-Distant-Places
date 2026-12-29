"""Edit four scenic cards, deliver one in-game and export the stamped print."""
import os
from pathlib import Path
import struct
from roaming import OPEN
from browser import session, use_local_files
from record import CLOCK

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'postcards'
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
    if os.getenv('WIND_OFFLINE')=='1': use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda err:errors.append(err.stack))
    p.add_init_script(CLOCK.replace('frame*1000/60','frame*1000/15'))
    p.add_init_script("""if(!localStorage.getItem("wind.seasons.dev.v2"))
      localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        """ + OPEN + """,area:"mill",x:1758,story:["meet"],together:true,
        cards:["花窗里的湖","海上的门","月亮赶集","冻住的瀑布","樱花道路"],
        notes:{"没去过":{body:"未知地点"},"海上的门":{body:null,to:42},"樱花道路":{from:"<b>test</b>"}}
      }))""")
    run=p.evaluate
    key=p.keyboard.press
    def tick(n=1):
        run("n=>stepFrames(n)",n)
        assert not errors,errors
    def boot():
        p.wait_for_function('window.__windDebug?.().ready',polling=50)
        tick(4)
    def shot(name):
        p.screenshot(path=out/(name+'.jpg'),quality=94)
    def tap(selector):
        target=p.locator(selector)
        target.evaluate("el=>el.scrollIntoView({block:'nearest'})")
        b=target.bounding_box()
        assert b,selector
        p.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
        tick(2)
    def edit(number):
        tap('#collection button:nth-child('+str(number)+')')
        tap('#writeCard')
        p.wait_for_function("letterDesk.open && !letterExport.disabled",polling=50,timeout=10000)
        assert run("letterDesk.scrollWidth<=letterDesk.clientWidth")
    def download(name):
        with p.expect_download() as result:tap('#letterExport')
        f=out/(name+'.png')
        result.value.save_as(f)
        assert struct.unpack('>II',f.read_bytes()[16:24])==(1800,1200)
        return f.read_bytes()
    p.goto(url,timeout=120000)
    boot()
    assert run("Object.keys(s.notes).length")==1
    assert run("Postcards.restore({'春':{body:'春'.repeat(90)}},['春']).春.body.length")==60
    key("j")
    if os.getenv('WIND_OFFLINE')!='1':
        p.route('**/shores/glasshouse.webp*',lambda route:route.abort())
        tap('#collection button:first-child')
        tap('#writeCard')
        p.wait_for_function("letterDesk.open&&!letterRetry.hidden",polling=50)
        assert run("letterExport.disabled && letterPrint.hidden")
        p.locator('#letterBody').fill("花窗")
        p.unroute('**/shores/glasshouse.webp*')
        tap('#letterRetry')
        p.wait_for_function("!letterExport.disabled",polling=50)
        assert run("letterBody.value==='花窗'")
        tap('#letterCancel')
        assert run("!s.notes['花窗里的湖']")
        print("PASS missing image, retry with draft, cancel")
    edit(5)
    assert not p.locator('#letterDesk b').count()
    p.locator('#letterBody').fill("测试")
    p.keyboard.type('mapjef ')
    assert run("reading&&!mapping&&letterDesk.open")
    key('Escape')
    assert run("reading&&!letterDesk.open&&!s.notes['樱花道路'].body")
    for i,name in enumerate(['spring','summer','autumn','winter']):
        edit(i+1)
        p.locator('#letterBody').fill('风' * 59 + '🌸' + '雨')
        assert p.locator('#letterBody').input_value()=='风'*59+'🌸'
        p.locator('#letterTo').fill('时屿')
        p.locator('#letterFrom').fill('寻枝')
        p.locator('#letterBody').fill(["等春雨停下，我们就去花窗下找那条白船。","船开进石门时，记得帮我看看海的另一边。","桥洞里的月亮圆了，正好分你一半。","你听，水已经在赶往春天的路上。"][i])
        shot(name)
        data=download(name)
        if not i:before=data
        tap('#letterSave')
        assert run("!letterDesk.open && reading && Object.keys(s.notes).length")==i+2
    assert run("Object.keys(art).filter(Shores.wide).length<=3 && !!art.mill")
    print("PASS game shortcuts isolated, Unicode, cancel and four 1800 x 1200 prints")
    key("Escape")
    key("e")
    p.wait_for_function("visit?.preview==='ready'",polling=50)
    tick(38)
    assert "白船" in p.locator("#wish").inner_text()
    shot('mail')
    tap('#send')
    tick(38)
    assert run("s.posted[0]==='花窗里的湖'")
    key('Escape')
    tick(20)
    p.reload(timeout=120000)
    boot()
    assert run("JSON.stringify(s.notes)===JSON.stringify(Luggage.parse(Luggage.serialize(s),restoreJourney).notes)")
    key('j')
    assert "白船" in p.locator("#notes").inner_text()
    edit(1)
    assert p.locator('#letterTo').input_value()=='时屿'
    assert before!=download('posted')
    tap('#letterCancel')
    edit(2)
    for field in ['To','Body','From']:p.locator('#letter'+field).fill('')
    tap('#letterSave')
    assert run("!s.notes['海上的门'] && s.notes['花窗里的湖'].to==='时屿' && s.posted.length===1")
    print("PASS posting, journal, restore, portable notes, stamped copy and clear")
    p.close()
