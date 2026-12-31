// Version 116: Meals, with both plates and a tub for each meal.
const {test} = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j) };

test("the plate counts the day's food, and the ring never passes full", () => {
  const c = {ST: {kt: 2000, pt: 150}, CV: {extra: () => 100}, PH: [{date: "2026-12-30", g: 90, t: 140}], today: () => "2026-12-31", drinks: () => ({goal: 2500, days: {"2026-12-30": {adds: [500], goal: 2000}}}),
    mealsDay: () => [{kcal: 300}, {kcal: "200"}, {}], proteinOn: () => 90, drinkTotal: (x, d) => (x.days[d]?.adds || []).reduce((a, n) => a + n, 0)};
  vm.createContext(c); vm.runInContext(cut("function nDay(", "\nfunction nShelf(") + ";this.r={nDay,nRing}", c);
  const now = c.r.nDay("2026-12-31"), was = c.r.nDay("2026-12-30");
  assert.deepEqual([now.kc, now.kt, now.pt, now.wg], [500, 2100, 150, 2500]);
  assert.deepEqual([was.pt, was.w, was.wg, was.last], [140, 500, 2000, true]);
  assert.equal(c.r.nRing(500, 2000), .25); assert.equal(c.r.nRing(9999, 2000), 1); assert.equal(c.r.nRing(500, 0), 0);
});
test("every meal has a tub, in the place the picture has it", () => {
  const tubs = JSON.parse(cut("nTUB=[", ",nLiqs").slice(5)), scene = fs.readFileSync(path.join(__dirname, "fuel/scene.py"), "utf8");
  assert.deepEqual(tubs, JSON.parse(scene.match(/tubs=(\[[^\]]+\])/)[1]));
  assert.equal(tubs.length, [...cut("const MEALS=[[", "\n").matchAll(/\["\w+","\w+"\]/g)].length);
});
test("days that can't be changed that way have no water or protein buttons", () => {
  const s = cut("function nShelf(){", "\nfunction nProtTap");
  for (const id of ['data-nbot="w"', 'id="nWo"', 'data-np="40"']) assert.match(s.slice(0, s.indexOf(id)), /\$\{past\?"":`[^$]*(\$\{[^}]*\}[^$]*)*$/, id);
});
