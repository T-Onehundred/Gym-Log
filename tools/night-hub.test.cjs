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

test("every medal has its engraving and a line that says what is left", () => {
  const first = html.slice(html.indexOf("function milestones(history)"), html.indexOf("function earnedNow"));
  const more = block.slice(block.indexOf("function nMoreMedals"), block.indexOf("const nBaseMiles"));
  const names = [...first.matchAll(/^  \["([^"]+)"/gm), ...more.matchAll(/\["([A-Z][^"]+)","/g)].map(m => m[1]);
  assert.equal(names.length, 18);
  assert.equal(new Set(names).size, 18);
  const foot = block.slice(block.indexOf("const nFoot="), block.indexOf("const nMedalFoot")), left = block.slice(block.indexOf("function nMedalLeft"), block.indexOf("/* only the dates"));
  for (const n of names) {
    assert.ok(foot.includes(`"${n}":`) || foot.includes(`${n}:`), n + " has no engraving");
    assert.ok(left.includes(`case "${n}"`), n + " does not say what is left");
  }
});

test("the road only ever gets longer", () => {
  const road = block.slice(block.indexOf("const nRoad="), block.indexOf("function nRoadHTML"));
  const lists = [...road.matchAll(/p:(\[\[.*?\]\])/g)].map(m => JSON.parse(m[1]));
  assert.equal(lists.length, 2);
  for (const l of lists) l.forEach(([, km], i) => assert.ok(!i || km > l[i - 1][1]));
});
