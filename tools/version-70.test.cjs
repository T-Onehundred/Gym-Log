/* Version 70: the faults left over from the audit of 66. The lift picture and Reduce Motion, water by the glass, the muscle note, honest dates,
   Large text in History, big logs on a new phone, pinch zoom, buttons big enough to hit, and the words around backups. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = require("node:fs").readFileSync(require("node:path").join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const DAY = 864e5;

/* ---------- the lift picture ---------- */
function lift(calm) {
  const el = () => { const c = new Set, e = {kids: [], isConnected: true, children: [], style: {setProperty() {}}, classList: {add: k => c.add(k), contains: k => c.has(k), toggle: (k, v) => v ? c.add(k) : c.delete(k)}, after(x) { e.next = x; }, attrs: {}, setAttribute(k, v) { e.attrs[k] = v; }}; return e; };
  const made = [], ticks = [], ctx = {nCalm: () => calm, document: {hidden: false, createElement: tag => { const e = el(); e.tag = tag; e.children = [el(), el(), el()]; made.push(e); return e; }}, setInterval: f => ticks.push(f), clearInterval() {}};
  vm.createContext(ctx); vm.runInContext(cut("function xMove(p){", "\nnew MutationObserver") + ";this.xMove=xMove", ctx);
  const p = el(); ctx.xMove(p); return {p, b: made.find(e => e.tag === "button"), tick: () => ticks[0](), second: () => p.classList.contains("b")};
}
test("with Reduce Motion on, the lift picture waits for Play", () => {
  const x = lift(true); x.tick(); x.tick(); x.tick(); assert.equal(x.second(), false); assert.equal(x.b.textContent, "Play the lift");
  x.b.onclick(); assert.equal(x.second(), true); x.tick(); assert.equal(x.second(), false); assert.equal(x.b.textContent, "Hold it still");
});
test("otherwise it moves, and one real button holds it still", () => {
  const x = lift(false); x.tick(); assert.equal(x.second(), true); assert.equal(x.b.type, "button");
  x.b.onclick(); x.tick(); x.tick(); assert.equal(x.second(), true); assert.equal(x.b.textContent, "Play the lift");
  assert.deepEqual(x.p.attrs, {}, "no role or label on the picture, so a screen reader still gets its description");
});

/* ---------- water ---------- */
test("another amount of water has a button you can see", () => {
  assert.match(cut("function nShelf(){", "\nfunction nShelfSay"), /<button type="button" data-ml="waterCustom" id="nWo" aria-label="Other amount of water">Other<\/button>/);
  assert.match(html, /else if\(a==="waterCustom"\)waterSheet\(false\)/);
});

/* ---------- muscles ---------- */
test("the muscle note names the days it looked at, and only muscles the plan trains", () => {
  const note = (sets, days = 7) => { let d; const ctx = {mapDays: days, S: [1], P: [{n: "Push", b: [[["bench"]]]}, {n: "Pull", b: [[["row"]]]}], eid: x => x, esc: String, pbMuscle: () => "", getE: k => ({id: k, m: {bench: "Chest", row: "Back"}[k]}),
      document: {getElementById: id => id === "heatSel" ? {options: Object.entries(sets).map(([m, n]) => ({textContent: `${m} · ${n}`}))} : {before: x => d = x}, querySelector: () => null, createElement: () => ({})}};
    vm.createContext(ctx); vm.runInContext(cut("function xMissed(){", "\nnew MutationObserver") + ";xMissed()", ctx); return d; };
  const a = note({Chest: 0, Back: 6, Forearms: 0}); assert.equal(a.innerHTML, "<b>Not in the last 7 days</b>Chest. Push will cover it.");
  assert.match(note({Chest: 0, Back: 0, Forearms: 0}, 30).innerHTML, /^<b>Not in the last 30 days<\/b>Chest, Back\. Push and Pull/);
  const b = note({Chest: 3, Back: 6, Forearms: 0}); assert.equal(b.className, "xmiss ok"); assert.match(b.innerHTML, /Every muscle in your plan has had work in the last 7 days/);
});

/* ---------- dates ---------- */
test("the last breakfast is named by its weekday only inside a week", () => {
  const ctx = {today: () => "2026-12-25"}; vm.createContext(ctx); vm.runInContext(cut("function xMealDay(", "\n") + ";this.f=xMealDay", ctx);
  assert.equal(ctx.f("2026-12-24"), "Thursday"); assert.equal(ctx.f("2026-12-19"), "Saturday"); assert.equal(ctx.f("2026-12-18"), "18 December"); assert.equal(ctx.f("2026-11-20"), "20 November"); assert.equal(ctx.f("2025-12-24"), "24 December 2025");
});
function medals({S = [], C = [], PH = [], scans = [], got = {}} = {}) {
  const nMed = {got, struck: {}}, saved = [], ctx = {S, P: [{id: "a"}, {id: "b"}], PH, ST: {pt: 155}, CV: {n: {C}}, nScanDates: scans, nMed, nMedK: "m", ls: {set: (k, v) => saved.push(JSON.parse(JSON.stringify(v)))}, Date, milestones: () => ctx.list, list: []};
  vm.createContext(ctx); vm.runInContext(cut("function nMedKeep(){", "\n/* medals from a backup") + "\n" + cut("function nExtraWhen(", "\nfunction nMedalFacts") + ";Object.assign(this,{nMedKeep,nMedalWhen,nExtraWhen})", ctx); ctx.saved = saved; return ctx;
}
test("a distance medal shows the day of the run, not the day the app noticed", () => {
  const now = Date.now(), run = (days, dist) => ({act: "run", ts: now - days * DAY, dist}), C = [run(1, 5000), run(60, 5200), run(70, 3000), run(80, 90000)], a = medals({C, got: {"Five K": now}});
  assert.equal(a.nExtraWhen("First Mile"), C[3].ts); assert.equal(medals({C: C.slice(0, 3)}).nExtraWhen("Five K"), C[1].ts);
  assert.equal(a.nExtraWhen("Long Hauler"), C[0].ts, "90 + 3 + 5.2 + 5 km"); assert.equal(medals({C: C.slice(1)}).nExtraWhen("Long Hauler"), 0);
});
test("a medal already saved under the wrong day is put right once, and an earlier day is kept", () => {
  const now = Date.now(), C = [{act: "run", ts: now - 60 * DAY, dist: 5200}], b = {name: "Five K", extra: true, earned: true};
  const a = medals({C, got: {"Five K": now}}); a.list = [b]; a.nMedKeep(); assert.equal(a.nMed.got["Five K"], C[0].ts); a.nMedKeep(); assert.equal(a.saved.length, 1);
  const e = medals({C, got: {"Five K": now - 90 * DAY}}); e.list = [b]; e.nMedKeep(); assert.equal(e.nMed.got["Five K"], now - 90 * DAY); assert.equal(e.nMedalWhen(b), now - 90 * DAY);
  const gone = medals({got: {"Five K": now - 9 * DAY}}); assert.equal(gone.nMedalWhen(b), now - 9 * DAY, "the run was deleted since");
});
test("the other new medals find their own day too", () => {
  const at = (d, h = 12) => new Date(2026, 5, d, h).getTime(), s = (d, day, more = {}) => ({ts: at(d, more.h), day, block: 1, week: 1, log: [{r: 8}], ...more});
  assert.equal(medals({S: [s(9, "a"), s(3, "b"), s(1, "a")]}).nExtraWhen("Full House"), at(3));
  assert.equal(medals({S: [1, 2, 3, 4, 5, 6].map(d => s(d, "a", {h: 23}))}).nExtraWhen("Night Shift"), at(5, 23));
  assert.equal(medals({S: Array.from({length: 11}, (_, i) => s(i + 1, "a", {note: "x"}))}).nExtraWhen("Paper Trail"), at(10));
  const PH = Array.from({length: 9}, (_, i) => ({date: `2026-06-0${i + 1}`, g: i === 0 ? 10 : 160, t: 155})); assert.equal(medals({PH}).nExtraWhen("Protein Week"), Date.parse("2026-06-08T12:00:00"));
  const scans = ["2026-06-20", "2026-05-01", "2026-05-20", "2026-05-29"]; assert.equal(medals({scans}).nExtraWhen("Side by Side"), Date.parse("2026-05-29T12:00:00")); assert.equal(medals({scans}).nExtraWhen("Full Turn"), Date.parse("2026-05-01T12:00:00"));
});

/* ---------- History ---------- */
test("a History row says when it is only on this device and what cardio went with it, and wraps between facts", () => {
  const small = {}, b = {dataset: {h: "0"}, querySelector: () => small, classList: {add() {}}, insertAdjacentHTML() {}}, L = {querySelectorAll: () => [b]};
  const s = {id: "x", ts: 1, log: [1, 2, 3], mins: 55, prs: ["a", "b"], local: true}, ctx = {S: [s], $: () => L, recapVolume: () => 1, CV: {history: () => [s], linkedText: id => id === "x" ? " · 12 min cardio" : ""}, MutationObserver: class { observe() {} }};
  vm.runInNewContext(cut('{const L=$("#hList"),go=()=>{const H=CV.history()', "\n"), ctx);
  assert.equal(small.textContent, "3\u00a0sets · 55\u00a0min · 2\u00a0bests · 12 min cardio · this device only");
  assert.match(html, /\.xh small\{white-space:normal/);
});

/* ---------- a big log on a new phone ---------- */
const readBack = cut("const dec=c=>", "\n") + "\n" + cut("const enc=o=>", "\n") + "\n" + cut("function readCode(", "\n// Create the profile");
test("a log that fits on the phone also fits through the restore", () => {
  const kept = {}, room = 5 * 1024 * 1024, ctx = {atob, btoa, escape, unescape, PROFILES: [], cleanProfile: () => ({name: "Sam", plan: "builtin", info: {}}), adoptLegacy() {}, reloadProfile() { kept.reloaded = true; }, ls: {set: () => true}, sessionStorage: {setItem(k, v) { if (k.length + v.length > room) throw Error("QuotaExceededError"); kept[k] = v; }, removeItem() {}}};
  vm.createContext(ctx); vm.runInContext(readBack + "\n" + cut("function restoreNew(", "\nlet planChanged") + ";Object.assign(this,{enc,readCode,restoreNew})", ctx);
  const o = {app: "gym-log", v: 1, S: [{id: "a", note: "é".repeat(10) + "x".repeat(4.4e6)}], prof: {}}, code = ctx.enc(o);
  assert.ok(code.length > room, "as a code it is too long to hand over"); assert.equal(ctx.restoreNew(code), ""); assert.equal(kept.reloaded, true);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.readCode(kept["gym.restore"]))), o); assert.equal(ctx.readCode(code).app, "gym-log", "codes still work");
  assert.equal(typeof ctx.readCode("{broken"), "string"); assert.equal(typeof ctx.readCode('{"app":"other"}'), "string");
});

/* ---------- zoom and buttons ---------- */
test("two fingers can zoom, and typing never does", () => {
  const view = /<meta name="viewport" content="([^"]+)"/.exec(html)[1]; assert.doesNotMatch(view, /user-scalable|maximum-scale/);
  assert.doesNotMatch(html, /gesturestart|touches\.length>1&&e\.cancelable/); assert.match(html, /html\{touch-action:manipulation;/); assert.doesNotMatch(html, /touch-action:pan-y[;}]/);
  assert.doesNotMatch(html, /<textarea[^>]*font:1[0-5]px/); assert.match(html, /\.rate textarea\{[^}]*font:500 max\(16px,1rem\)/);
});
test("zooming in does not change the size the app thinks the phone is", () => {
  const src = html.slice(html.indexOf("/* Works out what it is running on"), html.indexOf("</script>", html.indexOf("/* Works out what it is running on")));
  const root = {clientWidth: 390, classList: {toggle() {}, add() {}}, style: {setProperty() {}}}, window = {innerWidth: 390, innerHeight: 844, visualViewport: {scale: 1, addEventListener() {}}};
  new Function("window", "screen", "document", "navigator", "matchMedia", "addEventListener", "setInterval", "clearInterval", src)(window, {width: 390, height: 844}, {documentElement: root, activeElement: null}, {userAgent: "iPhone"}, () => ({matches: false}), () => {}, () => 0, () => {});
  const D = window.nDevice; window.visualViewport.scale = 2; window.innerWidth = 195; window.innerHeight = 422; D.read(); assert.deepEqual([D.w, D.h], [390, 844]);
  root.clientWidth = 844; window.innerWidth = 844; window.innerHeight = 390; D.read(); assert.deepEqual([D.w, D.h], [844, 390], "turned on its side while zoomed");
});
test("the protein, goal and day buttons are at least 44 high", () => {
  assert.match(html, /\.padd button\{padding:0 6px;height:44px;min-height:44px\}/);
  assert.match(html, /#nWg::after,#nPg::after,#nWo::after\{[^}]*height:calc\(46px\/var\(--k\)\)/); assert.match(html, /data-lamp=[^`]*height:calc\(46px\/var\(--k\)\)/);
});

/* ---------- words ---------- */
test("deleting and restoring talk about a backup, not only a code", () => {
  assert.match(cut("function deleteSheet(", "\n// Photos go first"), />\$?\{?.*Back up first<\/button>/); assert.doesNotMatch(html, /Create a backup code first|create a backup code first|Restore from a backup code/);
  assert.match(cut("function restoreSheet(", "\nfunction readCode"), /Choose the backup file from your other phone, or paste its code/);
});
