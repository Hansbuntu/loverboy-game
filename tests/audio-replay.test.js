import { test } from "node:test";
import assert from "node:assert/strict";

test("the first tap can replay the primed clip and restore a stopped song", async t => {
  let el;
  const previous = globalThis.Audio;
  globalThis.Audio = class extends EventTarget {
    constructor() { super(); el = this; this.paused = true; this.duration = NaN; }
    getAttribute() { return this.src; }
    setAttribute(_, src) { this.src = src; this.currentTime = 0; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  };
  t.after(() => {
    if (previous === undefined) delete globalThis.Audio;
    else globalThis.Audio = previous;
  });

  const { music, unlockAudio } = await import("../js/audio.js");
  unlockAudio("one.mp3");
  music.load("one.mp3", { fromStart: true });
  await music.play(1);
  assert.equal(music.playing, true);
  assert.equal(el.muted, false);

  let ready = 0;
  music.whenReady(() => ready++);
  el.dispatchEvent(new Event("loadedmetadata"));
  music.pause();
  music.load("two.mp3", { position: 3.25 });
  assert.equal(music.position, 3.25);
  assert.equal(music.playing, false);
  el.dispatchEvent(new Event("error"));
  assert.equal(ready, 1, "the old clip must not call back again");
  assert.equal(music.failed, true);
  music.load("one.mp3", { fromStart: true });
  assert.equal(music.failed, false);
  assert.equal(music.position, 0);
});
