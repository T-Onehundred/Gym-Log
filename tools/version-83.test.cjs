/* Version 83: an Apple Watch workout joins what was logged here, through Apple Health, and is never in either place twice. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), swift = read("ios/App/Health.swift");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x)), T0 = Date.UTC(2026, 11, 20, 9), min = 6e4;

/* The page's own importer, with the real cardio sums and the real lifting-log writer. */
function page({S = [], C = [], maps = true} = {}) {
  const store = {}, ctx = {now: () => T0 + 864e5, S, C, saved: {}, HZ: () => ({max: 190, est: true, b: [50, 60, 70, 80, 90], lo: [95, 114, 133, 152, 171]}), mapping: () => maps, mapOf: s => ctx.saved[s.id] || [], mapSave: (id, R) => (ctx.saved[id] = R, true), refresh() {}, hrDraw() {}, heard() {}, run() {}, L: null, APP: true,
    ls: {get: (k, d) => store[k] ?? d, set: (k, v) => (store[k] = v, true)}, pk: k => k, moved: () => false, cleanSessions: x => x, toast() {}};
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(cut("const CARDIO=(()=>{", "\nconst WATCH=(()=>{") + ";const K=CARDIO;" + cut("const LOGIN=(()=>{", "\n/* =====") + ";function change(f){C=f(C);return true}" + cut("const LIFTING=[", "\n/* ---- keeping up with other tabs"), ctx);
  return {ctx, bp: ctx.BothPlatesHealth, look: x => plain(vm.runInContext(x, ctx))};
}
const beats = (from, n, bpm) => Array.from({length: n}, (_, i) => [from + i * 5000, bpm]);
const lift = {id: "s1", start: T0, ts: T0 + 60 * min, mins: 50, log: [{ex: "a", n: "Squat", w: 100, r: 5}]};
const watched = {uuid: "AAAA-1", type: "traditionalStrengthTraining", start: T0 - 2 * min, end: T0 + 52 * min, energy: 310.4, avgHeartRate: 118, maxHeartRate: 160};

test("a watch strength workout gives its heart rate and calories to the sets logged here, once", () => {
  const p = page({S: [lift]}), r = p.bp.importWorkouts([watched]); assert.equal(r.added, 0); assert.equal(r.jobs.length, 1); assert.equal(r.jobs[0].ours, true);
  assert.equal(p.bp.join(r.jobs[0], {beats: [...beats(T0 - 2 * min, 24, 200), ...beats(T0, 600, 120)]}), true); const s = p.look("S[0]");
  assert.equal(s.kcal, 310); assert.equal(s.hr.avg, 120, "readings from before the first set are left out"); assert.equal(s.hr.max, 120); assert.ok(s.trace.length > 90); assert.ok(s.zones[1] > 2900); assert.deepEqual(s.log, lift.log);
  assert.equal(p.bp.importWorkouts([watched]).jobs.length, 0, "joined already"); assert.equal(p.bp.importWorkouts([{...watched, uuid: "BBBB-2"}]).jobs.length, 0, "a second one doesn't take over");
});
test("without the readings the averages still arrive, and a chest strap's heart rate is kept", () => {
  const p = page({S: [lift]}); p.bp.join(p.bp.importWorkouts([watched]).jobs[0], null); assert.deepEqual(p.look("S[0].hr"), {avg: 118, max: 160, src: "device"});
  const q = page({S: [{...lift, hr: {avg: 130, max: 170, src: "strap"}}]}); q.bp.join(q.bp.importWorkouts([watched]).jobs[0], {beats: beats(T0, 600, 120)}); assert.equal(q.look("S[0].hr.avg"), 130); assert.equal(q.look("S[0].kcal"), 310);
});
test("a strength workout with nothing logged beside it is left out", () => {
  const p = page({S: [lift]}); assert.deepEqual(plain(p.bp.importWorkouts([{...watched, start: T0 + 300 * min, end: T0 + 340 * min}])), {added: 0, skipped: 0, jobs: []}); assert.equal(p.look("C.length"), 0);
});
const run = {uuid: "CCCC-3", type: "running", start: T0, end: T0 + 30 * min, duration: 1800, distance: 5000, energy: 330, avgHeartRate: 150, maxHeartRate: 171}, line = [[[51.5, -.15], [51.51, -.15], [51.52, -.15]]];
test("a new run brings its heart rate line and its route, which is only asked for with route maps on", () => {
  const p = page(), r = p.bp.importWorkouts([run]); assert.equal(r.added, 1); assert.deepEqual([r.jobs[0].route, !!r.jobs[0].ours], [true, false]); p.bp.join(r.jobs[0], {beats: beats(T0, 360, 150), route: line});
  const s = p.look("C[0]"); assert.equal(s.src, "health"); assert.ok(s.trace.length > 50); assert.ok(s.zones); assert.equal(p.ctx.saved[s.id].length, 1); assert.equal(p.bp.importWorkouts([run]).jobs.length, 0);
  assert.equal(page({maps: false}).bp.importWorkouts([run]).jobs[0].route, false);
});
test("a route that comes later is asked for again for three days, then never", () => {
  const p = page(); p.bp.join(p.bp.importWorkouts([run]).jobs[0], {beats: []}); assert.equal(p.bp.importWorkouts([run]).jobs.length, 1); p.ctx.now = () => T0 + 5 * 864e5; assert.equal(p.bp.importWorkouts([run]).jobs.length, 0);
});
test("a run timed here and on the watch stays one session, with the watch's calories in place of an estimate", () => {
  const mine = {id: "c1", act: "run", src: "live", start: T0, ts: T0 + 30 * min, secs: 1800, dist: 4900, distSrc: "gps", kcal: 290, kcalSrc: "est"}, p = page({C: [mine]}), r = p.bp.importWorkouts([run]); assert.equal(r.added, 0); assert.equal(r.jobs[0].ours, true);
  p.bp.join(r.jobs[0], {beats: beats(T0, 360, 150)}); const s = p.look("C[0]"); assert.deepEqual([s.dist, s.kcal, s.kcalSrc, s.hr.avg, s.ext, s.src], [4900, 330, "device", 150, "CCCC-3", "live"]); assert.equal(p.bp.importWorkouts([run]).jobs.length, 0);
  const typed = page({C: [{...mine, kcal: 400, kcalSrc: "typed"}]}); typed.bp.join(typed.bp.importWorkouts([run]).jobs[0], null); assert.equal(typed.look("C[0].kcal"), 400);
});
test("damaged readings and routes are ignored", () => {
  const p = page(), r = p.bp.importWorkouts([run]); assert.equal(p.bp.join(r.jobs[0], {beats: [null, [T0, 900], ["x", 100]], route: [null, [[999, 0], [0, 0]]]}), true); assert.equal(p.look("C[0].hr.avg"), 150); assert.deepEqual(p.ctx.saved, {}); assert.equal(p.bp.join({id: "gone"}, null), false);
});

test("the iPhone app leaves out a copy of what another app recorded", () => {
  assert.match(swift, /if await covered\(setup\.activityType, start, end\) \{ await delete\(id\); return true \}/); assert.match(swift, /shared >= 0\.5 \* min/);
  const types = JSON.parse(/const LIFTING=(\[[^\]]+\])/.exec(html)[1]); for (const t of types) assert.ok(swift.includes(`: "${t}"`), t);
  for (const f of ["static let pretending", "func pretend(", "func ours("]) { const i = swift.indexOf(f); assert.ok(swift.lastIndexOf("#if DEBUG", i) > swift.lastIndexOf("#endif", i), f + " is for test builds only"); }
});
test("the guide promises only what the app does", () => {
  const g = cut("DO.apple=()=>{", "\nDO.health="); for (const t of ["zones and active calories", "distance, climb, calories and heart rate", "with route maps on", "up to 90 days", "iOS 18 and watchOS 11", "Logging sets from the watch", "isn’t made or endorsed by Apple"]) assert.ok(g.includes(t), t);
  assert.match(swift, /90 \* 86400/); assert.match(swift, /HKSeriesType\.workoutRoute\(\)/); assert.match(read("ios/Live/LiveWidget.swift"), /supplementalActivityFamilies\(\[\.small\]\)/); assert.match(read("ios/project.yml"), /deploymentTarget: \{iOS: "18\.0"\}/); assert.doesNotMatch(swift, /sleepAnalysis|stepCount/);
});
test("one tap connects, and what is read is named wherever someone would look", () => {
  assert.match(html, /\$\{APP\?row\("apple","watch","Your Apple Watch"/, "only in the iPhone app"); assert.match(html, /\$\{APP\?`<div class="cv-row">[^`]*data-c="apple">Open/); assert.match(html, /<b>Connect Apple Watch<\/b>/); assert.doesNotMatch(html, /data-c="hkin"|data-c="hk\$\{k\}"/);
  for (const [p, w] of [["privacy.html", /strength/i], ["privacy.html", /route/i], ["ios/project.yml", /NSHealthShareUsageDescription: [^\n]*routes/], ["support.html", /Your Apple Watch/]]) assert.match(read(p), w, p);
});
