/* Version 123: the faults found in the final audit. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), sw = read("sw.js");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
test("app and offline copy carry the same number, 123 or later", () => {
  const n = +html.match(/const BUILD=(\d+)/)[1]; assert.ok(n >= 123); assert.ok(sw.includes(`gym-log-v${n}`));
});
test("a question about a one-arm lift matches the lift's own name", () => {
  const clean = vm.runInNewContext(cut("const digits=", "\n") + "\n(" + cut("x=>digits(x.toLowerCase())", ",EX=[") + ")");
  assert.equal(clean("One-arm dumbbell row"), "1 arm dumbbell row"); assert.equal(clean("Dumbbell pullover (one dumbbell)"), "dumbbell pullover 1 dumbbell");
});
test("the suggested questions name the lift in the plan, not one that sounds like it", () => {
  const src = cut("pickQ=lift.filter(", ",qs=["), ask = names => Array.from(vm.runInNewContext("(()=>{const " + src + ";return pickQ})()", {CO: {cue: () => true}, low: s => s.toLowerCase(), lift: names}));
  assert.deepEqual(ask(["Machine chest press", "Incline dumbbell press", "Dips", "Dumbbell Romanian deadlift"]), ["How do I do a machine chest press?", "How do I do an incline dumbbell press?", "How do I do dips?", "How do I do a dumbbell Romanian deadlift?"]);
});
test("a dead bug is an exercise, not a fault to report", () => assert.ok(html.includes('re.test(q.replace(/\\bdead bugs?\\b/g,""))')));
test("a best says how far up it is once, not with a plus as well", () => assert.ok(html.includes("`Up ${esc(recordDelta(q,o).slice(1))}`")));
test("nothing claims that no iPhone browser at all can use Bluetooth", () => assert.doesNotMatch(html, /no browser on an iPhone can/i));
test("an empty photos page has one main button", () => assert.match(html, /\(empty\?'btn-s':'btn-p'\)\+'" data-photo="camera"/));
test("live cardio makes its scene smaller when the controls would sit under the bottom buttons", () => {
  assert.match(html, /function nLiveFit\(\)/); assert.match(html, /addEventListener\("resize",\(\)=>nLiveFit\(\)\)/);
});
