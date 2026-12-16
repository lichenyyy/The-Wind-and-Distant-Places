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
    html=(root/'index.html').read_text(encoding='utf-8')
    if offline:
        # No navigation or network access in this mode. Inline the identical WebP bytes and provide
        # an explicit in-memory mock of localStorage (not a test of browser persistence).
        uris={x.stem:'data:image/webp;base64,'+base64.b64encode(x.read_bytes()).decode('ascii') for x in (root/'assets/art').glob('*.webp')}
        html=html.replace("'assets/art/'+n+'.webp'",'('+json.dumps(uris)+')[n]')
        pre="<script>window.__store={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>window.__store[k]??null,setItem:(k,v)=>window.__store[k]=String(v)}});</script>"
        html=html.replace('<script>\n',pre+'<script>\n',1)
        page.set_content(html,wait_until='load',timeout=15000)
    else: page.goto(url,wait_until='load',timeout=15000)
    page.wait_for_function('window.__windDebug && window.__windDebug().ready',timeout=15000)
    state=lambda:page.evaluate('window.__windDebug()')
    assert state()['assets']==18 and not state()['errors'],state()
    page.wait_for_timeout(700);page.screenshot(path=str(output/'01-birth.png')); print('loaded',state())
    page.keyboard.press('e');assert '樱花道路' in state()['cards'];print('discovery PASS')
    page.keyboard.down('d');page.keyboard.down('Shift');page.wait_for_timeout(3200);page.keyboard.up('Shift');page.keyboard.up('d');page.wait_for_timeout(250)
    assert state()['x']>950,state(); page.screenshot(path=str(output/'02-road.png'));print('run PASS',state()['x'])
    # Continue walking toward lakeside, with conservative timeout for slow machines.
    page.keyboard.down('d');page.keyboard.down('Shift')
    page.wait_for_function('window.__windDebug().x >= 1840',timeout=12000);page.keyboard.up('d');page.keyboard.up('Shift');page.wait_for_timeout(300)
    page.keyboard.press('e');assert '湖滨观景点' in state()['cards'],state();page.screenshot(path=str(output/'03-lake.png'));print('lake PASS')
    page.keyboard.press('Escape');assert state()['paused'];before=state()['x'];page.keyboard.down('d');page.wait_for_timeout(250);page.keyboard.up('d');assert state()['x']==before
    page.select_option('#quality','high');assert page.locator('#view').get_attribute('width')=='1920';page.click('#resume');assert not state()['paused'];print('pause/quality PASS')
    page.set_viewport_size({'width':1920,'height':1080});page.wait_for_timeout(600);page.screenshot(path=str(output/'04-high.png'))
    page.keyboard.press('p');assert state()['photoMode'] and page.locator('#hud').is_hidden();
    with page.expect_download(timeout=10000) as d:page.keyboard.press('Space')
    path=output/'photo.png';d.value.save_as(str(path));assert path.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n';print('photo PASS',path.stat().st_size)
    page.keyboard.press('Escape');assert not state()['photoMode'];
    if offline:
        raw=page.evaluate('window.__store');page.close();page=browser.new_page(viewport={'width':1920,'height':1080},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.replace('window.__store={}', 'window.__store='+json.dumps(raw)),wait_until='load')
    else:page.reload(wait_until='load');
    page.wait_for_function('window.__windDebug && window.__windDebug().ready');assert state()['quality']=='high' and '湖滨观景点' in state()['cards'] and abs(state()['x']-before)<5,state();print('mock save/restore PASS' if offline else 'persistent save PASS')
    # malformed storage recovery
    page.evaluate("localStorage.setItem('wind.seasons.dev.v2','{bad')");
    if offline:
        raw=page.evaluate('window.__store');page.close();page=browser.new_page(viewport={'width':1920,'height':1080},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.replace('window.__store={}', 'window.__store='+json.dumps(raw)),wait_until='load')
    else:
        # The outgoing page saves on pagehide. Inject corruption at document start,
        # after that save and before the incoming game reads localStorage.
        page.add_init_script("localStorage.setItem('wind.seasons.dev.v2','{bad')")
        page.reload()
    page.wait_for_function('window.__windDebug && window.__windDebug().ready');assert state()['x']==400 and state()['quality']=='low';print('malformed save PASS')
    assert not errors,errors;assert not failures,failures;print('console/network PASS',json.dumps({'errors':errors,'failures':failures,'output':str(output)},ensure_ascii=False));browser.close()
server.shutdown()
