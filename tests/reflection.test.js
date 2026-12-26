import { test } from "node:test";
import assert from "node:assert/strict";
import { Runner } from "../js/runner.js";
import { World } from "../js/world.js";
import { CONFIG } from "../js/config.js";

test("the floor fades the entire mirrored scene even when the hero resets alpha", t => {
  const previous = globalThis.document;
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });

  const events = [];
  const strip = { getContext: () => layer };
  const layer = {
    canvas: strip,
    clearRect(...rect) { events.push(["clear", ...rect]); },
    save() {},
    setTransform(...matrix) { assert.deepEqual(matrix, [1, 0, 0, -1, 0, 336]); },
    restore() {}
  };
  let allocations = 0;
  globalThis.document = { createElement() { allocations++; return strip; } };

  const world = Object.create(World.prototype);
  Object.assign(world, { W: 640, H: 400, groundY: 336 });
  const runner = Object.assign(Object.create(Runner.prototype), {
    W: 640, H: 400, groundY: 336, camX: 100, world, state: "running",
    course: { pits: [{ left: 200, right: 275 }] },
    drawObstacles(ctx, level, pulse, reflected) {
      assert.equal(ctx, layer);
      assert.ok(reflected);
      events.push("obstacles");
    },
    hero: { draw(ctx) {
      assert.equal(ctx, layer);
      ctx.globalAlpha = 1; // The trail and the late-level aura both do this.
      events.push("hero");
    } }
  });
  const target = {
    save() {}, restore() {}, beginPath() {}, clip() {},
    rect(...rect) { events.push(["clip", ...rect]); },
    drawImage(source, x, y) {
      assert.equal(source, strip);
      events.push(["composite", this.globalAlpha, x, y]);
    }
  };

  for (const level of CONFIG.levels) {
    world.cfg = level.world;
    if (!world.reflect) continue;
    runner.level = level;
    for (const dead of [false, true]) {
      runner.state = dead ? "dead" : "running";
      runner.deadT = dead ? 0.31 : 0;
      runner.drawReflection(target, { pulse: 1 }, world.reflect);
      assert.deepEqual(events.splice(0), [
        ["clear", 0, 0, 640, 64], "obstacles", ...(dead ? [] : ["hero"]),
        ["clip", 0, 336, 100, 64], ["clip", 175, 336, 465, 64],
        ["composite", world.reflect, 0, 336]
      ], level.track);
    }
  }
  assert.equal(allocations, 1, "reuse the strip across frames and levels");
  assert.deepEqual([strip.width, strip.height], [640, 64]);
});
