/* Version 80: everything the app takes from other people is credited in one place. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), page = read("credits.html");
const part = page.split("<!--credits-->")[1].split("<!--/credits-->")[0], words = part.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test("each source is named with the words its licence asks for", () => {
  for (const s of ["Contains public sector information licensed under the Open Government Licence v3.0", "Open Food Facts", "Open Database Licence", "Database Contents Licence", "© OpenStreetMap contributors", "© OpenMapTiles", "OpenFreeMap", "GeoNames, under CC BY 4.0", "2024 Adult Compendium of Physical Activities", "MapLibre", "BSD 3-Clause", "ZXing", "Apache License 2.0", "The Barlow Project Authors", "SIL Open Font License 1.1", "Tesco"]) assert.ok(words.includes(s), s);
});
test("every server the page may contact is credited", () => {
  const hosts = [.../connect-src 'self' ([^;]+);/.exec(html)[1].matchAll(/https:\/\/([\w.]+)/g)].map(m => m[1].split(".").slice(-2).join("."));
  assert.ok(hosts.length); for (const h of hosts) assert.ok(part.includes(h), h);
});
test("the licence texts are in the app, kept for offline, and packed for the iPhone", () => {
  const files = [...part.matchAll(/href="(?!https:)([^"]+)"/g)].map(m => m[1]); assert.equal(files.length, 3);
  const sw = read("sw.js"), yml = read("ios/project.yml");
  for (const f of files) { assert.ok(read(f).length > 1000, f); if (!f.startsWith("map/")) assert.ok(sw.includes(`'${f}'`), f); assert.match(yml, new RegExp(`for d in [^;]*\\b${f.split("/")[0]}\\b`)); }
  assert.ok(sw.includes("'credits.html'")); assert.match(yml, /cp [^\n]*"\$FROM\/credits\.html"/);
});
test("Settings opens it, and says so when it can't be loaded", async () => {
  assert.match(html, /row\("credits","\w+","Credits and licences"/);
  const run = async fetch => { let shown = ""; const ctx = {fetch, esc: s => s, toast() {}, sheet: h => shown = h, document: {querySelectorAll: () => []}, $: () => ({})}; ctx.window = ctx; await vm.runInNewContext(cut("const CREDITS=(()=>{", "\n})();") + "\n})();CREDITS", ctx).open(); return shown; };
  const ok = await run(async () => ({ok: true, text: async () => page})); assert.match(ok, /UK food tables/); assert.doesNotMatch(ok, /<style|class="foot"|<h2>/);
  assert.match(await run(async () => { throw 0; }), /didn’t load/);
});
test("the public pages link to it", () => { for (const p of ["privacy.html", "support.html"]) assert.match(read(p), /href="credits\.html"/); });

/* ---------- one minimum age ---------- */
test("setup won't go past the first step, or skip it, without an age of 18 or over", () => {
  const check = (age, more = {}) => { const err = {}; const ctx = {$: () => err, A: {name: "Sam", pin: "", age, ht: "170", wt: "70", units: "kg", ...more}, stp: 0, PROFILES: []}; const ok = vm.runInNewContext(/const MIN_AGE=\d+;/.exec(html)[0] + cut("function suValid(){", "\n// Logs from before profiles") + ";suValid()", ctx); return ok || err.textContent; };
  for (const a of ["18", "45", 90]) assert.equal(check(a), true, a); for (const a of ["17", "14", "5"]) assert.match(check(a), /18 and over/, a); for (const a of ["", "0", "x", "91"]) assert.match(check(a), /Add your age/, a);
  assert.match(html, /dataset\.su==="builtin"\)\{if\(!suValid\(\)\)return;/, "skipping the questions is checked too");
});
test("every page gives the same minimum age", () => {
  const age = /const MIN_AGE=(\d+);/.exec(html)[1]; assert.equal(age, "18");
  for (const p of ["privacy.html", "support.html", "docs/app-store.md"]) assert.match(read(p), new RegExp(`for people aged ${age} and over`), p);
  assert.match(html, new RegExp(`const MINOR="BothPlates is for people aged ${age} and over`));
  for (const p of ["index.html", "privacy.html", "support.html", "docs/app-store.md", "README.md"]) assert.doesNotMatch(read(p), /\b14 (or|and) over|aged 14/, p);
});
test("someone under 18 from an older version keeps their age, so targets stay off", () => assert.match(html, /age:n\(i\.age,14,90\)/));

/* ---------- Apple Watch ---------- */
test("the Apple Watch guide promises only what the iPhone app reads", () => {
  const g = cut("DO.apple=()=>{", "\nDO.health="), swift = read("ios/App/Health.swift");
  for (const t of ["climb", "active calories", "average and highest heart rate", "up to 90 days", "leaves those workouts out", "Live heart rate. An Apple Watch doesn’t broadcast", "route, splits", "isn’t made or endorsed by Apple"]) assert.ok(g.includes(t), t);
  for (const k of ["distance", "elevation", "energy", "avgHeartRate", "maxHeartRate"]) assert.ok(swift.includes(`out["${k}"]`), k); assert.match(swift, /90 \* 86400/);
  const inn = /names: \[HKWorkoutActivityType: String\] = \[([^\]]+)\]/.exec(swift)[1]; assert.doesNotMatch(inn, /[sS]trength/, "strength from Health isn't read, as the guide says"); assert.doesNotMatch(swift, /HKWorkoutRoute|sleepAnalysis|stepCount/);
});
test("the guide opens from Settings and from Health and devices", () => { assert.match(html, /row\("apple","watch","Your Apple Watch"/); assert.match(html, /data-c="apple">Open/); });
