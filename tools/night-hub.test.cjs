const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8");
const files = new Set(readdirSync(join(root, "night")));
const block = html.slice(html.indexOf("   HUB, ROUND TWO"), html.indexOf("\nsaveStale();\nstartLaunch();"));
const two = n => String(n).padStart(2, "0");

test("every fixed picture the Hub and Cardio pages name is there", () => {
  assert.ok(block.length > 20000);
  for (const [, f] of block.matchAll(/\$\{NI\}([a-z0-9.-]+\.webp)/g)) assert.ok(files.has(f), f + " is missing");
  for (const [, f] of block.matchAll(/NI\+"([a-z0-9.-]+\.webp)"/g)) assert.ok(files.has(f), f + " is missing");
});

test("moving figures have every frame", () => {
  for (const [k, n] of [["run", 20], ["walk", 20], ["bike", 20], ["row", 24], ["runF", 20], ["walkF", 20], ["bikeF", 20], ["rowF", 24], ["dummy", 36], ["dummyF", 36]])
    for (let i = 0; i < n; i++) assert.ok(files.has(`${k}-${two(i)}.webp`), `${k} frame ${i} is missing`);
});

const MEDALS = require("node:vm").runInNewContext("(" + html.slice(html.indexOf("const MEDALS={") + 13, html.indexOf("};\nconst medalTitle") + 1) + ")");
/* what a phone has saved is kept under these names. Changing one would take medals off people */
const KEPT = ["First Blood", "Double Digits", "Iron Discipline", "Century Club", "Heavy Hitter", "Gold Rush", "Unbreakable", "Millionaire", "BothPlates", "First Mile", "Five K", "Long Hauler", "Full House", "Protein Week", "Night Shift", "Full Turn", "Side by Side", "Paper Trail"];

test("every medal keeps its key, and has a title, a line and a line that says what is left", () => {
  const first = html.slice(html.indexOf("function milestones(history)"), html.indexOf("function earnedNow"));
  const more = block.slice(block.indexOf("function nMoreMedals"), block.indexOf("const nBaseMiles"));
  const names = [...first.matchAll(/^  \["([^"]+)"/gm), ...more.matchAll(/\["([A-Z][^"]+)","/g)].map(m => m[1]);
  assert.deepEqual(names, KEPT);
  assert.deepEqual(Object.keys(MEDALS), KEPT);
  const left = block.slice(block.indexOf("function nMedalLeft"), block.indexOf("/* only the dates"));
  for (const [n, m] of Object.entries(MEDALS)) {
    assert.ok(m.t && m.l && m.c, n + " is missing some words");
    assert.ok(!/[\u2013\u2014]/.test(m.t + m.l + m.c), n + " has a dash in it");
    assert.ok(left.includes(`case "${n}"`), n + " does not say what is left");
  }
  assert.equal(new Set(Object.values(MEDALS).map(m => m.t)).size, 18);
});

test("every medal has its carved face, full size and in the small sheet", () => {
  const dir = join(root, "medals"), size = f => { const b = readFileSync(join(dir, f)), at = b.indexOf("VP8L"); if (at > 0) { const v = b.readUInt32LE(at + 9); return [(v & 16383) + 1, (v >> 14 & 16383) + 1]; } const k = b.indexOf("VP8 "); return [b.readUInt16LE(k + 14) & 16383, b.readUInt16LE(k + 16) & 16383]; };
  assert.deepEqual(readdirSync(dir).sort(), [...Object.values(MEDALS).map(m => m.n), "small"].flatMap(n => [n + "-m.webp", n + "-n.webp"]).sort());
  for (const { n } of Object.values(MEDALS)) { assert.deepEqual(size(n + "-n.webp"), [2048, 1024], n); assert.deepEqual(size(n + "-m.webp"), [3072, 2048], n); }
  assert.deepEqual(size("small-n.webp"), [1536, 1536]); assert.deepEqual(size("small-m.webp"), [2304, 3072]);
  assert.match(readFileSync(join(root, "sw.js"), "utf8"), /SHEETS=\['medals\/small-n\.webp','medals\/small-m\.webp'\]/);
});

test("a medal cannot bend", () => {
  const mint = block.slice(block.indexOf("const nMint=("), block.indexOf("/* ---------- nine more medals"));
  assert.match(mint, /gl_Position=vec4\(P\.xy\*V\.xy\*V\.z\+O\*w,\(w-V\.z\)\*\.3\*w\*\.5,w\)/, "the graphics chip has to do the perspective, or the face folds along its triangles");
  assert.ok(!/anisotropic/i.test(mint), "Safari's engine leaves dots on the raised sides with it");
  assert.ok(!/texture\(|dFdx\(uv/.test(mint), "sharpness is chosen by hand in the shader");
});

test("the bottom bar has a solid icon for every shortcut, and all its metal", () => {
  const ids = [...html.slice(html.indexOf("const destinations={"), html.indexOf("const shortcutIDs=")).matchAll(/^ (\w+):\{label:/gm)].map(m => m[1]);
  const nav = html.slice(html.indexOf("const nNav=("), html.indexOf("   START SCREEN: BOTH PLATES")), icons = [...nav.matchAll(/^  (\w+):"</gm)].map(m => m[1]);
  assert.equal(ids.length, 14);
  assert.deepEqual(icons.sort(), ids.sort());
  for (const f of ["base", "key", "key-lit", "hub", "hub-on"]) assert.ok(files.has(`nav-${f}.webp`), f + " is missing");
  const tall = +nav.match(/class="nled" viewBox="0 0 440 (\d+)"/)[1];
  assert.ok(tall - 20 <= 58, "the light ends inside the bar, or the page grows taller than the screen");
  const at = JSON.parse(nav.match(/AT=(\[[^\]]+\])/)[1]);
  assert.equal(at.length, 5);
  at.forEach((v, i) => assert.ok(!i || v > at[i - 1], "the light goes left to right"));
  assert.ok(Math.abs(at[0] + at[4] - 2 * at[2]) < .2 && Math.abs(at[1] + at[3] - 2 * at[2]) < .2, "and is even on both sides of the Hub");
});

test("the road only ever gets longer", () => {
  const road = block.slice(block.indexOf("const nRoad="), block.indexOf("function nRoadHTML"));
  const lists = [...road.matchAll(/p:(\[\[.*?\]\])/g)].map(m => JSON.parse(m[1]));
  assert.equal(lists.length, 2);
  for (const l of lists) l.forEach(([, km], i) => assert.ok(!i || km > l[i - 1][1]));
});
