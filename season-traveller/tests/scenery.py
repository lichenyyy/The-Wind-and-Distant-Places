"""Watch actual canvas pixels as well as game state around the station."""
import os
from browser import session, use_local_files
from record import CLOCK

# Simulate discarding the contents of detached DOM canvases, leaving the JS
# cache keys intact. This reproduced the reported 640-unit gaps in 187e2ff.
DISCARD = """(() => {
  const seen = new Set(), create = document.createElement.bind(document);
  document.createElement = function(name, ...args) {
    const node = create(name, ...args);
    if (name === 'canvas') seen.add(node);
    return node;
  };
  window.discard = () => {
    for (const node of seen)
      if (!node.isConnected && node.width >= 640) node.width = node.width;
  };
})()"""

# Include both ends of the screen. Allow scattered petals, shoes and shadows.
ROAD = """() => {
  const c = document.getElementById('view'), scale = c.width / 1280;
  const row = c.getContext('2d').getImageData(0, Math.round(602 * scale), c.width, 1).data;
  let blue = 0;
  for (let i=0; i<row.length; i+=4)
    if (row[i+2] > row[i]+30 && row[i+1] > row[i]+20) blue++;
  return blue / c.width;
}"""

# Test the left and right back slats of the actual bench, clear of the actor.
BENCH = """() => {
  const c = document.getElementById('view'), scale = c.width / 1280;
  return [1065, 1158].map(x => {
    const region = c.getContext('2d').getImageData(Math.round(x * scale),
      Math.round(506 * scale), Math.round(16*scale), Math.round(21*scale)).data;
    let wood = 0;
    for (let i=0; i<region.length; i+=4)
      if (region[i] > region[i+1]+21 && region[i] > region[i+2]+24) wood++;
    return wood*4 / region.length;
  });
}"""


def load(browser, url, x, fallback=False):
    page = browser.new_page(viewport={'width':1280,'height':720})
    if os.getenv('WIND_OFFLINE') == '1':
        use_local_files(page.context, url)
    page.add_init_script(CLOCK)
    page.add_init_script(DISCARD)
    page.add_init_script("localStorage.setItem('wind.seasons.dev.v2', JSON.stringify({version:4,x:%d,story:['meet']}))" % x)
    if fallback:
        page.add_init_script("window.OffscreenCanvas=undefined")
    page.goto(url)
    page.wait_for_function('window.__windDebug?.().ready', polling=40)
    page.evaluate("stepFrames(4)")
    return page


def ground(page):
    page.evaluate("discard(); stepFrames(2)")
    gap = page.evaluate(ROAD)
    assert gap < 0.03, (gap, page.evaluate('__windDebug().cam'))


def platform(page):
    ground(page)
    slats = page.evaluate(BENCH)
    assert min(slats) > 0.62, slats
    return slats


def street(browser, url, fallback):
    page = load(browser, url, 2627, fallback)
    keys = page.keyboard
    ground(page)
    keys.down('Shift')
    keys.down('d')
    for _ in range(11):
        page.evaluate('stepFrames(18)')
        ground(page)
    keys.up('d')
    keys.up('Shift')
    page.evaluate('stepFrames(24)')
    assert page.evaluate('__windDebug().near') == 'platform'
    platform(page)
    keys.press('e')
    page.evaluate('stepFrames(120)')
    assert page.evaluate('__windDebug().visit?.stage') == 'stay'
    for quality in ('high', 'low'):
        keys.press('Space')
        page.select_option('#quality', quality)
        keys.press('Escape')
        keys.press('j')
        keys.press('Escape')
        print('Bench', quality, platform(page), 'fallback', fallback, flush=True)
    keys.press('Escape')
    page.evaluate('stepFrames(60)')
    platform(page)
    page.close()


# Locate the cream band above the passenger windows. Neither the sim state
# nor drawImage bounds would tell us if an opaque station was hiding the car.
BAND = """() => {
  const c = document.getElementById('view'), scale = c.width/1280;
  const pixels = c.getContext('2d').getImageData(0, Math.round(372*scale), c.width, 1).data;
  const xs=[];
  for(let x=40; x<808; x++) {
    const i = 4*Math.round(x*scale), r=pixels[i];
    if (r>150 && r>pixels[i+1]+14 && r>pixels[i+2]+29) xs.push(x);
  }
  return [xs.length, xs[10], xs.at(-11)];
}"""


def train(browser, url):
    page = load(browser, url, 3460)
    keys = page.keyboard
    keys.press('e')
    current = 0

    def shot(frame, state):
        nonlocal current
        page.evaluate('n=>stepFrames(n)', frame-current)
        current = frame
        assert page.evaluate('__windDebug().train') == state
        return page.evaluate(BAND)

    first = shot(72, 'arriving')
    entering = shot(133, 'arriving')
    middle = shot(187, 'arriving')
    parked = shot(304, 'stopped')
    assert first[0] < 35 and 130 < entering[0] < 310 and 365 < middle[0] < 515
    assert parked[0] > 540 and parked[1] < 127 and parked[2] > 663, parked
    keys.press('Space')
    page.select_option('#quality','high')
    high = page.evaluate(BAND)
    assert high[0] > 540 and high[1] < 127 and high[2] > 663, high
    page.select_option('#quality','low')
    keys.press('Escape')
    leaving = shot(660, 'departing')
    gone = shot(800, 'away')
    assert 230 < leaving[0] < 490 and leaving[1] > 340 and gone[0] < 35, (leaving,gone)
    print('Window trim visible, 720p', first, entering, middle, parked, leaving, gone,
          '1080p stop', high, flush=True)
    page.close()


with session() as (browser, url):
    train(browser, url)
    for fallback in (False, True):
        street(browser, url, fallback)
