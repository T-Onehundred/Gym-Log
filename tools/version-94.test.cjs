/* Version 94: it opens at once, and it runs smoother. */
const {test} = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm");
const {readFileSync, existsSync} = require("node:fs"), {join} = require("node:path");
const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8"), sw = readFileSync(join(root, "sw.js"), "utf8");
const css = html.slice(html.indexOf("<style>"), html.lastIndexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");
const part = (a, b) => { const i = html.indexOf(a); assert.ok(i > 0, a); return html.slice(i, html.indexOf(b, i)); };

/* the worker, with a net that can be slow, new or dead */
function worker(kept, net) {
  const box = new Map(Object.entries(kept)), on = {}, strip = u => u.split(/[?#]/)[0];
  const cache = {match: async (r, o) => { const u = typeof r === "string" ? new URL(r, "https://x.io/app/").href : r.url; return box.get(o?.ignoreSearch ? strip(u) : u); }, put: async (k, v) => { box.set(typeof k === "string" ? k : k.url, v.text); }};
  const ctx = vm.createContext({self: {addEventListener: (n, f) => { on[n] = f; }, registration: {scope: "https://x.io/app/"}}, location: {origin: "https://x.io"}, URL, setTimeout, clearTimeout, caches: {open: async () => cache, keys: async () => []}, fetch: net, Response: {error: () => "error"}, Request: class {}});
  vm.runInContext(sw, ctx);
  return {box, ask(url, mode = "navigate") { let out, more = []; on.fetch({request: {url, mode, method: "GET", cache: "default", headers: {get: () => null}}, respondWith: p => { out = p; }, waitUntil: p => more.push(p)}); return {out, more}; }};
}
const page = text => ({ok: true, text, clone() { return this; }}), HOME = "https://x.io/app/";

test("the app opens from the phone, however slow the net is, and the newer page is there next time", async () => {
  let answer; const w = worker({[HOME]: "old"}, () => new Promise(r => { answer = r; }));
  const a = w.ask(HOME + "?from=home"); assert.equal(await a.out, "old", "it does not wait for the net");
  answer(page("new")); await Promise.all(a.more); assert.equal(w.box.get(HOME), "new", "kept under the plain address");
  assert.equal(await w.ask(HOME).out, "new");
});
test("no copy yet: the net; no net: the app itself; and other pages are never swapped for it", async () => {
  assert.equal((await worker({}, async () => page("fresh")).ask(HOME).out).text, "fresh");
  const dead = async () => { throw Error("offline"); };
  assert.equal(await worker({[HOME + "index.html"]: "app"}, dead).ask(HOME + "somewhere").out, "app");
  assert.equal((await worker({[HOME + "index.html"]: "app"}, async () => page("other")).ask(HOME + "other.html").out).text, "other");
  assert.equal(await worker({[HOME + "fonts/a-1.woff2"]: "letters"}, dead).ask(HOME + "fonts/a-1.woff2", "cors").out, "letters");
});
test("the lit logo is the first thing in the page, before the styles and the script", () => {
  const b = html.indexOf("<body>"), f = html.indexOf('<div id="first"'); assert.ok(b > 0 && f > b && f < html.indexOf("<style>"));
  assert.doesNotMatch(html.slice(0, b), /<style/); assert.match(html, /^<!DOCTYPE html>\n<html[^>]*style="background:#030404"/);
  assert.equal(/<div id="first"[\s\S]*?<path[^>]* d="([^"]+)"/.exec(html)[1], /id="ttl"[\s\S]*?<path[^>]*? d="([^"]+)"/.exec(html)[1], "the same mark as everywhere else");
  assert.match(html, /act\.draw\(\);[^\n]*if\(count===1\)requestAnimationFrame\(lit\)/, "the start screen takes it away once it is up itself");
  assert.match(html, /if\(!document\.getElementById\("nstart"\)\)document\.getElementById\("first"\)\?\.remove\(\);/, "it can never stay in the way");
});
test("there is a launch picture for each size of iPhone, exactly as big as its screen", () => {
  const l = [...html.matchAll(/<link rel="apple-touch-startup-image" href="(launch\/(\d+)x(\d+)-(\d)\.png)" media="\(device-width:(\d+)px\) and \(device-height:(\d+)px\) and \(-webkit-device-pixel-ratio:(\d)\)/g)];
  assert.ok(l.length >= 13);
  for (const [, f, w, h, d, ...m] of l) { assert.deepEqual([w, h, d], m); assert.ok(existsSync(join(root, f)), f); const b = readFileSync(join(root, f)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [w * d, h * d], f); }
  const sizes = JSON.parse(/const SIZES=(\{[^}]+\})/.exec(html)[1]); for (const k of Object.keys(sizes)) assert.ok(l.some(m => m[2] + "x" + m[3] === k), k + " has a picture");
});
test("Today moves at full speed, and rests completely when left alone", () => {
  const loop = part("function nHomeLoop(){", "/* any touch wakes it");
  assert.doesNotMatch(loop, /innerHTML|<path/, "nothing is drawn again for a frame"); assert.doesNotMatch(loop, /<gap|return true/, "no frame is skipped");
  assert.match(loop, /translate3d/); assert.match(loop, /nHome\.nap=setTimeout\(nHomeLoop,/);
  assert.equal(html.split('filter="url(#nblur)"').length, 2, "the glow is blurred in one place only");
});
test("nothing that runs for ever has to be painted", () => {
  const bad = [...css.matchAll(/animation:([\w-]+)[^;}]*infinite/g)].map(m => m[1]).filter(n => { const k = new RegExp("@keyframes " + n + "\\{((?:[^{}]*\\{[^{}]*\\})*)\\}").exec(css); return k && /(^|[{;])(left|top|width|height|box-shadow|background[\w-]*):/.test(k[1]); });
  assert.deepEqual(bad.filter(n => !["sheen"].includes(n)), []);
  assert.match(css, /body::before\{content:none;display:none;animation:none\}/, "the old glow is off, not only hidden");
});
test("no style asks a question of the whole page", () => {
  for (const m of css.matchAll(/([^{},]*):has\(((?:[^()]|\([^()]*\))*)\)/g)) {
    assert.doesNotMatch(m[1].trim().split(/[\s>+~]+/).pop(), /^(html|body|:root|#app|\.view|\.slide|\.ex|#v-\w+|#track)?(\W|$)(?!.)/, m[0]);
    assert.doesNotMatch(m[2], /^(i|b|s|img|span|div|svg|\*)\b|nth-child/, m[0] + " is asked again each time any such thing is added");
  }
});
test("a press measures the page once for the digits and once for the plates", () => {
  assert.equal(part("function nOdo(el,text,fast){", "/* ---------- drag").split("offsetWidth").length, 2);
  assert.equal(part("function nRig(box,kind", "const nRigText").split("offsetWidth").length, 2);
});
test("tools nobody can see do not swing", () => {
  assert.match(part("function nSwayStep(dt){", "/* two hooks"), /if\(o\.off\)\{o\.x=o\.xv=o\.a=o\.v=o\.t=o\.tv=0/); assert.match(html, /nSwayStep\.shut=\(\)=>document\.getElementById\("hubLayer"\)\.hidden/);
  assert.match(css, /\.nhang \.nsw\{transition:none;/);
});
test("the button on the start screen stays under the finger", () => assert.match(css, /#nstart \.ns-skip:active:not\(:disabled\)\{transform:translateX\(-50%\)/));
