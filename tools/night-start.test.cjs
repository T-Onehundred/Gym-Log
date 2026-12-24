const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8");
const files = new Set(readdirSync(join(root, "night")));
const start = html.slice(html.indexOf("   START SCREEN: BOTH PLATES"), html.indexOf("   HUB, ROUND TWO"));
const cut = (a, b) => start.slice(start.indexOf(a), start.indexOf(b));

function welcome({now, sessions = [], name = "Joe Smith", me = {}, profiles = 2}) {
  const real = Date, at = real.parse(now);
  class Fake extends real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } }
  return new Function("Date", "ME", "S", "PROFILES", cut("function nWelcome(){", "/* ---------- the split") + "return nWelcome()")(
    Fake, () => me && {name, ...me}, sessions, Array(profiles).fill({}));
}
const day = (ts, log = [{n: "Seated dip machine", r: 8, w: 75}], dayN = "Arms") => ({ts: Date.parse(ts), dayN, log});

test("the start screen has all its pictures", () => {
  assert.ok(start.length > 9000);
  const n = +start.match(/const N=(\d+)/)[1];
  assert.equal(n, 32);
  for (let i = 0; i < n; i++) assert.ok(files.has(`bar-${String(i).padStart(2, "0")}.webp`));
  assert.ok(files.has("bar-lit.webp"));
  assert.ok(![...files].some(f => /^(plates-|atom)/.test(f)), "the old pictures are gone");
});

test("one tap opens it, and the welcome stays long enough to read", () => {
  assert.doesNotMatch(start, /pointermove/, "nothing has to be dragged");
  assert.match(start, /\["pointerdown",touch\],\["touchstart",touch\]/, "it goes when the finger lands");
  assert.match(start, /for\(const \[n,f\] of ON\)addEventListener\(n,f,\{capture:true/, "on the window, so anywhere on the screen counts");
  assert.match(html.slice(0, html.indexOf("</head>")), /addEventListener\("pointerdown",\(\)=>\{window\.__tap=1\}/, "a touch while the page loads counts too");
  const num = s => +start.match(new RegExp(s + "=([\\d.]+)"))[1], split = num("SPLIT");
  assert.ok(split > num("BREATH"));
  const read = words => Math.max(3300, 900 + words * 260);
  assert.match(start, /READ=Math\.max\(3300,900\+\(big\+" "\+small\)\.split\(\/\\s\+\/\)\.length\*260\)/);
  for (const words of [6, 10, 16]) {
    const fall = split * 1000 + 260, wait = Math.max(700, read(words) - fall - 950);
    assert.ok(wait + 950 + fall >= read(words), words + " words can be read before the wave comes");
  }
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
  for (const f of ["hook-front2", "hook-back2", "hook-cast", "rail-bar", "rail-bar1", "rail-plain", "rail-row", "rail-row1", "rail-led", "rail-top", "rail-up", "tool-shades2"]) assert.ok(files.has(f + ".webp"), f + " is missing");
  const facts = html.slice(html.indexOf("const nFact={"), html.indexOf("const nSwing=new Map()"));
  for (const n of names) assert.match(facts, new RegExp(`[{,\\s]${n}:`), n + " has nothing to say");
});
