"""Sample the four lakes through the game renderer at matching camera positions."""
from pathlib import Path
import os
import base64
from browser import session, use_local_files
from record import CLOCK
from roaming import OPEN

out=Path(os.getenv('WIND_TEST_OUT','test-output'))/'lakes'
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={'width':1280,'height':720})
    if os.getenv('WIND_OFFLINE')=='1':
        use_local_files(p.context,url)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem("wind.seasons.dev.v2",JSON.stringify({
        """ + OPEN + """, area:"road",x:880,together:true,story:["meet"],introSeen:true}))""")
    p.goto(url,timeout=120000)
    p.wait_for_function('window.__windDebug?.().ready',polling=50)
    run=p.evaluate
    run('stepFrames(3)')
    for i,area in enumerate(['road','summer','autumn','winter']):
        if i:
            p.keyboard.press('m')
            p.keyboard.press(str(i+1))
            p.wait_for_function('transition?.loaded',polling=50)
            run('stepFrames(60)')
        assert run('s.area')==area
        assert not errors,errors
        # Render at explicit phases without changing the live game state.
        result=run("""area=>{
            const canvas=document.createElement("canvas");
            canvas.width=1280;canvas.height=720;
            const brush=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
            const at=area==="road"?243:area==="autumn"?870:510;
            const rect=({road:[114,436,310,33],summer:[235,416,65,50],
                autumn:[625,353,110,58],winter:[545,376,419,74]})[area];
            const render=(time,still)=>{
              Spring.draw(brush,art,at,time,{...s,still,print:true},null);
              return brush.getImageData(...rect).data;
            };
            const difference=(a,b)=>a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>10),0);
            const shift=difference(render(0,false),render(3.5,false));
            const frozen=difference(render(0,true),render(3.5,true));
            const frames=[];
            for(const time of area==="winter"?[35,0,5,9,13,18,26]:area==="road"?[0,25,48]:[1]) {
                render(time,false);
                frames.push(canvas.toDataURL("image/jpeg",.94).split(",")[1]);
            }
            return {shift,frozen,frames};
        }""",area)
        for j,frame in enumerate(result.pop('frames')):
            (out/f'{area}-{j}.jpg').write_bytes(base64.b64decode(frame))
        print(area,result)
        assert result['shift']>20 and not errors,(area,result,errors)
        assert result['frozen']==0,result
