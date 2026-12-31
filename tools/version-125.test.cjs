/* Version 125: real dinners, diet choices, and dinner that follows training. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), sw = read("sw.js");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const kept = {}, box = {
  window: {}, console, Math, Date, JSON, document: {addEventListener() {}, querySelector: () => null}, addEventListener() {}, structuredClone,
  prefs: {}, ls: {get: (k, d) => k in kept ? structuredClone(kept[k]) : d, set: (k, v) => { kept[k] = structuredClone(v); return true; }}, localStorage: {setItem: (k, v) => { kept[k] = JSON.parse(v); }},
  pk: k => k, PID: "a", P: [], S: [], D: null, ST: {week: 1, next: 0}, mlMode: "log", reduced: true, toast() {}, CO: {isOpen: () => false}, $: () => null, ic: () => "", esc: s => String(s), expandNutrition: () => false, showFoodEnergy: () => false,
  CV: {n: {C: []}}, clonePlan: v => structuredClone(v), nSets: e => e.s, getE: (id, d) => ({n: id, s: d.sets}), pbMuscle: id => id === "squat" ? "Quads" : id === "rdl" ? "Hamstrings" : "Chest",
  dstr: d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
};
box.today = () => box.dstr(new Date());
box.dayBack = (d, n) => { const t = new Date(d + "T12:00:00"); t.setDate(t.getDate() - n); return box.dstr(t); };
vm.createContext(box);
vm.runInContext(cut("const DISH_FOOD=[", "const DNR=(()=>{").replace(/\/\* =+\s+DINNERS PAGE[\s\S]*$/, "") + ";Object.assign(globalThis,{MP,DISHES,DISH_FOOD,TRAIN,dishArt,LOADS})", box);
const {MP, DISHES, DISH_FOOD, TRAIN, dishArt} = box, base = {...MP.DEF};
const needs = [[], ["halal"], ["gluten"], ["milk"], ["halal", "gluten", "milk"], ["eggs"], ["nuts"], ["soya"], ["fish", "shellfish"], ["sesame"]], diets = ["mixed", "sea", "veggie", "vegan"];

test("app and offline copy carry the same number, 125 or later", () => {
  const n = +html.match(/const BUILD=(\d+)/)[1]; assert.ok(n >= 125); assert.ok(sw.includes(`gym-log-v${n}`));
});
test("the dinners' foods carry the same figures as the food log's, wherever both use an entry", () => {
  const known = new Map(JSON.parse(read("food/uk.json")).foods.flatMap(f => f.v.map(v => [v.id, v.per]))); let n = 0;
  for (const [key, , , code, , v] of DISH_FOOD) { const k = known.get(code); if (!k) continue; n++; assert.ok(Math.abs(k[0] - v[0]) <= 1, key); assert.ok(Math.abs(k[1] - v[1]) <= .1, key); }
  assert.ok(n > 25, `only ${n} compared`);
  const listed = read("tools/food/dinner-foods.txt").split("\n").filter(l => l.trim() && l[0] !== "#").map(l => l.split("|")[0].trim());
  assert.deepEqual([...DISH_FOOD].map(r => r[0]), listed);
});
test("every recipe is whole: known foods, steps, a name and a sensible plate", () => {
  assert.ok(DISHES.length >= 40); assert.equal(new Set(DISHES.map(d => d.id)).size, DISHES.length);
  for (const d of DISHES) {
    for (const k of [...Object.keys(d.p), ...Object.values(d.sub || {}).filter(Boolean).map(x => x[0])]) assert.ok(MP.FD[k], `${d.id}: ${k}`);
    for (const k of Object.keys(d.sub || {})) assert.ok(k in d.p || k === "oil", `${d.id} swaps ${k}, which isn't in it`);
    assert.ok(d.p[d.main] && d.p[d.st] && d.t >= 15 && d.s.length >= 4, d.id);
    for (const s of d.s) { const m = /^[?!](\w+) /.exec(s); if (m) assert.ok(MP.FD[m[1]], `${d.id}: step for ${m[1]}`); }
    const n = MP.calc(d.p); assert.ok(n[0] > 450 && n[0] < 850 && n[1] > 24, `${d.id} ${n}`);
    assert.match(dishArt(d.p, d.id), /^<svg[\s\S]*<\/svg>$/); assert.doesNotMatch(dishArt(d.p, d.id), /NaN|undefined/);
  }
});
test("raw foods for the dinners stay out of the planner's own lists and the coach's food search", () => {
  for (const r of DISH_FOOD) assert.ok(!Object.keys(MP.FD).includes(r[0]), r[0]);
});
test("a dinner never holds, or tells someone to add, a food they leave out", () => {
  // Words that give a food away in the steps.
  const words = {milk: /yoghurt|crème|butter(?! beans)|\bmilk\b|cheese|cheddar|feta|parmesan|halloumi|paneer/i, gluten: /\bwraps?\b|\bpasta\b(?! water)|spaghetti|linguine|noodles|couscous|\bbread\b|\bbun\b|\btoast the|soy sauce|\bflour\b/i, halal: /\bpork\b|bacon|gammon|sausage/i, eggs: /\beggs?\b|mayonnaise/i, soya: /soy sauce|tamari|tofu/i, nuts: /peanut|pesto/i, sesame: /sesame/i, fish: /\bfish\b|salmon|\bcod\b|tuna/i, shellfish: /prawn/i};
  for (const profile of diets) for (const exclude of needs) for (const d of DISHES) {
    const c = {...base, profile, exclude}, x = MP.dishFor(d, c); if (!x) continue;
    for (const load of ["", "rest", "hard"]) {
      const parts = MP.dishFit(x, 700, load);
      for (const k of Object.keys(parts)) assert.ok(!MP.blocked(k, c), `${d.id} has ${k} for ${profile} ${exclude}`);
    }
    const text = MP.dishSteps(d, x.parts).join(" ").replace(/coconut milk|peanut butter|into short sausages/g, m => m === "peanut butter" ? "peanut" : "");
    for (const g of exclude) assert.doesNotMatch(text, words[g], `${d.id} without ${g}`);
    if (profile === "vegan") assert.doesNotMatch(text, new RegExp([words.milk, words.eggs].map(r => r.source).join("|") + "|chicken|beef|lamb|honey", "i"), `${d.id} vegan`);
    assert.doesNotMatch(text, /\{soy\}|^[?!]/);
  }
});
test("when a food is taken out, the steps stop mentioning it", () => {
  const words = {wrap: /\bwraps\b/, drypasta: /spaghetti|linguine|\bpasta\b/, drynoodle: /noodles/, drycouscous: /couscous/, natyog: /yoghurt/, creme: /crème/, butter: /\bbutter\b/, parmesan: /Parmesan/, cheddar: /cheese/, feta: /feta/, bun: /\bbun\b/, bread: /bread/, spinach: /spinach/, frozenpea: /\bpeas\b/, sesameoil: /sesame/, mayo: /mayonnaise/, avo: /avocado/, tinnedcorn: /sweetcorn/};
  for (const d of DISHES) for (const k of Object.keys(d.sub || {})) { if (!words[k]) continue;
    const x = MP.dishFor(d, {...base, ban: [k]}); if (!x || x.parts[k]) continue;
    const t = MP.dishSteps(d, x.parts).join(" "); assert.doesNotMatch(t.replace("rice and peas", ""), words[k], `${d.id} without ${k}`); }
});
test("each diet has a real choice of dinners", () => {
  const n = (exclude, profile = "mixed") => MP.dinners({...base, exclude, profile}, 700, "").length;
  for (const g of ["halal", "gluten", "milk"]) assert.ok(n([g]) >= 30, g);
  assert.ok(n(["halal", "gluten", "milk"]) >= 25); assert.ok(n([], "veggie") >= 10); assert.ok(n([], "vegan") >= 5); assert.ok(n(["gluten"], "vegan") >= 5);
});
test("gluten-free and halal leave out the planner's own foods too", () => {
  for (const k of ["bread", "pasta", "couscous", "barley", "oats", "sausage", "cornflakes"]) assert.ok(MP.blocked(k, {...base, exclude: ["gluten"]}), k);
  for (const k of ["pork", "porkchop", "bacon", "gammon", "sausage"]) assert.ok(MP.blocked(k, {...base, exclude: ["halal"]}), k);
  assert.ok(!MP.blocked("rice", {...base, exclude: ["gluten", "halal", "milk"]}));
});
test("the warning about labels goes with the diet choices", () => {
  assert.match(MP.LABEL, /check the label/i); assert.match(MP.HALAL, /halal-certified/);
  assert.ok(html.split("MP.LABEL").length > 4 && html.split("${LABEL}").length > 2);
});
test("the same dinner brings more carbs on a hard day than on a rest day, for the same calories or more", () => {
  for (const d of DISHES) { const x = MP.dishFor(d, base), rest = MP.calc(MP.dishFit(x, 650, "rest")), hard = MP.calc(MP.dishFit(x, 650, "hard")), full = MP.calc(MP.dishFit(x, 850, "hard"));
    assert.ok(hard[2] >= rest[2] - 4, `${d.id} ${rest[2]} ${hard[2]}`); assert.ok(full[2] > rest[2] + 20, d.id); assert.ok(Math.abs(full[0] - 850) < 110, `${d.id} ${full[0]}`); }
});
test("the suggestions themselves move with training", () => {
  const mean = load => { const l = MP.dinners(base, 700, load).slice(0, 6).map(x => x.n); return l.reduce((a, n) => a + n[2], 0) / 6; };
  assert.ok(mean("legs") > mean("train") + 5); assert.ok(mean("train") > mean("rest") + 10);
});
test("a day is graded by what was logged", () => {
  assert.equal(TRAIN.grade(16, 12, 8, 0, 0), "legs"); assert.equal(TRAIN.grade(20, 0, 7, 0, 0), "hard"); assert.equal(TRAIN.grade(12, 3, 7, 0, 0), "train");
  assert.equal(TRAIN.grade(0, 0, 0, 65, 5), "hard"); assert.equal(TRAIN.grade(0, 0, 0, 20, 3), "train"); assert.equal(TRAIN.grade(0, 0, 0, 0, 0), "rest");
  const log = Array.from({length: 12}, () => ({ex: "squat", n: "Squat"}));
  box.S = []; assert.equal(TRAIN.tonight().load, "rest");
  box.S = [{ts: Date.now(), date: box.today(), dayN: "Legs", log}]; vm.runInContext("S=globalThis.S", box);
  assert.equal(TRAIN.tonight().load, "legs"); assert.match(TRAIN.tonight().why, /Legs today: 12 sets, 12 of them legs/);
  box.S = [{ts: Date.now() - 864e5, date: box.dayBack(box.today(), 1), dayN: "Legs", log}]; assert.equal(TRAIN.tonight().load, "train");
  box.S = [];
});
test("training moves food between meals and never changes the day's target", () => {
  for (const load of ["", "rest", "train", "hard", "legs"]) for (const meals of [2, 3, 4]) for (const snacks of [0, 2]) {
    const sl = MP.slots({...base, target: 2400, meals, snacks, load}), sum = sl.reduce((a, s) => a + s.energy, 0); assert.ok(Math.abs(sum - 2400) <= meals + snacks, `${load} ${meals} ${snacks} ${sum}`); assert.ok(sl.every(s => s.energy > 100)); }
  const dinner = load => MP.slots({...base, load}).find(s => s.label === "Dinner").energy; assert.ok(dinner("legs") > dinner("") && dinner("") > dinner("rest"));
});
test("a planned dinner is built round a picked protein, and is still there after a save", () => {
  const foods = {v: 1, likes: ["chicken", "rice", "broc", "potato"], cfg: {...base, exclude: ["gluten", "milk"]}};
  kept["gl-mealplan"] = {v: 1, weeks: {}, foods}; MP.reset(); MP.st();
  const week = MP.weekOf(foods.cfg); assert.ok(week.every(d => d.items.at(-1).dish && /chicken/i.test(d.items.at(-1).name) && d.items.at(-1).steps.length > 3));
  assert.ok(new Set(week.map(d => d.items.at(-1).dish)).size >= 6, "a week should not repeat itself");
  kept["gl-mealplan"].weeks[MP.monOf(0)] = JSON.parse(JSON.stringify(week.map(d => ({c: d.c, parts: d.items.map(m => m.parts), dish: d.items.map(m => m.dish || 0), pin: [], done: []})))); MP.reset();
  const s = MP.st(); assert.equal(s.bad, 0); assert.deepEqual([...s.week.map(d => d.items.at(-1).name)], [...week.map(d => d.items.at(-1).name)]);
  const plain = MP.weekOf({...foods.cfg, cook: false}); assert.ok(plain.every(d => d.items.every(m => !m.dish)));
});
test("weeks saved before dinners existed still open", () => {
  kept["gl-mealplan"] = {v: 1, foods: {v: 1, likes: ["chicken", "rice", "broc"], cfg: {...base}}, weeks: {[MP.monOf(0)]: [{c: {...base}, parts: [0, 1, 2].map(() => ({chicken: 200, rice: 180, broc: 100})), pin: [], done: [0]}, null, null, null, null, null, null]}};
  MP.reset(); const s = MP.st(); assert.equal(s.bad, 0); assert.equal(s.week[0].items.length, 3); assert.ok(!s.week[0].items[2].dish);
});
test("a saved dinner can't slip a left-out food back in", () => {
  kept["gl-mealplan"] = {v: 1, foods: {v: 1, likes: ["chicken", "rice"], cfg: {...base}}, weeks: {[MP.monOf(0)]: [{c: {...base, exclude: ["milk"]}, parts: [{chicken: 200, rice: 180}, {chicken: 200, rice: 180}, {rawchicken: 150, dryrice: 75, creme: 30}], dish: [0, 0, "tikka"], pin: [], done: []}, null, null, null, null, null, null]}};
  MP.reset(); assert.equal(MP.st().bad, 1);
});
test("backups bring the diet choice back", () => assert.ok(html.includes("all.dinner=o.MPL.dinner")));
