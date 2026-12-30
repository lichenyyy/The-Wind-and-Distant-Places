"use strict";
// Local media elements stream the long track, keeping the decoded audio budget small.
const SpringSound = (() => {
  const key = "wind.seasons.mix.v1";
  const settings = { ambience: 48, music: 30, effects: 55, narrator: 90, mute: false };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const track of ["ambience", "music", "effects", "narrator"]) {
      if (Number.isFinite(saved?.[track]))
        settings[track] = Math.min(100, Math.max(0, saved[track]));
    }
    settings.mute = saved?.mute === true;
  } catch {}
  const byId = (id) => document.getElementById(id);
  const message = byId("soundStatus");
  const channels = new Map();
  // One continuous performance. No network request or audio restart between lines.
  const voice = new Audio();
  const voiceURL = "assets/audio/xunzhi.mp3";
  voice.preload = "auto";
  const track = window.springVoiceTrack ?? window.springBundle?.[voiceURL] ?? voiceURL + "?v=054";
  // Some static hosts ignore Range. Seek inside a fully local copy instead of
  // restarting the stream at zero on every jump or pause.
  let voiceRequest;
  function voiceReady() {
    return voiceRequest ??= fetchVoice();
  }
  async function fetchVoice() {
    if (track.startsWith("data:") || track.startsWith("blob:")) {
      voice.src = track;
      return;
    }
    try {
      const response = await fetch(track);
      if (!response.ok) throw new Error("Voice unavailable");
      const bytes = await response.arrayBuffer();
      voice.src = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
    } catch {
      voice.src = track;
    }
  }
  let film = false, voiceOn = true, holding = false, cursor = 0, lastSync = 0;
  const toggle = byId("voiceToggle");
  function audible() {
    return film && voiceOn && !settings.mute && settings.narrator > 0 && !voice.error;
  }
  function volume() {
    voice.muted = !audible() || document.hidden || paused || holding;
    voice.volume = settings.narrator / 100;
    toggle.hidden = settings.mute || !settings.narrator || !!voice.error;
    toggle.textContent = voiceOn ? "配音开" : "配音关";
    toggle.setAttribute("aria-pressed", String(voiceOn));
  }
  function syncVoice(t, hold, jump = false) {
    if (!film) return;
    cursor = t;
    const changed = holding !== hold;
    holding = hold;
    if (hold || paused || settings.mute || !settings.narrator || document.hidden || voice.error) {
      if (!voice.paused) voice.pause();
      return;
    }
    if (t >= voice.duration) return;
    // An explicit seek always wins. Also recover from a buffered start or a slow frame.
    if (changed || jump || voice.paused || (!voice.seeking && t-lastSync > .45 &&
        Math.abs(voice.currentTime-t) > .16)) {
      lastSync = t;
      voice.currentTime = t;
      if (changed || jump || voice.paused) volume();
      if (voice.paused) voice.play().catch(e => {
        if (e.name !== "AbortError") message.textContent = "配音暂时不可用";
      });
    }
  }
  toggle.onclick = () => {
    voiceOn = !voiceOn;
    mix();
  };
  voice.addEventListener("error", () => { if (film) mix(); });
  let active = false,
    paused = false,
    fade = 0;
  let lake = false, blend = 0, duck = false;
  const volumes = { music: "music", ambience: "ambience", piano: "music", water: "ambience" };
  const themes = {
    summer:"summer", shoal:"summer", autumn:"autumn",
    mill:"autumn", winter:"winter", peak:"winter",
    reef:"summer", fair:"autumn", falls:"winter",
    grotto:"summer", terrace:"autumn", onsen:"winter",
  };
  const soundscapes = {
    creek: "creek-air", grotto: "grotto-air", terrace: "terrace-air", onsen: "onsen-air",
  };
  const levels = new Map();
  // A single power distribution across ALL scores keeps an unrelated song
  // out of the transition, even on a second crossing before the first ends.
  const scorePower = new Map([["music", 1], ["piano", 0]]);
  let destination = "music", elapsed = 3, startPower = new Map(scorePower);
  function scoreId() {
    const regional = themes[terrain];
    if (!film && regional && !channels.get(regional)?.error) return regional;
    const preferPiano = film || lake;
    return (preferPiano && !channels.get("piano").error) || channels.get("music").error
      ? "piano" : "music";
  }
  function fadeScore(dt) {
    const id = scoreId(), media = channels.get(id);
    // Keep the outgoing mix while the new media buffers. onplaying or
    // onerror wakes the ramp, including after a pause or a failed load.
    if (!media || media.paused || media.readyState < 3 || media.error) return false;
    if (destination !== id) {
      destination = id;
      startPower = new Map(scorePower);
      elapsed = 0;
    }
    if (elapsed >= 3) return false;
    elapsed = Math.min(3, elapsed + dt);
    const weight = Math.sin(elapsed * Math.PI / 6) ** 2;
    for (const [key, from] of startPower) {
      const power = from * (1 - weight) + (key === id ? weight : 0);
      scorePower.set(key, power);
      if (!power && key !== id && themes[key]) channels.get(key).pause();
    }
    return elapsed < 3;
  }
  const selected = (type,area) => type==="music" ? themes[area] : soundscapes[area];
  function channel(id,filename) {
    const media = new Audio();
    media.preload = "none";
    media.loop = true;
    media.volume = 0;
    const url = "assets/audio/" + filename + ".ogg";
    media.src = window.springBundle?.[url] ?? url;
    channels.set(id, media);
    return media;
  }
  channel("ambience",Tale.poems.spring.air);
  channel("music",Tale.poems.spring.track);
  channel("piano",Tale.poems.lake.track);
  channel("water",Tale.poems.lake.air);
  for (const id of scorePower.keys()) {
    const media = channels.get(id);
    media.onplaying = media.onwaiting = media.onerror = mix;
  }
  // Request one regional score only upon arrival.
  function arrive(id,type) {
    if (!id || channels.has(id)) return;
    (type === "music" ? scorePower : levels).set(id, 0);
    volumes[id]=type;
    const media = channel(id,type==="music" ? Tale.poems[id].track : id);
    media.onplaying = media.onwaiting = media.onerror = mix;
  }
  for (const id of ["ambience", "music", "effects", "narrator"]) {
    byId(id).value = settings[id];
    byId(id).oninput = (e) => {
      settings[id] = e.target.valueAsNumber;
      update();
    };
  }
  byId("mute").checked = settings.mute;
  byId("mute").onchange = (e) => {
    settings.mute = e.target.checked;
    if (!settings.mute) prepare();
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
    volume();
    effectsGain();
    const playing = active && !settings.mute && !document.hidden && !paused;
    for (const type of ["music","ambience"]) {
      if (playing && settings[type]) arrive(selected(type,terrain),type);
    }
    // Keep both loops rolling at their own phase during a short detour.
    // Fade gains instead of seeking or restarting media at a path boundary.
    for (const [id, sound] of channels) {
      if (!playing || settings[volumes[id]] === 0 || sound.error ||
          (film && id === "music" && !channels.get("piano").error) ||
          (themes[id] && id !== scoreId() && !scorePower.get(id)) ||
          (levels.has(id) && id !== selected(volumes[id],terrain) && levels.get(id) === 0)) {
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
    let last;
    function ramp(now) {
      const dt = last == null ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const step = dt * 1.25;
      blend += Math.sign(+lake - blend) * Math.min(Math.abs(+lake - blend), dt / 2.25);
      let more = blend !== +lake;
      if (playing && settings.music && fadeScore(dt)) more = true;
      let ambientPower = 0;
      for (const [id,level] of levels) {
        const media = channels.get(id);
        const current = id === soundscapes[terrain];
        const goal=current && !media.error && !media.paused && media.readyState>=3 ? 1 : 0;
        const diff = goal-level;
        const next = Math.abs(diff) <= dt/1.8 ? goal : level + Math.sign(diff)*dt/1.8;
        levels.set(id,next);
        ambientPower += next;
        if (next !== goal) more = true;
        if (!next && !current) media.pause();
      }
      for (const [id, sound] of channels) {
        const type = volumes[id];
        const lakeGain = id === "water" ? Math.sin(blend * Math.PI / 2) :
          blend === 1 ? 0 : Math.cos(blend * Math.PI / 2);
        const local=levels.has(id);
        const gain = type === "music" ? Math.sqrt(scorePower.get(id)) :
          local ? Math.sqrt(levels.get(id)) : lakeGain * Math.sqrt(Math.max(0, 1 - ambientPower));
        const level=type==="music" ? 1 : local ? (id==="terrace-air" ? .49 : .79) :
          (id==="water" ? .37 : .39);
        const target = playing && !sound.paused && !sound.error ? (settings[type] / 100) * gain * level *
          (!local && type === "ambience" && ["winter","peak"].includes(terrain) ? 0 : 1) *
          (type === "music" ? (duck ? 0.35 : audible() ? 0.57 : 1) : 1) : 0;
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
    if (!byId("loading").hidden || !byId("intro").hidden ||
        e.repeat || (active && !message.textContent)) return;
    active = true;
    prepare();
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
  // Continuous, unpitched wind uses a shared noise buffer. The wind bus
  // follows ambience, short ground contacts follow the effects control.
  let noise, air, terrain = "road", contacts = 0, weather = false;
  function noiseSource() {
    if (!noise) {
      const rate = context.sampleRate;
      noise = context.createBuffer(1, rate * 3, rate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    return source;
  }
  function breeze() {
    if (!context) return;
    const snow = terrain === "winter" || terrain === "peak" || terrain === "onsen" || terrain === "falls";
    const field = terrain === "autumn" || terrain === "mill" || terrain === "terrace" || terrain === "fair";
    const rain = weather && !snow && !field;
    const heavy = rain && ["summer", "shoal", "grotto", "reef"].includes(terrain);
    let level = 0;
    if (snow) level = (terrain === "peak" ? .37 : .23) + (weather ? .11 : 0);
    if (field) level = weather ? .25 : .11;
    if (rain) level = heavy ? .105 : .049;
    const target = active && !film && !document.hidden && !paused && !settings.mute ?
      level * settings.ambience/100 : 0;
    if (!air && !target) return;
    if (!air) {
      const source = noiseSource();
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = .78;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start();
      const gust = context.createOscillator();
      gust.frequency.value = .127;
      const depth = context.createGain();
      depth.gain.value = 110;
      gust.connect(depth).connect(filter.frequency);
      gust.start();
      air = {source, filter, gain, gust};
    }
    const now = context.currentTime;
    const {filter,gain} = air;
    const base = snow ? 352 : rain ? (terrain==="grotto"?1160:3200) : 1070;
    filter.frequency.setTargetAtTime(base,now,.46);
    gain.gain.setTargetAtTime(target,now,target ? .6 : .035);
    if (!target) {
      air.source.stop(now+.22);
      air.gust.stop(now+.22);
      air = null;
    }
  }
  const surfaces = {
    road: [740,.055,.108], ridge: [680,.06,.14], square: [520,.045,.11],
    pavilion: [1280,.045,.17], ferry: [640,.06,.107], quay: [310,.105,.12],
    glasshouse:[775,.052,.098], reef:[285,.104,.126], fair:[552,.059,.114], falls:[2120,.042,.217],
    creek:[665,.065,.1], grotto:[1260,.045,.14], terrace:[1530,.045,.15], onsen:[315,.095,.12],
    summer: [295,.12,.13], shoal: [1330,.052,.17], autumn: [1610,.04,.17],
    mill: [970,.045,.18], winter: [2200,.043,.205], peak: [1890,.051,.19],
  };
  function footstep(area, speed, side, second) {
    if (!bus || film || !active || settings.mute || !settings.effects ||
        document.hidden || paused || !Object.hasOwn(surfaces,area)) return;
    const [cutoff, level, duration] = surfaces[area];
    const at = context.currentTime;
    const power = level * (second ? .46 : 1) * (.62 + Math.min(1,speed/330)*.55);
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = cutoff < 400 ? 3.8 : .82;
    filter.frequency.setValueAtTime(cutoff * (side ? .94 : 1.08),at);
    filter.frequency.exponentialRampToValueAtTime(cutoff*.48,at+duration);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(power,at+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
    const src = noiseSource();
    src.connect(filter).connect(amp).connect(bus);
    src.start(at, Math.random()*2.7, duration);
    contacts++;
  }
  function effectsGain() {
    breeze();
    if (!bus) return;
    musicBus.gain.setTargetAtTime(
      settings.mute || document.hidden || paused ? 0 : settings.music / 100,
      context.currentTime,
      0.018,
    );
    bus.gain.setTargetAtTime(
      settings.mute || document.hidden || paused ? 0 : settings.effects / 100,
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
  const counts = { whistle: 0, paper: 0, horn: 0, latch: 0 };
  // This bus lives only as long as one continuous stretch of the prologue.
  // Disconnecting it cancels every scheduled harmonic, even the distant tail.
  let filmBus = null;
  function cut() {
    filmBus?.disconnect();
    filmBus = null;
  }
  function filmCue(kind) {
    // The performance now contains the two-note call at the interactive cue.
    // Keep the live effect for muted, missing or external narration only.
    if (kind === "whistle" && audible() && !window.springVoiceTrack) {
      counts.whistle++;
      return;
    }
    if (!bus || settings.mute || !settings.effects || paused || document.hidden) return;
    if (!filmBus) {
      filmBus = context.createGain();
      filmBus.connect(bus);
    }
    filmBus.gain.value = audible() && kind !== "horn" ? 0.58 : 1;
    if (kind === "whistle" || kind === "paper") return foley(kind, filmBus);
    const horn = kind === "horn";
    const chord = horn ? [246.94, 311.13, 369.99, 493.88, 622.26] : [680, 370];
    chord.forEach((hz, i) => {
      const t = context.currentTime + i * (horn ? 0.006 : 0.065);
      const osc = context.createOscillator(), amp = context.createGain();
      osc.type = horn ? "sine" : "triangle";
      osc.frequency.setValueAtTime(hz * (horn ? 0.96 : 1), t);
      osc.frequency.exponentialRampToValueAtTime(hz, t + (horn ? 0.12 : 0.01));
      osc.frequency.exponentialRampToValueAtTime(hz * (horn ? 0.982 : 0.4), t + (horn ? 1.15 : 0.08));
      const level = horn ? [0.094, 0.063, 0.083, 0.035, 0.015][i] : 0.28;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(level, t + (horn ? 0.16 : 0.004));
      if (horn) amp.gain.linearRampToValueAtTime(level * 0.82, t + 0.72);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + (horn ? 1.42 : 0.09));
      osc.connect(amp).connect(filmBus);
      osc.start(t);
      osc.stop(t + (horn ? 1.43 : 0.10));
    });
    counts[kind]++;
  }
  function foley(kind, output = bus) {
    if (!bus || settings.mute || !settings.effects || paused || document.hidden) return;
    const at = context.currentTime;
    const gain = context.createGain();
    gain.connect(output);
    gain.gain.setValueAtTime(0, at);
    if (kind === "whistle") {
      const osc = context.createOscillator();
      osc.frequency.setValueAtTime(932, at);
      osc.frequency.exponentialRampToValueAtTime(1175, at + 0.11);
      osc.frequency.exponentialRampToValueAtTime(1319, at + 0.27);
      osc.frequency.exponentialRampToValueAtTime(1175, at + 0.49);
      gain.gain.linearRampToValueAtTime(0.115, at + 0.07);
      gain.gain.linearRampToValueAtTime(0.085, at + 0.29);
      gain.gain.linearRampToValueAtTime(0, at + 0.51);
      osc.connect(gain);
      osc.start(at);
      osc.stop(at + 0.52);
    } else {
      const source = context.createBufferSource();
      source.buffer = context.createBuffer(1, Math.round(context.sampleRate * 0.32), context.sampleRate);
      const data = source.buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2900, at);
      filter.frequency.exponentialRampToValueAtTime(730, at + 0.3);
      gain.gain.linearRampToValueAtTime(0.34, at + 0.095);
      gain.gain.linearRampToValueAtTime(0, at + 0.31);
      source.connect(filter).connect(gain);
      source.start(at);
    }
    counts[kind]++;
  }
  // One excursion per stop. The two bells use inharmonic partials,
  // and a small upward pressure sweep distinguishes the ferry from a train.
  function landmark(id) {
    if (!bus || !active || film || settings.mute || !settings.effects ||
        document.hidden || paused) return;
    const steam = id === "wake", bike = id === "westPost";
    if (!steam && !bike && id !== "breeze") return;
    const partials = steam ? [[183,.095],[366,.043],[552,.022],[736,.006]] :
      bike ? [[1217,.061],[2695,.032],[3970,.012]] :
      [[1650,.042],[2534,.026],[4102,.009]];
    const length = steam ? 1.21 : bike ? .47 : 1.62;
    for (const delay of bike ? [0,.23] : [0]) {
      for (const [hz,level] of partials) {
        const osc = context.createOscillator(), amp = context.createGain();
        const at = context.currentTime + delay;
        osc.frequency.setValueAtTime(hz*(steam ? .91 : 1),at);
        osc.frequency.linearRampToValueAtTime(hz,at+.115);
        amp.gain.setValueAtTime(.00001,at);
        amp.gain.linearRampToValueAtTime(level,at+(steam ? .13 : .004));
        if (steam) {
          amp.gain.linearRampToValueAtTime(level*.72,at+.77);
          osc.frequency.linearRampToValueAtTime(hz*.97,at+length);
        }
        amp.gain.exponentialRampToValueAtTime(.00001,at+length);
        osc.connect(amp).connect(bus);
        osc.start(at);
        osc.stop(at+length+.02);
      }
    }
    landmarks++;
  }
  let landmarks = 0;
  function cue(kind) {
    if (
      !bus ||
      settings.mute ||
      document.hidden ||
      paused ||
      !settings.effects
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
    cup(reply) {
      if (!bus || settings.mute || !settings.effects || paused || document.hidden) return;
      const at=context.currentTime;
      // The crockery rings for a moment. The canvas muffles the two replies.
      for(const [hz,volume] of [[824,.071],[1753,.036],[2870,.014]]) {
        const osc=context.createOscillator(), gain=context.createGain();
        osc.frequency.value=reply ? hz*.76 : hz;
        gain.gain.setValueAtTime(.0001,at);
        gain.gain.linearRampToValueAtTime(reply ? volume*.7 : volume,at+.003);
        gain.gain.exponentialRampToValueAtTime(.0001,at+(reply ? .086 : .17));
        osc.connect(gain).connect(bus);
        osc.start(at);osc.stop(at+.18);
      }
    },
    drops() {
      if (!bus || settings.mute || !settings.effects) return;
      for (const delay of [0,.31]) {
        const at=context.currentTime+delay, drop=context.createOscillator(), gain=context.createGain();
        drop.frequency.setValueAtTime(delay?520:433,at);
        drop.frequency.exponentialRampToValueAtTime(delay?1020:850,at+.065);
        gain.gain.setValueAtTime(.0001,at);
        gain.gain.linearRampToValueAtTime(.12,at+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.22);
        drop.connect(gain).connect(bus);
        drop.start(at);
        drop.stop(at+.23);
      }
    },
    startFilm() {
      cut();
      prepare();
      terrain = "road";
      film = active = true;
      paused = duck = holding = false;
      lake = true;
      blend = 1;
      // Save the spring downbeat for the first walk, not the forest shot.
      destination = scoreId();
      elapsed = 3;
      for (const id of scorePower.keys()) scorePower.set(id, +(id === destination));
      if (destination === "piano") channels.get("piano").currentTime = 0;
      mix();
      syncVoice(0, false, true);
    },
    filmCue, cut,
    holdFilm(hold) {
      paused = hold;
      mix();
      syncVoice(cursor, holding, true);
      if (context) (hold ? context.suspend() : context.resume()).catch(() => {});
    },
    voiceReady, syncVoice,
    stopFilm() {
      film = false;
      voice.pause();
      voice.currentTime = 0;
      cut();
      mix();
    },
    voiceState: () => ({
      time: voice.currentTime, paused: voice.paused, muted: voice.muted,
      error: voice.error?.code ?? null, duration: voice.duration, volume: voice.volume,
    }),
    phrase,
    cue,
    landmark,
    foley,
    footstep,
    scene(isLake, quiet, area = "road", skies = false) {
      if (isLake === lake && duck === quiet && area === terrain && skies===weather) return;
      weather=skies;
      if (area!==terrain) for (const type of ["music","ambience"]) {
        const id=selected(type,area);
        if (id && channels.get(id)?.error) {
          channels.delete(id);
          levels.delete(id);
          message.textContent = "";
        }
      }
      terrain = area;
      lake = isLake;
      duck = quiet;
      mix();
    },
    effects: () => ({ ...counts, notes, contacts, landmarks, terrain, breeze: !!air, state: context?.state ?? "unused" }),
    pause(value) {
      paused = value;
      mix();
    },
    scoreTitle() {
      const id = scoreId();
      return Tale.poems[id === "music" ? "spring" : id === "piano" ? "lake" : id].score;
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
