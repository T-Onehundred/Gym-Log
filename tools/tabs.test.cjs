const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");

const source = readFileSync(join(__dirname, "../index.html"), "utf8");
const between = (from, to) => {
  const a = source.indexOf(from), b = source.indexOf(to, a);
  assert.ok(a >= 0 && b > a, "marker missing: " + from);
  return source.slice(a, b);
};
function memory(start = {}) {
  const m = new Map(Object.entries(start));
  return {full: false, getItem: k => m.has(k) ? m.get(k) : null, removeItem: k => m.delete(k),
    setItem(k, v) { if (this.full) throw Error("QuotaExceededError"); m.set(k, String(v)); }};
}

test("a tab notices what another tab saved, and only that", () => {
  const localStorage = memory({a: "1"}), context = {localStorage};
  vm.runInNewContext(between("const SEEN={}", "async function hashPin") + ";this.ls=ls;this.moved=moved", context);
  const {ls, moved} = context;
  assert.equal(ls.get("a", 0), 1);
  assert.equal(moved("a"), false);
  ls.set("a", 2);
  assert.equal(moved("a"), false, "its own save is not a change");
  localStorage.setItem("a", "3");
  assert.equal(moved("a"), true);
  ls.get("a", 0);
  assert.equal(moved("a"), false);
  localStorage.full = true;
  assert.equal(ls.set("a", 4), false);
  assert.equal(moved("a"), false, "a failed save must not make the stored copy look newer");
  localStorage.full = false;
  localStorage.removeItem("a");
  assert.equal(moved("a"), false, "cleared storage never replaces what is open");
  assert.equal(ls.get("b", null), null);
  localStorage.setItem("b", "1");
  assert.equal(moved("b"), true);
});

test("a finished workout in another tab replaces this tab's copy before it can be saved over", () => {
  const sessions = '[{"id":"s2"},{"id":"s1"}]', calls = [];
  const localStorage = memory({"p.1.gl-sessions": '[{"id":"s1"}]', "p.1.gl-draft": '{"day":"d1"}'});
  const context = {localStorage, calls, clearTimeout() {}, inClaude: false, PID: "1", P: [{id: "d1"}], ME: () => null,
    alignSwaps: x => x, cleanSessions: x => x, pk: k => "p.1." + k, dT: 0, view: "work",
    stopTimer: () => calls.push("timer"), closeSheet() {}, show: v => calls.push("show " + v), toast() {}, openWork: () => calls.push("open"),
    redrawView: () => calls.push("redraw"), S: null, D: null, RV: [], ST: {}, PR: {}, PH: [], ML: {}, PROFILES: []};
  vm.createContext(context);
  vm.runInContext(between("const SEEN={}", "async function hashPin") + between("function syncTabs(){", "window.addEventListener(\"storage\""), context);
  vm.runInContext('S=ls.get("p.1.gl-sessions",[]);D=ls.get("p.1.gl-draft",null);syncTabs()', context);
  assert.deepEqual(calls, [], "nothing to do when nothing changed");
  localStorage.setItem("p.1.gl-sessions", sessions);
  localStorage.setItem("p.1.gl-draft", "null");
  vm.runInContext("syncTabs()", context);
  assert.equal(JSON.stringify(context.S), sessions);
  assert.equal(context.D, null);
  assert.deepEqual(calls, ["timer", "show home"]);
});

test("coach answers app questions without taking over food and training ones", () => {
  const context = {};
  vm.runInNewContext(between("const APPQ=[", "const STARTER=") + ";this.APPQ=APPQ", context);
  const hit = q => (context.APPQ.find(([, re]) => re.test(q)) || [])[0];
  for (const [label] of context.APPQ) assert.equal(hit(label.toLowerCase()), label);
  for (const q of ["what can i swap for chicken?", "how much water should i drink?", "i can train 3 days this week", "set 2200 calorie target with 3 meals",
    "how do i meal prep?", "how do i save my plan?", "change my workout", "what are good protein sources?"]) assert.equal(hit(q), undefined, q);
});
