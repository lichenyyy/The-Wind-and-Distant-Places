"""Manual/local regression test: pip install playwright, playwright install chromium, python tests/check.py.
Optional CHROMIUM_PATH sets the installed Chromium binary. The project needs no runtime dependencies.
"""
import json, os, pathlib, tempfile, threading, functools, http.server, time, base64
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/index.html'
output=pathlib.Path(os.environ.get('WIND_TEST_OUT',tempfile.mkdtemp(prefix='wind-check-')));output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**opts)
    page=browser.new_page(viewport={'width':1280,'height':720},accept_downloads=True)
    errors=[]; failures=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.on('requestfailed',lambda r:failures.append(r.url))
    offline=os.environ.get('WIND_OFFLINE')=='1'
    page.goto((root/'index.html').as_uri() if offline else url,wait_until='load',timeout=15000)
    page.wait_for_function('window.__windDebug && window.__windDebug().ready',timeout=15000)
    state=lambda:page.evaluate('window.__windDebug()')
    assert state()['assets']==18 and not state()['errors'],state()
    page.wait_for_timeout(700);page.screenshot(path=str(output/'01-birth.png')); print('loaded',state())
    page.keyboard.press('e');assert '樱花道路' in state()['cards'];print('discovery PASS')
    page.wait_for_function('Object.values(__windDebug().sound).every(m=>m.time>0 && !m.error)')
    page.keyboard.down('d');page.keyboard.down('Shift');page.wait_for_timeout(3200);page.keyboard.up('Shift');page.keyboard.up('d');page.wait_for_timeout(250)
    assert state()['x']>950,state(); page.screenshot(path=str(output/'02-road.png'));print('run PASS',state()['x'])
    # Continue walking toward lakeside, with conservative timeout for slow machines.
    page.keyboard.down('d');page.keyboard.down('Shift')
    page.wait_for_function('window.__windDebug().x >= 1840',timeout=12000);page.keyboard.up('d');page.keyboard.up('Shift');page.wait_for_timeout(300)
    page.keyboard.press('e');assert '湖滨观景点' in state()['cards'],state();page.screenshot(path=str(output/'03-lake.png'));print('lake PASS')
    page.keyboard.press('Escape');assert state()['paused'];before=state()['x'];page.keyboard.down('d');page.wait_for_timeout(250);page.keyboard.up('d');assert state()['x']==before
    page.check('#mute');assert all(s['paused'] for s in state()['sound'].values())
    page.uncheck('#mute')
    page.locator('#music').fill('50');page.wait_for_timeout(450)
    assert abs(state()['sound']['music']['volume']-.21)<.01
    assert state()['sound']['ambience']['volume']>0
    print('audio PASS',state()['sound'])
    page.select_option('#quality','high');assert page.locator('#view').get_attribute('width')=='1920';page.click('#resume');assert not state()['paused'];print('pause/quality PASS')
    page.set_viewport_size({'width':1920,'height':1080});page.wait_for_timeout(600);page.screenshot(path=str(output/'04-high.png'))
    page.keyboard.press('p');assert state()['photoMode'] and page.locator('#hud').is_hidden();
    with page.expect_download(timeout=10000) as d:page.keyboard.press('Space')
    path=output/'photo.png';d.value.save_as(str(path));assert path.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n';print('photo PASS',path.stat().st_size)
    page.keyboard.press('Escape');assert not state()['photoMode'];
    page.reload(wait_until='load')
    page.wait_for_function('window.__windDebug && window.__windDebug().ready')
    assert state()['quality']=='high' and '湖滨观景点' in state()['cards'] and abs(state()['x']-before)<5,state()
    assert page.input_value('#music')=='50'
    print('persistent save PASS')
    # Corrupt after pagehide saves and before the new document reads the save.
    page.add_init_script("localStorage.setItem('wind.seasons.dev.v2','{bad')")
    page.reload()
    page.wait_for_function('window.__windDebug && window.__windDebug().ready');assert state()['x']==400 and state()['quality']=='low';print('malformed save PASS')
    assert not errors,errors;assert not failures,failures;print('console/network PASS',json.dumps({'errors':errors,'failures':failures,'output':str(output)},ensure_ascii=False));browser.close()
server.shutdown()
