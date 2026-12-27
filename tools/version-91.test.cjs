/* Version 91: no supersets. Every exercise stands alone, in new plans and in plans saved before, and the page stays still after a set. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const row = (id, n) => [id, n, 3, 8, 12, "60 s", "Other", 20, null, 0];
const paired = () => [{id: "d1", n: "One", f: "Mix", b: [[row("a", "A")], [row("b", "B"), row("c", "C")], [row("d", "D"), row("e", "E")]], was: ["Old"]}];

const people = vm.runInNewContext("const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),rowsOf=v=>Array.isArray(v)?v.filter(isObj):[];" + cut("const solo=", "\n") + "\n" + cut("const peopleOf=", "\n") + "\n" + cut("const planOK=", "\n") + ";({peopleOf,solo})");

test("a saved plan with supersets comes back one exercise at a time, in the same order", () => {
  const [q] = plain(people.peopleOf([{id: "p", name: "Sam", plan: paired(), pin: "2:x"}]));
  assert.deepEqual(q.plan[0].b, ["a", "b", "c", "d", "e"].map(i => [row(i, i.toUpperCase())])); assert.deepEqual(q.plan[0].was, ["Old"]); assert.equal(q.pin, "2:x");
  assert.deepEqual(plain(people.solo(q.plan)), q.plan);
  assert.equal(people.peopleOf([{id: "p", name: "Sam", plan: "builtin"}])[0].plan, "builtin"); assert.ok(!("plan" in people.peopleOf([{id: "p"}])[0]));
  assert.deepEqual(plain(people.peopleOf([{id: "p", name: "Sam", plan: [{id: "x"}]}])[0].plan), [{id: "x"}]);
});
test("a backup with supersets is restored one exercise at a time", () => {
  const clean = vm.runInNewContext(cut("function cleanPlan(plan){", "\n}\n") + "\n};cleanPlan");
  assert.deepEqual(plain(clean(paired()))[0].b.map(b => b.map(e => e[0])), [["a"], ["b"], ["c"], ["d"], ["e"]]);
});
test("no plan the questionnaire or the app comes with holds a superset", () => {
  const {JOE, buildPlan} = vm.runInNewContext(cut("const JOE=[", "\nlet P=JOE;") + cut("const LIB=", "let A=null,stp=0;") + ";({JOE,buildPlan})", {});
  assert.equal(JOE.flatMap(d => d.b).length, 33);
  const all = [JOE]; for (const goal of ["muscle", "glutes", "fat", "strength", "general"]) for (const days of [2, 3, 4, 5, 6]) for (const len of [30, 45, 60]) for (const exp of [0, 2]) for (const focus of [[], ["core", "arms"]]) all.push(buildPlan({goal, days, len, exp, focus, avoid: [], equip: "gym", wt: 80, sex: "m"}));
  for (const p of all) for (const d of p) { assert.ok(d.b.length && d.b.every(b => b.length === 1)); assert.equal(new Set(d.b.map(b => b[0][0])).size, d.b.length); }
});
test("the rest screen names the next lift with sets left, the last one too", () => {
  const next = (cur, left) => { const n = vm.runInNewContext(cut("function nNext(){", "function nRule(") + ";nNext()", {cur, SL: left.map((_, i) => ({id: "x" + i})), eid: i => i, getE: id => ({id}), exDone: id => !left[id.slice(1)], getEx: () => ({n: 3, s: [{done: true}]})}); return n && n.e.id; };
  assert.equal(next(1, [0, 0, 2]), "x2"); assert.equal(next(1, [2, 0, 2]), "x2"); assert.equal(next(2, [2, 0, 0]), "x0"); assert.equal(next(1, [2, 2, 2]), "x1"); assert.equal(next(0, [0, 0, 0]), null);
});
test("after a set the page moves on only when the lift is done, and never under a finger", () => {
  const tick = cut("function tick(id,i,btn){", "/* Remove a set takes one tap.");
  assert.match(tick, /prefs\.advance&&exDone\(id\)&&k\+1<SL\.length/); assert.match(tick, /handAt>at/); assert.doesNotMatch(html, /partner|Superset with|data-bd="join"/);
});
