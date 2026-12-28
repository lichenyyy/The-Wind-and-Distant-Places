// Control readiness independently from the frame clock to force a slow shore change.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const media = new Map();
class Audio {
  paused = true;
  readyState = 4;
  currentTime = 0;
  addEventListener() {}
  set src(url) { media.set(url.split("/").pop(), this); }
  async play() { this.paused = false; }
  pause() { this.paused = true; }
}
let frame, now = 0;
const context = vm.createContext({
  Audio, document: { getElementById: () => ({ setAttribute() {} }), addEventListener() {} },
  window: {}, addEventListener() {},
  requestAnimationFrame(fn) { frame = fn; return 1; },
  cancelAnimationFrame() { frame = null; },
});
for (const file of ["tale", "sound"]) vm.runInContext(readFileSync("src/" + file + ".js", "utf8"), context);
const sound = vm.runInContext("SpringSound", context);
function step(frames, check) {
  while (frames-- > 0) {
    const callback = frame;
    frame = null;
    now += 20;
    callback?.(now);
    if (check) check(sound.status());
  }
}
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-7, a + " != " + b);
sound.startFilm();
sound.scene(false, false);
step(200);
assert.equal(sound.scoreTitle(), "湖心微澜");
assert.ok(sound.status().music.paused);
near(sound.status().piano.volume, .30 * .57);
near(sound.status().ambience.volume, .48 * .39);
near(sound.status().water.volume, 0);
sound.stopFilm();
step(165);
near(sound.status().music.volume, .30);
sound.scene(true, false, "summer");
step(165);
near(sound.status().summer.volume, .30);
sound.scene(false, false, "autumn");
const autumn = media.get("autumn.ogg");
autumn.readyState = 1;
step(240, s => near(s.summer.volume, .30));
autumn.readyState = 4;
autumn.onplaying();
const check = s => {
  near(s.music.volume, 0);
  near(s.piano.volume, 0);
  near(Math.hypot(s.summer.volume, s.autumn.volume, s.winter?.volume ?? 0), .30);
};
step(76, check);
near(sound.status().summer.volume, sound.status().autumn.volume);
sound.scene(false, false, "winter");
step(165, check);
near(sound.status().winter.volume, .30);
assert.ok(sound.status().summer.paused && sound.status().autumn.paused);
console.log("PASS film, delayed score, equal-power crossfade and mid-fade rerouting");
