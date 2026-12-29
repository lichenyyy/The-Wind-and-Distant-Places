"""An idle HUD should only change when there is new information."""
import os
from roaming import OPEN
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
        """ + OPEN + """,area:"creek",x:975,story:["meet"],together:true,guide:"spout",skies:true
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

    # Enter each scene from a fresh shared state in the same page. The
    # real key handler, caption layout and visit clock do the rest.
    def stay(area,x):
        p.evaluate("""async ([area,x])=>{
          await loadArea(area);
          s.area=area;s.x=x;s.wait={area,x:x-50};
          Company.join(s);
          cam=Chapter.cam(area,x);
          stepFrames(4);
        }""",[area,x])
        p.keyboard.press("e")
        p.evaluate("stepFrames(83)")
        assert p.evaluate("visit.stage==='stay'")
    def check(label):
        writes=p.evaluate("""()=>{
          const obs=new MutationObserver(()=>{});
          obs.observe(document.getElementById("visit"),{attributes:true,childList:true,subtree:true});
          stepFrames(45);
          const ids=obs.takeRecords().map(m=>m.target.id+"."+(m.attributeName||"content"));
          obs.disconnect();
          return ids;
        }""")
        assert not errors,errors
        assert not writes,(label,writes[:10])
        print(label,"no repeated writes over 45 frames")
    def exit_visit():
        p.keyboard.press("Escape")
        p.evaluate("stepFrames(54)")
        assert p.evaluate("!visit")
    stay("shoal",1110)
    assert p.evaluate("visit.verse==='summer' && !verse.hidden")
    p.keyboard.press("x")
    check("Verse with fireflies")
    p.keyboard.press("e")
    p.evaluate("stepFrames(3)")
    assert p.evaluate("!document.getElementById('story').hidden && !dialogKeys.hidden")
    check("Dialogue")
    p.keyboard.press("e")
    p.evaluate("stepFrames(2)")
    assert p.evaluate("speaker.textContent==='时屿' && line.textContent.includes('帽檐')")
    check("Next line")
    exit_visit()
    stay("mill",1758)
    p.wait_for_function("visit.preview==='ready'",polling=50)
    p.evaluate("stepFrames(3)")
    assert p.evaluate("!send.hidden && !send.disabled")
    check("Mailbox preview")
    exit_visit()
