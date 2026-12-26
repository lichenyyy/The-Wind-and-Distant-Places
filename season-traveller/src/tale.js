"use strict";
// Poems are collected by stop ID, independently of chapter progression.
const Tale = (() => {
  const poems = {
    spring: {
      place: "春谷", spot: "bloom", track: "petals", air: "forest",
      lines: ["千花漫谷随风起，春絮沾衣落旧痕。", "年少并肩寻常处，光阴温柔不负人。"],
    },
    lake: {
      place: "四季湖", spot: "lake", track: "ripples", air: "stream",
      lines: ["湖色常年承晓色，清风岁岁渡归人。", "旧年碎影沉波底，静待相逢又一春。"],
    },
    summer: {
      place: "夏屿", spot: "firefly", cue: "内湖沙洲入夜，第一片萤火", track: null,
      direction: "待定 · 尼龙弦指弹、稀疏电钢琴、浅水与虫声",
      lines: ["晚风携夜渡沙洲，萤火零星绕浅流。", "山海温柔皆入眼，此间年少最温柔。"],
    },
    autumn: {
      place: "秋穗原", spot: "harvest", cue: "麦浪与未寄的卡片本同框", track: null,
      direction: "温暖而绵长的小提琴，给回忆等待的独白留出空间",
      lines: ["金畴十里随风浪，秋叶年年寄远章。", "一纸相思托日月，山河静待故人往。"],
    },
    winter: {
      place: "冬灯岭", spot: "firstLight", cue: "两人登顶，灯塔亮起前", track: null,
      direction: "弦乐随登顶铺开，风雪衬底。先收完乐句，再触光",
      lines: ["寒山覆雪藏清月，孤岭临风待曙光。", "经年夙愿终登顶，满目风雪赴寻常。"],
    },
  };
  const ticket = {
    whistles: [13, 14.7], strokes: [18.65, 19.42], duration: 0.66,
    line: "喏，风来了。",
  };
  function wave(clock, delay = 0) {
    for (const at of ticket.strokes) {
      const phase = (clock - at - delay) / ticket.duration;
      if (phase > 0 && phase < 1) return Math.sin(Math.PI * phase) ** 2;
    }
    return 0;
  }
  function start() {
    return {
      day: 0, view: "xunzhi", partner: "unmet", wind: "answer",
      notebook: { count: 12, holder: "xunzhi" },
      letter: { status: "none", photo: null },
      portrait: null, keepsake: null,
    };
  }
  function depart(t) {
    if (t.day !== 0) return;
    t.day = 1;
    t.wind = "human";
  }
  function canJoin(s) {
    return s.story.includes("meet") &&
      ["walking", "waiting"].includes(s.thread.partner);
  }
  function solo(t) {
    return t.partner === "alone" && t.day === 7 && t.wind === "silent";
  }
  // An explicit narrative beat, never called by animation time or storage.
  function expire(t) {
    if (t.day !== 7 || t.wind !== "human") return false;
    t.partner = "alone";
    t.wind = "silent";
    return true;
  }
  function respond(t) {
    return t.wind === "answer" || (t.view === "shiyu" && t.memory === "breeze");
  }
  const validPhoto = (p) => typeof p === "string" && p.length < 140000 &&
    /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(p);
  return { start, depart, canJoin, solo, expire, respond, validPhoto, poems, ticket, wave };
})();
