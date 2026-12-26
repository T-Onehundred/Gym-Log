const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");

const root = join(__dirname, ".."), html = readFileSync(join(root, "index.html"), "utf8");
const from = html.indexOf("VERSION 66: THE ONE AGAINST ONE ROUND"), js = html.slice(from, html.indexOf("\n/* ---- version 76: your own plan"));
const cut = (a, b) => { const i = js.indexOf(a); assert.ok(i >= 0, a); return js.slice(i, js.indexOf(b, i)); };

/* the review written after a workout */
const DAY = {id: "push", n: "Push", b: [[["bench", "Bench", 3, 6, 10], ["fly", "Fly", 3, 10, 12]], [["dip", "Dip", 3, 8, 12]]]};
const set = (ex, n, w, r) => ({ex, n, w, r}), three = (ex, n, w, r) => [0, 1, 2].map(() => set(ex, n, w, r));
/* the lifting screen's own rule, which the review has to share */
const rule = html.slice(html.indexOf("function pick(e,last)"), html.indexOf("function saveState(){"));
const asked = html.slice(html.indexOf("const askedFor="), html.indexOf("\n", html.indexOf("const askedFor="))) + html.slice(html.indexOf("function sameDay("), html.indexOf("function nextDay("));
const review = S => { const E = Object.fromEntries(DAY.b.flat().map(([id, n, s, lo, hi]) => [id, {id, n, s, lo, hi}])), box = {S, P: [DAY], prefs: {step: 2.5}, fw: v => String(+v), esc: v => String(v), e1: (w, r) => w * (1 + r / 30),
    getE: k => E[k], ME: () => null, isObj: x => !!x && typeof x === "object", eid: k => k, baseId: k => k, r25: w => Math.round(w / 2.5) * 2.5, trainingDays: () => new Set(["push"])};
  return vm.runInNewContext(rule + asked + cut("const xK=", "{const b=document.createElement(\"div\");b.id=\"dRev\"") + ";({r:xReview(S[0]),h:xRevHTML(xReview(S[0]))})", box); };
const at = (ts, week, log, more = {}) => ({id: "s" + ts, ts, day: "push", dayN: "Push", week, log, ...more});

test("a review says what went up, what slipped and what to load next", () => {
  const {r, h} = review([at(200, 2, [...three("bench", "Bench", 82.5, 10), ...three("fly", "Fly", 20, 10)]), at(100, 1, [...three("bench", "Bench", 80, 10), ...three("fly", "Fly", 22.5, 12)])]);
  assert.deepEqual([...r.up.map(x => x[1].n)], ["Bench"]); assert.deepEqual([...r.dn.map(x => x[1].n)], ["Fly"]);
  assert.match(h, /Bench<\/b>: 85 kg for 6\u00a0reps/); assert.match(h, /Fly<\/b>: 20 kg, one more rep/);
});

test("a lighter week is never called a slip, and never becomes the mark to beat", () => {
  const easy = review([at(200, 6, three("bench", "Bench", 70, 6)), at(100, 5, three("bench", "Bench", 80, 10))]);
  assert.equal(easy.r.dn.length, 0); assert.equal(easy.r.nx.length, 0); assert.match(easy.h, /lighter week/);
  const after = review([at(300, 1, three("bench", "Bench", 80, 9)), at(200, 6, three("bench", "Bench", 70, 6)), at(100, 5, three("bench", "Bench", 80, 10))]);
  assert.equal(after.r.prev.ts, 100); assert.equal(after.r.up.length, 0);
});

test("a first workout, a lift with no weight and a day from another plan are all handled", () => {
  assert.match(review([at(100, 1, three("dip", "Dip", 0, 12))]).h, /first Push on record.*make it harder/s);
  assert.equal(review([at(200, 1, three("bench", "Bench", 80, 8)), at(100, 1, three("bench", "Bench", 60, 8), {dayN: "Chest"})]).r.prev, undefined);
});

test("the cardio medals read the distance and every session", () => {
  const m = html.slice(html.indexOf("function nMoreMedals"), html.indexOf("const nBaseMiles"));
  assert.match(m, /cx=CV\.n\.C\.filter/); assert.match(m, /\+s\.dist\|\|0/); assert.doesNotMatch(m, /CV\.history\(\)|\+s\.m\|\|0/);
});

test("the lift chart always has round numbers that hold every point", () => {
  const line = html.split("\n").find(l => l.includes("const xs=(max-min+2*pad)/2"));
  for (let min = 0; min < 300; min += 7.3) for (const gap of [1, 2.5, 6, 11, 28, 75, 240, 9000]) {
    const max = min + gap, pad = Math.max(1, gap * .15), [lo, hi] = vm.runInNewContext(`(()=>{const min=${min},max=${max},pad=${pad};${line}return [lo,hi]})()`), q = (hi - lo) / 2;
    assert.ok(lo <= min && hi >= max, `${min} to ${max} gave ${lo} to ${hi}`);
    const m = q / 10 ** Math.floor(Math.log10(q) + 1e-9); assert.ok([1, 2, 2.5, 5].some(k => Math.abs(m - k) < 1e-6), `step ${q}`);
  }
});

test("backing up is called the same thing everywhere", () => {
  assert.doesNotMatch(html, /tap Create backup code|Your data → Create backup code/);
  assert.match(js, /BothPlates-backup-/); assert.match(js, /gl-backup-at/);
});

test("the winners stand alone: nothing they share is declared outside its own block", () => {
  const top = js.split("\n").filter(l => /^(const|let|var|function) /.test(l)); let depth = 0;
  for (const l of js.split("\n")) { if (l === "{") depth++; else if (l === "}") depth--; else if (/^(const|let|var|function) /.test(l)) assert.equal(depth, 1, l.slice(0, 60)); }
  assert.ok(top.length > 8);
});
