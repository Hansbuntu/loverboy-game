import { CONFIG } from "./config.js";

export function earnedDisc(hearts) {
  return CONFIG.miniDiscs.find(disc => hearts >= disc.minHearts);
}

// Only pass verified run data to the renderer. Earlier saves may have no history.
export function resultFields(count, hearts, max, run) {
  const disc = earnedDisc(hearts);
  const fields = [["Tracks", count + "/" + CONFIG.levels.length], ["Hearts", hearts + "/" + max]];
  if (run) {
    const seconds = Math.round(run.seconds);
    const pad = n => String(n).padStart(2, "0");
    fields.push(["Attempts", String(run.attempts)], ["Run time", pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60)]);
  }
  return { ...disc, fields };
}

// Build a single 9:16 PNG for the preview, download and system share sheet.
// The sleeve ends just below its divider. No sample numbers are in the assets.
async function drawCard({ art, accent, fields }) {
  const sleeve = new Image();
  sleeve.src = art;
  await sleeve.decode();

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / 941, canvas.height / 1672);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sleeve, 0, 0, 941, 1472);
  // Continue the bare strip below the rule to match the sleeve's paper texture.
  for (let y = 1472; y < 1672; y += 16) {
    ctx.drawImage(sleeve, 0, 1456, 941, 16, 0, y, 941, 16);
  }

  ctx.textAlign = "center";
  const col = 920 / fields.length;
  fields.forEach(([label, value], i) => {
    const x = 10.5 + (i + 0.5) * col;
    ctx.font = '900 74px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = "#fffaf2";
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.strokeText(value, x, 1547, col - 32);
    ctx.fillText(value, x, 1547, col - 32);

    ctx.fillStyle = accent;
    ctx.font = "bold 25px Arial, sans-serif";
    const letters = label.toUpperCase().split("");
    const widths = letters.map(letter => ctx.measureText(letter).width);
    const width = widths.reduce((a, b) => a + b, 0) + (letters.length - 1) * 4;
    let left = x - width / 2;
    letters.forEach((letter, j) => {
      ctx.fillText(letter, left + widths[j] / 2, 1587);
      left += widths[j] + 4;
    });
  });
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), "image/png"));
}

export function setupResult(config, progress, hearts, stats) {
  const $ = id => document.getElementById(id);
  const dialog = $("resultDialog"), image = $("resultImage"), status = $("resultStatus");
  const save = $("saveCard"), share = $("shareCard");
  let file, url, generation = 0;
  dialog.addEventListener("close", () => {
    generation++;
    if (url) URL.revokeObjectURL(url);
    url = file = null;
    image.removeAttribute("src");
    save.removeAttribute("href");
    image.hidden = save.hidden = share.hidden = true;
  });
  $("resultBtn").addEventListener("click", async () => {
    if (!progress.complete || dialog.open) return;
    const id = ++generation;
    status.textContent = "Making your MiniDisc…";
    dialog.showModal();
    const result = resultFields(progress.count, hearts.total, hearts.max, stats.result());
    save.download = "loverboy-" + result.title.toLowerCase().replaceAll(" ", "-") + ".png";
    dialog.style.setProperty("--recap", result.accent);
    try {
      const blob = await drawCard(result);
      if (id !== generation || !dialog.open) return;
      url = URL.createObjectURL(blob);
      image.src = save.href = url;
      image.alt = [config.album.title, result.title, ...result.fields.map(([k,v]) => k + " " + v)].join(", ");
      image.hidden = save.hidden = false;
      status.textContent = "";
      if (navigator.share && navigator.canShare) {
        file = new File([blob], save.download, { type: blob.type });
        share.hidden = !navigator.canShare({ files: [file] });
      }
    } catch {
      if (id === generation) status.textContent = url ? "Save the image to share it." : "Couldn’t make your card. Close and try again.";
    }
  });
  share.addEventListener("click", async () => {
    try {
      await navigator.share({ files: [file], title: config.album.title });
    } catch (error) {
      if (error.name !== "AbortError") status.textContent = "Save the image to share it.";
    }
  });
}
