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
    effectsGain();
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
  // Short, original station chimes. No samples, downloads or free-running timer.
  let context,
    bus,
    musicBus,
    notes = 0;
  function effectsGain() {
    if (!bus) return;
    musicBus.gain.setTargetAtTime(
      settings.mute || document.hidden || paused ? 0 : settings.music / 100,
      context.currentTime,
      0.018,
    );
    bus.gain.setTargetAtTime(
      settings.mute || document.hidden || paused ? 0 : settings.ambience / 100,
      context.currentTime,
      0.018,
    );
  }
  function prepare() {
    if (!window.AudioContext || settings.mute) return;
    try {
      if (!context) {
        context = new AudioContext();
        bus = context.createGain();
        bus.connect(context.destination);
        musicBus = context.createGain();
        musicBus.connect(context.destination);
        effectsGain();
      }
      if (context.state === "suspended") context.resume().catch(() => {});
    } catch {
      /* Keep visual interactions available without Web Audio. */
    }
  }
  // The three phrases share their opening interval. Pause and mute use the music bus.
  function phrase(kind) {
    const tune = {
      meet: [293.66, 440, 493.88, 369.99],
      echo: [587.33, 880, 659.25, 493.88, 440],
      summit: [293.66, 440, 493.88, 587.33, 659.25, 880],
      bell: [1318.51, 987.77, 1174.66],
    }[kind];
    if (!tune || !musicBus || settings.mute || !settings.music) return;
    tune.forEach((hz, i) => {
      const at = context.currentTime + i * 0.43,
        osc = context.createOscillator(),
        gain = context.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.14, at + 0.048);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
      osc.connect(gain).connect(musicBus);
      osc.start(at);
      osc.stop(at + 2.41);
    });
  }
  function cue(kind) {
    if (
      !bus ||
      settings.mute ||
      document.hidden ||
      paused ||
      !settings.ambience
    )
      return;
    if (kind === "post") {
      // A light two-part clack as the card drops behind the flap.
      for (const [i, hz] of [395, 225].entries()) {
        const osc = context.createOscillator(),
          gain = context.createGain();
        const at = context.currentTime + i * 0.09;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(hz, at);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.36, at + 0.095);
        gain.gain.setValueAtTime(0.001, at);
        gain.gain.linearRampToValueAtTime(0.2, at + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
        osc.connect(gain).connect(bus);
        osc.start(at);
        osc.stop(at + 0.15);
      }
      notes++;
      return;
    }
    const frequencies =
      kind === "arrive" ? [659.25, 880, 987.77] : [880, 659.25];
    frequencies.forEach((hz, i) => {
      for (const harmonic of [1, 2.01]) {
        const osc = context.createOscillator(),
          gain = context.createGain();
        const at = context.currentTime + i * 0.24;
        osc.frequency.value = hz * harmonic;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(
          harmonic === 1 ? 0.105 : 0.022,
          at + 0.011,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.23);
        osc.connect(gain).connect(bus);
        osc.start(at);
        osc.stop(at + 1.26);
      }
    });
    notes++;
  }
  return {
    prepare,
    phrase,
    cue,
    effects: () => ({ notes, state: context?.state ?? "unused" }),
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
