import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { CONFIG } from "../js/config.js";
import { endingCue } from "../js/epilogue.js";
import { Hero } from "../js/hero.js";
import { Runner } from "../js/runner.js";

test("each chapter has a distinct line and scarf colour", () => {
  const stories = CONFIG.levels.map(level => level.story);
  for (const field of ["line", "scarf"]) {
    assert.equal(new Set(stories.map(s => s[field])).size, stories.length);
  }
  const { sunrise, walk, artwork } = CONFIG.album.ending;
  for (const file of [sunrise, walk, artwork]) {
    assert.ok(existsSync(new URL("../" + file, import.meta.url)), file);
  }
  const hero = new Hero();
  stories.forEach((story, index) => {
    assert.match(story.scarf, /^#[a-f0-9]{6}$/i);
    hero.setChapter(story, index / (stories.length - 1));
    hero.reset(100, 336);
    assert.equal(hero.fabric.main, story.scarf);
  });
});

test("heartlight depends on the current run and never on saved progress", () => {
  const runner = Object.assign(Object.create(Runner.prototype), {
    state: "running", player: { y: 300 }, course: { hearts: [{}, {}, {}], goal: 10 }
  });
  for (const hearts of [0, 1, 2, 3, 0]) {
    runner.hearts = hearts;
    assert.equal(runner.heroState(.25).fullHeart, hearts === 3);
  }
});

test("the gate opens before the walk ends and the sleeve follows both lines", () => {
  assert.equal(endingCue(0).open, 0);
  assert.equal(endingCue(0).line, 0);
  assert.equal(endingCue(3.5).open, 1);
  assert.equal(endingCue(4).line, 1);
  assert.equal(endingCue(7).walk, 1);
  assert.equal(endingCue(7).sleeve, false);
  assert.equal(endingCue(8).sleeve, true);
  assert.equal(endingCue(8).done, false);
  assert.equal(endingCue(11).done, true);
  const frames = new Set();
  for (let n = 0; n < 420; n++) frames.add(endingCue(n / 60).frame);
  assert.deepEqual([...frames], [0, 1, 2, 3, 4, 5, 6, 7]);
});

test("reduced motion preserves the story with an open gate and still pose", () => {
  for (const time of [0, 1, 2.5, 4, 6, 8, 11]) {
    const still = endingCue(time, true);
    assert.deepEqual(still, { ...endingCue(time), open: 1, walk: 0.48, frame: 0 });
  }
});
