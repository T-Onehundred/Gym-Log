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

test("every picture has its icy blue version, exercise pictures too", () => {
  const same = (a, b) => assert.deepEqual(readdirSync(join(root, a)).sort(), readdirSync(join(root, b)).sort());
  same("night", "night-ice");
  same("guides/b", "guides-ice/b");
});

test("the app has one look for everyone, whatever was picked before", () => {
  const src = html.slice(html.indexOf("/* Appearance: BothPlates has one look"), html.indexOf("apply(ap);\n})();") + 17);
  const seen = saved => {
    const win = {}, css = {}, at = {}, el = {style: {setProperty: (k, v) => css[k] = v}, setAttribute: (k, v) => at[k] = v};
    new Function("window", "document", "localStorage", src)(win, {documentElement: el, querySelector: () => null}, {getItem: k => k === "gl-appearance" ? JSON.stringify(saved) : null});
    return {css, at, kept: win.GLA.norm(saved)};
  };
  const plain = seen(null);
  assert.equal(plain.css["--acc"], "#3ba1ff");
  for (const old of [{v: 2, accent: "#c1f832"}, {v: 3, accent: "#ff5a1f", theme: "rose"}, {v: 3, theme: "ivory", mode: "light"}]) {
    assert.deepEqual(seen(old), plain);
  }
  // text size and the order of Today still belong to each person
  const own = seen({v: 3, accent: "#c1f832", text: "large", hide: ["week"]});
  assert.equal(own.at["data-text"], "large");
  assert.deepEqual(Array.from(own.kept.hide), ["week"]);
  assert.ok(!("accent" in own.kept) && !("theme" in own.kept) && !("mode" in own.kept));
  // and there is nothing left to pick a colour with
  assert.doesNotMatch(html, /type="color"|data-acc=|data-th=|data-mode=light|Accent colour|Colours and appearance/);
  assert.doesNotMatch(html + sw, /night-blue|guides-blue/);
});

test("an open app can tell when a newer version is out", () => {
  assert.equal(/const BUILD=(\d+)/.exec(html)[1], /const CACHE='gym-log-v(\d+)'/.exec(sw)[1], "raise BUILD in index.html with CACHE in sw.js");
  assert.match(sw, /r\.mode==='navigate'\?fetch\(r\.url,\{cache:'no-cache'/);
  assert.match(sw, /r\.cache==='no-store'/);
});

test("nothing is left in the old green", () => {
  const found = [...html.matchAll(/#c1f832|193, ?248, ?50/gi)].map(m => html.slice(m.index - 40, m.index + 24));
  assert.ok(found.every(x => /lamp/.test(x)), found.join("\n"));
});
