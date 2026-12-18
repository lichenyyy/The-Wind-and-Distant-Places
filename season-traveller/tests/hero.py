"""Regression for missing sprites after the film, with and without the decoded sheet."""
from browser import session, use_local_files
import os
from pathlib import Path

out = Path(os.getenv("WIND_TEST_OUT", "test-output")) / "hero"
out.mkdir(exist_ok=True, parents=True)

# Lose every detached working canvas after the scene is ready. The actual skin
# must have an independent backing. Do not change state, clock, actor or pose.
DISCARD = """(() => {
  const buffers = [], create = document.createElement.bind(document);
  document.createElement = (tag,...args) => {
    const c = create(tag,...args);
    if (tag === 'canvas') buffers.push(c);
    return c;
  };
  window.dropWorkSurfaces = () => {
    for (const c of buffers) if (!c.isConnected) c.width = c.width;
  };
})();"""

# Isolate the same draw call on a transparent stage. Test both sides, idle,
# accelerating, walking, running and braking. Empty head/torso/boot bands would
# otherwise be concealed by the lake, shadows and the procedural skirt.
CHECK = """() => {
  const c = document.createElement('canvas');
  c.width=320; c.height=300;
  const ctx = c.getContext('2d',{willReadFrequently:true});
  const counts = [Infinity,Infinity,Infinity];
  for(const face of [-1,1]) {
    const m=Traveller.create(), actor={x:1800};
    m.face=face;
    for(let i=0;i<100;i++) {
      Traveller.move(m,actor,1/30,i>=85 ? 0 : face,i>=42,3920);
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,320,300);
      ctx.setTransform(2,0,0,2,0,-952);
      Traveller.draw(ctx,art.poses,80,m,i/30,()=>{},null,true);
      const frame=ctx.getImageData(0,0,320,300).data;
      for (const [j, [y0,y1]] of [[10,77],[80,138],[246,294]].entries()) {
        let total=0;
        for (let k=y0*320*4;k<y1*320*4;k+=4)
          if (frame[k+3]>172 && (j!==2 || frame[k]<143)) total++;
        counts[j] = Math.min(counts[j],total);
      }
    }
  }
  return [art.poses.naturalHeight,...counts];
}"""

with session() as (browser, url):
    for fallback in [False, True]:
        page=browser.new_page(viewport={'width':1280,'height':720})
        if os.getenv("WIND_OFFLINE")=="1":
            use_local_files(page.context,url)
        page.add_init_script(DISCARD)
        if fallback:
            page.add_init_script("""const decode=Image.prototype.decode;
                Image.prototype.decode=function(){
                  return this.src.startsWith("data:image/png")
                    ? Promise.reject(new Error('unavailable')) : decode.call(this);
                };""")
        page.goto(url)
        page.wait_for_function("window.__windDebug?.().ready")
        page.keyboard.press("Enter")
        page.keyboard.press("f")
        page.evaluate("dropWorkSurfaces()")
        page.wait_for_function("__windDebug().sim > 8.1")
        page.screenshot(path=str(out/f"after-{fallback}.jpg"),quality=95)
        height, head, torso, boots=page.evaluate(CHECK)
        print("source height, minimum covered pixels", height,head,torso,boots)
        assert height==(720 if fallback else 1472)
        assert head>500 and torso>500 and boots>45
        page.close()
    print("PASS 400 poses and post-film handoff including forced image fallback")
