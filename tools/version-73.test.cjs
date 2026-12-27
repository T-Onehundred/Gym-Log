/* Version 73: the UK food log, earlier days, barcodes and weigh-ins. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const FOOD = vm.runInNewContext(cut("const FOOD=(()=>{", "\n/* The food list up to version 72.") + ";FOOD");
const BODY = vm.runInNewContext(cut("const BODY=(()=>{", "\nconst weights=") + ";BODY");
const list = JSON.parse(read("food/uk.json")), ix = FOOD.index(list.foods);

/* The log itself, with a pretend phone. */
function log(meals = {}, {hist = [], full = false} = {}) {
  const store = {"gl-meals": meals}, sheets = [];
  const ctx = {FOOD, Date, setTimeout: f => f(), ls: {get: (k, d) => store[k] ?? d, set: (k, v) => { if (ctx.full) return false; store[k] = plain(v); return true; }}, pk: k => k, db: null, dbOK: false, ST: {pt: 150}, sheet: h => sheets.push(h), full};
  vm.createContext(ctx);
  vm.runInContext(cut("const dstr=", "\nconst today=") + "\nconst today=()=>dstr(new Date());" + cut("const isObj=", "\n") + "\n" + cut("const protOf=", "\nfunction mealsOf") + cut("function mealsOf(v)", "\n") + cut("const progressNum=", "\n") + cut("const esc=", "\n") +
    `;let PR=protOf(null),PH=${JSON.stringify(hist)};function renderProt(){}` + cut("function protDay(){", "\nfunction renderProt") + "\n" + cut("function protSave(p){", "\nfunction plateSheet") + "\n" + cut("const MEALS=[[", "\n") + cut("const QF=[", "\nfunction foodCaption") + "\n" + cut("// A little over a year of food.", "\nfunction cleanDrinks") +
    ";Object.assign(this,{addMeal,delMeal,editMeal,optionalMacros,loggedPortion,setLogDay,proteinOn,dayBack,today,pr:()=>protDay()});Object.defineProperties(this,{ML:{get:()=>ML},PH:{get:()=>PH}})", ctx);
  return Object.assign(ctx, {store, sheets});
}
const egg = {name: "Egg, boiled", meal: "breakfast", kcal: 72, p: 7, carb: 0, fat: 4.8, fib: 0, sug: 0, salt: .15, g: 50, per: [143, 14.1, 0, 9.6, 0, 0, .3], src: "12-940", portion: "1 egg (50 g)"};

/* ---------- old logs ---------- */
test("food logged by older versions reads the same as before", () => {
  const old = [{id: "a", meal: "breakfast", name: "2 × Egg", kcal: 144, p: 12, ts: 1}, {id: "b", meal: "lunch", name: "Chicken breast", portion: "150 g", kcal: 248, p: 46, ts: 2}, {id: "c", meal: "dinner", name: "Mum's lasagne", kcal: 0, p: 0, carb: 30.5, ts: 3}], c = log({"2026-10-01": old});
  assert.deepEqual(plain(c.ML["2026-10-01"]), old); assert.equal(c.loggedPortion(old[0]), "2 × 1 large egg"); assert.equal(c.loggedPortion(old[1]), "150 g");
  c.addMeal(egg); assert.deepEqual(plain(c.store["gl-meals"]["2026-10-01"]), old, "adding today leaves old days alone");
});
test("the log keeps 400 days, and a full phone keeps 60 instead of losing the new food", () => {
  const many = Object.fromEntries(Array.from({length: 420}, (_, i) => [new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10), [{id: "x" + i, meal: "lunch", name: "Soup", kcal: 1, p: 1, ts: 1}]]));
  const c = log(plain(many)); c.addMeal(egg); assert.equal(Object.keys(c.store["gl-meals"]).length, 400);
  const d = log(plain(many)); let tries = 0; const set = d.ls.set; d.ls.set = (k, v) => k === "gl-meals" && !tries++ ? false : set(k, v); assert.ok(!d.addMeal(egg).lost); assert.equal(Object.keys(d.store["gl-meals"]).length, 60);
});
test("when nothing can be saved it says so, and the food and its protein are not counted", () => {
  const c = log({}, {full: true}), it = c.addMeal(egg); assert.equal(it.lost, true); assert.match(c.sheets[0], /Food not saved/); assert.equal(c.pr().g, 0); assert.deepEqual(plain(c.ML), {});
});
test("a restored backup keeps every new figure, and drops nonsense", () => {
  const c = log(); assert.deepEqual(plain(c.optionalMacros(egg)), {portion: "1 egg (50 g)", carb: 0, fat: 4.8, fib: 0, sug: 0, salt: .15, g: 50, per: egg.per, src: "12-940"});
  assert.deepEqual(plain(c.optionalMacros({g: 50, per: [1, 2], src: "<b>", fib: "9", salt: -1})), {});
  assert.match(html, /water:drinks\(\),WT:weights\(\),/); assert.match(html, /WT:read\("weight",\[\]\)/); assert.match(html, /mergeWeights\(o\.WT\)/);
});

/* ---------- earlier days ---------- */
test("food added to an earlier day counts there and not today, on top of quick adds", () => {
  const c = log(), y = c.dayBack(c.today(), 1); c.PH.push({date: y, g: 40, t: 140}); c.setLogDay(y);
  const it = c.addMeal(egg); assert.equal(c.pr().g, 0); assert.deepEqual(plain(c.PH.find(x => x.date === y)), {date: y, g: 47, t: 140});
  assert.ok(c.editMeal(it.id, {...egg, p: 14, kcal: 143, g: 100})); assert.equal(c.proteinOn(y), 54); assert.equal(c.ML[y][0].g, 100); assert.equal(c.ML[y][0].id, it.id);
  c.delMeal(it.id); assert.equal(c.proteinOn(y), 40); assert.equal(c.ML[y], undefined);
});
test("changing today's food moves today's protein by the difference", () => {
  const c = log(), it = c.addMeal(egg); assert.equal(c.pr().g, 7); c.editMeal(it.id, {...egg, p: 21}); assert.equal(c.pr().g, 21); c.delMeal(it.id); assert.equal(c.pr().g, 0);
});
test("the log can't be opened on a day to come, or one it no longer keeps", () => {
  const c = log(), at = d => { c.setLogDay(d); return vm.runInContext("mlDay", c); };
  assert.equal(at(c.today()), ""); assert.equal(at(c.dayBack(c.today(), -1)), ""); assert.equal(at(c.dayBack(c.today(), 500)), ""); assert.equal(at("x"), ""); const y = c.dayBack(c.today(), 30); assert.equal(at(y), y);
});

/* ---------- barcodes ---------- */
test("only a barcode whose last digit adds up is looked up", () => {
  assert.equal(FOOD.code("5000159407236"), "5000159407236"); assert.equal(FOOD.code("5000159407237"), ""); assert.equal(FOOD.code("96385074"), "96385074"); assert.equal(FOOD.code("036000291452"), "0036000291452"); assert.equal(FOOD.code("12345"), "");
});
const bar = n => ({product: {product_name: "Oat bar", brands: "Acme,Other", quantity: "4 x 25 g", product_quantity: 100, product_quantity_unit: "g", serving_quantity: "25", nutriments: n}});
test("a product is read into the same shape, with gaps left as gaps", () => {
  const x = plain(FOOD.product(bar({"energy-kcal_100g": 450, proteins_100g: 8, carbohydrates_100g: 60, fat_100g: 18, salt_100g: "0.5"}), "1"));
  assert.deepEqual(x.per, [450, 8, 60, 18, null, null, .5]); assert.equal(x.n, "Acme Oat bar"); assert.deepEqual(x.por, [["1 serving", 25], ["The whole pack", 100]]); assert.equal(x.odd, false);
  assert.equal(FOOD.product(bar({energy_100g: 1883, proteins_100g: 8}), "1").per[0], 450.05, "kilojoules are turned into calories");
});
test("a product that is missing calories or protein, or is impossible, gives no numbers, and an odd one is flagged", () => {
  assert.equal(FOOD.product(bar({proteins_100g: 8}), "1").per, null); assert.equal(FOOD.product(bar({"energy-kcal_100g": 4500, proteins_100g: 8}), "1").per, null);
  assert.equal(FOOD.product(bar({"energy-kcal_100g": 45, proteins_100g: 8, carbohydrates_100g: 60, fat_100g: 18}), "1").odd, true); assert.equal(FOOD.product({status: 0}, "1"), null);
  const named = (brands, product_name, more) => FOOD.product({product: {brands, product_name, nutriments: {"energy-kcal_100g": 100, proteins_100g: 1}, ...more}}, "1");
  assert.equal(named("COCA-COLA SERVICES SA/NV", "Coca-Cola Original").n, "Coca-Cola Original", "the brand is not said twice");
  assert.equal(named("H J Heinz Foods UK Ltd", "Beanz").n, "Beanz", "a company name is not a brand"); assert.equal(named("H J Heinz Foods UK Ltd, Heinz", "Beanz").n, "Heinz Beanz");
  assert.equal(named("Weetabix", "Original").n, "Weetabix Original");
  assert.deepEqual(plain(named("Mars", "Mars", {serving_quantity: 100, product_quantity: 51}).por), [["The whole pack", 51]], "a serving can't be bigger than the pack");
});
test("the reader finds a barcode in a picture, and nothing in a blank one", () => {
  const ctx = {}; ctx.self = ctx; vm.runInNewContext(read("food/scan.js"), ctx);
  const L = "0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011".split(" "), R = L.map(s => s.replace(/./g, c => 1 - c)), G = R.map(s => [...s].reverse().join("")), d = "5000159407236", P = "LGGLLG";
  const bits = "101" + [...d.slice(1, 7)].map((c, i) => (P[i] === "L" ? L : G)[c]).join("") + "01010" + [...d.slice(7)].map(c => R[c]).join("") + "101", w = 420, h = 60, g = new Uint8ClampedArray(w * h).fill(235);
  for (let y = 5; y < 55; y++) for (let x = 0; x < 95 * 3; x++) if (bits[Math.floor(x / 3)] === "1") g[y * w + x + 60] = 25;
  assert.equal(ctx.BPScan(g, w, h), d); assert.equal(ctx.BPScan(new Uint8ClampedArray(w * h).fill(200), w, h), null);
});
test("a look-up sends the number and nothing else, and says so in the app and on the privacy page", () => {
  assert.match(html, /credentials:"omit",referrerPolicy:"no-referrer"/); assert.match(cut("const offURL=", "\n"), /^const offURL=c=>APP\?`barcode\/\$\{c\}`:`https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/\$\{c\}\.json\?fields=\$\{OFF_FIELDS\}&app_name=BothPlates`;$/);
  assert.match(html, /The number on the pack is sent to Open Food Facts/); assert.match(read("privacy.html"), /sends that number to <a href="https:\/\/world\.openfoodfacts\.org\/privacy">Open Food Facts/);
  assert.match(html, /connect-src 'self' https:\/\/tiles\.openfreemap\.org https:\/\/world\.openfoodfacts\.org"\+\(COACH_AI/); assert.match(read("ios/App/BundleFiles.swift"), /hasPrefix\("\/barcode\/"\)/);
});
test("the food list and the reader come with the app, offline and on iPhone", () => {
  for (const f of ["food/uk.json", "food/scan.js"]) { assert.ok(read("sw.js").includes(`'${f}'`), f); assert.ok(html.includes(f), f); }
  assert.match(read("ios/project.yml"), /for d in [^;]*\bfood\b[^;]*;/);
});

/* ---------- weigh-ins ---------- */
const days = (n, f) => Array.from({length: n}, (_, i) => ({d: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), kg: f(i)}));
test("one salty dinner hardly moves the trend, and a steady loss is followed without lagging", () => {
  const flat = BODY.trend([...days(30, i => i === 29 ? 82 : 80)]).at(-1); assert.ok(flat.t < 80.6, String(flat.t));
  const T = BODY.trend(days(60, i => 90 - i * .07)); assert.ok(Math.abs(T.at(-1).t - (90 - 59 * .07)) < .15, String(T.at(-1).t)); assert.ok(Math.abs(BODY.rate(T) + .49) < .06, String(BODY.rate(T)));
});
test("a few days say nothing about a weekly rate yet", () => { assert.equal(BODY.rate(BODY.trend(days(5, () => 80))), null); assert.equal(BODY.rate(BODY.trend([])), null); });
test("stones and feet go there and back", () => {
  for (const kg of [45, 63.5, 82.1, 101.6]) { const [s, l] = BODY.st(kg); assert.ok(l < 14); assert.ok(Math.abs(BODY.kg(s, l) - kg) < .12); } assert.deepEqual(plain(BODY.st(12 * 14 / BODY.LB)), [12, 0]); assert.deepEqual(plain(BODY.ft(178)), [5, 10]); assert.equal(Math.round(BODY.cm(5, 10)), 178);
});
test("weigh-ins are one a day, newest first, and junk is dropped", () => {
  assert.deepEqual(plain(BODY.clean([{d: "2026-01-01", kg: 80}, {d: "2026-01-03", kg: "79.456"}, {d: "2026-01-01", kg: 70}, {d: "x", kg: 80}, {d: "2026-01-04", kg: 9000}, null])), [{d: "2026-01-03", kg: 79.46}, {d: "2026-01-01", kg: 80}]);
});

/* ---------- the UK list ---------- */
test("every food in the list can be shown, weighed and traced to its official entry", () => {
  assert.equal(list.src, "CoFID 2021"); assert.equal(new Set(list.foods.map(f => f.n)).size, list.foods.length); assert.ok(list.foods.length >= 400, "a proper list, not a sample");
  for (const f of list.foods) {
    assert.ok(list.cats[f.c], f.n); assert.ok(f.v.length, f.n); assert.equal(new Set(f.v.map(v => v.l)).size, f.v.length, f.n + " has two ways with one name");
    for (const v of f.v) {
      assert.ok(FOOD.per(v.per), `${f.n}, ${v.l}`); assert.match(v.id, /^\d\d-\d+(\+\d\d-\d+)*$/);
      for (const [label, g] of v.p || f.p) assert.ok(label && g > 0 && g <= 1000, `${f.n}, ${label}`);
    }
  }
});
test("the calories in the list fit the protein, carbs, fat and fibre beside them", () => {
  for (const f of list.foods) if (f.u !== "ml") for (const v of f.v) { // alcohol has calories of its own
    const [k, p, c, fat, fib] = v.per; if (c === null || fat === null || /Goujons|All-Bran|Rye crispbread|^(Wheat bran|With comb|Coq au vin)$/.test(v.l) || /^(Dried herbs and spices|Onions, other ways)$/.test(f.n)) continue; // as the official tables have them: very high fibre, beeswax or wine
    assert.ok(Math.abs(4 * p + 3.75 * c + 9 * fat + 2 * (fib || 0) - k) <= Math.max(25, k * .12), `${f.n}, ${v.l}`);
  }
});
test("people find food by the names they use, with slips", () => {
  const top = q => { const r = FOOD.search(ix, q)[0]; return r ? `${list.foods[r.i].n}/${list.foods[r.i].v[r.v].l}` : ""; };
  for (const [q, want] of Object.entries({"spag bol": "Spaghetti bolognese/Homemade", brew: "Tea/Semi-skimmed milk", "fried egg": "Egg/Fried in oil", "firied eg": "Egg/Fried in oil", "chippy tea": "Fish and chips/Cod, chip shop", "sunday roast": "Sunday roast/Chicken", "bacon sarnie": "Bacon roll/White roll with butter", roti: "Chapati/Made without fat", "shepherds pie": "Shepherd's pie/Homemade", "brown rice": "Rice/Brown", "skimmed milk": "Milk/Skimmed (red top)", milk: "Milk/Semi-skimmed (green top)", "diet coke": "Cola/Diet or zero", brocoli: "Broccoli/Boiled", whopper: "Fast food burger/Whopper", plantain: "Plantain/Ripe, fried", yoghurt: "Yogurt/Low fat, plain"})) assert.equal(top(q), want, q);
  assert.equal(top("xqzjv"), "");
});

/* ---------- the suggested target ---------- */
test("the suggested target shows sums that add up, and never tells someone light to eat less", () => {
  const help = info => {
    const out = [], at = {closest: () => ({after: b => out.push(b.innerHTML)}), addEventListener() {}, value: ""};
    const ctx = {ST: {}, ME: () => ({info}), weights: () => [], kfmt: n => Math.round(n).toLocaleString("en-GB"), document: {getElementById: () => at, createElement: () => ({querySelectorAll: () => []})}};
    vm.runInNewContext(cut("function energyPlan(", "\nconst coachLog=") + cut("function energyHelp(", "\nfunction ktSheet()") + ';energyHelp("x")', ctx); return out[0];
  };
  const lose = help({sex: "m", age: 34, ht: 178, wt: 95, days: 4, goal: "fat"}), light = help({sex: "f", age: 30, ht: 170, wt: 52, days: 3, goal: "fat"}), stay = help({sex: "f", age: 40, ht: 165, wt: 65, days: 3, goal: "general"});
  assert.match(lose, /to lose fat<\/button>/); assert.match(lose, /Less, to lose fat slowly<\/span><b>−/); assert.equal((lose.match(/data-v=/g) || []).length, 2);
  assert.doesNotMatch(light, /to lose fat</); assert.equal((light.match(/data-v=/g) || []).length, 1); assert.match(light, /as low as we suggest/);
  assert.match(stay, /to stay about the same weight/); assert.match(help({age: 16, ht: 170, wt: 60}), /for adults/); assert.match(help({age: 30}), /Add your age, height and weight/);
});
