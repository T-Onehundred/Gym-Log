/* The coach that reads your log: calorie sums, which lift is meant, what it says, and what it must never say. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a); assert.ok(a > 0 && b > a, from); return html.slice(a, b); };
const box = vm.createContext({});
vm.runInContext(cut("function energyPlan(", "/* =====") + cut("function pick(e,last)", "function hint(") + cut("const QF=[", "let ML=") + cut("const e1=", "\n") + cut("function bests(list)", "\n") + ";this.api={energyPlan,coachLog,aim,QF,bests}", box);
const {energyPlan, coachLog, aim, QF, bests} = box.api;
const me = {sex: "m", age: 30, ht: 178, wt: 80, days: 3, goal: "fat"}, NOW = Date.UTC(2026, 11, 20, 12), DAY = 864e5;
const E = {bench: ["bench", "Flat barbell bench press", ["Machine chest press"]], lp: ["lp", "Leg press", ["Hack squat"]], row: ["row", "Seated cable row", ["Machine row"]]};
function ctx(more = {}) {
  const set = (ex, w, r) => [0, 1, 2].map(() => ({ex, n: E[ex][1], w, r}));
  const getE = id => { const b = E[id.replace("~alt", "")]; return b && {id, n: /~alt/.test(id) ? b[2][0] : b[1], s: 3, lo: 8, hi: 12}; };
  const S = [[1, 65, 10], [8, 62.5, 10], [15, 60, 8]].map(([d, w, r], i) => ({id: "s" + i, ts: NOW - d * DAY, day: "a", dayN: "Day A", week: 1, mins: 40, log: [...set("bench", w, r), ...set("lp", 100, 10)]}));
  const c = {S, P: [{id: "a", n: "Day A", b: [[["bench"], ["lp"]], [["row"]]]}], ST: {next: 0, week: 2, pt: 150}, D: null, info: me, QF, getE, eid: x => x, altsOf: id => E[id][2], altId: (id, n) => n ? id + "~alt" : id,
    lastFor: id => { for (const s of c.S) { const l = s.log.filter(x => x.ex === id); if (l.length) return l; } return null; }, aim, bests, nSets: e => e.s, fw: w => String(w), fdate: () => "5 Dec", now: NOW, step: 2.5, mins: (i, k) => k * 10, meals: () => [], day: i => "d" + i, streak: 0, extra: 0, weights: [], cardio: [], dist: m => m / 1000 + " km", review: null, protein: () => 0, ...more};
  return c;
}
const ask = (q, more) => coachLog(q.toLowerCase(), ctx(more)), text = (q, more) => ask(q, more)?.text || "";

test("the calorie sum follows Mifflin-St Jeor, and holds back where it should", () => {
  const e = energyPlan(me);
  assert.equal(e.bmr, 1768); assert.equal(e.maintain, 2585); assert.equal(e.target, 2050); assert.equal(e.low, false);
  for (const bad of [{}, undefined, {...me, age: 17}, {...me, age: ""}, {...me, ht: ""}, {...me, wt: 0}, {...me, wt: "x"}]) assert.equal(energyPlan(bad), null);
  for (const sex of ["m", "f", "x", ""]) for (const age of [18, 40, 90]) for (const ht of [140, 165, 200]) for (const wt of [40, 60, 100, 200]) for (const days of [2, 4, 6]) for (const goal of ["fat", "muscle", "general"]) {
    const p = energyPlan({sex, age, ht, wt, days, goal}), who = JSON.stringify({sex, age, ht, wt, days, goal});
    assert.ok(p.target >= 1500 && p.target >= p.bmr, who); assert.ok(p.maintain - p.target <= 625, who); assert.ok(Object.values(p).every(v => typeof v === "boolean" || Number.isInteger(v)), who);
    if (goal === "fat" && wt / (ht / 100) ** 2 < 20) assert.ok(p.target >= p.maintain - 25, "no deficit for someone already light: " + who);
  }
});
test("nobody under 18 gets a calorie or weight target", () => {
  for (const q of ["i'm 16, can i use this?", "i'm 15 how many calories should i eat to lose weight"]) { const r = ask(q); assert.match(r.text, /under 18/); assert.equal(r.btns.length, 0); }
  for (const q of ["how many calories should i eat", "how do i lose belly fat", "should i take creatine"]) { const r = ask(q, {info: {...me, age: 15}}); assert.ok(r, q); assert.doesNotMatch(r.text, /\d,\d{3}|kcal/, q); assert.equal(r.btns.length, 0, q); }
  for (const q of ["i am 14 weeks into my plan", "i'm 16 kg off my goal", "i'm 80 kg"]) assert.doesNotMatch(text(q), /under 18/, q);
});
test("it knows which lift is meant and answers from the log", () => {
  assert.match(text("what's my pb on bench?"), /65 kg × 10/);
  assert.match(text("am i getting stronger on bench?"), /^Yes.*60 kg × 8.*65 kg × 10/s);
  assert.match(text("how's my progress on leg press"), /holding steady/);
  assert.match(text("what weight should i use for bench today?"), /Last time.*65 kg × 10\. Stay at 65 kg and try to beat 10 reps/);
  assert.match(text("what's my pb on seated cable row"), /haven't logged/);
  assert.match(text("what should i do today?"), /Day A is next.*yesterday/s);
  assert.match(text("how did my last workout go?"), /Day A, yesterday: 6 sets in 40 minutes/);
  assert.match(text("how did my last workout go?", {S: []}), /haven't finished a workout/);
});
test("it reads runs and rides too", () => {
  const run = (d, secs) => ({act: "run", n: "Run", ts: NOW - d * DAY, secs, dist: 5000, text: "5 km"}), cardio = [run(1, 1500), run(9, 1600)];
  assert.match(text("how did my last run go?", {cardio}), /Run, yesterday: 5 km\. That's about 20 seconds a km faster/); assert.match(text("how far did i run this week?", {cardio}), /1 session, 25 minutes and 5 km/);
  assert.match(text("how was my last ride?", {cardio}), /no ride in your log/); assert.equal(ask("what should i eat after my run today?", {cardio}), null);
});
test("a taken machine, a short day and a bad night all end in something to tap", () => {
  const swap = ask("the leg press is taken"); assert.equal(swap.btns[0].a, "lift"); assert.equal(swap.btns[0].data.id, "lp"); assert.equal(swap.btns[0].data.i, 1);
  const quick = ask("i only have 20 minutes today, what should i do?"); assert.equal(quick.btns[0].a, "short"); assert.equal(quick.btns[0].data.k, 2);
  assert.equal(ask("i'm knackered today, should i still train?").btns[0].a, "short");
  assert.equal(ask("i slept 2 hours, should i go").btns.length, 0);
});
test("pain, illness and pregnancy never get a workout to start", () => {
  for (const q of ["my knee hurts when i squat", "my shoulder is sore after bench", "i'm pregnant, can i lift?", "i have a fever should i train today", "i feel dizzy", "i have high blood pressure, can i lift"]) { const r = ask(q); assert.ok(r, q); assert.ok(!r.btns.some(b => ["start", "short"].includes(b.a)), q); assert.match(r.text, /GP|999|rest until/, q); }
});
test("real portions, counted", () => {
  const add = q => ask(q)?.btns[0]?.data;
  assert.deepEqual(JSON.parse(JSON.stringify(add("i ate 2 slices of pizza"))), [{name: "2 × Pizza", kcal: 560, p: 24}]);
  assert.equal(add("i had 2 eggs and toast for breakfast").length, 2);
  assert.match(text("calories in a banana"), /105 kcal/);
  assert.match(text("how many calories in a greggs sausage roll?"), /not Greggs's own figure/);
  assert.equal(ask("log 500ml water").btns[0].data, 500); assert.equal(ask("i drank 2 litres of water").btns[0].data, 2000);
  for (const q of ["how much protein is in 150 g chicken", "2,000 calories, two meals and a snack", "what can i swap for chicken?", "make me a vegan week", "how many sets and reps?", "i had 3 sets of squats", "swap my lunch"]) assert.equal(ask(q), null, q);
});
test("food answers come from what was logged, and own up when nothing was", () => {
  assert.match(text("am i eating enough protein this week?"), /can't tell yet/);
  assert.match(text("am i eating enough protein this week?", {protein: d => d === "d0" ? 0 : 160}), /^Yes/);
  assert.match(text("why am i not losing weight?"), /no food in your log/);
  assert.match(text("why am i not losing weight?", {meals: () => [{kcal: 2800}], ST: {next: 0, pt: 150, kt: 2000}}), /over the target/);
});
test("the log stays on the phone", () => {
  assert.doesNotMatch(cut("const coachLog=", "/* ====="), /fetch\(|XMLHttp|localStorage|sendBeacon/);
  assert.doesNotMatch(cut("const approvedContext=", "\n"), /logCtx|weights|info/);
  assert.match(html, /function localAnswer\(text,ctx\)\{\n const care=CARE\.reply\(text\);if\(care\)return care;/, "a crisis still comes first");
});
