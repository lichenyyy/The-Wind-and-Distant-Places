"use strict";
// Search the entries already built for this session. Collapsed details have
// no innerText, so index their text nodes once, before applying a filter.
const Book=(()=>{
  function install() {
    const by=id=>document.getElementById(id);
    const paper=by("diary"),tools=by("bookTools"),input=by("bookQuery");
    const search=by("bookSearch"),button=by("findPage"),status=by("matches");
    const buttons=tools.querySelectorAll("[data-shelf]");
    const normalize=value=>value.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
    let entries=[],shelf="all";
    function filter() {
      const terms=input.value.trim().split(/\s+/).map(normalize).filter(Boolean);
      const all=shelf==="all" && !terms.length;
      by("bookIntro").hidden=!all;
      const shared=by("chapters").querySelector(":scope>p");
      if (shared) shared.hidden=!all;
      for (const b of buttons) b.setAttribute("aria-pressed",String(shelf===b.dataset.shelf));
      let count=0;
      for (const {node,text,kind} of entries) {
        const match=(shelf==="all" || shelf===kind) && terms.every(t=>text.includes(t));
        node.hidden=!match;
        if (match) count++;
      }
      by("notes").hidden=!all && !by("notes").querySelector("p:not([hidden])");
      status.hidden=all;
      if (!all) status.textContent=count ? "共 "+count+" 条　·　点标题展开" : "没找到这一页。试试换个词或选「全部」。";
      paper.scrollTop=0;
    }
    function toggle(open,focus=true) {
      button.setAttribute("aria-expanded",String(open));
      search.hidden=!open;
      input.value="";
      filter();
      if (focus) (open?input:button).focus({preventScroll:true});
    }
    function reset() {
      shelf="all";
      const nodes=document.querySelectorAll("#chapters details,#notes p");
      const locations=Object.entries(Shores.areas);
      entries=Array.from(nodes,node=>{
        let text=node.textContent;
        // Include the parent shore when the page only names a local path.
        for (const [area,title] of locations) {
          if (text.includes(title)) text+=" "+Shores.port(area).name;
        }
        return {node,kind:node.dataset.shelf||"stories",text:normalize(text)};
      });
      toggle(false,false);
    }
    function reveal(item) {
      const top=tools.getBoundingClientRect().bottom+5;
      const rect=item.getBoundingClientRect();
      if (rect.top<top || rect.bottom>paper.getBoundingClientRect().bottom)
        paper.scrollTop+=rect.top-top;
    }
    function key(e) {
      if (e.target===input && (e.isComposing || e.keyCode===229)) return true;
      if (e.key==="Escape" && !search.hidden) {
        e.preventDefault();
        toggle(false);
        return true;
      }
      if (e.target===input) {
        if (e.key==="Enter" && !e.repeat) {
          e.preventDefault();
          const first=entries.find(a=>!a.node.hidden && a.node.tagName==="DETAILS");
          if (first) {
            first.node.open=true;
            first.node.querySelector("summary").focus({preventScroll:true});
            reveal(first.node);
          }
        }
        return true;
      }
      if (e.key==="/" && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName!=="SELECT") {
        e.preventDefault();
        if (search.hidden) toggle(true);
        else input.select();
        return true;
      }
      return false;
    }
    for (const b of buttons) b.onclick=()=>{
      shelf=b.dataset.shelf;
      filter();
    };
    button.onclick=()=>toggle(search.hidden);
    by("endSearch").onclick=()=>toggle(false);
    input.oninput=filter;
    return {reset,key,reveal};
  }
  return {install};
})();
