// A single clock drives the gate, the walk cycle, the two lines and the sleeve.
// It runs on the same fixed step as the game so a hidden tab misses no frames.
const clamp = n => Math.min(1, Math.max(0, n));
const smooth = t => t * t * (3 - 2 * t);
const duration = 10.6;

export function endingCue(time, reduced = false) {
  const walk = clamp((time - 1.9) / 5.1);
  return {
    open: reduced ? 1 : smooth(clamp((time - 0.65) / 2.6)),
    walk: reduced ? 0.48 : walk,
    frame: reduced || walk === 1 ? 0 : Math.floor(walk * 40) % 8,
    line: time < 3.5 ? 0 : 1,
    sleeve: time >= 7.15,
    done: time >= duration
  };
}

// Project two hinged iron gates into the scene, rotating away from the camera.
// Coordinates are in the 800 x 500 space of the painted road.
function gates(g, open) {
  const angle = open * 1.58;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const project = (u, y) => {
    const d = 1 + sin * u * 0.82;
    return [(254 - u * 254 * cos) / d, 332 + (y - 332) / d];
  };
  function rail(points, thickness) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.strokeStyle = "#281836"; g.lineWidth = thickness; g.stroke();
    g.strokeStyle = "#955055"; g.lineWidth = thickness * 0.56; g.stroke();
    g.strokeStyle = "#ffc269"; g.lineWidth = thickness * 0.17; g.stroke();
  }
  g.save();
  g.translate(400, 0);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, y = 156 - 67 * smooth(u);
      const [x, top] = project(u, y);
      const size = 1 / (1 + sin * u * 0.82);
      rail([[x, top], project(u, 421)], (i % 10 ? 7 : 14) * size);
      g.fillStyle = "#542239";
      g.strokeStyle = "#ffc269";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, top - 17 * size); g.lineTo(x - 7 * size, top);
      g.lineTo(x, top + 10 * size); g.lineTo(x + 7 * size, top);
      g.closePath(); g.fill(); g.stroke();
    }
    for (const y of [175, 350, 403]) rail([project(0, y), project(1, y)], 10);
    for (const y of [0, 23]) {
      const curve = [];
      for (let i = 0; i <= 20; i++) curve.push(project(i / 20, y + 168 - 67 * smooth(i / 20)));
      rail(curve, 8);
    }
    for (let i = 0; i < 5; i++) {
      const u = i / 5;
      rail([project(u, 376), project(u + .1, 351), project(u + .2, 376),
        project(u + .1, 402), project(u, 376)], 5);
    }
    g.restore();
  }
  g.restore();
}

function walkHome(g, sheet, cue, time) {
  // Constant speed in depth: body height and step length fall together.
  const scale = 1 / (1 + cue.walk * 3.25);
  const height = Math.round(226 * scale);
  const feet = Math.round(332 + 151 * scale);
  const x = 400 + Math.round(Math.sin(cue.frame * Math.PI / 4) * 3 * scale);
  g.save();
  g.fillStyle = "#5e213e72";
  g.beginPath();
  g.ellipse(x, feet - 1, 48 * scale, 8 * scale, 0, 0, Math.PI * 2);
  g.fill();
  g.translate(x, feet - height);
  g.scale(height / 256, height / 256);
  // The long ends of the scarf lift in the breeze while the knot follows the shoulders.
  for (let j = 0; j < 2; j++) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const y = 59 + 11 * u + u * (12 * j + 10 * Math.sin(time * 5 - u * 5 + j));
      g.lineTo(-11 - u * (125 - j * 27), y);
    }
    g.strokeStyle = "#a4481a"; g.lineWidth = 14 - j * 4; g.stroke();
    g.strokeStyle = j ? "#fd9b1b" : "#ffcb34"; g.lineWidth = 10 - j * 4; g.stroke();
    g.strokeStyle = "#ffed98"; g.lineWidth = 2; g.stroke();
  }
  g.drawImage(sheet, cue.frame * 128, 0, 128, 256, -64, 0, 128, 256);
  g.restore();
}

export class Epilogue {
  constructor(root, album, count) {
    this.root = root;
    this.art = album.ending;
    this.g = root.querySelector("canvas").getContext("2d");
    this.line = root.querySelector("#endingLine");
    this.cover = root.querySelector("#endingCover");
    root.querySelector("#endingArtist").textContent = album.artist;
    root.querySelector("#endingTitle").textContent = album.title;
    root.querySelector("#endingCount").textContent = count + " / " + count + " tracks unlocked";
  }

  preload() {
    if (this.sky) return;
    this.sky = new Image();
    this.walker = new Image();
    this.sky.src = this.art.sunrise;
    this.walker.src = this.art.walk;
    this.cover.src = this.art.artwork;
  }

  start(reduced) {
    this.preload();
    this.time = 0;
    this.reduced = reduced;
    this.currentLine = -1;
    this.stillDrawn = false;
    this.root.hidden = false;
    this.root.classList.remove("sleeve");
    this.draw();
  }

  stop() { this.root.hidden = true; }

  update(dt) {
    this.time += dt;
    return this.time >= duration;
  }

  draw() {
    const cue = endingCue(this.time, this.reduced);
    if (cue.sleeve) {
      if (!this.root.classList.contains("sleeve")) this.root.classList.add("sleeve");
      return;
    }
    if (cue.line !== this.currentLine) {
      this.currentLine = cue.line;
      this.line.textContent = this.art.lines[cue.line];
      this.line.dataset.line = cue.line;
    }
    const g = this.g;
    const time = this.reduced ? 0 : this.time;
    if (!this.sky.naturalWidth || this.stillDrawn) return;
    if (this.reduced && this.walker.naturalWidth) this.stillDrawn = true;
    g.drawImage(this.sky, 0, 0, 800, 500);
    g.fillStyle = "rgba(29,10,48," + (0.5 * (1 - cue.open)) + ")";
    g.fillRect(0, 0, 800, 500);
    gates(g, cue.open);
    if (this.walker.naturalWidth) walkHome(g, this.walker, cue, time);
    for (let i = 0; i < 42; i++) {
      const x = (i * 179 + time * (11 + i % 9)) % 800;
      const y = 500 - ((i * 113 + time * (9 + i % 12)) % 460);
      const r = i % 3 + 1;
      g.fillStyle = i % 2 ? "#ffdc76ce" : "#fff2bdce";
      g.fillRect(Math.round(x + 10 * Math.sin(i + time)), Math.round(y), r, r);
    }
  }
}
