/* Version 85: a meal typed in plain words, saved meals, the weekly check-in, and a coach that follows the conversation. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const FOOD = vm.runInNewContext(cut("const FOOD=(()=>{", "\n/* The food list up to version 72.") + ";FOOD");
const foods = JSON.parse(read("food/uk.json")).foods, ix = FOOD.index(foods);
const meal = (t, o) => { const r = FOOD.parse(foods, ix, t, o); return {...plain(r), short: plain(r.items).map(x => `${foods[x.i].n}/${foods[x.i].v[x.v].l} ${x.g}${x.near ? " ~" : ""}`)}; };

/* ---------- a typed meal ---------- */
test("a typed meal becomes the right foods and amounts", () => {
  for (const [t, want] of Object.entries({
    "two eggs on toast and a flat white": ["Egg/Boiled 100", "Toast/White 66", "Latte or cappuccino/As sold, average 350"],
    "beans on toast": ["Beans on toast/Buttered white toast 290"],
    "half an avocado on toast": ["Avocado on toast/Wholemeal 146"],
    "150g chicken breast, 200 g rice and broccoli": ["Chicken breast/Grilled, no skin 150", "Rice/White, long grain 200", "Broccoli/Boiled 80"],
    "3 rashers of bacon, 2 sausages, a fried egg and beans": ["Bacon/Back, grilled 75", "Sausage/Pork, grilled 80", "Egg/Fried in oil 50", "Baked beans/In tomato sauce 207"],
    "a pint of milk": ["Milk/Semi-skimmed (green top) 568"], "large glass of red wine": ["Red wine/Red 250"], "an avocado": ["Avocado/Hass 160"],
    "one and a half bagels": ["Bagel/Plain 127.5"], "whole pizza": ["Pizza/Cheese and tomato 380"], "big mac and large fries": ["Fast food burger/Big Mac 215", "Chips/Fast food fries 150"],
    "mac and cheese": ["Macaroni cheese/Homemade 300"], "cheese and onion crisps": ["Crisps/Potato 25"], "0.5 kg of strawberries": ["Strawberries/Raw 500"],
    "sweet and sour chicken with egg fried rice": ["Sweet and sour chicken/Chicken, takeaway 300", "Egg fried rice/Takeaway 180"]
  })) assert.deepEqual(meal(t).short, want, t);
  assert.equal(meal("I had fish and chips with mushy peas for tea").meal, "dinner"); assert.equal(meal("porridge for breakfast").meal, "breakfast");
});
test("what isn't in the list is said, never swapped for something far off", () => {
  assert.deepEqual(meal("protein shake and 2 bananas"), {...meal("protein shake and 2 bananas"), missed: ["protein shake"]}); assert.deepEqual(meal("protein shake").items, []);
  assert.deepEqual(meal("porridge with oat milk").missed, ["oat milk"]); assert.deepEqual(meal("jollof rice").missed, ["jollof rice"]); assert.deepEqual(meal("beef jerky").missed, ["beef jerky"]);
  assert.match(meal("tesco lasagne").short[0], /^Lasagne.* ~$/, "a guess is marked"); assert.match(meal("a bannana").short[0], /^Banana.* ~$/); assert.deepEqual(meal("a bannana", {guess: false}).items, []);
  for (const t of ["", "   ", "123", "and and", "a", "<b>", "my workout", ",,,", "x".repeat(300)]) assert.deepEqual(meal(t, {guess: false}).items, [], t);
});
test("every food's own name is read as that food", () => {
  const odd = foods.filter(f => !f.x).filter(f => { const r = meal(f.n); return r.items.length !== 1 || foods[r.items[0].i].n !== f.n; }).map(f => f.n); assert.ok(odd.length <= 12, odd.join(" | "));
});

/* ---------- saved meals ---------- */
function log({full = 0} = {}) {
  const store = {}, ctx = {FOOD, Date, setTimeout: f => f(), ls: {get: (k, d) => store[k] ?? d, set: (k, v) => { if (ctx.full && JSON.stringify(v).length > ctx.full) return false; store[k] = plain(v); return true; }}, pk: k => k, db: null, dbOK: false, ST: {pt: 150}, sheet() {}, full};
  vm.createContext(ctx);
  vm.runInContext(cut("const dstr=", "\nconst today=") + "\nconst today=()=>dstr(new Date());" + cut("const isObj=", "\n") + "\n" + cut("const protOf=", "\nfunction mealsOf") + cut("function mealsOf(v)", "\n") + cut("const progressNum=", "\n") + cut("const esc=", "\n") +
    `;let PR=protOf(null),PH=[];function renderProt(){}` + cut("function protDay(){", "\nfunction renderProt") + "\n" + cut("function protSave(p){", "\nfunction plateSheet") + "\n" + cut("const MEALS=[[", "\n") + cut("const QF=[", "\nfunction foodCaption") + "\n" + cut("function foodTitle(", "\n// A little") + "\n" + cut("// A little over", "\nfunction cleanDrinks") +
    `;mlType="lunch";` + cut("const cleanSaved=", "\nlet svAll=") + ";Object.assign(this,{addMeals,useSaved,saved,writeSaved,mergeSaved,newSaved,foodTimes,cleanSaved,pr:()=>protDay().g});Object.defineProperty(this,'ML',{get:()=>ML})", ctx);
  return Object.assign(ctx, {store});
}
const egg = {name: "Egg, boiled", kcal: 72, p: 7, carb: 0, fat: 4.8, g: 50, per: [143, 14.1, 0, 9.6, 0, 0, .3], src: "12-940", portion: "1 egg (50 g)"}, pie = {name: "Mum's pie", kcal: 501, p: 21, carb: 40};
const dayOf = c => Object.values(c.ML)[0] || [];
test("a saved meal goes back in one tap, whole or in part, with its weights", () => {
  const c = log(); assert.ok(c.writeSaved([c.newSaved("Usual", [egg, pie])])); const x = c.saved()[0];
  assert.equal(c.useSaved(x).length, 2); assert.deepEqual(plain(dayOf(c)).map(i => [i.name, i.meal, i.kcal, i.g]), [["Egg, boiled", "lunch", 72, 50], ["Mum's pie", "lunch", 501, undefined]]); assert.equal(c.pr(), 28);
  c.useSaved(x, .5); const half = plain(dayOf(c)).slice(2); assert.deepEqual(half.map(i => [i.kcal, i.p, i.g, i.portion]), [[36, 4, 25, "25 g"], [251, 11, undefined, ""]]); assert.equal(half[1].carb, 20);
  assert.equal(c.saved().length, 1, "using it does not make another"); assert.deepEqual(plain(c.foodTimes(egg, 1)), egg);
});
test("a full phone adds all of a meal or none of it", () => {
  const c = log(); c.full = 250; assert.equal(c.addMeals([egg, pie], "lunch"), null); assert.deepEqual(plain(dayOf(c)), []); assert.deepEqual(c.store["gl-meals"], {}); assert.equal(c.pr(), 0); c.full = 0; assert.equal(c.addMeals([egg, pie], "lunch").length, 2);
});
test("saved meals survive a backup, and nonsense in one is dropped", () => {
  const c = log(), a = c.newSaved("A", [egg]); c.writeSaved([a]); assert.equal(c.mergeSaved([a, {id: "b1", n: "B", items: [pie]}, {id: "<x>", n: "C", items: [pie]}, {id: "d", items: []}, null, 4]), 1);
  assert.deepEqual(plain(c.saved().map(x => x.n)).sort(), ["A", "B"]); assert.deepEqual(plain(c.cleanSaved("x")), []); assert.equal(c.mergeSaved([a]), 0);
  assert.match(html, /SV:saved\(\),CK:checks\(\)/); assert.match(html, /SV:read\("saved",\[\]\),CK:read\("checkin",\[\]\)/);
});

/* ---------- the weekly check-in ---------- */
const BODY = vm.runInNewContext(cut("const BODY=(()=>{", "\nconst weights=") + ";BODY"), weekCheck = vm.runInNewContext(cut("function energyPlan(", "\nconst coachLog=") + ";weekCheck");
const NOW = 21000, dstr = n => new Date(n * 864e5 + 432e5).toISOString().slice(0, 10), him = {sex: "m", age: 34, ht: 180, days: 4, goal: "fat"};
const run = ({kcal = 2300, from = 90, perWeek = 0, kt = 2200, info = {}, n = 28, food = n, every = 2, last = null, extra = 0} = {}) => weekCheck({now: NOW, days: Array.from({length: food}, (_, i) => ({n: NOW - 1 - i, kcal, extra})), T: BODY.trend(Array.from({length: Math.ceil(n / every)}, (_, i) => ({d: dstr(NOW - i * every), kg: from - perWeek * -(i * every) / 7 * -1}))), info: {...him, wt: from, ...info}, kt, last});
test("the target follows what the person really uses", () => {
  const flat = run({kcal: 2300, kt: 2300}); assert.equal(flat.state, "move"); assert.ok(Math.abs(flat.used - 2300) < 30, "steady weight means food in is energy used"); assert.equal(flat.to, 2150, "150 at most in one go");
  const right = run({kcal: 2150, perWeek: -.5, kt: 2150}); assert.ok(Math.abs(right.used - 2700) < 120, String(right.used)); assert.equal(right.state, "keep");
  const bulk = run({kcal: 2600, kt: 2600, info: {goal: "muscle"}}); assert.equal(bulk.to, 2750); assert.equal(run({kcal: 2600, kt: 2600, info: {goal: "general"}}).state, "keep");
});
test("losing too fast raises the target, and it never goes under the floor", () => {
  const fast = run({kcal: 1900, perWeek: -1.4, kt: 1900}); assert.ok(fast.fast); assert.ok(fast.to > 1900);
  const small = run({kcal: 1550, from: 55, kt: 1550, info: {sex: "f", ht: 160, age: 45}}); assert.ok(!small.to || small.to >= 1500, JSON.stringify(small)); assert.ok(run({kcal: 1600, from: 60, kt: 1200, info: {sex: "f", ht: 165}}).to >= 1500);
  const light = run({kcal: 1900, from: 58, kt: 1900, info: {ht: 178, days: 3}}); assert.ok(!(light.to < 1850), "no deficit for someone already light");
});
test("missing the target is not the target's fault", () => {
  const over = run({kcal: 2600, kt: 2200}); assert.equal(over.state, "keep"); assert.equal(over.miss, "over");
  const under = run({kcal: 2300, kt: 2700, info: {goal: "muscle"}}); assert.notEqual(under.to > 2700, true);
});
test("it waits for enough to go on, and says nothing to those it shouldn't", () => {
  assert.equal(run({food: 5}).state, "wait"); assert.equal(run({n: 8}).state, "wait"); assert.equal(run({every: 14}).state, "wait"); assert.equal(run({kcal: 300}).state, "wait", "half-logged days don't count");
  assert.equal(run({kcal: 1500, kt: 1500, from: 95}).state, "odd"); assert.equal(run({kt: 0}), null); assert.equal(run({info: {age: 16}}), null); assert.equal(run({info: {ht: ""}}), null);
  assert.equal(run({last: {n: NOW - 3, from: 2300, to: 2200}}).state, "done"); assert.notEqual(run({last: {n: NOW - 7, from: 2300, to: 2200}}).state, "done");
});
test("cardio added on top of the target isn't counted twice", () => { const a = run({kcal: 2300, kt: 1900, extra: 0}), b = run({kcal: 2300, kt: 1900, extra: 300}); assert.ok(b.aim === a.aim && (b.to || b.kt) <= (a.to || a.kt)); });

/* ---------- the conversation ---------- */
const coach = vm.runInNewContext(cut("function energyPlan(", "\n/* ===================================================================================================\n   LOCAL COACH.") + ";coachLog", {Date});
const E = {lp: {n: "Leg press", lo: 8, hi: 12, st: 40}, bp: {n: "Barbell bench press", lo: 6, hi: 10, st: 40}, sq: {n: "Back squat", lo: 6, hi: 10, st: 40}}, P = ["A", "B"].map(n => ({id: n, n: "Day " + n, b: [[["bp"], ["lp"]], [["sq"]]]}));
const T0 = new Date(2026, 11, 23, 12).getTime(); // a Wednesday
const ctx = (o = {}) => ({S: [], P, ST: {next: 0, pt: 150, kt: 2200}, D: null, info: {}, QF: [], getE: i => E[i], eid: i => i, altsOf: () => ["Goblet squat"], altId: (i, k) => k ? i + "~" + k : i, lastFor: () => null, aim: () => null, bests: () => ({}), nSets: () => 3, fw: String, fdate: () => "1 Dec", now: T0, step: 2.5, mins: () => 45, meals: () => [], day: i => "d" + i, streak: 0, extra: 0, weights: [], protein: () => 0, dist: String, cardio: [], known: ["Hammer curl"], week: null, check: () => null, uk: null, ...o});
const then = (was, q, text = "") => coach.follow(q, ctx({prev: {q: was, text}}));
test("a short follow-up is read with the question before it", () => {
  for (const [was, q, want] of [
    ["What should I do today?", "What about tomorrow?", "what should i train tomorrow"], ["what should i train tomorrow", "and friday?", "what should i train on friday"],
    ["what's my pb on bench?", "what about squats?", "what's my pb on back squat"], ["am i getting stronger on leg press", "and bench?", "am i getting stronger on barbell bench press"],
    ["how do i do a hammer curl?", "how heavy should I go?", "what weight should i use for hammer curl"], ["what's my pb on bench?", "what can i do instead of it?", "what can i do instead of barbell bench press"], ["what's my pb on bench?", "it hurts", "barbell bench press hurts"],
    ["How many calories should I eat?", "what about to build muscle?", "how many calories should i eat to build muscle"], ["How many calories should I eat?", "and protein?", "how much protein do i need"],
    ["how many calories have i had today", "what about yesterday?", "how many calories have i had yesterday"], ["how much protein have i had today", "and this week?", "am i eating enough protein this week"],
    ["What’s for dinner?", "what about tomorrow?", "what's for dinner tomorrow"], ["how many calories in a banana", "what about an apple?", "how many calories in apple"], ["i had 2 eggs", "and a slice of toast", "i had a slice of toast"], ["how did my last run go", "what about my last ride?", "how was my last ride"]
  ]) assert.equal(then(was, q), want, `${was} > ${q}`);
  assert.equal(then("I can train this week", "3", "How many days can you train this week, and which days?"), "train 3 days"); assert.equal(then("swap a meal", "dinner", "Which meal? Your Monday has lunch, dinner."), "swap my dinner");
});
test("a new question is left alone, and so is anything about health", () => {
  for (const [was, q] of [["what's my pb on bench?", "how many calories should i eat to lose fat?"], ["i had 2 eggs", "what should i do today?"], ["what's my pb on bench?", "thanks"], ["i had 2 eggs", "and chest pain"], ["how many calories in a banana", "what about chest pain?"], ["how many calories have i had today", "what about if i'm pregnant?"], ["what should i do today?", "make me a vegan week"], ["What should I do today?", "what's my pb on bench?"], ["what's my pb on bench?", "how do i do a hammer curl?"]]) assert.equal(then(was, q), "", `${was} > ${q}`);
  assert.equal(coach.follow("what about tomorrow?", ctx()), "", "nothing came before");
  const src = cut("function reply(question){", "\n/* future"); assert.match(src, /!CARE\.find\(question\)/); assert.match(cut("const before=", "\nfunction reply"), /if\(m\.r\.care\)return null/, "nothing carries on past a crisis message");
});
test("tomorrow and other days get a straight answer", () => {
  const say = (q, o) => coach(q, ctx(o)).text; assert.match(say("what should i train tomorrow"), /If you do Day A today, Day B is next/); assert.match(say("what should i train tomorrow", {S: [{ts: T0, day: "B", log: []}]}), /^Day A is next\. You trained today/);
  const week = [[2, "B"], [3, "A"]]; assert.match(say("what should i train tomorrow", {week}), /^Day A is down for tomorrow/); assert.match(say("what should i train on friday", {week}), /rest day/); assert.match(say("what should i train on friday"), /in order, not on fixed days/);
  assert.match(say("how many calories have i had yesterday", {meals: d => d === "d1" ? [{kcal: 2000}] : []}), /2,000 kcal yesterday, 200 under/); assert.match(say("how much protein have i had yesterday", {protein: d => d === "d1" ? 160 : 0}), /160 g yesterday, which met/);
});
test("food said in chat comes from the UK list, with a meal when one is named", () => {
  const uk = t => { const r = FOOD.parse(foods, ix, t, {guess: false}); return {...r, items: r.items.map(x => ({name: foods[x.i].n, portion: x.g + " g", kcal: 100, p: 5, near: x.near}))}; };
  const r = coach("i had 2 eggs and a protein shake for breakfast", ctx({uk})); assert.match(r.text, /^Egg, 100 g/); assert.match(r.text, /don't have figures for protein shake/); assert.deepEqual(plain(r.btns[0].data), [{name: "Egg", portion: "100 g", kcal: 100, p: 5, meal: "breakfast"}]);
  assert.match(coach("how many calories in a banana?", ctx({uk})).text, /^Banana, 100 g/); assert.equal(coach("i had a bad night", ctx({uk})), null); assert.equal(coach("how many sets and reps?", ctx({uk})), null);
});
test("the coach gives the check-in's answer and one button", () => {
  const r = coach("is my calorie target right?", ctx({check: () => ({state: "move", to: 2050, words: "Move it."})})); assert.equal(r.text, "Move it."); assert.deepEqual(plain(r.btns), [{a: "goal", label: "Use 2,050 kcal", data: {kt: 2050, check: true}}]); assert.match(coach("weekly check in", ctx({ST: {next: 0}})).text, /Set a calorie target first/);
});
test("the version is raised in both places", () => { const n = +html.match(/const BUILD=(\d+)/)[1]; assert.ok(n >= 85); assert.match(read("sw.js"), new RegExp(`gym-log-v${n}'`)); });
