"""Optional browser smoke checks. Use a working Chromium with Playwright for Python."""
import argparse, re, shutil, time
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:3000/')
parser.add_argument('--out', type=Path, default=Path('../work/browser'))
parser.add_argument('--mobile', action='store_true')
parser.add_argument('--offline', type=Path)
args = parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':390,'height':844} if args.mobile else {'width':1080,'height':675},
        is_mobile=args.mobile,has_touch=args.mobile,accept_downloads=True)
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    start=time.time()
    def log(*items):
        print(round(time.time()-start,2),*items,flush=True)
    def shot(name):
        page.screenshot(path=args.out/(name+'.jpg'),quality=91,animations='disabled')
        log(name)
    def click(s): page.locator(s).click()
    def key(s): page.keyboard.press(s)
    def wait(s): page.locator(s).wait_for(state='visible')
    def position():
        return page.locator('#you').evaluate('(e)=>[parseFloat(e.style.left),parseFloat(e.style.top),e.style.transform]')
    def to_place(name):
        key('m');wait('#map')
        page.get_by_role('button',name=name,exact=True).click()
        click('[data-action=travel]')
        page.locator('#map').wait_for(state='hidden')
        page.wait_for_timeout(650)
    if args.offline:
        page.context.set_offline(True)
        page.set_content(args.offline.read_text(encoding='utf-8'))
    else:
        page.goto(args.url)
    page.locator('#loading').wait_for(state='hidden')
    log('initial load',errors)
    assert not errors,errors
    if args.mobile:
        shot('mobile')
        page.locator('[data-action=map]').first.tap()
        wait('#map');shot('mobile-map')
        page.locator('#map .close').tap()
        page.locator('[data-action=photo]').first.tap()
        wait('#shutter');shot('mobile-camera')
        page.locator('#shutter').tap()
        wait('#print')
        assert page.locator('#print').evaluate('(e)=>e.naturalWidth')>0
    else:
        shot('initial')
        click('[data-action=sound]')
        assert page.locator('[data-action=sound]').get_attribute('aria-label')=='关闭声音'
        key('p');wait('#pause');shot('settings')
        key('Escape');key('m');wait('#map')
        before=position();shot('map')
        key('Escape')
        page.keyboard.down('w');page.wait_for_timeout(1370);page.keyboard.up('w')
        page.mouse.move(400,310);page.mouse.down();page.mouse.move(470,327,steps=4);page.mouse.up()
        page.wait_for_timeout(580);key('m');wait('#map');after=position()
        log('walk/turn',before,after)
        assert before[1]>after[1] and before[2]!=after[2]
        key('Escape')
        to_place('澄镜湖');key('m');wait('#map')
        at_pier=position()
        assert abs(at_pier[1]-65.116)<.2,at_pier
        key('Escape');key('h');shot('lake');key('h')
        key('t');click('[data-weather="3"]');shot('rain')
        click('[data-weather="0"]');click('[data-time="17.73"]');key('Escape')
        to_place('樱花坡道');key('c');wait('#shutter');click('[data-action=grid]')
        click('[data-action=in]');click('[data-action=filter]')
        assert page.locator('#zoom').inner_text()=='60°'
        page.keyboard.down('e');page.wait_for_timeout(550);page.keyboard.up('e')
        shot('camera');key('Space');wait('#print')
        page.wait_for_function('document.querySelector("#print").naturalWidth > 0')
        with page.expect_download() as download:
            click('#download')
        path=args.out/'shot.png'
        download.value.save_as(path)
        assert path.read_bytes().startswith(b'\x89PNG') and path.stat().st_size>90000
        log('saved PNG',path.stat().st_size)
        shot('postcard')
        key('Escape');key('c');wait('#location')
        to_place('钟楼广场');key('t');click('[data-time="21"]');key('Escape');key('h')
        page.wait_for_timeout(500);shot('town-night')
    assert not errors, errors
    log('OK')
    browser.close()
