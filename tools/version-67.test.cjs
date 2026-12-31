/* The eight fixes in version 67: undo a removed set, a backup that only counts once it is kept, a review that agrees with the lifting screen,
   medals in backups, the reminder, settings search and usual foods. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = require("node:fs").readFileSync(require("node:path").join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const plain = x => JSON.parse(JSON.stringify(x));
const node = () => ({textContent: "", hidden: true, kids: {}, querySelector(q) { return this.kids[q] ??= node(); }});

/* ---------- a. Remove a set, and undo it ---------- */
const e1 = (w, r) => +w * (1 + +r / 30), numW = v => { const n = Number(String(v ?? "").trim().replace(",", ".")); return n >= 0 && n <= 999 ? n : NaN; };
function workout(ex, more = {}) {
  const box = node(), said = node(), timers = [], stored = [];
  const ctx = {D: {start: 1, ex}, SL: Object.keys(ex).map(id => ({id})), cur: 0, eid: id => id, numW, e1, fw: String, pk: k => k, $: q => q === "#setUndo" ? box : said, clearAward() {}, renderSets() {}, saveDraft() {}, updNav() {},
    go(i) { ctx.cur = i; }, ls: {set: (k, v) => stored.push(plain(v))}, clearTimeout: t => { if (timers[t - 1]) timers[t - 1].off = true; }, setTimeout: (f, ms) => timers.push({f, ms}), ...more};
  vm.createContext(ctx);
  vm.runInContext("const getEx=id=>D.ex[id];" + cut("const undoBox=", "\nlet T=null") + cut("function liveRecord(", "\nlet awardTimer") + ";Object.assign(this,{dropSet,liveRecord,getEx})", ctx);
  return {ctx, box, said, timers, stored, undo: () => box.kids.button.onclick(), wait: () => timers.at(-1).f()};
}
const done = (w, r) => ({w, r, done: true});

test("removing a logged set takes one tap, and Undo puts back the exact weight, reps and personal best", () => {
  const w = workout({bench: {n: 3, s: [done("80", "8"), done(80, 8), done("82,5", "9")]}}), before = plain(w.ctx.D), prior = {v: e1(80, 8), w: 80, r: 8};
  assert.equal(w.ctx.liveRecord(w.ctx.D.ex.bench, prior).i, 2);
  w.ctx.dropSet("bench");
  assert.equal(w.ctx.D.ex.bench.n, 2); assert.equal(w.ctx.D.ex.bench.s.length, 2); assert.equal(w.ctx.liveRecord(w.ctx.D.ex.bench, prior), null);
  assert.equal(w.box.hidden, false); assert.equal(w.box.kids.b.textContent, "Set 3 removed"); assert.equal(w.box.kids.small.textContent, "82.5 kg × 9"); assert.equal(w.timers.at(-1).ms, 6000);
  w.undo();
  assert.deepEqual(plain(w.ctx.D), before); assert.deepEqual(w.stored.at(-1), before, "saved at once"); assert.equal(w.ctx.liveRecord(w.ctx.D.ex.bench, prior).i, 2); assert.equal(w.box.hidden, true);
});
test("Undo brings back every logged set taken off while it was up, on any lift", () => {
  const w = workout({bench: {n: 3, s: [done(80, 8), done(80, 7), done(80, 6)]}, fly: {n: 2, s: [done(20, 12), done(20, 11)]}}), before = plain(w.ctx.D);
  w.ctx.dropSet("bench"); w.ctx.dropSet("bench"); w.ctx.dropSet("fly");
  assert.equal(w.box.kids.b.textContent, "3 sets removed"); w.undo(); assert.deepEqual(plain(w.ctx.D), before);
});
test("a set logged in the meantime is kept beside the one that comes back", () => {
  const w = workout({bench: {n: 2, s: [done(80, 8), done(80, 7)]}}); w.ctx.dropSet("bench"); const x = w.ctx.getEx("bench"); x.n++; x.s[1] = done(75, 10); w.undo();
  assert.deepEqual(plain(x), {n: 3, s: [done(80, 8), done(80, 7), done(75, 10)]});
});
test("Undo goes after its time, for an empty set, for the last set, and never reaches another workout", () => {
  const w = workout({bench: {n: 3, s: [done(80, 8), done(80, 7)]}});
  w.ctx.dropSet("bench"); assert.equal(w.box.hidden, true, "the third set was empty");
  w.ctx.dropSet("bench"); assert.equal(w.box.hidden, false); w.wait(); assert.equal(w.box.hidden, true); w.undo(); assert.equal(w.ctx.D.ex.bench.n, 1);
  w.ctx.dropSet("bench"); assert.equal(w.ctx.D.ex.bench.n, 1, "one set always stays");
  const v = workout({bench: {n: 2, s: [done(80, 8), done(80, 7)]}}); v.ctx.dropSet("bench"); v.ctx.D = {start: 2, ex: {bench: {n: 3, s: []}}}; v.undo(); assert.deepEqual(plain(v.ctx.D.ex.bench), {n: 3, s: []});
});
test("both Remove a set buttons go through the same code", () => {
  assert.equal(html.split("dropSet(b.dataset.rm)").length, 2); assert.doesNotMatch(html, /dataset\.rm\);if\(x\.n>1\)/);
  assert.match(html, /<button type="button" data-x="rm" aria-label="Remove a set">/); assert.match(html, /find=k=>at\(\)\.querySelector\(`\[data-\$\{k\}\]`\)/);
  assert.match(html, /\.nresting #setUndo\{display:none\}/);
});

/* ---------- b. Copy code ---------- */
test("Copy code counts as a backup only when the copy worked", async () => {
  const body = cut('if(a==="bkcopy"){', "\n");
  const press = async clip => { const el = {"#bkCode": {value: "abc", select() { this.picked = true; }}, "#bkSay": {textContent: ""}}, sent = [], b = {textContent: "Copy code", dispatchEvent: e => sent.push(e.type)};
    vm.runInNewContext(body, {a: "bkcopy", b, $: q => el[q], navigator: clip, Event: class { constructor(t) { this.type = t; } }}); await new Promise(r => setTimeout(r, 0)); return {b, sent, say: el["#bkSay"].textContent, picked: !!el["#bkCode"].picked}; };
  const ok = await press({clipboard: {writeText: async () => {}}}); assert.deepEqual(ok.sent, ["copied"]); assert.equal(ok.b.textContent, "Copied");
  for (const clip of [{clipboard: {writeText: () => Promise.reject(Error("no"))}}, {}]) { const r = await press(clip); assert.deepEqual(r.sent, []); assert.equal(r.picked, true); assert.match(r.say, /Couldn’t copy.*nothing is backed up yet/); assert.equal(r.b.textContent, "Try again"); }
  assert.match(html, /cp\.addEventListener\("copied",xMark\)/); assert.doesNotMatch(html, /setTimeout\(xMark/);
});

/* ---------- c. The review and the lifting screen ---------- */
const LIFTS = [["bench", "Bench", 3, 6, 10], ["fly", "Fly", 3, 10, 12], ["dip", "Dip", 3, 8, 12]], PLAN = [{id: "push", n: "Push", b: [LIFTS]}, {id: "arms", n: "Arms", b: [[["dip", "Dip", 3, 8, 12]]]}];
function gym(S, swaps = {}) {
  const E = Object.fromEntries(LIFTS.map(([id, n, s, lo, hi]) => [id, {id, n, s, lo, hi}])), ctx = {S, P: PLAN, D: null, prefs: {step: 2.5}, esc: String, E, baseId: k => k.replace(/~alt$/, ""), eid: k => swaps[k] ? k + "~alt" : k, sameDay: (s, d) => s.day === d.id, ME: () => null, isObj: x => !!x && typeof x === "object", ED: Object.fromEntries(PLAN.map(d => [d.id, E])),
    getE: k => E[k] || (/~alt$/.test(k) ? {...E[k.slice(0, -4)], id: k, n: "Swap"} : undefined)};
  vm.createContext(ctx);
  vm.runInContext('const fw=w=>(+w)?String(+(+w).toFixed(2)):"BW",e1=(w,r)=>(+w)*(1+(+r)/30),r25=w=>Math.round(w/2.5)*2.5;' + cut("function trainingDays(", "\n// Rebuilt") + cut("const askedFor=", "function pick(e,last)") + cut("const dayLike=", "\n") + "\n" + cut("function pick(e,last)", "function saveState(){") + cut("const xK=", "{const b=document.createElement(\"div\");b.id=\"dRev\"") + ";Object.assign(this,{lastFor,hint,xReview,xRevHTML})", ctx);
  return ctx;
}
const reps = (ex, w, ...r) => r.map(x => ({ex, n: LIFTS.find(l => l[0] === ex)?.[1] || "Swap", w, r: x})), day = (ts, week, log, d = "push") => ({id: "s" + ts, ts, day: d, dayN: d === "push" ? "Push" : "Arms", week, block: 1, log});
const text = g => g.xRevHTML(g.xReview(g.S[0]), 9).replace(/<[^>]+>/g, " ").replace(/\u00a0/g, " ").replace(/\s+/g, " ");
/* what the lifting screen says, and the only words the review may use for it */
const SAME = [[/^Top of range on every set at bodyweight/, /add weight/], [/^Top of range on every set at ([\d.]+) kg: add weight/, (m) => new RegExp(`: ${+m[1] + 2.5} kg for `)], [/^Get all sets to (\d+)/, m => new RegExp(`get every set to ${m[1]}\\.`)], [/^Beat .* by a rep/, /one more rep/], [/^Just under range: stay at (.+), aim for (\d+)/, m => new RegExp(`stay at ${m[1]} and aim for ${m[2]} reps`)], [/^Too heavy last time: drop about 10%/, /too heavy, so drop about 10%|too hard, so make it easier/]];

test("whatever was lifted, the review and the lifting screen say the same thing about next time", () => {
  let n = 0; const seen = new Set;
  for (const w of [0, 5, 60, 82.5]) for (let a = 1; a <= 13; a++) for (let b = 1; b <= 13; b += 2) for (let c = 1; c <= 13; c += 3) for (const wk of [2, 5]) {
    const g = gym([day(200, wk, reps("bench", w, a, b, c)), day(100, 1, reps("bench", 60, 8, 8, 8))]), said = text(g), next = g.hint(g.getE("bench"), g.lastFor("bench"), wk === 5 ? 1 : 3), i = SAME.findIndex(([re]) => re.test(next));
    assert.ok(i >= 0, next); const m = SAME[i][0].exec(next), want = typeof SAME[i][1] === "function" ? SAME[i][1](m) : SAME[i][1];
    assert.match(said, want, `${w} × ${a},${b},${c}: lifting screen says "${next}"`); seen.add(i); n++;
    if (Math.min(a, b, c) < 6) assert.doesNotMatch(said, /matched/);
  }
  assert.equal(seen.size, 6); assert.ok(n > 3000);
});
test("too heavy is called too heavy, not matched", () => {
  const t = text(gym([day(200, 2, reps("bench", 90, 3, 3, 2)), day(100, 1, reps("bench", 80, 8, 8, 8))]));
  assert.match(t, /Bench fell short of 6 reps: 90 × 3/); assert.match(t, /Next time, Bench : too heavy, so drop about 10%, to 80 kg/); assert.doesNotMatch(t, /matched|one more rep/);
});
test("matched means nothing dropped", () => {
  const both = (now, was) => text(gym([day(200, 2, now), day(100, 1, was)]));
  assert.match(both(reps("bench", 80, 8, 8, 8), reps("bench", 80, 8, 8, 8)), /Every lift matched last time/);
  assert.match(both(reps("bench", 80, 9, 9, 9), reps("bench", 80, 10, 10, 10)), /slipped from 80 × 10 to 80 × 9/);
  assert.match(both(reps("bench", 80, 10, 8, 7), reps("bench", 80, 10, 10, 10)), /fewer reps overall/);
  assert.match(both(reps("bench", 80, 8), reps("bench", 80, 8, 8, 8)), /fewer reps overall/);
  assert.match(both(reps("bench", 80, 6, 4, 3), reps("bench", 80, 6, 4, 3)), /some sets under the rep range/);
  assert.match(both(reps("bench", 80, 8, 8, 8), [...reps("bench", 80, 8, 8, 8), ...reps("fly", 20, 10, 10, 10)]), /Every lift you repeated matched/);
  assert.match(both(reps("fly", 20, 10, 10, 10), reps("bench", 80, 8, 8, 8)), /nothing to compare/);
});
test("doing what the last review asked is never called a slip", () => {
  const up = text(gym([day(200, 2, reps("bench", 85, 6, 6, 6)), day(100, 1, reps("bench", 82.5, 10, 10, 10))])); assert.match(up, /went from 82.5 × 10 to 85 × 6/); assert.doesNotMatch(up, /slipped/);
  const down = text(gym([day(200, 2, reps("bench", 80, 6, 6, 6)), day(100, 1, reps("bench", 90, 3, 3, 3))])); assert.match(down, /back in its rep range: 80 × 6/); assert.doesNotMatch(down, /slipped/);
});
test("after week 5 the lighter week comes first, then the heavier target", () => {
  const g = gym([day(200, 5, reps("bench", 82.5, 10, 10, 10)), day(100, 4, reps("bench", 82.5, 9, 9, 9))]), t = text(g);
  assert.match(t, /Your lighter week is next: half the sets, about 10% lighter, easy\..*The week after, Bench : 85 kg for 6 reps/); assert.doesNotMatch(t, /Next time/);
  assert.match(g.hint(g.getE("bench"), g.lastFor("bench"), 6), /Deload: about 10% lighter, easy/);
  // the week after the lighter one, the lifting screen goes by week 5 again
  g.S.unshift(day(300, 6, reps("bench", 75, 6, 6))); assert.match(g.hint(g.getE("bench"), g.lastFor("bench"), 1), /82.5 kg: add weight/);
});
test("a lift that comes up again in week 5 is still a next time, until its last day", () => {
  const push = gym([day(200, 5, reps("dip", 10, 12, 12, 12))]); assert.match(text(push), /Next time, Dip : 12.5 kg for 8 reps/);
  const arms = gym([day(300, 5, reps("dip", 10, 12, 12, 12), "arms"), day(200, 5, reps("dip", 10, 12, 12, 12))]); assert.match(text(arms), /The week after, Dip : 12.5 kg for 8 reps/);
});
test("only the lift that will be on the lifting screen gets a next time", () => {
  const log = [...reps("bench", 80, 8), ...reps("bench~alt", 25, 8, 8)], t = text(gym([day(200, 2, log)], {bench: 1})); assert.match(t, /Next time, Swap : 25 kg, one more rep/); assert.doesNotMatch(t, /Next time, Bench/);
});

/* ---------- d. Medals ---------- */
const medalBox = (mine, room = true) => { const ctx = {nMed: mine, nMedK: "m", MEDALS: {"Protein Week": 1, "Five K": 1, "Century Club": 1}, ls: {set: () => room}}; vm.createContext(ctx); vm.runInContext(cut("const isObj=", ",rowsOf") + ";" + cut("const medalsOf=", "/* Profile PINs.") + cut("function nMedMerge(", "const nMedalFoot") + ";this.merge=nMedMerge;this.medalsOf=medalsOf", ctx); return ctx; };
test("medals from a backup are added, keep the earliest day and are never locked again", () => {
  const b = medalBox({got: {"Five K": 500, "Century Club": 300}, struck: {"Five K": 600}, scans: ["2026-01-01"]});
  assert.equal(b.merge({got: {"Protein Week": 200, "Five K": 100, "Century Club": 900}, struck: {"Protein Week": 250, "Century Club": 950}}), true);
  assert.deepEqual(plain(b.nMed), {got: {"Five K": 100, "Century Club": 300, "Protein Week": 200}, struck: {"Five K": 600, "Protein Week": 250, "Century Club": 950}, scans: ["2026-01-01"]});
  const same = plain(b.nMed); for (const v of [undefined, null, "x", {}, {got: null}, {got: {"Five K": "soon", Made_up: 5, "Protein Week": -1}}]) { b.merge(v); assert.deepEqual(plain(b.nMed), same); }
  assert.equal(medalBox({got: {}, struck: {}}, false).merge({got: {"Five K": 5}}), false, "a full phone is reported");
  const soon = medalBox({got: {}, struck: {}}); soon.merge({got: {"Five K": Date.now() + 9e9}}); assert.ok(soon.nMed.got["Five K"] <= Date.now());
  assert.match(html, /const e=value>=target\|\|!!nMed\.got\[name\]/);
});
test("both kinds of backup carry the medals but no scan dates, and the backup screen lists what is left out", () => {
  assert.deepEqual(plain(medalBox({}).medalsOf({got: {a: 1}, struck: {a: 2}, scans: ["x"]})), {got: {a: 1}, struck: {a: 2}});
  assert.match(html, /MD:medalsOf\(ls\.get\(pk\("gl-medals"\),null\)\)/); assert.match(html, /MD:medalsOf\(read\("medals",null\)\)/);
  assert.match(html, /Left out:<\/b> your PINs and any open workout\./); assert.match(html, /A code leaves out photos, 360 scans and route maps\./);
});

/* ---------- e. The date after a restore ---------- */
test("a restore counts as the last backup only on a phone with nothing of its own", async () => {
  const run = async ({S = [], cardio = 0, o = {}, cx = 1}) => { const kept = {}, ctx = {S, OWN: [], cleanOwn: () => [], RV: [], ST: {}, P: [], PH: [], PR: {}, D: null, db: null, dbOK: false, planChanged: false, readCode: x => x, ME: () => null, cleanSessions: x => x, alignSwaps: x => x, pk: k => k, ls: {set: (k, v) => { kept[k] = v; return true; }}, CV: {count: () => cardio, unpack: () => cx}, nMedMerge: () => true, saveState() {}};
    vm.createContext(ctx); const m = await vm.runInContext("(" + cut("async function restoreCode(code){", "\nconst LIB={") + ")", ctx)({app: "gym-log", S: [{id: "a", ts: 5, log: []}], at: 1e12, ...o}); assert.match(m, /^Restored 1 workout/); return kept["gl-backup-at"]; };
  assert.equal(await run({}), 1e12); assert.equal(await run({S: [{id: "b", ts: 1, log: []}]}), undefined); assert.equal(await run({cardio: 3}), undefined, "cardio counts as its own");
  assert.equal(await run({o: {at: "x"}}), undefined); assert.equal(await run({cx: -1}), undefined, "not all of it was saved"); assert.ok(await run({o: {at: 9e15}}) <= Date.now());
});

/* ---------- f. The reminder ---------- */
function today({lifts = 0, cardio = 0, last = 0, off = 0, top = [6, 60], low = 300, risk = false} = {}) {
  let made = null; const where = [], many = n => Array.from({length: n}, (_, i) => ({ts: 100 + i})), nhi = {offsetTop: top[0], offsetHeight: top[1], append: () => where.push("greeting")}, hero = {querySelector: q => q === ".nhi" ? nhi : {offsetTop: low}, after: () => where.push("below")};
  const ctx = {S: many(lifts), CV: {n: {C: many(cardio)}}, xLast: () => last, pk: k => k, ls: {get: () => off, set() {}}, ic: () => "", toast() {}, backupSheet() {}, HOMEWARD: {atRisk: () => risk, nag: () => made = {innerHTML: "moving"}}, document: {querySelector: () => null, getElementById: () => hero, createElement: () => made = {querySelector: () => ({}), remove() {}}}};
  vm.createContext(ctx); vm.runInContext(cut("function xNag(){", "\nconst xh0=") + ";xNag()", ctx); return {html: made?.innerHTML || "", at: where.at(-1)};
}
test("the reminder counts cardio, and only what came after the last backup", () => {
  assert.equal(today({lifts: 9}).html, ""); assert.match(today({lifts: 10}).html, /<p>10 workouts<\/p>/); assert.match(today({cardio: 40}).html, /<p>40 cardio<\/p>/); assert.match(today({lifts: 6, cardio: 4}).html, /<p>6 workouts, 4 cardio<\/p>/);
  assert.equal(today({lifts: 2, risk: true}).html, "moving", "a log that is only in Safari comes first");
  assert.equal(today({lifts: 20, last: 111}).html, ""); assert.equal(today({lifts: 30, off: Date.now() - 864e5}).html, ""); assert.match(today({lifts: 10}).html, /aria-label="Remind me in 3 weeks"/);
});
test("it sits under the greeting, and moves below the Start button's screen when there is no room", () => {
  assert.equal(today({lifts: 10}).at, "greeting"); assert.equal(today({lifts: 10, low: 70}).at, "below"); assert.equal(today({lifts: 10, top: [0, 0]}).at, "below");
});

/* ---------- g. Settings search ---------- */
test("settings search ignores spaces and knows the other words people use", () => {
  const fits = vm.runInNewContext(cut("const also=", ",go=()=>") + ";(q,name,id)=>fits(tidy(q),name,id)", {});
  for (const q of ["backup", "back up", "Back-up", " BACK  UP "]) assert.equal(fits(q, "Back upNot backed up yet", "backup"), true, q);
  for (const id of ["csvSave", "csvCopy"]) assert.equal(fits("export", "Download workouts as CSV", id), true); assert.equal(fits("export", "Protein155 g", "target"), false); assert.equal(fits("  ", "Protein", "target"), true);
});

/* ---------- h. Usual foods ---------- */
test("Tap to log again uses the app's own meal times", () => {
  const at = h => vm.runInNewContext(cut("function curMealType(){", "\n") + ";curMealType()", {Date: class { getHours() { return h; } }});
  assert.deepEqual([10, 14, 15, 16, 17, 20, 21].map(at), ["breakfast", "lunch", "snacks", "snacks", "dinner", "dinner", "snacks"]);
  assert.match(cut("function xAgain(){", "\nconst xm0="), /addMeal\(\{\.\.\.x,meal:curMealType\(\)\}\)/);
});

test("the version is raised in both places", () => {
  const sw = require("node:fs").readFileSync(require("node:path").join(__dirname, "../sw.js"), "utf8"); assert.equal(html.match(/const BUILD=(\d+)/)[1], sw.match(/CACHE='gym-log-v(\d+)'/)[1]); assert.ok(+html.match(/const BUILD=(\d+)/)[1] >= 67);
});
