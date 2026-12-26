/* Version 69: the page inside the iPhone app. On the web none of this may do anything. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), shim = read("ios/App/Shim.js");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x)), wait = () => new Promise(r => setTimeout(r, 0));

/* ---------- Apple Health ---------- */
function health({app = true, saved = {}, list = [], jobs = []} = {}) {
  const sent = [], store = {"gl-health": saved}, given = [];
  const ctx = {APP: app, BPApp: {call: async (t, d) => { sent.push([t, plain(d ?? null)]); return t === "health.workouts" ? {list} : {ok: true}; }, tell: (t, d) => sent.push([t, plain(d)])}, ls: {get: k => store[k], set: (k, v) => (store[k] = plain(v), true)}, pk: k => k, ME: () => ({id: "a"}), ic: () => "", $: () => null, toast() {},
    CV: {n: {DO: {}}}, S: [{id: "s1"}], D: {start: 1000}, commitDraft: () => ({id: "s2", sess: {mins: 40}}), delSess: async () => {}, renderHome() {}, document: {addEventListener() {}, hidden: false}, setTimeout() {}, Date};
  ctx.window = ctx; ctx.BothPlatesHealth = {importWorkouts: l => (given.push(...l), {added: l.length, skipped: 0, jobs}), join: () => true, redraw() {}};
  vm.createContext(ctx); vm.runInContext(cut("const HK=(()=>{", "\n/* The rest timer, on the Lock Screen") + ";this.HK=HK", ctx);
  return {ctx, HK: ctx.HK, sent, store, given};
}
test("a finished session goes to Apple Health only when someone has switched that on", () => {
  const run = {id: "c1", src: "live", act: "run", start: 1, ts: 9, dist: 5000, kcal: 300}, off = health(), on = health({saved: {out: true}});
  off.HK.out("saved", run); assert.deepEqual(off.sent, []); on.HK.out("saved", run);
  assert.deepEqual(on.sent, [["health.save", {id: "c1", type: "running", start: 1, end: 9, distance: 5000, energy: 300, indoor: false}]]);
  on.sent.length = 0; on.HK.out("saved", {...run, src: "health"}); on.HK.out("saved", {...run, src: "file"}); assert.deepEqual(on.sent, [], "what came from Health or a watch isn't sent back");
});
test("lifting is saved too, and taken out again when the workout is deleted", async () => {
  const h = health({saved: {out: true}}); h.ctx.commitDraft(); assert.deepEqual(h.sent[0], ["health.save", {id: "s2", type: "traditionalStrengthTraining", start: 1000, end: 1000 + 40 * 6e4}]);
  await h.ctx.delSess("s1"); assert.deepEqual(h.sent[1], ["health.delete", {id: "s1"}]);
});
test("a workout from Health that was deleted here stays deleted", async () => {
  const h = health({saved: {in: true, out: true}, list: [{uuid: "A"}, {uuid: "B"}]}); h.HK.out("deleted", {id: "h-A"}); assert.deepEqual(h.sent, [], "it isn't ours to delete from Health");
  await h.HK.pull(); assert.deepEqual(plain(h.given), [{uuid: "B"}]);
});
test("once the watch's workout is joined, the copy sent from here is taken back", async () => {
  const jobs = [{uuid: "U1", id: "h-U1", route: true}, {uuid: "U2", id: "s1", ours: true}], h = health({saved: {in: true, out: true}, jobs}); await h.HK.pull();
  assert.deepEqual(h.sent.slice(1), [["health.more", {uuid: "U2", route: false}], ["health.delete", {id: "s1"}], ["health.more", {uuid: "U1", route: true}]]);
});
test("a session joined with the watch's isn't sent again, and deleting it doesn't bring the watch's back", async () => {
  const h = health({saved: {in: true, out: true}, list: [{uuid: "U2"}]}); h.HK.out("saved", {id: "c1", src: "live", act: "run", start: 1, ts: 9, ext: "U2"}); assert.deepEqual(h.sent, []);
  h.HK.out("deleted", {id: "c1", ext: "U2"}); await h.HK.pull(); assert.deepEqual(plain(h.given), []);
});
test("it looks back three days past the last time, because a watch can be late", async () => {
  const h = health({saved: {in: true, at: 1e12}}); await h.HK.pull(); assert.deepEqual(h.sent[0], ["health.workouts", {since: 1e12 - 3 * 864e5}]);
  const never = health({saved: {in: false}}); await never.HK.pull(); assert.deepEqual(never.sent, []);
});
test("every activity that can come in from Health can go out as the same thing", () => {
  const types = new Set(Object.keys(vm.runInNewContext("(" + /const HEALTH=(\{[^;]+\});/.exec(html)[1] + ")")).filter(k => k !== "__proto__")), swift = read("ios/App/Health.swift");
  for (const t of Object.values(health().HK.TYPE)) { assert.ok(types.has(t), t); assert.match(swift, new RegExp(`"${t}"`)); }
});

/* ---------- the web stays as it was ---------- */
test("on the web the app's parts are off", () => {
  assert.match(html, /const APP=!!window\.BPApp;/); assert.match(html, /function board\(\)\{if\(!APP\)return;/); assert.match(html, /function storyTo\(copy,get\)\{\n if\(!APP\|\|!BPApp\.instagram\)return;/);
  assert.match(html, /transformRequest:url=>\(\{url:APP\?url\.replace\(MAPS\.from,/); const h = health({app: false, saved: {in: true, out: true}}); h.ctx.commitDraft(); assert.deepEqual(h.sent, []);
});

/* ---------- Shim.js ---------- */
function phone({points = [], log = null, kept = {}} = {}) {
  const sent = [], on = {}, box = new Map(Object.entries(kept)), Store = class { getItem(k) { return box.has(k) ? box.get(k) : null; } setItem(k, v) { box.set(k, String(v)); } removeItem(k) { box.delete(k); } clear() { box.clear(); } key(i) { return [...box.keys()][i] ?? null; } get length() { return box.size; } };
  const localStorage = new Store(), session = {}, ctx = {localStorage, Storage: Store, sessionStorage: {getItem: k => session[k] ?? null, setItem: (k, v) => session[k] = v}, navigator: {}, location: {reload: () => sent.push(["reload"])}, document: {hidden: false, addEventListener: (k, f) => on[k] = f}, HTMLAnchorElement: class { click() { sent.push(["real click"]); } }, addEventListener: (k, f) => on[k] = f,
    DOMException: class extends Error { constructor(m, n) { super(m); this.name = n; } }, setTimeout, clearTimeout, fetch, Blob, File, FileReader: class { readAsDataURL(b) { b.arrayBuffer().then(a => { this.result = `data:${b.type};base64,` + Buffer.from(a).toString("base64"); this.onload(); }); } }};
  ctx.window = ctx; ctx.webkit = {messageHandlers: {bothplates: {postMessage: async m => { sent.push([m.type, plain(m.data ?? null)]); if (m.type === "gps.on" || m.type === "gps.take") return {points: points.splice(0)}; if (m.type === "vault.get") return {log}; if (m.type === "share") return {done: ctx.shareDone ?? true}; return {ok: true}; }}}};
  vm.createContext(ctx); vm.runInContext(shim.replace("__BP_INFO__", '{"version":"1.0","os":"iOS 26.1"}'), ctx); return {ctx, sent, on, box};
}
test("positions that waited behind the lock arrive first, marked late, with their own times", async () => {
  const p = phone({points: []}), got = []; p.ctx.navigator.geolocation.watchPosition(x => got.push([x.late, x.timestamp, x.coords.latitude, x.coords.accuracy]), () => {}, {since: 5, cap: 7}); await wait();
  assert.deepEqual(p.sent.find(s => s[0] === "gps.on")[1], {since: 5, cap: 7}); p.ctx.BPApp.hand([[10, -32, 115, 6, 1, 3]], false);
  p.ctx.webkit.messageHandlers.bothplates.postMessage = async m => m.type === "gps.take" ? {points: [[11, -32.1, 115, 6, 1, 3], [12, -32.2, 115, 6, 1, 3]]} : {}; p.on.visibilitychange(); assert.equal(p.ctx.BPApp.late, true, "the page holds its minute notes until they are in");
  await wait(); await wait(); assert.deepEqual(plain(got), [[false, 10, -32, 6], [true, 11, -32.1, 6], [true, 12, -32.2, 6]]); assert.equal(p.ctx.BPApp.late, false);
});
test("GPS stops when the last watch does", async () => {
  const p = phone(), a = p.ctx.navigator.geolocation.watchPosition(() => {}), b = p.ctx.navigator.geolocation.watchPosition(() => {}); p.ctx.navigator.geolocation.clearWatch(a); assert.ok(!p.sent.some(s => s[0] === "gps.off")); p.ctx.navigator.geolocation.clearWatch(b); await wait(); assert.ok(p.sent.some(s => s[0] === "gps.off"));
});
test("backing out of the share sheet looks the same as it does in Safari", async () => {
  const p = phone(); await p.ctx.navigator.share({text: "x"}); p.ctx.shareDone = false; await assert.rejects(p.ctx.navigator.share({text: "x"}), e => e.name === "AbortError");
});
test("an empty log is filled from the second copy once, and a log that is there is never touched", async () => {
  const log = JSON.stringify({"gym.profiles": "[1]", "p.a.gl-sessions": "[2]"}), p = phone({log}); await wait(); await wait(); assert.equal(p.box.get("p.a.gl-sessions"), "[2]"); assert.ok(p.sent.some(s => s[0] === "reload"));
  const q = phone({log, kept: {"gym.profiles": "[9]"}}); await wait(); assert.ok(!q.sent.some(s => s[0] === "vault.get")); assert.equal(q.box.get("gym.profiles"), "[9]");
  const none = phone({log: null}); await wait(); await wait(); assert.ok(!none.sent.some(s => s[0] === "reload"));
});
test("leaving the app writes the second copy at once, and never an empty one", async () => {
  const p = phone({kept: {"gym.profiles": "[1]"}}); p.ctx.localStorage.setItem("k", "v"); p.ctx.document.hidden = true; p.on.visibilitychange(); assert.deepEqual(JSON.parse(p.sent.at(-1)[1].log), {"gym.profiles": "[1]", k: "v"});
  const e = phone(); e.ctx.document.hidden = true; e.on.visibilitychange(); assert.ok(!e.sent.some(s => s[0] === "vault.put"));
});

/* ---------- what the app carries ---------- */
test("the app takes every folder the page asks for", () => {
  const yml = read("ios/project.yml"), copied = [...(/for d in ([^;]+);/.exec(yml)[1]).split(" "), "night"];
  for (const d of ["fonts", "cards", "guides-ice", "medals", "night-ice", "night"]) { assert.ok(html.includes(d + "/"), d); assert.ok(copied.includes(d), d + " is missing from ios/project.yml"); }
});
test("the privacy and support pages exist, and the app links to the first", () => { for (const p of ["privacy.html", "support.html"]) assert.match(read(p), /data-contact/); assert.match(html, /Gym-Log\/privacy\.html/); });
test("the support address is in all three places, and it is the same one", () => {
  const to = /const SUPPORT="([^"]+)"/.exec(html)?.[1]; assert.match(to || "", /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i);
  for (const p of ["privacy.html", "support.html"]) { assert.ok(read(p).includes(`<a data-contact href="mailto:${to}">${to}</a>`), p); assert.doesNotMatch(read(p), /CONTACT/); }
});
test("chest pain gets the UK emergency number, and any other country's own", () => { assert.match(html, /call 999, or your local emergency number, straight away/); assert.doesNotMatch(html, /000 in Australia/); });

/* ---------- alerts for a locked phone ---------- */
test("rounds still to come are handed over with the right times, and only while the session runs", () => {
  const a = html.indexOf("const CARDIO=(()=>{"), K = vm.runInNewContext(html.slice(a, html.indexOf("\n})();", a) + 6) + ";CARDIO"), T0 = 1e12;
  const iv = K.cleanIv({work: 30, rest: 15, rounds: 3, warm: 60, cool: 60}), run = (L, t) => { const c = {K, L, run: () => L.on !== false, secsNow: () => t, now: () => T0, prefs: {cardioCues: true}, PH: {warm: "Warm-up", work: "Work", rest: "Recover", cool: "Cool-down"}};
    vm.createContext(c); return plain(vm.runInContext(cut("function cuesAhead(){", "\nif(APP)document") + ";cuesAhead()", c)); };
  const got = run({n: "Run", iv, skip: 0}, 50).map(x => [Math.round((x.at - T0) / 1000), x.title, x.body]);
  assert.deepEqual(got.slice(0, 3), [[10, "Work", "Round 1 of 3"], [40, "Recover", ""], [55, "Work", "Round 2 of 3"]]); assert.equal(got.at(-1)[1], "All rounds done");
  assert.deepEqual(run({n: "Run", mode: "time", secs: 600}, 540), [{at: T0 + 6e4, title: "Target reached", body: "Run, 10:00"}]); assert.deepEqual(run({n: "Run", iv, skip: 0, on: false}, 50), []); assert.deepEqual(run({n: "Run", mode: "open"}, 50), []);
});

/* ---------- words that have to fit between the plates ---------- */
test("the line under the bar is short enough to sit between the biggest plates", () => {
  const f = vm.runInNewContext("const fw=x=>String(Math.round(x*100)/100),nStackText=k=>k+' kg';" + cut("const nRigText=", ";\n") + ";nRigText");
  for (const [kind, kg, bar] of [["bar", 90, 20], ["bar", 302.5, 20], ["bar", 182.5, 0], ["bar", 20, 20], ["db", 30, 0]]) for (const line of f(kind, kg, bar).split("\n")) assert.ok(line.length <= 14, line);
  assert.equal(f("bar", 90, 20), "35 a side\n20 kg bar"); assert.match(html, /\.rigt\{[^}]*white-space:pre-line/); assert.match(html, /Go when\nit’s dark/);
});
test("medal progress fits one line on the shelf", () => {
  const f = vm.runInNewContext(/const nShort=[^\n]+/.exec(html)[0] + ";nShort");
  assert.equal(f("483,356.75 / 1,000,000 kg"), "483k / 1M kg"); assert.equal(f("48 / 100"), "48 / 100"); assert.equal(f("9,412.5 / 10,000 kg"), "9,412.5 / 10k kg"); assert.equal(f("999,999 / 1,000,000 kg"), "999k / 1M kg", "never rounds up to done");
});

/* ---------- the App Store pictures ---------- */
test("Apple takes ten pictures at most, and every one has a two-line headline and one short line under it", () => {
  const shots = plain(vm.runInNewContext(/const SHOTS = (\[[\s\S]*?\n\]);/.exec(read("tools/store/make.cjs"))[1]));
  assert.equal(shots.length, 10); assert.equal(new Set(shots.map(s => s[0])).size, 10);
  for (const [name, head, line] of shots) { assert.equal(head.split("<br>").length, 2, name); assert.ok(line.length <= 50, line); }
});
