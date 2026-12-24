const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync, readdirSync} = require("node:fs");
const {join} = require("node:path");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8"), sw = readFileSync(join(root, "sw.js"), "utf8");
const files = new Set(readdirSync(join(root, "night")));

test("every picture the Night gym styles ask for is there", () => {
  const css = html.slice(html.indexOf('<style id="night">'), html.lastIndexOf("</style>"));
  const asked = [...css.matchAll(/url\(night-ice\/([^)]+)\)/g)];
  assert.ok(asked.length > 20);
  for (const [, f] of asked) assert.ok(files.has(f), f + " is missing");
  assert.doesNotMatch(css.slice(0, css.indexOf("</style>")), /url\(night(-blue)?\//, "the styles name the icy set; the others are swapped in by script");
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

test("all three sets of pictures are complete, exercise pictures too", () => {
  const same = (a, b) => assert.deepEqual(readdirSync(join(root, a)).sort(), readdirSync(join(root, b)).sort());
  same("night", "night-blue");
  same("night", "night-ice");
  same("guides/b", "guides-blue/b");
  same("guides/b", "guides-ice/b");
});

test("electric blue is the default, and each colour gets the set of pictures that suits it", () => {
  const src = html.slice(html.indexOf("(function(){\nvar DK="), html.indexOf("apply(ap);\n})();") + 17);
  const base = (accent, v = 3) => {
    const win = {}, el = {style: {setProperty() {}}, setAttribute() {}};
    new Function("window", "document", "localStorage", "matchMedia", src)(win, {documentElement: el, querySelector: () => null}, {getItem: k => k === "gl-appearance" ? JSON.stringify({v, accent}) : null}, undefined);
    return win.GLA.base();
  };
  assert.match(html, /sport:\["Sport","dark","#2E9BFF"/);
  assert.equal(base(""), "ice");
  assert.equal(base("#2e9bff"), "ice");
  for (const c of ["#ff5a1f", "#4d7cff", "#ee7a41"]) assert.equal(base(c), "blue", c);
  for (const c of ["#c1f832", "#d4b97a", "#d5d9e0", "#93c4ee", "#e2b04a", "#d9a1a8", "#9dbe9a", "#b3a6e3"]) assert.equal(base(c), "lime", c);
  // lime was the app's own colour before blue, so one saved back then moves over. Picked again since, it stays.
  assert.equal(base("#c1f832", 2), "ice");
  assert.equal(base("#ff5a1f", 2), "blue");
});

test("an open app can tell when a newer version is out", () => {
  assert.equal(/const BUILD=(\d+)/.exec(html)[1], /const CACHE='gym-log-v(\d+)'/.exec(sw)[1], "raise BUILD in index.html with CACHE in sw.js");
  assert.match(sw, /r\.mode==='navigate'\?fetch\(r\.url,\{cache:'no-cache'/);
  assert.match(sw, /r\.cache==='no-store'/);
});

test("nothing is left in green unless the person picked it", () => {
  const found = [...html.matchAll(/#c1f832|193, ?248, ?50/gi)].map(m => html.slice(m.index - 40, m.index + 24));
  assert.ok(found.every(x => /\["#c1f832","Lime"\]|hex:"#c1f832"|===?"#c1f832"|rgb:"193,248,50"|join\(\):"193,248,50"/.test(x)), found.join("\n"));
});
