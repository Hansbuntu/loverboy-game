import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRunStats } from "../js/progress.js";
import { resultFields } from "../js/result.js";
import { CONFIG } from "../js/config.js";
import { decodePNG } from "../tools/png.js";

test("active run time and attempts survive retries and reload, and reset with play again", () => {
  const store = new Map();
  const storage = { getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v), removeItem:k=>store.delete(k) };
  const run = createRunStats(storage, "test", 0);
  run.begin();
  run.tick(9);
  run.begin();
  run.tick(51);
  run.clear(1);
  const next = createRunStats(storage, "test", 1);
  assert.deepEqual(next.result(), { attempts: 2, seconds: 60 });
  next.reset();
  assert.equal(store.size, 0);
  assert.deepEqual(next.result(), { attempts: 0, seconds: 0 });
});

test("a partial history never invents attempts or time", () => {
  const run = createRunStats(null, "test", 6);
  run.begin();
  run.tick(1);
  run.clear(7);
  assert.equal(run.result(), null);
  assert.deepEqual(resultFields(7, 19, 21, run.result()).fields, [["Tracks","7/7"],["Hearts","19/21"]]);
});

test("completion card uses game results only", () => {
  const card = resultFields(7,19,21,{attempts:32, seconds:522, email:"private"});
  assert.equal(card.title,"The Romantic");
  assert.deepEqual(card.fields.slice(-2), [["Attempts","32"],["Run time","08:42"]]);
  assert.ok(!JSON.stringify(card).includes("private"));
});

test("every heart total picks the correct MiniDisc, with gold reserved for all 21", () => {
  const tiers = [
    [0, 6, "The Free Spirit", "blue"],
    [7, 13, "The Dreamer", "violet"],
    [14, 20, "The Romantic", "pink"],
    [21, 21, "The Heart Collector", "gold"]
  ];
  for (const [min, max, title, colour] of tiers) {
    for (let hearts = min; hearts <= max; hearts++) {
      const result = resultFields(7, hearts, 21, { attempts: 9 + hearts, seconds: 179.9 });
      assert.equal(result.title, title);
      assert.equal(result.art, "assets/share/minidisc-" + colour + ".webp");
      assert.deepEqual(result.fields, [
        ["Tracks", "7/7"], ["Hearts", hearts + "/21"],
        ["Attempts", String(9 + hearts)], ["Run time", "03:00"]
      ]);
    }
  }
});

test("offline files exist under the Pages subpath and requests stay private", async () => {
  const scope = "https://example.org/game/";
  const events = {};
  const self = { registration:{scope}, addEventListener:(type,fn)=>{ events[type]=fn; } };
  let files;
  const caches = { open:async()=>({addAll:list=>{files=list;}}) };
  vm.runInNewContext(fs.readFileSync("sw.js","utf8"),{self,URL,caches});
  let ready;
  events.install({waitUntil:p=>{ready=p;}});
  await ready;
  for (const item of files) {
    assert.ok(item.startsWith(scope) && fs.existsSync(item.slice(scope.length)), item);
    assert.ok(!item.includes("/audio/"));
  }
  for (const file of fs.readdirSync("js")) assert.ok(files.includes(scope+"js/"+file),file);
  for (const {art} of CONFIG.miniDiscs) assert.ok(files.includes(scope + art), art);
  for (const level of CONFIG.levels) {
    for (const path of [level.bg,level.tile,level.spike,level.block]) assert.ok(files.includes(scope+path));
  }
  for (const url of [CONFIG.email.endpoint, scope + ".git/config", scope + "SESSION_NOTES.md"]) {
    for (const method of ["GET","POST"]) events.fetch({request:{method,url},respondWith:()=>assert.fail(url)});
  }
  const manifest = JSON.parse(fs.readFileSync("manifest.json"));
  for (const icon of manifest.icons) {
    const img = decodePNG(fs.readFileSync(icon.src));
    assert.equal(icon.sizes,img.w+"x"+img.h);
  }
});
