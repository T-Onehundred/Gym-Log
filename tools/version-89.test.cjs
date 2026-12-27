/* Version 89: a video of a first workout, on Today for new people and in Settings for everyone. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const at = p => path.join(__dirname, "..", p), read = p => fs.readFileSync(at(p), "utf8"), html = read("index.html"), sw = read("sw.js"), steps = JSON.parse(read("tutorial/steps.json"));
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
/* the running time written in the file itself */
const film = fs.readFileSync(at("tutorial/first-workout.mp4")), secs = (() => { const i = film.indexOf("mvhd"); assert.ok(i > 0); return film.readUInt32BE(i + 20) / film.readUInt32BE(i + 16); })();

test("the steps match the video, in order, and it is as short as the app says", () => {
  assert.ok(Math.abs(secs - steps.secs) < .2, `${secs} and ${steps.secs}`); assert.ok(secs > 60 && secs <= 125, "the card says 2 minutes");
  assert.equal(steps.chapters[0].t, 0); steps.chapters.forEach((c, i) => { if (i) assert.ok(c.t > steps.chapters[i - 1].t); assert.ok(c.t < secs); assert.ok(c.name.length <= 20, c.name); assert.ok(c.lines.length); for (const l of c.lines) { assert.equal(l.length, 2); assert.ok(l[0] && l[1]); } });
});
test("it is small enough for a phone, and starts without reading the whole file", () => {
  assert.ok(film.length < 9e6, film.length); assert.ok(film.indexOf("moov") < film.indexOf("mdat"), "the index comes first");
  for (const f of ["poster.webp", "thumb.webp"]) assert.ok(fs.statSync(at("tutorial/" + f)).size < 9e4, f);
});
test("the steps can be read with no signal, and the video is kept once watched", () => {
  assert.ok(sw.includes("'tutorial/steps.json'")); assert.match(sw, /TOUR='gym-log-tour-v\d+'/); assert.match(sw, /k!==TOUR/);
  const re = new RegExp(/if\(\/(.+?)\/\.test\(new URL\(r\.url\)\.pathname\)\)\{e\.respondWith\(film\(r\)\)/.exec(sw)[1]); assert.ok(re.test("/Gym-Log/tutorial/first-workout.mp4")); assert.ok(re.test("/tutorial/poster.webp")); assert.ok(!re.test("/tutorial/steps.json"), "the words must never be older than the app");
  assert.match(read("ios/project.yml"), /food body tutorial; do/, "the iPhone app carries it too");
  for (const f of html.match(/tutorial\/[\w-]+\.(?:mp4|webp|json)/g)) assert.ok(fs.existsSync(at(f)), f);
});
test("a kept video is handed over in the pieces Safari asks for", async () => {
  const i = sw.indexOf("async function film(r){"), body = Buffer.from("0123456789"); let went = 0;
  const run = async (range, kept = true) => { const c = vm.createContext({TOUR: "t", Response, guide: () => "whole", fetch: () => { went++; return "network"; }, caches: {open: async () => ({match: async () => kept ? new Response(body) : undefined})}}); vm.runInContext(sw.slice(i, sw.indexOf("\n}\n", i) + 2) + ";this.film=film", c); return c.film({url: "x", headers: {get: () => range}}); };
  assert.equal(await run(null), "whole"); assert.equal(await run("bytes=0-1", false), "network"); assert.equal(went, 1);
  let r = await run("bytes=0-1"); assert.equal(r.status, 206); assert.equal(r.headers.get("content-range"), "bytes 0-1/10"); assert.equal(await r.text(), "01");
  r = await run("bytes=4-"); assert.equal(await r.text(), "456789"); r = await run("bytes=4-900"); assert.equal(r.headers.get("content-range"), "bytes 4-9/10"); assert.equal((await run("bytes=99-")).status, 416);
});
/* The card, with just enough of the app round it to run. */
function world(over = {}) {
  const store = {}, put = [], el = () => ({className: "", innerHTML: "", querySelector: () => ({}), remove() {}});
  const c = vm.createContext({ICP: {}, inClaude: false, APP: false, location: {protocol: "https:"}, isObj: v => !!v && typeof v === "object", ls: {get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = v; }}, pk: k => k, ME: () => ({name: "Sam"}), D: null, S: [], CV: {count: () => 0}, esc: x => x, ic: () => "", toast() {}, xPut: d => put.push(d), document: {querySelector: () => null, createElement: el}, window: {}, ...over});
  vm.runInContext(cut("const TOUR=(()=>{", "\n{const rh=renderHome") + ";this.TOUR=TOUR", c); return {TOUR: c.TOUR, store, put};
}
test("a new person is offered it on Today, and nobody else is", () => {
  let w = world(); w.TOUR.card(); assert.equal(w.put.length, 1); assert.match(w.put[0].innerHTML, /New here\?/);
  for (const [why, o] of Object.entries({"has a workout logged": {S: [{}]}, "has cardio logged": {CV: {count: () => 1}}, "is in the middle of one": {D: {}}, "has no profile yet": {ME: () => null}, "is inside Claude": {inClaude: true}, "opened the file on a computer": {location: {protocol: "file:"}}})) { w = world(o); w.TOUR.card(); assert.equal(w.put.length, 0, why); }
  w = world(); w.store["gl-tour"] = {done: 1}; w.TOUR.card(); assert.equal(w.put.length, 0, "watched it, or closed the card");
  w = world(); w.store["gl-tour"] = {at: 30}; w.TOUR.card(); assert.match(w.put[0].innerHTML, /Carry on watching/);
});
test("it is the first thing anyone new sees after the questions, and only then", () => {
  const save = cut("async function saveProfile(plan)", "\nfunction renderWho"); assert.match(save, /if\(redo\)ls\.set\([^;]+;[\s\S]*?else ls\.set\(`p\.\$\{id\}\.gl-tour`,\{due:1\}\)/, "new people only, not someone redoing their questions");
  assert.match(html, /startLaunch\(\);\nTOUR\.first\(\);/, "before Today is drawn"); assert.match(html, /TOUR\.after\(\(\)=>BUILDER\.plan\(0\)\)/, "the plan editor waits for it"); assert.match(html, /if\(stp>1&&!A\._redo\)TOUR\.ready\(\)/, "fetched while they answer");
  const opens = (tour, over) => { const made = [], w = world({document: {activeElement: null, querySelector: () => null, createElement: () => { made.push(1); throw Error("opened"); }}, ...over}); if (tour) w.store["gl-tour"] = tour; w.TOUR.first()?.catch(() => {}); return [made.length, w.store["gl-tour"]?.due]; };
  assert.deepEqual(opens({due: 1}), [1, 0], "opens once, and is not asked for again"); assert.deepEqual(opens(null), [0, undefined]); assert.deepEqual(opens({due: 0}), [0, 0]); assert.equal(opens({due: 1}, {S: [{}]})[0], 0, "someone with a log already"); assert.equal(opens({due: 1}, {inClaude: true})[0], 0);
});
test("Settings, its search and the coach all lead to it", () => {
  assert.match(html, /row\("tour","play","How to use BothPlates"/); assert.match(html, /dataset\.help==="tour"\)TOUR\.open\(0\)/); assert.match(html, /const also=\{[^}]*tour:"tutorial video/);
  const Q = vm.runInNewContext(cut("const APPQ=[", "]];") + "]];APPQ"), pick = q => Q.find(f => f[1].test(q))?.[0];
  for (const q of ["how do i use bothplates", "how do i use this app", "how does the app work", "is there a tutorial", "i'm new to this app"]) assert.equal(pick(q), "How do I use BothPlates?", q);
  for (const q of ["how do i back up my log", "how do i swap an exercise", "how do i use the plate calculator", "how do i report a bug"]) assert.notEqual(pick(q), "How do I use BothPlates?", q);
});
test("it never starts with sound unless app sounds are on, and holds still for people who turned motion off", () => {
  const js = cut("const TOUR=(()=>{", "\n{const rh=renderHome"); assert.match(js, /v\.muted=!prefs\.effects/); assert.match(js, /if\(reduced\)face\(\);else await play\(\)/); assert.match(js, /playsinline/);
});
