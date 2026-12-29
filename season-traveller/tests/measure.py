"""Chromium requestAnimationFrame intervals while running the original path."""
import json
import os
from browser import session

MEASURE = """ms => new Promise(resolve => {
  const intervals = [], x0 = __windDebug().x;
  let start, previous;
  function sample(t) {
    if(start == null)start=t;
    else intervals.push(t-previous);
    previous=t;
    if(t-start<ms)return requestAnimationFrame(sample);
    intervals.sort((a,b)=>a-b);
    const pct=q=> +intervals[Math.ceil(q*intervals.length)-1].toFixed(2);
    resolve({seconds:+((t-start)/1000).toFixed(3),
      frames:intervals.length, fps:+(intervals.length*1000/(t-start)).toFixed(1),
      p50_ms:pct(.5), p95_ms:pct(.95), p99_ms:pct(.99),
      over50ms:intervals.filter(dt=>dt>50.1).length,
      from:Math.round(x0),to:Math.round(__windDebug().x)});
  }
  requestAnimationFrame(sample);
})"""

with session() as (browser, url):
    for quality, w, h in [('low',1280,720),('high',1920,1080)]:
        page = browser.new_page(viewport={'width':w,'height':h})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
        # Select the resolution before navigation. The player starts from the real spawn point.
        if quality=='high':
            page.add_init_script("localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({x:400,quality:'high'}))")
        page.goto(url)
        page.wait_for_function('window.__windDebug?.().ready')
        assert page.evaluate('document.querySelector("canvas").height') == h
        result = {'height':h, 'ready_ms':page.evaluate(
            "Math.round(performance.getEntriesByName('spring-ready')[0]?.startTime ?? performance.now())")}
        result['decoded_mib']=page.evaluate("Math.round(Object.values(art).reduce((a,im)=>a+im.width*im.height*4,0)/104857.6)/10")
        page.keyboard.press('Enter')
        result['prologue'] = page.evaluate(MEASURE, 7100)
        page.keyboard.press('f')
        page.wait_for_timeout(900)
        page.keyboard.down('Shift')
        page.keyboard.down('d')
        result['run'] = page.evaluate(MEASURE, int(os.getenv('WIND_RUN_MS','10500')))
        page.keyboard.up('d')
        page.keyboard.up('Shift')
        page.wait_for_timeout(800)
        result['still'] = page.evaluate(MEASURE,3000)
        assert not errors and not page.evaluate('__windDebug().errors'),errors
        print(json.dumps(result),flush=True)
        page.close()

        if os.getenv("WIND_ROAD_ONLY") == "1":
            continue
        # Repeat the run at a representative foreground-heavy point on each
        # shore. Restore the player via a v5 journey with every port open.
        skies = os.getenv("WIND_SKIES") == "1"
        areas = ["ferry", "shoal", "mill", "winter", "creek", "grotto", "terrace", "onsen",
                 "glasshouse", "reef", "fair", "falls"]
        if skies:
            areas.extend(["summer", "autumn", "peak"])
        for area in areas:
            page = browser.new_page(viewport={'width':w,'height':h})
            page.on('pageerror',lambda e:errors.append(str(e)))
            entry = dict(version=5, thread=dict(day=7,done="S1 S2 S3 S4 S5 H1 H2 H3 H4 H5 A1 A2 A3 A4 A5 W1 W2 W3 W4 W5 W6".split()), area=area, x=205, quality=quality,
                         together=True, story=["meet"], skies=skies)
            page.add_init_script("localStorage.setItem('wind.seasons.dev.v2',JSON.stringify("
                                 + json.dumps(entry) + "))")
            page.goto(url)
            page.wait_for_function("window.__windDebug?.().ready && !!art.edges")
            page.wait_for_timeout(320)
            page.keyboard.down('Shift')
            page.keyboard.down('d')
            run=page.evaluate(MEASURE, 3900)
            page.keyboard.up('d')
            page.keyboard.up('Shift')
            assert not errors and page.evaluate("__windDebug().area") == area
            print(json.dumps(dict(area=area,height=h,run=run,skies=skies)),flush=True)
            page.close()
