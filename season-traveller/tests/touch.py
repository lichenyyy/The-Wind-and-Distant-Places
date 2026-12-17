"""Landscape touch input, save restoration and the separate childhood viewer."""
import os
from pathlib import Path
from browser import session

with session() as (browser, url):
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""if (!localStorage.getItem('wind.seasons.dev.v2')) {
      localStorage.setItem('wind.seasons.dev.v2', JSON.stringify({
        version:4, x:319, area:"square", story:["meet"], together:false,
        wait:{area:"quay", x:800}
      }));
    }""")
    page.goto(url)
    ready = 'window.__windDebug?.().ready'
    page.wait_for_function(ready)
    page.locator("#company").tap()
    page.wait_for_function("__windDebug().together && __windDebug().wait.area==='square'")
    page.reload()
    page.wait_for_function(ready)
    assert page.evaluate("__windDebug().together && __windDebug().near==='tea'")
    page.locator("#discovery").tap()
    page.wait_for_function("__windDebug().visit?.time>3.4")
    out = Path(os.getenv("WIND_TEST_OUT", "test-output"))
    out.mkdir(exist_ok=True, parents=True)
    page.screenshot(path=str(out/"touch-tea.png"))
    assert 0.79 < page.evaluate("__windDebug().visit.clock/__windDebug().visit.time") < 0.84
    page.locator('#exitText').tap()
    page.wait_for_function("!__windDebug().visit")
    page.locator("#company").tap()
    assert not page.evaluate("__windDebug().together")
    page.goto(url.replace("index.html","childhood.html"))
    page.wait_for_function("atlas.naturalWidth===1536")
    for name in ("wave", "walk", "run", "nod", "idle"):
        button = page.locator(f'[data-action="{name}"]')
        button.tap()
        assert button.get_attribute("aria-pressed") == "true"
        page.wait_for_timeout(350)
        page.screenshot(path=str(out/f'child-{name}.png'))
    page.locator("#hold").tap()
    time = page.evaluate("time")
    page.wait_for_timeout(100)
    assert page.evaluate("time")==time
    page.locator("#hold").tap()
    page.wait_for_function("time>0.5")
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    print("PASS touch: remote follow, reload, sit, leave, wait and all childhood actions")
