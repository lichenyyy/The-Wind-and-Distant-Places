"""An idle HUD should only change when there is new information."""
import os
from browser import session, use_local_files
from record import CLOCK

with session() as (browser,url):
    p=browser.new_page(viewport={"width":1280,"height":720})
    if os.getenv("WIND_OFFLINE")=="1":
        use_local_files(p.context,url)
    errors=[]
    p.on("pageerror",lambda error:errors.append(error.stack))
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        version:4,area:"creek",x:975,story:["meet"],together:true,guide:"spout",skies:true
    }))""")
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready && !!art.edges",polling=50)
    counts=p.evaluate("""()=>{
      stepFrames(10);
      const entries={};
      const obs=new MutationObserver(()=>{});
      obs.observe(document.body,{attributes:true,childList:true,subtree:true});
      stepFrames(120);
      for(const m of obs.takeRecords()){
        const id=m.target.id+"."+ (m.attributeName||"content");
        entries[id]=(entries[id]||0)+1;
      }
      obs.disconnect();
      return entries;
    }""")
    print("HUD writes over 120 idle frames",counts)
    assert not errors,errors
    assert set(counts)<={"status.content"} and counts.get("status.content",0)<=4,counts
