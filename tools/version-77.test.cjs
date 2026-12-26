/* Version 77: less common UK foods, which only turn up when they are searched for. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const FOOD = vm.runInNewContext(cut("const FOOD=(()=>{", "\n/* The food list up to version 72.") + ";FOOD");
const list = JSON.parse(read("food/uk.json")), ix = FOOD.index(list.foods), main = FOOD.index(list.foods.filter(f => !f.x));
const top = (index, q) => { const r = FOOD.search(index, q)[0]; return r ? `${index[r.i].f.n}/${index[r.i].f.v[r.v].l}` : ""; };

test("the list looks the same until something is typed", () => {
  assert.ok(main.length < list.foods.length, "there are less common foods");
  for (let c = -1; c < list.cats.length; c++) for (const r of FOOD.search(ix, "", c)) assert.ok(!list.foods[r.i].x, list.foods[r.i].n);
  assert.equal(FOOD.search(ix, "").length, main.length);
});
test("less common foods are found by the names people use", () => {
  for (const [q, want] of Object.entries({"prawn madras": "Prawn curry/Madras, takeaway", cranberries: "Cranberries/Raw", guava: "Guava/Raw", oysters: "Oysters/Raw, no shells", "lamb vindaloo": "Meat curry/Lamb vindaloo", saltfish: "Salt cod/Boiled", hilsa: "Bangladeshi and tropical fish/Hilsa, raw weight", breadfruit: "Breadfruit/Boiled", "cereal bar": "Cereal bar/Fruit or nut, no chocolate", "curry powder": "Dried herbs and spices/Curry powder"})) assert.equal(top(ix, q), want, q);
});
test("an everyday food still comes first when its own name is typed", () => {
  for (const {f} of main) for (const q of [f.n, ...(f.a || [])]) assert.equal(top(ix, q), top(main, q), q);
});
test("no entry of the official tables is listed twice because of the less common foods", () => {
  const seen = new Map(); for (const f of [...list.foods].sort((a, b) => (a.x || 0) - (b.x || 0))) for (const v of f.v) { if (f.x) assert.ok(!seen.has(v.id), `${f.n}, ${v.l} is also ${seen.get(v.id)}`); seen.set(v.id, `${f.n}, ${v.l}`); }
});
