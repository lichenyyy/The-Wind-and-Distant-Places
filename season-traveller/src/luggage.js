"use strict";
// Route both the v3/v4 browser save and a portable file through Chapter.restore.
// A portable save only contains game data, never HTML or references to files.
const Luggage = (() => {
  const label = "wind.seasons.journey";
  const limit = 3 * 1024 * 1024;
  function serialize(state) {
    return JSON.stringify({format:label, revision:1, progress:state});
  }
  function parse(text, restore) {
    if (text.length > limit) throw Error("存档太大，请选择小于 3 MB 的旅程文件。");
    let file;
    try { file = JSON.parse(text); }
    catch { throw Error("无法读取，请选用导出的旅程 JSON 文件。"); }
    if (file?.format !== label || file.revision !== 1)
      throw Error("无法识别的旅程文件或文件版本。");
    const a = file.progress;
    if (![3,4,5].includes(a?.version) || typeof a.area !== "string" ||
        !Object.hasOwn(Chapter.areas,a.area) || !Number.isFinite(a.x) ||
        !["cards","story","moments","posted","pictures"].every(k=>Array.isArray(a[k])))
      throw Error("这份旅程缺少必要信息，或存档版本不兼容。");
    return restore(a);
  }
  function summary(state) {
    return Chapter.areas[state.area] + "　·　" + state.cards.length + " 张明信片　·　" +
      state.story.length + " 则小记　·　" + Object.keys(state.birds).length + " 种鸟";
  }
  function install(key, current, restore, readyToReload) {
    const el = id => document.getElementById(id);
    const previous = key + ".previous";
    const input = el("loadFile");
    const status = el("travelStatus");
    const confirm = el("replaceTravel");
    const controls = el("travelControls");
    let pending, serial = 0;
    function reset(message = "") {
      serial++;
      input.value = "";
      pending = null;
      status.textContent = message;
      controls.hidden = true;
      confirm.disabled = false;
      try {
        for(const [id,slot] of [["restorePeak",".mountain"],["restoreSolo",".alone"]]){
          const copy=localStorage.getItem(key+slot);
          el(id).hidden=!copy;
          el(id).onclick=()=>present(copy);
        }
        el("undoTravel").hidden = !localStorage.getItem(previous);
      } catch {
        el("undoTravel").hidden = true;
      }
    }
    function present(text) {
      try {
        pending = parse(text, restore);
        pending.quality = current.quality;
        status.textContent = "即将载入 " + summary(pending) +
          "。确认后会重新打开游戏，并保留当前旅程作为上一份存档。";
        controls.hidden = false;
        confirm.focus();
      } catch (e) { reset(e.message); }
    }
    el("exportTravel").onclick = () => {
      const data = new Blob([serialize(current)], {type:"application/json"});
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.download = "四季旅人-" + Chapter.areas[current.area] + ".json";
      link.href = url;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),3000);
    };
    el("importTravel").onclick = () => {
      reset();
      input.click();
    };
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > limit) return reset("存档太大，请选择小于 3 MB 的旅程文件。");
      const ticket = ++serial;
      let text;
      try { text = await file.text(); }
      catch { if (ticket === serial) reset("文件未能读取，请重新选择。"); return; }
      if (ticket === serial) present(text);
    };
    el("undoTravel").onclick = () => {
      reset();
      try { present(localStorage.getItem(previous) || ""); }
      catch { reset("无法访问上一份旅程。"); }
    };
    el("keepTravel").onclick = () => reset("已取消，继续当前旅程。");
    confirm.onclick = () => {
      if (!pending) return;
      confirm.disabled = true;
      let old;
      try {
        old = localStorage.getItem(previous);
        localStorage.setItem(previous,serialize(current));
        try {
          localStorage.setItem(key,JSON.stringify(pending));
        } catch (error) {
          if (old === null) localStorage.removeItem(previous);
          else localStorage.setItem(previous,old);
          throw error;
        }
      } catch {
        reset("本机可用存储不足或禁止保存，未载入。请先导出当前旅程。");
        return;
      }
      // Suppress pagehide, blur and keyup from the outgoing world.
      readyToReload();
      location.reload();
    };
    return {reset};
  }
  return {install,parse,serialize};
})();
