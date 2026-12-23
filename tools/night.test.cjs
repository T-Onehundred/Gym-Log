const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8"), sw = readFileSync(join(root, "sw.js"), "utf8");
const files = new Set(readdirSync(join(root, "night")));

test("every picture the Night gym styles ask for is there", () => {
  const css = html.slice(html.indexOf('<style id="night">'), html.lastIndexOf("</style>"));
  for (const [, f] of css.matchAll(/url\(night\/([^)]+)\)/g)) assert.ok(files.has(f), f + " is missing");
});

test("every room has lights on, lights off and depth", () => {
  for (const r of ["hack2", "bench", "tower", "incline", "curl"]) for (const f of [r + ".webp", r + "-off.webp", r + "-depth.png"]) assert.ok(files.has(f), f + " is missing");
  for (const d of ["upper", "arms", "legs", "push", "pull"]) assert.ok(files.has(`plan-${d}.webp`));
});

test("the offline copy lists every Night gym picture", () => {
  const list = JSON.parse(sw.match(/const ROOM=(\[.*?\]);/)[1].replace(/'/g, '"'));
  assert.deepEqual([...list].sort(), [...files].sort());
});

test("the Night gym block sits right before the app starts", () => {
  const a = html.indexOf("   NIGHT GYM\n"), b = html.indexOf("\nsaveStale();\nstartLaunch();");
  assert.ok(a > 0 && b > a);
  assert.equal(html.split("\nstartLaunch();").length, 2);
});
