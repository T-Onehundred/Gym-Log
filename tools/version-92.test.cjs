/* Version 92: after "Ask AI" only the AI replies, until the person goes back. Safety messages never leave the phone. Units are worked out on the phone. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const convert = vm.runInNewContext(cut("const UNITS=", "\nfunction localAnswer") + ";convert");
test("units are worked out on the phone", () => {
  for (const [q, a] of [["how many pounds in a kg", "1 kg is about 2.2 lb."], ["how many pounds in a kg?", "1 kg is about 2.2 lb."], ["what is 100kg in pounds", "100 kg is about 220.5 lb."], ["how many grams in an ounce", "1 oz is about 28.35 g."],
    ["what is 45 lbs in kg", "45 lb is about 20.41 kg."], ["how many cm in a foot", "1 ft is 30.48 cm."], ["80 kg in stone", "80 kg is about 12.6 stone, or 12 stone 8 lb."], ["how many feet in 180 cm", "180 cm is about 5.91 ft, or 5 ft 11 in."], ["10 km to miles", "10 km is about 6.21 miles."], ["how many ounces in a pound", "1 lb is 16 oz."]]) assert.equal(convert(q), a, q);
  for (const q of ["how many calories in a pound of fat", "how much protein in 100 g chicken", "how many kg in a mile", "how many sets in a workout", "what is 5 in 5"]) assert.equal(convert(q), "", q);
});
const setup = (answer, local = {text: "Local answer.", unsure: true}) => {
  const asked = [], ctx = {log: [], note() {}, logCtx: () => ({}), reply: () => local, AIC: {DAILY: 50, left: () => ctx.left, safe: q => !/knee hurts/.test(q), DOC: {text: "GP"}, ask: async (q, l, c, own) => { asked.push([q, own]); return answer; }}, left: 9};
  vm.createContext(ctx); vm.runInContext(cut("const NOPE=", "\n") + cut("async function aiChat", "\nconst COACH=") + ";this.aiChat=aiChat", ctx); return {ctx, asked, go: q => ctx.aiChat(q)};
};
test("the AI replies, even to a question the local coach could answer", async () => {
  const s = setup({text: "Hi", ai: true}, {text: "Rest two minutes.", soft: true}), r = await s.go("how long should i rest");
  assert.equal(r.ai, true); assert.equal(r.text, "Hi"); assert.deepEqual(s.asked, [["how long should i rest", "Rest two minutes."]]); assert.equal(r.local, false, "no local button when the AI already had that answer");
});
test("an answer from the person's own log is not passed on", async () => { const s = setup({text: "Hi", ai: true}, {text: "Your best squat is 90 kg."}); await s.go("my best squat"); assert.equal(s.asked[0][1], ""); });
test("when the AI can't answer, the chat says so and never swaps in the local answer", async () => {
  for (const a of [{no: true}, {why: "The AI couldn't be reached, so this is the usual coach."}]) { const r = await setup(a).go("x"); assert.equal(r.by, "AI coach"); assert.doesNotMatch(r.text, /Local answer|usual coach/); assert.ok(!r.ai); }
  const s = setup({text: "Hi", ai: true}); s.ctx.left = 0; assert.match((await s.go("x")).text, /used today's 50/); assert.equal(s.asked.length, 0);
});
test("safety messages never reach the AI", async () => {
  const crisis = setup({ai: true, text: "no"}, {text: "help", care: "crisis"}); assert.equal((await crisis.go("x")).care, "crisis"); assert.equal(crisis.asked.length, 0);
  const local = setup({ai: true, text: "no"}, {text: "Stop exercising.", safety: true}); assert.equal((await local.go("chest pain")).text, "Stop exercising."); assert.equal(local.asked.length, 0);
  const med = setup({ai: true, text: "no"}); assert.equal((await med.go("my knee hurts")).text, "GP"); assert.equal(med.asked.length, 0);
  const after = setup({ai: true, text: "no"}); after.ctx.log.push({r: {care: "crisis"}}); assert.match((await after.go("best music")).text, /116 123/); assert.equal(after.asked.length, 0);
});
test("typing Ask AI switches, and so does Ask AI with a question", () => {
  const src = cut("function command(t)", "\nconst start=()"), ctx = {COACH_AI: "x", APP: false, on: () => true, chat: () => true, usable: () => true, stop() {}, code: ""};
  vm.createContext(ctx); vm.runInContext(src + ";this.command=command;this.asked=asked", ctx);
  for (const q of ["Ask AI", "ask the ai", "ask ai.", "talk to the AI", "Can I talk to the AI please?", "use ai"]) assert.equal(ctx.command(q), "chat", q);
  for (const q of ["local coach", "Back to local coach"]) assert.equal(ctx.command(q), "local", q);
  for (const q of ["how do i ask ai things", "ai on form", "coach"]) assert.ok(!["chat", "local"].includes(ctx.command(q)), q);
  assert.equal(ctx.asked("Ask AI how many pounds in a kg"), "how many pounds in a kg"); assert.equal(ctx.asked("Ask AI: is rice good?"), "is rice good?"); assert.equal(ctx.asked("ask ai"), "");
});
test("the AI's rules allow everyday questions and keep safety first", () => {
  const w = read("coach-ai/worker.js"); assert.match(w, /converting pounds to kg/); assert.match(w, /choose CARE first, then DOCTOR/); assert.match(w, /NO for anything that needs live information/);
});
test("the coach hands over by itself when its answer only shares a word with the question", () => {
  const STRAY = vm.runInNewContext(cut("const STRAY=", "\n") + ";STRAY");
  for (const q of ["what shoes are best for squats", "what time should i train", "how many days a week should i train", "which is better squats or leg press", "can i build muscle at 50"]) assert.match(q, STRAY);
  for (const q of ["what should i do today", "am i getting stronger", "should i train or rest today", "what's my best squat", "is my squat good at 80 kg", "how do i do a belt squat", "why am i not losing weight"]) assert.doesNotMatch(q, STRAY);
});
