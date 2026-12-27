/* Version 86: the AI coach test. The phone decides what may be asked, what is sent and what is shown; the Worker only passes a question on. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const CODE = "test-code-for-the-tests";
function phone({url = "https://ai.test", app = false, answer} = {}) {
  const store = {}, sent = [], ctx = {COACH_AI: url, APP: app, pk: k => k, today: () => ctx.day, day: "2026-12-27", AbortController, setTimeout, clearTimeout,
    ls: {get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = plain(v); return true; }}, localStorage: {removeItem: k => delete store[k]},
    fetch: async (u, o) => { sent.push({u, ...o, body: JSON.parse(o.body)}); if (answer instanceof Error) throw answer; const [status, body] = answer; return {ok: status === 200, json: async () => body}; }};
  vm.createContext(ctx); vm.runInContext(cut("const AIC=(()=>{", "\n/* ---- a message that sounds like a crisis") + "\n" + cut("const CARE=(()=>{", "\n/* ---- local answers ---- */") + ";this.AIC=AIC;this.CARE=CARE", ctx);
  return Object.assign(ctx, {store, sent, turnOn() { ctx.AIC.command("ai code " + CODE); ctx.AIC.start(); return ctx; }});
}
const unsure = {text: "I don't know that one", unsure: true}, NOW = Date.parse("2026-12-27T10:00:00Z");
const person = {now: NOW, info: {goal: "fat", name: "Sam Secret", age: 41, ht: 183, wt: 97.5}, ST: {next: 0, kt: 2200, pt: 150}, P: [{n: "Push", b: [[["bench"]], [["dip"]]]}], S: [{ts: NOW - 2 * 864e5, n: "Pull", log: [{ex: "bench", w: 80, r: 8}, {ex: "bench", w: 60, r: 12}, {ex: "dip", w: 0, r: 9}]}],
  weights: [{d: "2026-12-26", kg: 97.5}], getE: k => ({bench: {n: "Bench press"}, dip: {n: "Dip"}})[k], eid: k => k, day: () => "2026-12-27", meals: () => [{name: "Private pie", kcal: 501, p: 21}]};

test("it is off until a code is typed and agreed to, and can't be turned on without a server", () => {
  const p = phone(); assert.equal(p.AIC.on(), false); assert.equal(p.AIC.want("how do glaciers move", unsure, []), false);
  assert.equal(p.AIC.command("ai code " + CODE), "consent"); assert.equal(p.AIC.on(), false, "the code alone is not a yes"); p.AIC.start(); assert.equal(p.AIC.on(), true);
  assert.equal(p.AIC.command("AI off"), "off"); assert.equal(p.AIC.on(), false); assert.deepEqual(p.store, {});
  for (const t of ["ai code", "ai code short", "is ai off limits", "what is an ai code"]) assert.equal(p.AIC.command(t), "", t);
  for (const o of [{url: ""}, {app: true}]) { const q = phone(o); assert.equal(q.AIC.command("ai code " + CODE), ""); q.store["gl-ai"] = {code: CODE}; assert.equal(q.AIC.on(), false); }
});
test("only a question the coach is unsure of is sent, and never a crisis or a medical one", () => {
  const p = phone().turnOn(), want = (q, r = unsure, log = []) => p.AIC.want(q, r, log);
  assert.ok(want("does training in a fasted state matter")); assert.ok(!want("anything", {text: "known"})); assert.ok(!want("anything", {...unsure, care: "crisis"}));
  for (const q of ["i want to end it all", "i keep making myself sick", "can i take ibuprofen tablets before lifting", "how do i run a steroid cycle", "ozempic and lifting", "what dose should i have"]) assert.ok(!want(q), q);
  assert.ok(!want("does music help", unsure, [{q: "x", r: {text: "", care: "crisis"}}]), "nothing goes after a crisis message");
});
test("the facts leave out who the person is", () => {
  const f = phone().AIC.facts(person);
  assert.equal(f, "Goal: lose fat.\nNext session in their plan: Push (Bench press, Dip).\nLast workout: 2 days ago. Best sets: Bench press 80 kg x 8; Dip 9 reps.\nDaily calorie target: 2200 kcal.\nDaily protein target: 150 g.\nFood logged today: 501 kcal, 21 g protein.");
  for (const x of ["Sam", "41", "183", "97.5", "Private pie"]) assert.ok(!f.includes(x), x);
  assert.equal(phone().AIC.facts({...person, info: {}, ST: {}, S: [], P: [], meals: () => []}), "No food logged today.");
});
test("what is sent is what the consent text says", async () => {
  const p = phone({answer: [200, {kind: "answer", text: "Yes, music can help you push harder."}]}).turnOn();
  const log = [{q: "my calories", r: {text: "At 97.5 kg and 183 cm you need 2,200"}}, {q: "earlier", r: {text: "An AI reply", ai: true}}], r = await p.AIC.ask("does music help", log, person);
  assert.equal(r.text, "Yes, music can help you push harder."); assert.ok(r.ai); const s = p.sent[0];
  assert.deepEqual(Object.keys(s.body).sort(), ["facts", "prev", "q"]); assert.deepEqual(s.body.prev, [{q: "earlier", a: "An AI reply"}], "the coach's own replies can hold a weight or a height, so they stay on the phone");
  assert.equal(s.headers["x-coach-code"], CODE); assert.equal(s.credentials, "omit");
});
test("made-up figures are not shown", () => {
  const h = phone().AIC.honest;
  assert.ok(h("Aim for 1.6 to 2.2 g of protein per kg.", "")); assert.ok(h("Your 2,200 kcal target is fine.", "target: 2200 kcal")); assert.ok(h("Stay at 80kg.", "Bench press 80 kg x 8")); assert.ok(h("Rest 2 to 3 minutes and do 8 reps.", ""));
  for (const t of ["That has about 450 calories.", "Try 85 kg next.", "Eat 1,800-2,000 kcal.", "Take 200 mg."]) assert.ok(!h(t, "target 2200 kcal, 80 kg x 8"), t);
});
test("anything but a good answer leaves the coach's own reply in place", async () => {
  const run = async answer => plain(await phone({answer}).turnOn().AIC.ask("q", [], person));
  for (const a of [[200, {kind: "no"}], [200, {kind: "answer", text: ""}], [200, {kind: "answer", text: "It has 450 kcal"}], [200, {kind: "answer", text: "x".repeat(901)}], [200, null], [200, {kind: "answer", text: 5}]]) assert.ok((await run(a)).why, JSON.stringify(a));
  assert.match((await run([429, {error: "used"}])).why, /today's free amount/); assert.match((await run([401, {error: "code"}])).why, /code/); assert.match((await run(new Error("offline"))).why, /reached/);
  const care = await run([200, {kind: "care"}]); assert.equal(care.care, "crisis"); assert.match(care.text, /talk to a person now/); assert.match((await run([200, {kind: "doctor"}])).text, /pharmacist/);
});
test("there is a daily limit, and it starts again the next day", async () => {
  const p = phone({answer: [200, {kind: "no"}]}).turnOn(); for (let i = 0; i < p.AIC.DAILY; i++) await p.AIC.ask("q", [], person);
  assert.equal(p.AIC.left(), 0); assert.equal(p.AIC.want("q", unsure, []), false); p.day = "2026-12-28"; assert.equal(p.AIC.left(), p.AIC.DAILY);
});
test("the page may only contact the coach's server when it has an address", () => {
  const head = cut('const COACH_AI="', "</script>"), url = /const COACH_AI="([^"]*)"/.exec(head)[1]; assert.ok(url === "" || /^https:\/\/bothplates-coach\.[a-z0-9-]+\.workers\.dev$/.test(url), url); assert.match(head, /openfoodfacts\.org"\+\(COACH_AI&&" "\+COACH_AI\)\+"; manifest-src/);
  assert.match(read("privacy.html"), /The AI coach test\./);
});

/* ---------- the Worker ---------- */
const load = () => import("data:text/javascript;base64," + Buffer.from(read("coach-ai/worker.js")).toString("base64"));
const FROM = "https://t-onehundred.github.io";
const call = async (body, {code = CODE, origin = FROM, method = "POST", run = async () => ({choices: [{message: {content: "ANSWER\nYes."}}]}), env = {}} = {}) => {
  const seen = [], w = (await load()).default, r = await w.fetch(new Request("https://ai.test/", {method, headers: {origin, "x-coach-code": code}, ...(method === "POST" ? {body: typeof body === "string" ? body : JSON.stringify(body)} : {})}), {CODE, AI: {run: async (m, o) => { seen.push({m, ...o}); return run(); }}, ...env});
  return {status: r.status, body: r.status === 204 ? null : await r.json(), seen, r};
};
test("the Worker answers only this site, with the right code", async () => {
  const ok = await call({q: "hi"}); assert.deepEqual([ok.status, ok.body], [200, {kind: "answer", text: "Yes."}]);
  for (const [o, status] of [[{origin: "https://evil.test"}, 403], [{code: "wrong"}, 401], [{code: ""}, 401], [{env: {CODE: ""}, code: ""}, 401], [{method: "GET"}, 405]]) { const x = await call({q: "hi"}, o); assert.equal(x.status, status); assert.equal(x.seen.length, 0, "the AI is not asked"); }
  const pre = await call(null, {method: "OPTIONS", code: ""}); assert.equal(pre.status, 204); assert.match(pre.r.headers.get("access-control-allow-headers"), /x-coach-code/);
});
test("the Worker turns away nonsense and keeps questions short", async () => {
  for (const [b, s] of [["{", 400], ["null", 400], [{}, 400], [{q: 5}, 400], [{q: "x".repeat(7000)}, 413]]) assert.equal((await call(b)).status, s);
  const {messages} = await load(), m = messages({q: "y".repeat(900), prev: [{q: "a", a: "b"}, {q: "c"}, 7, {q: "d", a: "e"}], facts: "Goal: lose fat."}); assert.equal(m[0].role, "system"); assert.deepEqual(m.map(x => x.role), ["system", "user", "assistant", "user"]); assert.ok(m.at(-1).content.length < 460);
});
test("the Worker reads the AI's reply strictly", async () => {
  const {read: rd} = await load();
  assert.deepEqual(rd("ANSWER\n**Yes**, it can."), {kind: "answer", text: "Yes, it can."}); assert.deepEqual(rd("<think>hm ANSWER</think>CARE"), {kind: "care"}); assert.deepEqual(rd("**DOCTOR**\nsee someone"), {kind: "doctor"});
  for (const t of ["", null, "Sure! Here you go", "ANSWER", "NO", "NOTHING to add", "answer: x"]) assert.deepEqual(rd(t), {kind: "no"}, String(t)); assert.equal(rd("ANSWER\n" + "z".repeat(2000)).text.length, 900);
});
test("when the free amount is gone the Worker says so", async () => {
  const fail = e => call({q: "hi"}, {run: async () => { throw e; }});
  assert.deepEqual((await fail(new Error("3036: you have used up your daily free allocation of 10,000 neurons"))).body, {error: "used"}); assert.deepEqual((await fail(new Error("3040: Capacity temporarily exceeded"))).body, {error: "busy"});
});
