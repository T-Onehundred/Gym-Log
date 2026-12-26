/* Version 71: the live route map, and end labels that keep clear of the distance markers. */
const {test} = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8"), start = html.indexOf("const CARDIO=(()=>{");
const K = new Function(html.slice(start, html.indexOf("\n})();", start) + 6) + ";return CARDIO")();
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], ring = ([x, y], r = 12) => [x - r, y - r, x + r, y + r];
const at = (p, W, taken, w = 365, h = 299) => { const [x, y] = K.tagSpot(p, W, 22, taken, w, h); return [x, y, x + W, y + 22]; };

test("an end label moves off a distance marker that is in its way", () => {
  const p = [207, 252], marker = ring([147, 234]), free = at(p, 137, [ring(p)]);
  assert.ok(hit(free, marker), "where it goes with nothing in the way is on top of the 4 km marker");
  assert.ok(!hit(at(p, 137, [ring(p), marker]), marker));
});
test("wherever the end is, the label stays on the map and off the end itself", () => {
  for (let x = 0; x <= 365; x += 5) for (let y = 0; y <= 299; y += 5) {
    const b = at([x, y], 137, [ring([x, y])]);
    assert.ok(b[0] >= 6 && b[1] >= 6 && b[2] <= 359 && b[3] <= 293, [x, y, b].join());
    if (x >= 38 && x <= 327 && y >= 38 && y <= 261) assert.ok(!hit(b, ring([x, y])), [x, y, b].join());
  }
});
test("Start and Finish do not cover each other", () => {
  const a = [180, 150], z = [212, 150], ends = [ring(a), ring(z)], first = at(a, 51, ends); assert.ok(!hit(first, at(z, 58, [...ends, first])));
});
test("a map too small for the label still gives it a place", () => { const [x, y] = K.tagSpot([20, 10], 137, 22, [], 60, 30); assert.ok(Number.isFinite(x) && Number.isFinite(y)); });
test("the live map needs GPS and route maps on, and asks for streets only when its view changes", () => {
  const f = html.slice(html.indexOf("function liveMap(b){"), html.indexOf("\n}", html.indexOf("function liveMap(b){")));
  assert.match(f, /if\(!L\?\.gps\|\|!mapping\(\)/); assert.match(f, /if\(f!==was\?\.f\)streets\(b,f\)/); assert.match(html, /hasLiveMap:\(\)=>!!L\?\.gps&&mapping\(\)/);
});
test("the route stays out of the strip with the buttons on it", () => {
  const R = [{p: [[51.5, -.1], [51.53, -.09], [51.51, -.12]]}];
  for (const h of [160, 300]) { const f = K.mapFit(R, 360, h, 24, 52); for (const p of R[0].p) { const [x, y] = f.at(p); assert.ok(y >= 75.9 && y <= h - 23.9 && x >= 23.9 && x <= 336.1, [x, y].join()); } }
});
test("what draws the maps is in the app and on the website, and its version is in its address", () => {
  const lib = /lib:"(map\/maplibre-([\d.]+)\/)"/.exec(html), dir = path.join(__dirname, "..", lib[1]);
  for (const f of ["maplibre-gl-csp.js", "maplibre-gl-csp-worker.js"]) { const js = fs.readFileSync(path.join(dir, f), "utf8"); assert.ok(js.includes(`/v${lib[2]}/LICENSE.txt`) , f); assert.doesNotMatch(js, /sourceMappingURL/); }
  assert.ok(fs.existsSync(path.join(dir, "LICENSE.txt")));
  assert.match(fs.readFileSync(path.join(__dirname, "../ios/project.yml"), "utf8"), /for d in [^;]*\bmap\b[^;]*;/);
  const sw = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8"); assert.match(sw, /k!==MAP\)/); assert.match(sw, /guide\(r,MAP\)/);
});
test("the credit the map data asks for is always there", () => { assert.match(html, /openmaptiles\.org/); assert.match(html, /openstreetmap\.org\/copyright/); assert.equal(html.split('<span class="cv-osm" hidden>${MAPS.by}</span>').length, 3); });
