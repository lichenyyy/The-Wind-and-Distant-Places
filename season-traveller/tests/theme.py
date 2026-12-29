"""A missing destination track must leave the lake track audible until retry."""
import os
from roaming import OPEN
from browser import session

if os.getenv("WIND_OFFLINE")=="1":
    print("SKIP HTTP failure injection for embedded tracks")
    raise SystemExit
with session() as (browser,url):
    page=browser.new_page()
    errors=[]
    page.on("pageerror", lambda e: errors.append(e.stack))
    page.add_init_script("localStorage.setItem('wind.seasons.dev.v2', JSON.stringify({" + OPEN + ",area:'road',x:400,story:['meet']}))")
    page.route('**/audio/summer.ogg*',lambda r:r.abort())
    page.goto(url)
    page.wait_for_function('window.__windDebug?.().ready')
    def arrive(n,area):
        page.keyboard.press('m')
        page.keyboard.press(n)
        page.wait_for_function("a=>!__windDebug().transition && __windDebug().area===a",arg=area)
    arrive("2","summer")
    page.wait_for_function("!!__windDebug().sound.summer?.error && __windDebug().sound.piano.volume>.29")
    page.unroute('**/audio/summer.ogg*')
    arrive("1","road")
    arrive("2","summer")
    page.wait_for_function("__windDebug().sound.summer.volume>.29 && !__windDebug().sound.summer.error")
    print("PASS unavailable score, fallback and retry")
    assert not errors,errors
    page.close()
