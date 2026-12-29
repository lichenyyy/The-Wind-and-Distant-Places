"""Search and return to a remembered line by keyboard and touch."""
from roaming import OPEN
from browser import session,use_local_files
from record import CLOCK
from pathlib import Path
import os

out=Path(os.getenv("WIND_TEST_OUT","test-output"))/"book"
out.mkdir(exist_ok=True,parents=True)
with session() as (browser,url):
    p=browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    if os.getenv("WIND_OFFLINE")=="1":use_local_files(p.context,url)
    p.add_init_script(CLOCK)
    p.add_init_script("""localStorage.setItem('wind.seasons.dev.v2',JSON.stringify({
        """ + OPEN + """,area:'autumn',x:1030,together:true,story:['meet','bridgePair','blue','sundial','vapourPair','roseWindowPair'],
        cards:['花窗里的湖','桥那头的春天'],notes:{},posted:['花窗里的湖'],
        visits:['紫藤溪','蓝潮洞','柿子坡','雪中温泉']
    }))""")
    errors=[]
    p.on("pageerror",lambda e:errors.append(e.stack))
    key=p.keyboard.press
    run=p.evaluate
    def tick():
        run("stepFrames(3)")
        assert not errors,errors
    def snap(name):
        p.screenshot(path=out/(name+".jpg"),quality=94)
    p.goto(url)
    p.wait_for_function("window.__windDebug?.().ready",polling=50)
    tick()
    key("j")
    query=p.locator("#bookQuery")
    chapters=p.locator("#chapters details:not([hidden])")
    total=chapters.count()
    assert total>12
    snap("start")
    p.tap('[data-shelf="keepsakes"]')
    assert 6<chapters.count()<total
    assert run("bookIntro.hidden && !document.querySelector('[data-shelf=stories][open]')")
    snap("keepsakes")
    p.tap("#findPage")
    query.fill("冬灯岭　雪狐")
    assert chapters.count()==1
    query.fill("雪狐")
    assert chapters.count()==1
    assert "小路生灵" in chapters.first.inner_text()
    query.fill("玻璃上")
    assert chapters.count()==0
    p.tap("button[data-shelf=stories]")
    assert chapters.count()==1
    query.fill("白船")
    assert run("!notes.hidden && notes.innerText.includes('已寄')")
    query.fill("没人见过的词")
    assert "没找到" in p.locator("#matches").inner_text()
    p.tap("#endSearch")
    key("/")
    assert run("document.activeElement===bookQuery")
    p.keyboard.type("jmctpgx")
    assert run("reading && !mapping && !photoMode && !s.skies && s.together && bookQuery.value==='jmctpgx'")
    run("bookQuery.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',isComposing:true,bubbles:true}))")
    assert run("reading && !bookSearch.hidden")
    query.fill("黄伞 紫藤溪")
    assert chapters.count()==1
    key("Enter")
    tick()
    assert run("document.activeElement.tagName==='SUMMARY'")
    assert run("document.querySelector('#chapters details[open]').innerText.includes('时屿')")
    assert run("document.activeElement.getBoundingClientRect().top>=bookTools.getBoundingClientRect().bottom")
    snap("dialogue")
    p.tap('[data-revisit="bridge"]')
    assert run("!reading && s.guide==='bridge' && s.guideAction==='note' && s.area==='autumn'")
    key("j")
    assert run("bookSearch.hidden && !bookIntro.hidden && diary.scrollTop===0")
    assert chapters.count()==total
    p.set_viewport_size({"width":1440,"height":810})
    tick()
    key("/")
    query.fill("雪中温泉")
    snap("large")
    key("Escape")
    assert run("reading && bookSearch.hidden && !bookIntro.hidden")
    key("Escape")
    assert run("!reading && !mapping")
    tick()
    print("PASS diary tabs, IME, multiple terms, mail, return route, focus and reset")
