/* Version 88: the AI coach answers more. A general answer that isn't really about the question goes to the AI too, and "no" gets a clear reply. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const covers = vm.runInNewContext(cut("const covers=", "\n") + ";covers");
const FAQ = vm.runInNewContext(cut("const FAQ=[", "\n// Questions about the app") + ";FAQ");
const pick = q => FAQ.find(f => f[1].test(q));
test("an answer that misses the point is told apart from one that fits", () => {
  for (const q of ["what's a good warm up song", "do cold showers help recovery", "can you make me stronger in 4 weeks"]) { assert.ok(pick(q), q); assert.equal(covers(q, pick(q)), false, q); }
  for (const f of FAQ) assert.equal(covers(f[0].toLowerCase(), f), true, f[0]);
  for (const q of ["how much water should i drink when training", "should i take creatine", "how long should i rest between sets"]) assert.equal(covers(q, pick(q)), true, q);
});
test("pain, injury and medical questions stay with the usual coach, even when asked for", () => {
  const ctx = {CARE: {find: () => ""}}; vm.createContext(ctx); vm.runInContext(cut("const MED=", "\nconst fit=") + ";this.safe=safe", ctx);
  for (const q of ["my knee hurts", "sharp pain in my elbow", "can i train pregnant", "is this an injury", "diabetes and lifting", "i feel dizzy"]) assert.equal(ctx.safe(q, []), false, q);
  for (const q of ["how do i get bigger arms", "why are my muscles sore", "is sushi healthy", "bigger chest"]) assert.equal(ctx.safe(q, []), true, q);
  assert.equal(ctx.safe("music", [{r: {care: "crisis"}}]), false);
});
test("the AI may answer follow-ups and friendly chat, and safety still comes first", () => {
  const w = read("coach-ai/worker.js"); assert.match(w, /short follow-up/); assert.match(w, /choose CARE first, then DOCTOR/); assert.match(w, /or an exercise burns/);
});
