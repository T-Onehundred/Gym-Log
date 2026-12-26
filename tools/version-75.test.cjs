/* Version 75: Garmin sync. Live heart rate for lifting and cardio, strength workouts from watch files, and what the app says about both. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), plain = x => JSON.parse(JSON.stringify(x));
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const {K, W} = new Function(cut("const CARDIO=(()=>{", "/* ====") + cut("const WATCH=(()=>{", "\nlet reduced=").replace(/\n\}\)\(\);[\s\S]*$/, "\n})();") + "return {K:CARDIO,W:WATCH}")();

/* ---------- counting ---------- */
test("an hour of beats gives the right average, highest, zones and half-minute line", () => {
  const h = K.hrNew("strap"), hz = K.heart({max: 200}, 0); for (let t = 1; t <= 3600; t++) { const b = t <= 1800 ? 110 : 150; K.hrAdd(h, b, 1, t - .5, K.zoneOf(b, hz)); }
  const s = K.hrDone(h, false); assert.deepEqual(s.hr, {avg: 130, max: 150, src: "strap"}); assert.deepEqual(s.zones, [1800, 0, 1800, 0, 0]); assert.equal(s.trace.length, 120); assert.equal(s.trace[0], 110); assert.equal(s.trace.at(-1), 150); assert.equal(s.zest, undefined);
  assert.equal(K.hrDone(h, true, 600).trace.length, 20, "a session that ended earlier keeps only its own part of the line");
});
test("silence stays a gap, and a few seconds of heart rate are not worth keeping", () => {
  const h = K.hrNew("strap"); for (let t = 0; t < 60; t++) K.hrAdd(h, 100, 1, t, 0); for (let t = 180; t < 240; t++) K.hrAdd(h, 120, 1, t, 0);
  assert.deepEqual(h.tr, [100, 100, 0, 0, 0, 0, 120, 120]); const few = K.hrNew("strap"); K.hrAdd(few, 90, 5, 0, 0); assert.deepEqual(K.hrDone(few), {}); assert.deepEqual(K.hrDone(undefined), {});
});
test("the count goes on where it was after a restart, and a damaged one is dropped", () => {
  const h = K.hrNew("strap"); K.hrAdd(h, 100, 10, 5, 1); const back = K.hrOpen(plain(h)); K.hrAdd(back, 120, 10, 15, 1); assert.equal(back.tr[0], 110);
  for (const bad of [null, 5, {}, {n: 1, sum: "x", max: 1, z: [0, 0, 0, 0, 0]}, {n: 1, sum: 1, max: 1, z: [1]}]) assert.equal(K.hrOpen(bad), null);
  assert.deepEqual(K.hrOpen({n: 60, sum: 6000, max: 110, z: [0, 0, 0, 0, 0], src: "strap"}).tr, [], "a session left open by an older version still opens");
});
test("a backup can't put nonsense where heart rate goes", () => {
  assert.deepEqual(K.hrRead({hr: {avg: 9999, max: "<b>"}, zones: ["a"], trace: [120, 130]}), {}); assert.deepEqual(K.hrRead({hr: {avg: 120, src: "<img>"}, trace: ["<img>", 130, 9e9, 125, 0, 0]}), {hr: {avg: 120, src: "typed"}, trace: [0, 130, 0, 125]});
  assert.ok(K.hrRead({hr: {avg: 120}, trace: Array(9999).fill(120)}).trace.length <= 480);
  const clean = new Function("CARDIO", cut("function cleanSessions(list){", "// A swap is saved") + "return cleanSessions")(K), [s] = plain(clean([{id: "s1", ts: 5, log: [], hr: {avg: 1e9}, zones: "x", trace: [1]}])); assert.deepEqual(s, {id: "s1", ts: 5, log: []});
  const [ok] = plain(clean([{id: "s1", ts: 5, log: [], hr: {avg: 120, max: 150, src: "strap"}}])); assert.deepEqual(ok.hr, {avg: 120, max: 150, src: "strap"});
});

/* ---------- where a reading goes ---------- */
function page({app = false, D = null, L = null} = {}) {
  const sent = [], store = {}, clock = {t: 1e12}, ctx = {K, APP: app, D, L, sent, store, view: "", prefs: {}, navigator: {}, now: () => clock.t, HZ: () => K.heart({max: 200}, 0), run: () => K.running(ctx.L), secsNow: () => K.elapsed(ctx.L, clock.t), pk: k => k, ls: {get: (k, d) => store[k] ?? d, set: (k, v) => (store[k] = plain(v), true)}, moved: () => false, LOGIN: {keep: () => { store.kept = (store.kept || 0) + 1; }},
    ic: () => "", esc: x => String(x), toast: t => sent.push(["toast", t]), sheet() {}, jot() { sent.push(["jot"]); }, renderLive() {}, paintHR() {}, setInterval: () => 1, clearInterval() {}, setTimeout: (f, ms) => { sent.push(["later", ms, f]); }, DO: {}, $: q => q === "#hrBox" ? null : {classList: {contains: () => true}, querySelector: () => null}, document: {querySelectorAll: () => [], addEventListener() {}}, nDevice: {ios: false}, closeSheet() {}, location: {origin: "https://x", pathname: "/"},
    BPApp: {late: false, call: async (t, d) => { sent.push([t, plain(d ?? null)]); return t === "heart.resume" ? {state: "looking", id: d.id, name: d.name, found: []} : {ok: true}; }, tell: (t, d) => sent.push([t, plain(d ?? null)])}};
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(cut("const SN={", "DO.hr=()=>{sheet(").replace(/^const SN/, "var SN") + ";this.api={heard,news,hrWake,idle,sensor,hrBox,gmRow}", ctx); return {ctx, sent, store, clock, ...ctx.api, SN: ctx.SN};
}
test("a reading goes to the running cardio session, or else to the open workout", () => {
  const p = page({D: {start: 1e12, ex: {}}}); for (let i = 0; i < 60; i++) { p.clock.t += 1000; p.heard(120); } assert.equal(Math.round(p.ctx.D.hr.n), 59); assert.ok(p.store.kept >= 3 && p.store.kept < 7, "saved now and then, not on every beat");
  p.ctx.L = {segs: [[p.clock.t, 0]], log: [], gps: null}; for (let i = 0; i < 30; i++) { p.clock.t += 1000; p.heard(150); } assert.equal(Math.round(p.ctx.L.hr.n), 30); assert.equal(Math.round(p.ctx.D.hr.n), 59, "not counted twice");
  p.ctx.L.segs[0][1] = p.clock.t; for (let i = 0; i < 10; i++) { p.clock.t += 1000; p.heard(110); } assert.equal(Math.round(p.ctx.L.hr.n), 30, "a pause doesn't count"); assert.equal(p.heard(500), false); assert.equal(p.heard(0), false);
});
test("a silence counts for five seconds at most, and the same reading twice counts once", () => {
  const p = page({D: {start: 1e12, ex: {}}}); p.heard(100, "strap", 1e12 + 1000); p.heard(100, "strap", 1e12 + 60000); assert.equal(p.ctx.D.hr.n, 5); assert.equal(p.heard(100, "strap", 1e12 + 60000), false); assert.equal(p.heard(100, "strap", 1e12 + 2000), false); assert.equal(p.ctx.D.hr.n, 5);
});
test("a workout nobody finished stops counting ten minutes after its last set", () => {
  const D = {start: 1e12, at: 1e12 + 20 * 60e3, ex: {}}, p = page({D}); for (let s = 1; s <= 3 * 3600; s++) p.heard(100, "strap", 1e12 + s * 1000); assert.equal(Math.round(D.hr.n), 30 * 60 - 1);
});
test("in the app, what was heard behind the lock lands at the time it came", () => {
  const p = page({app: true, D: {start: 1e12, ex: {}}}); p.news({state: "on", id: "A", name: "Forerunner", found: []}); assert.deepEqual(p.store["gl-heart"], {id: "A", name: "Forerunner"});
  p.clock.t = 1e12 + 1200e3; p.news({state: "on", id: "A", name: "Forerunner", found: [], beats: Array.from({length: 1200}, (_, i) => [1e12 + (i + 1) * 1000, 100 + (i >= 600 ? 40 : 0)])});
  assert.equal(Math.round(p.ctx.D.hr.n), 1199); assert.deepEqual([p.ctx.D.hr.tr[0], p.ctx.D.hr.tr[39]], [100, 140]);
});
test("the app takes last time's sensor again when a workout opens, and lets go when nothing is open", async () => {
  const p = page({app: true}); p.store["gl-heart"] = {id: "A", name: "Forerunner"}; p.hrWake(); assert.deepEqual(p.sent, [], "nothing is open, so Bluetooth is left alone");
  p.ctx.D = {start: 1e12, ex: {}}; p.hrWake(); await new Promise(r => setTimeout(r)); assert.deepEqual(p.sent[0], ["heart.resume", {id: "A", name: "Forerunner"}]); assert.equal(p.SN.st, "looking"); p.idle(); assert.equal(p.SN.st, "looking");
  p.ctx.D = null; p.idle(); assert.equal(p.SN.st, "off"); assert.ok(p.sent.some(s => s[0] === "heart.off")); assert.ok(p.store["gl-heart"], "but it is remembered");
  const q = page({app: true, D: {start: 1e12}}); q.hrWake(); assert.deepEqual(q.sent, [], "someone who never connected one is never asked about Bluetooth");
});
test("beats and GPS that waited behind the lock both arrive before the page goes on", async () => {
  const shim = read("ios/App/Shim.js"), sent = [], on = {}, got = [], ctx = {localStorage: {getItem: () => "x", setItem() {}}, Storage: class {}, sessionStorage: {getItem: () => "1", setItem() {}}, navigator: {}, location: {}, document: {hidden: false, addEventListener: (k, f) => on[k] = f}, HTMLAnchorElement: class {}, addEventListener() {}, setTimeout, clearTimeout, fetch, Blob, File, DOMException};
  ctx.Storage.prototype.setItem = () => {}; ctx.window = ctx; ctx.webkit = {messageHandlers: {bothplates: {postMessage: async m => { sent.push(m.type); return m.type === "heart.take" ? {state: "on", beats: [[1, 100], [2, 101]]} : {}; }}}}; vm.createContext(ctx); vm.runInContext(shim.replace("__BP_INFO__", "{}"), ctx);
  on.visibilitychange(); assert.ok(!sent.includes("heart.take"), "a page that never listens is not asked"); ctx.BPApp.onHear = n => got.push([ctx.BPApp.late, n.beats.length]); on.visibilitychange(); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(got, [[true, 2]]); assert.equal(ctx.BPApp.late, false);
});

/* ---------- strength from a file ---------- */
const T0 = Date.UTC(2026, 11, 20, 9), ft = s => T0 / 1000 - 631065600 + s, SIZE = {0: 1, 2: 1, 7: 1, 132: 2, 134: 4};
/* messages: [number, [[field, base type, value or list], ...]] */
function fitFile(msgs) {
  const out = []; for (const [g, f] of msgs) { const l = f.map(([n, t, v]) => [n, t, typeof v === "string" ? [...Buffer.from(v + "\0")] : [v].flat()]); out.push(Buffer.from([64, 0, 0, g & 255, g >> 8, l.length, ...l.flatMap(([n, t, v]) => [n, SIZE[t] * v.length, t])]), Buffer.from([0]));
    for (const [, t, v] of l) for (const x of v) { const b = Buffer.alloc(SIZE[t]); SIZE[t] === 1 ? b.writeUInt8(x) : SIZE[t] === 2 ? b.writeUInt16LE(x) : b.writeUInt32LE(x >>> 0); out.push(b); } }
  const body = Buffer.concat(out), head = Buffer.alloc(14); head[0] = 14; head.writeUInt32LE(body.length, 4); head.write(".FIT", 8, "latin1"); return Buffer.concat([head, body, Buffer.alloc(2)]);
}
const set = (s, reps, kg, cat, sub, type = 1) => [225, [[254, 134, ft(s)], [0, 134, 40000], [3, 132, reps], [4, 132, Math.round(kg * 16)], [5, 2, type], [6, 134, ft(s - 40)], [7, 132, [cat, 7, 65535]], [8, 132, [sub, 3, 65535]]]];
const gym = (sets, sub = 20, x = []) => fitFile([[0, [[0, 0, 4]]], ...sets, ...x, ...Array.from({length: 60}, (_, i) => [20, [[253, 134, ft(i * 10)], [3, 2, 120]]]), [18, [[253, 134, ft(1800)], [2, 134, ft(0)], [5, 0, 10], [6, 0, sub], [7, 134, 1800e3], [8, 134, 1800e3], [16, 2, 121], [17, 2, 150]]]]);
test("a strength file gives its sets with reps and weights, under BothPlates' own names", async () => {
  const [x] = await W.read(gym([set(60, 8, 60, 28, 6), set(100, 65535, 0, 65535, 65535, 0), set(200, 6, 61.23, 28, 6), set(300, 10, 22.5, 0, 9), set(400, 12, 0, 21, 38), set(500, 65535, 0, 19, 43), set(600, 5, 40, 65534, 65535)]));
  assert.equal(x.act, null, "it is not cardio"); assert.deepEqual(x.sets, [{n: "Barbell back squat", w: 60, r: 8}, {n: "Barbell back squat", w: 61.25, r: 6}, {n: "Incline dumbbell press", w: 22.5, r: 10}, {n: "Bodyweight pull-up", w: 0, r: 12}, {n: "", w: 40, r: 5}]); assert.equal(x.timed, 1);
  const h = W.pulse(x, {}); assert.deepEqual(h.hr, {avg: 121, max: 150, src: "device"}); assert.equal(h.trace.length, 20);
});
test("a lift someone named on the watch keeps that name", async () => {
  const [x] = await W.read(gym([set(60, 8, 60, 28, 200)], 20, [[264, [[0, 132, 28], [1, 132, 200], [2, 7, "Zercher squat"]]]])); assert.equal(x.sets[0].n, "Zercher squat");
});
test("yoga stays out, and a strength file without sets says so", async () => {
  assert.equal((await W.read(gym([], 43)))[0].sets, undefined); assert.deepEqual((await W.read(gym([])))[0].sets, []);
});
test("every name a watch can bring is a plain one, and no variation is listed twice", () => {
  const l = new Function(cut("const LIFTS={", "function liftName(") + "return LIFTS")(); for (const [k, v] of Object.entries(l)) { assert.equal(typeof v.at(-1), "string", k); const n = v.slice(0, -1).flatMap(x => x[0]); assert.equal(new Set(n).size, n.length, "kind " + k); }
  for (const n of W.liftNames()) assert.match(n, /^[A-Z][A-Za-z-]*( [A-Za-z0-9()-]+)*$/, n); assert.equal(W.liftName(28, 999), "Barbell back squat"); assert.equal(W.liftName(999, 1), "");
});
function log({S = [], room = true} = {}) {
  const ctx = {S, D: null, P: [{id: "a", n: "A", b: [[["bench", "Flat barbell bench press"], ["row", "Machine row"]]]}], E: {bench: {n: "Flat barbell bench press"}, row: {n: "Machine row"}}, altsOf: i => i === "row" ? ["T-bar row", "Seated cable row"] : [], altId: (i, n) => i + "~alt" + (n > 1 ? n : ""), bests: l => { const b = {}; for (const s of l) for (const x of s.log) if (!b[x.ex] || x.w > b[x.ex].v) b[x.ex] = {v: x.w}; return b; }, moved: () => false, cleanSessions: x => x, pk: k => k, ls: {get: () => null, set: () => room}, dstr: () => "2026-12-20", toast() {}};
  vm.createContext(ctx); vm.runInContext("var S=this.S,OWN=[{id:\"own-a\",n:\"Zercher squat\"}];" + cut("const LOGIN=(()=>{", "\n/* ====") + ";this.LOGIN=LOGIN", ctx); return ctx;
}
const file = {start: T0, ts: T0 + 1800e3, secs: 1800, sets: [{n: "Flat barbell bench press", w: 60, r: 8}, {n: "Seated cable row", w: 50, r: 10}, {n: "Sumo deadlift", w: 100, r: 5}, {n: "", w: 5, r: 5}]}, lifts = file.sets.map(s => ({from: s.n, to: s.n || "-"}));
test("imported sets join the lift they belong to: in the plan, a swap, lifted before, or new", () => {
  const c = log({S: [{id: "s9", ts: T0 - 9e8, mins: 40, log: [{ex: "old", n: "Sumo deadlift", w: 90, r: 5}], prs: []}]}), ids = c.LOGIN.add([{x: file, how: "log", lifts, pulse: {hr: {avg: 120, src: "device"}}}]), s = plain(c.S[0]);
  assert.equal(ids[0], s.id); assert.deepEqual(s.log.map(x => x.ex), ["bench", "row~alt2", "old"]); assert.deepEqual(s.prs, ["old"]); assert.equal(s.mins, 30); assert.equal(s.week, undefined, "it isn't a day of the plan"); assert.equal(s.hr.avg, 120); assert.equal(plain(c.LOGIN.liftFor("Good morning")).ex, "g-good-morning");
  c.LOGIN.add([{x: file, how: "log", lifts, pulse: {}}]); assert.equal(c.S.length, 2, "the same file twice is one workout");
});
test("a workout already logged here is found, and only gains its heart rate", () => {
  const mine = {id: "s1", ts: T0 + 2000e3, mins: 32, start: T0 + 60e3, log: [{ex: "bench", n: "x", w: 62.5, r: 8}], prs: []}, c = log({S: [mine]}); assert.equal(c.LOGIN.same(file).id, "s1");
  c.LOGIN.add([{x: file, how: "heart", same: mine, pulse: {hr: {avg: 120, src: "device"}}}]); assert.equal(c.S.length, 1); assert.deepEqual(plain(c.S[0].log), mine.log); assert.equal(c.S[0].hr.avg, 120);
  assert.equal(log({S: [{...mine, start: T0 - 7200e3, ts: T0 - 5000e3}]}).LOGIN.same(file), null, "one from earlier that day is another workout"); assert.equal(log({room: false}).LOGIN.add([{x: file, how: "log", lifts, pulse: {}}]), null);
});

/* ---------- what it says ---------- */
test("the version is raised in both places", () => { const n = +html.match(/const BUILD=(\d+)/)[1]; assert.ok(n >= 75); assert.match(read("sw.js"), new RegExp(`'gym-log-v${n}'`)); });
test("the guide says what doesn't sync, and nothing in it is medical advice", () => {
  const g = cut("DO.garmin=()=>{", "\nDO.health="); for (const t of ["straight off the watch", "from here to the watch", "Body Battery", "ANT+", "isn’t made or endorsed by Garmin", "Safari and Chrome on an iPhone can’t use Bluetooth"]) assert.ok(g.includes(t), t);
  assert.match(html, /const heartCard=.*not medical advice/); assert.doesNotMatch(cut("const SN={", "DO.hr=()=>{sheet("), /doctor|dangerous|unhealthy|too high|abnormal/i);
});
test("the coach tells people how to connect a Garmin or a strap", () => {
  const list = vm.runInNewContext(cut("const APPQ=[", "const STARTER=") + ";APPQ"), hit = q => list.find(([, re]) => re.test(q))?.[0];
  for (const q of ["how do i connect my garmin?", "does it sync with garmin", "import from my watch"]) assert.equal(hit(q), "How do I connect my Garmin?", q); for (const q of ["how do i see my live heart rate?", "can i connect a heart rate monitor", "does it work with a chest strap"]) assert.equal(hit(q), "How do I see my live heart rate?", q);
  assert.equal(hit("how do i set my heart rate zones?"), "How do I set my heart rate zones?"); assert.equal(hit("what is a good resting heart rate?"), undefined); assert.equal(hit("how do i connect an apple watch?"), "How do I connect an Apple Watch?");
});
test("the privacy page and the iPhone app both explain Bluetooth", () => {
  assert.match(read("privacy.html"), /<h2>Live heart rate<\/h2>/); const y = read("ios/project.yml"); assert.match(y, /NSBluetoothAlwaysUsageDescription: .*stays on your phone/); assert.match(y, /UIBackgroundModes: \[[^\]]*location[^\]]*bluetooth-central/);
});
