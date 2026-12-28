"""Turn in place, keep boots on the baseline and look for orphaned paint."""
from browser import session, use_local_files
from record import CLOCK
import os

with session() as (browser, url):
    p = browser.new_page(viewport={"width": 1280, "height": 720})
    if os.getenv("WIND_OFFLINE") == "1":
        use_local_files(p.context, url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        version:4,area:'road',x:530,introSeen:true,story:['meet'],together:true
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready", polling=50)
    result = p.evaluate("""() => {
      const canvas = document.createElement("canvas");
      canvas.width = 360; canvas.height = 600;
      const g = canvas.getContext("2d", {willReadFrequently:true});
      let count=0, peak=0, low=600, high=0;
      for (const initial of [1,-1]) {
        const m=Traveller.create(), s={x:530};
        m.face=initial;
        let previous;
        for (let i=0;i<23;i++) {
          Traveller.move(m,s,Math.min(1/120,.19-i/120),-initial,false,2000);
          if (s.x!==530) throw Error("turn moved the player");
          g.resetTransform();
          g.clearRect(0,0,360,600);
          g.setTransform(4,0,0,4,180,560-616*4);
          Traveller.draw(g,art.poses,0,m,i/120,()=>{},null,false);
          const pixels=g.getImageData(0,0,360,600).data;
          let first=600,last=0,area=0;
          for (let y=0;y<600;y++) {
            let filled=0;
            for(let x=0;x<360;x++) if(pixels[(y*360+x)*4+3]>128) filled++;
            if (filled) {
              if(last && y>last+2) throw Error("gap at "+[i,y,last]);
              first=Math.min(first,y); last=y; area+=filled;
            }
          }
          if (area<36000 || first>92 || last<551 || last>567)
            throw Error("silhouette "+[i,area,first,last]);
          if (previous) peak=Math.max(peak,Math.abs(previous.area-area)/previous.area);
          previous={area};
          low=Math.min(low,last); high=Math.max(high,last); count++;
        }
        if(m.face!==-initial || m.turn) throw Error("direction");
      }
      return {count,low,high,peak};
    }""")
    print("pivot", result)
    assert result["peak"] < 0.12 and result["high"] - result["low"] <= 2
