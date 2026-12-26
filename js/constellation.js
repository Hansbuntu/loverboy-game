import { glowSprite, glyph, mixHex } from "./art.js";

// Two mirrored paths from the point to the cleft. The five interior stars on
// each side plus the two shared stars make the twelve marks of a clock.
const STARS = [[0, 42], [22, 22], [42, 2], [48, -22], [32, -38], [12, -36], [0, -24]];
const INK = "#351937";
const LIGHT = "#fff8de";
const SIDES = [-1, 1];
const TRACE = 0.28;

// Sample on a two-pixel grid so both halves have the same staircase edges.
const path = [];
const marks = [0];
for (let i = 1; i < STARS.length; i++) {
  const [x, y] = STARS[i - 1], [u, v] = STARS[i];
  const steps = Math.max(Math.abs(u - x), Math.abs(v - y)) / 2;
  for (let j = 0; j < steps; j++) {
    path.push([x + 2 * Math.round((u - x) * j / (2 * steps)), y + 2 * Math.round((v - y) * j / (2 * steps))]);
  }
  marks.push(path.length);
}
path.push(STARS[STARS.length - 1]);
const end = path.length - 1;

function star(ctx, x, y, r, color) {
  ctx.fillStyle = INK;
  ctx.fillRect(x - r - 1, y - 2, 2 * r + 2, 4);
  ctx.fillRect(x - 2, y - r - 2, 4, 2 * r + 4);
  ctx.fillRect(x - 3, y - 3, 6, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x - r, y - 1, 2 * r, 2);
  ctx.fillRect(x - 1, y - r - 1, 2, 2 * r + 2);
  if (r >= 5) {
    ctx.fillRect(x - 3, y - 2, 6, 4);
    ctx.fillRect(x - 2, y - 4, 4, 8);
  }
  ctx.fillStyle = LIGHT;
  ctx.fillRect(x - 2, y - 2, 4, 4);
}

function outlined(ctx, name, color, x, y, w, h) {
  const edge = glyph(name, INK);
  ctx.drawImage(edge, x - 1, y, w, h);
  ctx.drawImage(edge, x + 1, y, w, h);
  ctx.drawImage(edge, x, y - 1, w, h);
  ctx.drawImage(edge, x, y + 1, w, h);
  ctx.drawImage(glyph(name, color), x, y, w, h);
}

export class Constellation {
  constructor(colors) {
    this.thread = mixHex(colors.accent, "#ff91bc", 0.55);
    this.bloom = glowSprite(this.thread, 64);
    this.dial = document.createElement("canvas");
    this.dial.width = this.dial.height = 144;
    this.g = this.dial.getContext("2d");
    this.g.imageSmoothingEnabled = false;
    this.g.translate(72, 72);
    this.tip = -1;
  }

  // Cache the dial between passes. Only redraw when a new pixel lights up.
  trace(tip) {
    const g = this.g;
    this.tip = tip;
    g.clearRect(-72, -72, 144, 144);
    g.globalAlpha = 0.64;
    g.drawImage(glowSprite(INK, 128), -72, -72, 144, 144);
    const angle = tip / end * Math.PI / 3;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    for (const side of SIDES) {
      // A faint dotted guide lets the silhouette read even on the first jump.
      for (let i = tip + 1; i <= end; i++) {
        if (i % 3 !== 0) continue;
        const [x, y] = path[i];
        g.globalAlpha = 0.42;
        g.fillStyle = INK;
        g.fillRect(side * x - 2, y - 2, 4, 4);
        g.globalAlpha = 0.72;
        g.fillStyle = LIGHT;
        g.fillRect(side * x - 1, y - 1, 2, 2);
      }
      // The hands open with the runner, from midnight to ten past ten.
      const length = side < 0 ? 15 : 21;
      for (const r of [2, 1]) {
        g.globalAlpha = r === 2 ? 0.8 : 1;
        g.fillStyle = r === 2 ? INK : mixHex(this.thread, LIGHT, 0.55);
        for (let i = 0; i <= tip; i++) {
          const [x, y] = path[i];
          g.fillRect(side * x - r, y - r, 2 * r, 2 * r);
        }
        if (r === 1) g.fillStyle = side < 0 ? this.thread : LIGHT;
        for (let i = 0; i <= length; i++) {
          const x = side * Math.round(sin * i);
          const y = -Math.round(cos * i);
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      }
      for (let i = 0; i < STARS.length; i++) {
        const [x, y] = STARS[i];
        if (!x && side < 0) continue;
        const lit = marks[i] <= tip;
        g.globalAlpha = lit ? 0.88 : 0.38;
        g.drawImage(this.bloom, side * x - 16, y - 16, 32, 32);
        g.globalAlpha = lit ? 1 : 0.65;
        star(g, side * x, y, lit ? 5 : 3, lit ? LIGHT : this.thread);
      }
    }
    g.globalAlpha = 1;
    if (tip < end) {
      outlined(g, "heart", this.thread, -4, -4, 9, 8);
      g.drawImage(glyph("heartShine", LIGHT), -4, -4);
    }
  }

  draw(ctx, w, h, passed, goal, age, pulse, reduced) {
    // Age uses the world's clock, which stops on pause and follows slow motion.
    const t = reduced || !passed ? 1 : Math.min(1, age / TRACE);
    const tip = Math.round(end * (passed - (1 - t) ** 2) / goal);
    if (tip !== this.tip) this.trace(tip);
    const won = tip === end;
    const beat = reduced ? 0 : pulse;
    const burst = won && !reduced ? Math.max(0, 1 - Math.abs(age - 0.36) / 0.33) : 0;
    ctx.save();
    ctx.translate(Math.round(w / 2), Math.round(h * 0.29));
    ctx.drawImage(this.dial, -72, -72);

    const [x, y] = path[tip];
    const flare = reduced || !passed ? 0 : Math.max(0, 1 - age / 0.55);
    for (const side of SIDES) {
      if (x === 0 && side < 0) continue;
      ctx.globalAlpha = 0.5 + 0.25 * beat + 0.25 * flare;
      ctx.drawImage(this.bloom, side * x - 24, y - 24, 48, 48);
      ctx.globalAlpha = 1;
      star(ctx, side * x, y, 5 + Math.round(4 * flare + beat), LIGHT);
    }

    // A single offbeat becomes a pair, then a small answering chord.
    if (!reduced && passed && age < 0.85) {
      const count = passed === goal ? 4 : passed >= goal / 2 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const u = (age - i * 0.085) / 0.58;
        if (u <= 0 || u >= 1) continue;
        const side = (passed + i) % 2 ? -1 : 1;
        const nx = side * Math.round(53 + 26 * u + (i > 1 ? 13 : 0));
        const ny = Math.round(10 - 24 * passed / goal - 24 * u + (i > 1 ? 22 : 0));
        ctx.globalAlpha = Math.sin(Math.PI * u);
        outlined(ctx, "note", i % 2 ? this.thread : LIGHT, nx - 5, ny - 7, 10, 14);
        ctx.drawImage(glyph("sparkle", LIGHT), nx - side * 8 - 2, ny + 7);
      }
    }
    ctx.globalAlpha = 0.25 + 0.18 * beat + 0.55 * burst;
    const radius = Math.round(18 + 10 * passed / goal + 36 * burst);
    ctx.drawImage(this.bloom, -radius, -radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
    if (won) {
      const size = 2 + Math.round(burst);
      const left = -Math.floor(9 * size / 2), top = -4 * size;
      outlined(ctx, "heart", "#ff527f", left, top, 9 * size, 8 * size);
      ctx.drawImage(glyph("heartShine", LIGHT), left, top, 9 * size, 8 * size);
    }
    ctx.restore();
  }
}
