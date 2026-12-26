import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../js/config.js";
import { Constellation } from "../js/constellation.js";

// Record the foreground without depending on a browser or native canvas.
function context() {
  return {
    calls: [],
    save() {}, restore() {}, clearRect() {}, fillRect() {},
    createRadialGradient() { return { addColorStop() {} }; },
    translate(x, y) { this.calls.push([x, y]); },
    drawImage(image, ...rect) {
      assert.ok(rect.every(Number.isFinite));
      this.calls.push([image.width, image.height, this.globalAlpha, ...rect]);
    }
  };
}

test("each clear adds light, the last closes the dial and a retry resets it", (t) => {
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: context }) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });

  for (const { colors, goal } of CONFIG.levels) {
    const dial = new Constellation(colors);
    for (const [w, h] of [[640, 400], [500, 400], [500, 440]]) {
      const frame = (n, age, reduced = false, beat = 0) => {
        const ctx = context();
        dial.draw(ctx, w, h, n, goal, age, beat, reduced);
        assert.deepEqual(ctx.calls[0], [w / 2, Math.round(h * 0.29)]);
        return ctx.calls;
      };
      frame(0, 0);
      assert.equal(dial.tip, 0);
      for (let n = 1; n <= goal; n++) {
        const from = dial.tip;
        frame(n, 0);
        assert.equal(dial.tip, from);
        const accent = frame(n, 0.36);
        assert.ok(dial.tip > from);
        const cached = dial.g.calls.length;
        const still = frame(n, 1);
        assert.ok(accent.length > still.length);
        assert.deepEqual(frame(n, 0.1, true, 1), still);
        assert.equal(dial.g.calls.length, cached);
      }
      const final = frame(goal, 1);
      assert.ok(final.some(([w, h, , , , dw, dh]) => w === 9 && h === 8 && dw === 18 && dh === 16));
    }
  }
});
