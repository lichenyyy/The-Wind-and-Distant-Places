"use strict";
// Local media elements stream the long track, keeping the decoded audio budget small.
const SpringSound = (() => {
  const key = "wind.seasons.mix.v1";
  const settings = { ambience: 48, music: 24, mute: false };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const track of ["ambience", "music"]) {
      if (Number.isFinite(saved?.[track]))
        settings[track] = Math.min(100, Math.max(0, saved[track]));
    }
    settings.mute = saved?.mute === true;
  } catch {}
  const byId = (id) => document.getElementById(id);
  const message = byId("soundStatus");
  const channels = new Map();
  let active = false,
    paused = false,
    fade = 0;
  for (const [id, filename] of [
    ["ambience", "forest"],
    ["music", "first-light"],
  ]) {
    const media = new Audio();
    media.preload = "none";
    media.loop = true;
    media.volume = 0;
    const url = "assets/audio/" + filename + ".ogg";
    media.src = window.springBundle?.[url] ?? url;
    channels.set(id, media);
    byId(id).value = settings[id];
    byId(id).oninput = (e) => {
      settings[id] = e.target.valueAsNumber;
      update();
    };
  }
  byId("mute").checked = settings.mute;
  byId("mute").onchange = (e) => {
    settings.mute = e.target.checked;
    update();
  };
  function update() {
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {}
    mix();
  }
  function mix() {
    cancelAnimationFrame(fade);
    const playing = active && !settings.mute && !document.hidden;
    for (const [id, sound] of channels) {
      if (!playing || settings[id] === 0) {
        sound.pause();
        sound.volume = 0;
      } else if (sound.paused) {
        sound.play().catch((error) => {
          if (error.name === "AbortError") return;
          message.textContent =
            error.name === "NotAllowedError"
              ? "点击画面开启声音"
              : "部分声音不可用";
        });
      }
    }
    let last = performance.now();
    function ramp(now) {
      const step = Math.min(0.1, Math.max(0, (now - last) * 0.00075));
      last = now;
      let more = false;
      for (const [id, sound] of channels) {
        const target = playing ? (settings[id] / 100) * (paused ? 0.42 : 1) : 0;
        const delta = target - sound.volume;
        if (Math.abs(delta) > step) {
          sound.volume += Math.sign(delta) * step;
          more = true;
        } else sound.volume = target;
      }
      if (more) fade = requestAnimationFrame(ramp);
    }
    fade = requestAnimationFrame(ramp);
  }
  function unlock(e) {
    if (e.repeat || (active && !message.textContent)) return;
    active = true;
    message.textContent = "";
    mix();
  }
  addEventListener("keydown", unlock);
  addEventListener("pointerdown", unlock);
  document.addEventListener("visibilitychange", mix);
  return {
    pause(value) {
      paused = value;
      mix();
    },
    status() {
      return Object.fromEntries(
        Array.from(channels, ([id, m]) => [
          id,
          {
            volume: m.volume,
            time: m.currentTime,
            paused: m.paused,
            error: m.error?.code ?? null,
          },
        ]),
      );
    },
  };
})();
