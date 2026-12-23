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
  return new Function("Date", "ME", "S", "PROFILES", cut("function nWelcome(){", "/* ---------- the crack") + "return nWelcome()")(
    Fake, () => me && {name, ...me}, sessions, Array(profiles).fill({}));
}
const day = (ts, log = [{n: "Seated dip machine", r: 8, w: 75}], dayN = "Arms") => ({ts: Date.parse(ts), dayN, log});

test("the start screen has all its pictures", () => {
  assert.ok(start.length > 9000);
  for (let i = 0; i < 20; i++) assert.ok(files.has(`plates-${String(i).padStart(2, "0")}.webp`));
  assert.ok(files.has("plates-lit.webp"));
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
  for (const f of ["hook-front", "hook-back", "rail-bar", "rail-bar1", "rail-plain", "rail-row", "rail-row1", "rail-led", "rail-top", "rail-up", "tool-shades2"]) assert.ok(files.has(f + ".webp"), f + " is missing");
  const facts = html.slice(html.indexOf("const nFact={"), html.indexOf("const nSwing=new Map()"));
  for (const n of names) assert.match(facts, new RegExp(`[{,\\s]${n}:`), n + " has nothing to say");
});
