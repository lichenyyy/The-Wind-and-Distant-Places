"""Check contact cues, regional ambience and freeze/mute controls."""
import os
from pathlib import Path
from browser import session, use_local_files

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "footsteps"
out.mkdir(exist_ok=True, parents=True)
with session() as (browser, url):
    page = browser.new_page(viewport={"width":1280, "height":720})
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack))
    if os.getenv('WIND_OFFLINE') == '1':
        use_local_files(page.context,url)
    page.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',
      JSON.stringify({version:5, thread:{day:7,done:"S1 S2 S3 S4 S5 H1 H2 H3 H4 H5 A1 A2 A3 A4 A5 W1 W2 W3 W4 W5 W6".split(" ")}, area:'road', x:400, story:['meet'],together:true}))""")
    page.goto(url, timeout=90000)
    page.wait_for_function("window.__windDebug?.().ready")
    keys = page.keyboard
    def state():
        assert not errors, errors
        return page.evaluate('__windDebug()')
    def arrive(n,area):
        if n=='1':
            arrive('3','autumn')
            arrive('2','summer')
        keys.press('m')
        keys.press(n)
        page.wait_for_function("a=>!__windDebug().transition && __windDebug().area===a",arg=area)
        assert state()['effects']['terrain']==area
    def run(quiet):
        old=state()['effects']['contacts']
        keys.down('d')
        page.wait_for_function('x=>__windDebug().x>x+185',arg=state()['x'])
        keys.up('d')
        page.wait_for_function("__windDebug().motion.state==='idle'")
        count=state()['effects']['contacts']-old
        assert (count==0 if quiet else 2<=count<=18),count
    run(False)
    assert all(name not in state()['sound'] for name in ('summer','autumn','winter'))
    titles = dict(road='花落听风', summer='白帆摇夏', autumn='麦田慢车', winter='雪灯未眠')
    for n,area in [('2','summer'),('3','autumn'),('4','winter'),('1','road')]:
        arrive(n,area)
        windy = area in ['winter','autumn']
        assert state()['effects']['breeze']==windy
        run(False)
        track='music' if area=='road' else area
        page.wait_for_function("id=>{const t=__windDebug().sound[id];return t && !t.error && !t.paused && t.time>0 && Math.abs(t.volume-.30)<.001}",arg=track,timeout=12000)
        page.wait_for_function("id=>['music','piano','summer','autumn','winter'].every(k=>id===k || !__windDebug().sound[k]?.volume)",arg=track,timeout=9000)
        keys.press('Escape')
        assert titles[area] in page.locator('#panel .kicker').inner_text()
        assert all(v['paused'] and not v['volume'] for v in state()['sound'].values())
        assert not state()['effects']['breeze']
        page.locator("#mute").check()
        keys.press('Escape')
        run(True)
        assert not state()['sound'][track]['volume']
        keys.press('Escape')
        page.locator("#mute").uncheck()
        keys.press('Escape')
        assert state()['effects']['breeze']==windy
        if area=='winter':
            run(False)
            page.wait_for_timeout(1000)
            page.screenshot(path=out/'snow.png')
            assert state()['sound']['ambience']['volume'] == 0
        print("PASS",area,"stride contact, pause, mute, restore",flush=True)
    assert not errors,errors
