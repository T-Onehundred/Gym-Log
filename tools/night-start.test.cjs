const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8");
const files = new Set(readdirSync(join(root, "night")));
const start = html.slice(html.indexOf("   START SCREEN: THE SPLIT"), html.indexOf("   HUB, ROUND TWO"));
const cut = (a, b) => start.slice(start.indexOf(a), start.indexOf(b));

function welcome({now, sessions = [], name = "Joe Smith", me = {}, profiles = 2}) {
  const real = Date, at = real.parse(now);
  class Fake extends real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } }
  return new Function("Date", "ME", "S", "PROFILES", cut("function nWelcome(){", "/* ---------- the slab") + "return nWelcome()")(
    Fake, () => me && {name, ...me}, sessions, Array(profiles).fill({}));
}
const day = (ts, log = [{n: "Seated dip machine", r: 8, w: 75}], dayN = "Arms") => ({ts: Date.parse(ts), dayN, log});

test("the start screen has all its pictures, and nothing is left of the old ones", () => {
  assert.ok(start.length > 9000);
  const spots = Object.keys(new Function("return " + html.match(/const nSpots=(\{[^}]+\})/)[1])()), sw = readFileSync(join(root, "sw.js"), "utf8");
  assert.equal(spots.length, 5);
  for (const s of spots) { assert.ok(files.has(`wall-${s}.webp`), "no bare wall for " + s); assert.ok(sw.includes(`'wall-${s}.webp'`), s + " is not kept for offline"); }
  assert.ok(![...files].some(f => /^(plates-|atom|bar-)/.test(f)), "the old pictures are gone");
  assert.doesNotMatch(html, /nBlast\(|nSeam|ns-tap/);
});

test("the logo is two closed solids, cut from the brand's own outline", () => {
  const halves = JSON.parse(start.match(/const nHalves=(\[.*?\]);\n/)[1]), mark = JSON.parse(readFileSync(join(root, "brand/identity.json"), "utf8")).symbol;
  assert.deepEqual(halves.map(h => h.r.length), [3, 2], "B has two windows and P has one");
  const pts = halves.flatMap(h => h.r.flat()).map(([x, y]) => [Math.round(x * 266 + 245), Math.round(266 - y * 266)]);
  for (const [, x, y] of mark.matchAll(/M(\d+) (\d+)/g)) assert.ok(pts.some(p => Math.abs(p[0] - x) < 2 && Math.abs(p[1] - y) < 2), `${x} ${y} is a corner of the logo`);
  for (const {r, t} of halves) {
    const v = r.flat(), area = q => q.reduce((a, p, i) => a + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0) / 2;
    let filled = 0; for (let i = 0; i < t.length; i += 3) { const s = area([v[t[i]], v[t[i + 1]], v[t[i + 2]]]); assert.ok(s > 0, "every triangle faces you"); filled += s; }
    assert.ok(Math.abs(filled - r.reduce((a, q) => a + area(q), 0)) < 1e-3, "the triangles fill the shape and leave the windows open");
  }
});

test("the halves lock in exactly where the sign hangs, on every width of screen", () => {
  const lib = cut(" X.eye=p=>", " X.seg="), act = cut("const nSplit=X=>{", "/* ---------- the stage ----------");
  const made = new Function("X", "nClamp", "nMix", "nS", "nBuzz", lib + act + "return nSplit(X)"), none = () => [], seen = {};
  for (const w of [320, 375, 402, 440, 755]) {
    const k = w / 440, X = {pl: {draw: o => seen[w] = o}, hi: {style: {}}, READ: 3300, L: [], k, W: w, H: 956 * k, VH: 956 * k, f: 608 * k, hy: 450 * k, cx: 220 * k, left: 0, top: 0, sb: 0, low: 230 * k, sg: [84 * k, 316 * k], up: 1, t: 0,
      rnd: (a, b) => (a + b) / 2, ease: x => { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; }, at: (x, y) => [x * k, y * k], finger: [0, 0], need: () => 0};
    for (const f of ["seg", "bolt", "spray", "puff", "room", "lights", "arrive", "blow", "bare", "go"]) X[f] = none;
    const A = made(X, (v, a, b) => Math.max(a, Math.min(b, v)), (a, b, t) => a + (b - a) * t, new Proxy({}, {get: () => none}), none), fx = {t: 0};
    A.fit(); A.rest(.016, 3000, -1); A.run(-.1, .016, fx); A.run(0, .016, fx); A.run(.4999, .016, fx); A.draw();
    /* the top of the B and the tip of the P, where they were measured on the picture of the room */
    for (const [i, p, want] of [[0, [-.6617, 1, 0], [57.4, 263.2]], [1, [-.5226, -1, 0], [65.4, 374.6]]]) {
      const {m, c, s} = seen[w].halves[i], q = [0, 1, 2].map(r => (m[r] * p[0] + m[3 + r] * p[1] + m[6 + r] * p[2]) * s + c[r]), at = [220 - 608 * q[0] / q[2], 450 + 608 * q[1] / q[2]];
      assert.ok(Math.hypot(at[0] - want[0], at[1] - want[1]) < 2.5, `${w} wide: half ${i} lands at ${at.map(v => v.toFixed(1))}, the sign is at ${want}`);
    }
  }
  assert.match(start, /if\(!gone&&nHome\.lit\?\.on\)nHome\.lit\.on=false;hang\(\);/, "the bare wall follows the room, which grows a touch once it has loaded");
});

test("nothing starts it but a touch on the logo, however often the app is opened", () => {
  assert.doesNotMatch(html, /gym\.opened|__tap|__startFull|\bLEAD\b/, "no timer on the second opening, and no touch from before it could be seen");
  assert.equal(start.match(/[^.\w]begin\(/g).length, 3, "it is started from three places: a touch, the button and the keyboard");
  assert.doesNotMatch(start.slice(start.indexOf("const frame=(dt,t)=>{"), start.indexOf("X.need=()=>")), /begin\(|leave\(/, "never from the clock");
  assert.match(start, /if\(Math\.abs\(p\.clientX-x\)>w\|\|Math\.abs\(p\.clientY-y\)>h\)\{[^}]*act\.nudge\(\)\}return\}/, "a touch beside the logo only makes the crack flare");
  assert.match(start, /\["pointerdown",touch\],\["touchstart",touch\]/, "it goes when the finger lands");
  assert.doesNotMatch(start, /pointermove/, "nothing has to be dragged");
});

test("the welcome stays long enough to read", () => {
  assert.match(start, /READ=Math\.max\(3300,900\+\(big\+" "\+small\)\.split\(\/\\s\+\/\)\.length\*260\)/);
  const num = s => +start.match(new RegExp(s + "[=:]([\\d.]+)"))[1], breath = num("BREATH"), split = num("SPLIT");
  assert.ok(split > breath, "there is a breath of dark before it goes");
  assert.match(start, /h>Math\.max\(300,X\.need\(\)-BREATH\*1000-90\)/, "an early touch still leaves time to read");
  assert.match(start, /\(!held\|\|h>3000\)/, "holding on can't hold it up for ever");
});

test("nobody can be kept out by it", () => {
  assert.match(start, /let flat=!pl,calm=flat\|\|nCalm\(\)/, "no WebGL 2: the plain logo and a button");
  assert.match(start, /"webglcontextlost",\(\)=>\{if\(gone\|\|flat\)return;flat=calm=X\.calm=true/, "a lost drawing leaves the plain logo, still waiting"); assert.match(start, /setTimeout\(\(\)=>\{if\(!up\)leave\(\)\},4000\)/);
  assert.match(start, /doneCount\(D\)&&Date\.now\(\)-D\.start<4\*36e5\)\{openWork\(\);return\}/, "half way through a workout it is skipped");
});

test("the letters are never cut off at the edge of their box", () => {
  assert.match(html, /\.ns-word svg\{[^}]*overflow:visible/);
  const [a, b] = [...start.matchAll(/nWordSVG\(\d+,\d+,(\d+),(\d+)\)/g)].map(m => [+m[1], +m[2]]);
  assert.equal(a[0] + a[1], b[0], "the two halves meet exactly");
});

test("the welcome is about what was really done", () => {
  assert.deepEqual(welcome({now: "2026-12-14T10:00:00"}), ["Welcome, Joe", "Your first workout starts the log."]);
  assert.deepEqual(welcome({now: "2026-12-14T10:00:00", sessions: [day("2026-12-14T08:00:00")]}), ["Back again, Joe", "Arms is done. Nice work."]);
  assert.deepEqual(welcome({now: "2026-12-14T10:00:00", sessions: [day("2026-12-13T08:00:00"), day("2026-12-12T08:00:00")]}), ["Welcome back, Joe", "2 days in a row. Keep it going."]);
  assert.deepEqual(welcome({now: "2026-12-24T10:00:00", sessions: [day("2026-12-13T08:00:00")]}), ["Good to see you, Joe", "11 days off. The bar missed you."]);
  assert.match(welcome({now: "2026-12-15T10:00:00", sessions: [day("2026-12-13T08:00:00")]})[1], /^75 kg on the seated dip machine last time\. Beat it\.$/);
});

test("nobody signed in still gets a welcome", () => {
  assert.deepEqual(welcome({now: "2026-12-14T10:00:00", me: null}), ["Who’s lifting?", "Pick your locker."]);
  assert.deepEqual(welcome({now: "2026-12-14T10:00:00", me: null, profiles: 0}), ["Welcome", "Let’s set up your locker."]);
});

test("every Hub shortcut has a tool, and every tool a picture", () => {
  const names = JSON.parse(html.match(/const nTools=(\[[^\]]+\])/)[1]);
  assert.equal(names.length, 14);
  for (const n of names) assert.ok(files.has(`tool-${n === "settings" ? "set" : n}.webp`), n + " is missing");
  for (const f of ["hook-front2", "hook-back2", "hook-cast", "rail-bar1", "rail-plain", "rail-row", "rail-row1", "rail-led", "rail-top", "rail-up", "tool-shades2"]) assert.ok(files.has(f + ".webp"), f + " is missing");
  const facts = html.slice(html.indexOf("const nFact={"), html.indexOf("const nSwing=new Map()"));
  for (const n of names) assert.match(facts, new RegExp(`[{,\\s]${n}:`), n + " has nothing to say");
});
