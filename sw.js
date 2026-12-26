// All URLs are scoped to this game, including on GitHub Pages subpaths.
const prefix = "td-loverboy-runner:" + self.registration.scope + ":";
const cacheName = prefix + "2";
const numbered = (base, count, padded = false) => Array.from({ length: count }, (_, i) =>
  base + String(i + 1).padStart(padded ? 2 : 1, "0") + ".png");
const files = [
  "index.html", "manifest.json", "css/style.css", "css/story.css", "css/extras.css",
  ..."app art audio collisions confetti config constellation course email epilogue haptics hero input install loop particles physics player progress result runner settings sprites world"
    .split(" ").map(name => "js/" + name + ".js"),
  ..."dm-serif-display instrument-serif-italic pixelify-sans-400 pixelify-sans-700 shrikhand"
    .split(" ").map(name => "assets/fonts/" + name + ".woff2"),
  ..."pink gold violet blue".split(" ").map(name => "assets/share/minidisc-" + name + ".webp"),
  ..."apple-touch-icon favicon-16 favicon-32 game-192 game-512".split(" ").map(name => "assets/icons/" + name + ".png"),
  ...["backgrounds/level", "tiles/tile", "obstacles/spike", "obstacles/block"]
    .flatMap(base => numbered("assets/" + base + "-", 7, true)),
  ...[["run", 8], ["idle", 4], ["win", 3], ["death", 4]]
    .flatMap(([name, n]) => numbered("assets/sprites/" + name + "-", n)),
  ..."block blockcap fall jump spike whoa".split(" ").map(name => "assets/sprites/" + name + ".png"),
  "assets/sprites/homeward.webp", "assets/backgrounds/sunrise.webp", "assets/backgrounds/epilogue.webp"
];
const url = path => new URL(path, self.registration.scope).href;
const shell = new Set(files.map(url));
const clips = new Set(Array.from({length: 7}, (_, i) => url("audio/track-0" + (i+1) + ".mp3")));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...shell])));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Use only full responses from the normal beat analysis fetch for offline audio.
// The media element can request any byte range of an earned clip.
async function partial(response, range) {
  const bytes = await response.arrayBuffer();
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!match || +match[1] >= bytes.byteLength) return new Response(null, { status: 416 });
  const start = +match[1], end = Math.min(match[2] ? +match[2] : bytes.byteLength - 1, bytes.byteLength - 1);
  if (end < start) return new Response(null, { status: 416 });
  return new Response(bytes.slice(start, end + 1), { status: 206, headers: {
    "Content-Type": "audio/mpeg", "Content-Length": end - start + 1,
    "Content-Range": "bytes " + start + "-" + end + "/" + bytes.byteLength, "Accept-Ranges": "bytes"
  } });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const key = request.url.split("?")[0];
  const path = key === url("./") ? url("index.html") : key;
  if (!shell.has(path) && !clips.has(path)) return;
  const range = request.headers.get("Range");
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
    } catch {
      const cached = await caches.match(path, { cacheName });
      if (cached) return range ? partial(cached, range) : cached;
      return new Response(null, { status: 503 });
    }
    if (clips.has(path) && [404, 410].includes(response.status)) {
      event.waitUntil(caches.open(cacheName).then(cache => cache.delete(path)).catch(() => {}));
    }
    if (response.status === 200 && !range && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(caches.open(cacheName).then(cache => cache.put(path, copy)).catch(() => {}));
    }
    return response;
  })());
});
