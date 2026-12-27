"use strict";
// Voice windows in film seconds. The interactive hold comes BEFORE line 13.
const Prologue = (() => {
  const script = [
    [0.38, 3.75, "我叫寻枝，是一个从小生活在四季岛上的女孩。"],
    [3.83, 6.16, "今天，是我的十八岁生日啦！"],
    [6.24, 10.50, "我准备乘坐湖光号离开四季岛，去寻找我儿时的玩伴。"],
    [10.58, 12.11, "他叫时屿。"],
    [12.19, 17.42, "六岁那年，他跟随父母离开了四季岛，去了一个很远很远的地方。"],
    [17.50, 19.77, "小时候，我们总是形影不离。"],
    [19.85, 23.70, "春谷的花海、夏屿的沙洲、秋穗原的麦田，"],
    [23.78, 26.06, "到处都留下过我们的脚印。"],
    [26.12, 30.16, "唯独那座高高的冬灯岭，我们始终没能一起爬上去。"],
    [30.24, 34.12, "所以呀，我们拉过钩，说好等长大以后，就一起走遍四季岛，"],
    [34.20, 37.17, "去看看冬灯岭山顶的那座灯塔。"],
    [37.25, 39.37, "一转眼，已经过去十二年啦。"],
    [39.45, 42.90, "这些年，每到秋天，我都会给他写一张明信片。"],
    [42.98, 45.51, "可惜，我一直不知道他住在哪里。"],
    [45.59, 48.29, "写着写着，竟然攒了整整十二张！"],
    [48.37, 51.47, "所以今年，我决定亲自把它们送到他手里。"],
    [51.55, 54.39, "也不知道那个家伙现在长什么样子了，"],
    [54.46, 56.07, "有没有比我高呢？"],
    [56.09, 58.66, "还记不记得我们小时候的约定？"],
    [58.71, 61.57, "嘿嘿，等见到他，一定要好好问问他！"],
    [63.43, 66.25, "糟糕！光顾着说话了，差点忘了时间！"],
    [66.33, 67.87, "好啦，该出发了！"],
    [67.95, 69.40, "时屿，等着我。"],
    [69.46, 71.14, "我要来找你啦！"],
  ];
  // Keep the choreography in scene seconds and give the recorded performance
  // more room. Sound playback uses elapsed seconds, including on seeks.
  const secondsPerSceneSecond = 1.30;
  const duration = 74.1, prompt = script[12][0];
  const cues = [
    [6.24, "paper"], [17.5, "paper"], [37.25, "paper"],
    [39.45, "whistle"], [40.03, "paper"], [42.98, "paper"],
    [45.59, "paper"], [47.70, "paper"], [49.21, "paper"],
    [50.85, "latch"], [61.85, "horn"],
  ];
  function create(g, art, quality, replay, onEnd) {
    const view = OpeningArt.create(g, art, quality);
    const node = id => document.getElementById(id);
    const intro = node("intro"), caption = node("voice");
    let clock = 0, waiting = false, paused = false, started = false, done = false;
    let drift = 0, index = -1, displayed = -2;
    const state = () => ({ clock, paused, waiting, started, replay, line: index + 1 });
    function paint() {
      view.draw(clock, drift, !started, waiting);
      const title = node("filmTitle");
      setHidden(title,clock<71.18);
      if (!title.hidden) {
        const opacity=String(Math.min(1,(clock-71.18)/.42,(duration-clock)/.55));
        if (title.style.opacity!==opacity) title.style.opacity=opacity;
      }
      setHidden(node("night"),clock<prompt || clock>=42.8);
      setHidden(node("callWind"),!waiting || paused);
      setHidden(node("nextIntro"),waiting || paused);
      const action=node("pauseIntro").lastElementChild;
      const label=paused?"继续":"暂停";
      if (action.textContent!==label) action.textContent=label;
      intro.classList.toggle("held", paused);
      index = waiting ? -1 : script.findIndex(([a, b]) => clock >= a && clock < b);
      if (index !== displayed) {
        caption.hidden = index < 0;
        caption.textContent = index < 0 ? "" : script[index][2];
        displayed = index;
      }
    }
    function start() {
      if (started || done) return;
      started = true;
      node("curtain").hidden = true;
      node("filmKeys").hidden = false;
      SpringSound.startFilm();
      paint();
    }
    function finish() {
      if (done) return;
      done = true;
      view.dispose();
      SpringSound.stopFilm();
      if (paused) SpringSound.holdFilm(false);
      intro.hidden = true;
      caption.textContent = "";
      intro.onclick = null;
      onEnd();
    }
    function seek(target, jump = false) {
      if (target >= duration) return finish();
      const prev = jump ? target - 0.001 : clock;
      if (jump) SpringSound.cut();
      if (clock < prompt && target + 1e-8 >= prompt) {
        waiting = true;
        target = prompt;
      }
      clock = target;
      SpringSound.syncVoice(clock * secondsPerSceneSecond, waiting, jump);
      SpringSound.scene(clock < 5.38, (clock >= 60.5 && clock < 65.92) || waiting);
      if (!waiting) for (const [at, sound] of cues)
        if (prev < at && at <= clock) SpringSound.filmCue(sound);
      paint();
    }
    function pause(value = true) {
      if (done || !started || paused === value) return;
      paused = value;
      SpringSound.holdFilm(paused);
      paint();
    }
    function key(k) {
      if (!started) return start();
      if (k === "f" || (replay && k === "escape")) return finish();
      if (k === " " || k === "escape") return pause(!paused);
      if (k !== "e" || paused) return;
      if (waiting) {
        waiting = false;
        return seek(prompt, true);
      }
      const next = script.find(([a]) => a > clock + 0.02);
      seek(next ? next[0] : duration, true);
    }
    function step(dt) {
      if (paused) return;
      if (!started || waiting) {
        drift += dt;
        view.draw(clock, drift, !started, waiting);
      } else seek(clock + dt / secondsPerSceneSecond);
    }
    intro.hidden = node("curtain").hidden = false;
    node("filmKeys").hidden = true;
    node("skipIntro").lastElementChild.textContent = replay ? "退出" : "跳过";
    intro.onclick = event => {
      if (!started) return start();
      const action = event.target.closest("button")?.id;
      if (action === "pauseIntro") pause(!paused);
      if (action === "skipIntro") finish();
      if (action === "nextIntro" || action === "callWind") key("e");
    };
    if (replay) start();
    else paint();
    return { step, key, pause, state, paint };
  }
  return {
    create,
    secondsPerSceneSecond,
    audioDuration: duration * secondsPerSceneSecond,
    landingTime: duration - 66.28,
  };
})();
