/* Version 68: a place on the Home Screen before the first question, a way across for a log that lives in Safari, Report an issue, and the picture in a shared link. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ";
const SAFARI = v => PHONE + `Version/${v} Mobile/15E148 Safari/604.1`;
function app({ua = SAFARI("26.1"), home = false, ios = true, lifts = 0, cardio = 0, me = true, snoozed = 0, share, canShare, BPApp, canUpdate = true} = {}) {
  const on = {}, shown = [], el = () => new Proxy({classList: {contains: () => false, add() {}, remove() {}}, addEventListener() {}, style: {}}, {get: (t, k) => k in t ? t[k] : undefined, set: (t, k, v) => (t[k] = v, true)});
  const ctx = {navigator: {userAgent: ua, share, canShare, clipboard: {writeText: async t => shown.push(["copied", t])}}, nDevice: {home, ios, w: 402, h: 874, lite: false, name: () => ["iPhone", "402 × 874"]}, canUpdate, view: "home", stp: 0, A: {}, PROFILES: me ? [1] : [], ME: () => me ? {id: "a"} : null,
    S: Array.from({length: lifts}, () => ({})), CV: {count: () => cardio}, ls: {get: (k, d) => k === "gl-home-nag" ? snoozed : d, set() {}}, pk: k => k, ICP: {}, ic: n => `[${n}]`, esc: x => x, reduced: false, $: el, renderSetup() {}, renderSettings() {}, show() {}, sheet() {}, closeSheet() {}, toast() {}, backupSheet() {}, backupCode: () => "code",
    addEventListener: (k, f) => on[k] = f, BUILD: 68, Date, Blob, File, URL, setTimeout, document: {createElement: () => ({click() { shown.push(["opened", this.href]); }})}, console};
  ctx.window = ctx; if (BPApp) ctx.BPApp = BPApp; vm.createContext(ctx);
  vm.runInContext(cut("const HOMEWARD=(()=>{", "\n/* ---- Report an issue.") + cut("const SUPPORT=", "\n/* ---- where both live in Settings") + ";Object.assign(this,{HOMEWARD,REPORT})", ctx);
  return {...ctx, on, shown, H: ctx.HOMEWARD, R: ctx.REPORT};
}

test("it knows which browser it is in, and stays quiet once it is on the Home Screen", () => {
  assert.equal(app().H.way(), "safari"); assert.equal(app({ua: SAFARI("18.6")}).H.way(), "safari");
  assert.equal(app({ua: PHONE + "CriOS/143.0 Mobile/15E148 Safari/604.1"}).H.way(), "other");
  for (const x of ["Mobile/22H20 Instagram 400.0", "Mobile/22H20 [FBAN/FBIOS;FBAV/500]", "Mobile/22H20"]) assert.equal(app({ua: PHONE + x}).H.way(), "inapp", x);
  assert.equal(app({home: true}).H.way(), ""); assert.equal(app({canUpdate: false}).H.way(), "", "inside the iPhone app there is nothing to add");
  assert.equal(app({ios: false, ua: "Mozilla/5.0 (Linux; Android 15)"}).H.way(), "", "Android waits until the browser offers");
});
test("the steps match the Safari they have", () => {
  const n = o => app(o).H.steps(), li = s => s.split("<li>").length - 1;
  assert.match(n(), /three dots/); assert.equal(li(n()), 4); assert.doesNotMatch(n({ua: SAFARI("18.6")}), /three dots/); assert.match(n({ua: SAFARI("18.6")}), /At the bottom of the screen/);
  assert.match(n({ua: PHONE + "Mobile/22H20 Instagram 1"}), /Open in Safari/);
});
test("the guide comes before the first question, and only for someone new", () => {
  assert.equal(app({me: false}).H.first(), true); assert.equal(app({me: true}).H.first(), false); assert.equal(app({me: false, home: true}).H.first(), false);
});
test("a log that only lives in Safari is mentioned on Today, a week apart, and never an empty one", () => {
  assert.equal(app({lifts: 1}).H.atRisk(), true); assert.equal(app({cardio: 1}).H.atRisk(), true); assert.equal(app().H.atRisk(), false);
  assert.equal(app({lifts: 3, home: true}).H.atRisk(), false); assert.equal(app({lifts: 3, snoozed: Date.now() - 6 * 864e5}).H.atRisk(), false); assert.equal(app({lifts: 3, snoozed: Date.now() - 8 * 864e5}).H.atRisk(), true);
});
test("a report says what it runs on and carries nothing from the log", () => {
  const a = app({lifts: 5, cardio: 2}); a.window.nErr = [{m: "x is null", at: "line 9"}]; const b = a.R.body();
  assert.match(b, /App: BothPlates 68, Safari/); assert.match(b, /System: iOS 26\.1/); assert.match(b, /Error: x is null \(line 9\)/);
  assert.deepEqual([...a.R.facts()].map(f => f[0]), ["App", "Phone", "System", "Screens", "Error"], "a new line here has to be something they would be happy to send");
});
test("iPhones that hide their version are not reported as something they are not", () => {
  assert.equal(app({ua: SAFARI("18.6")}).R.system(), "iOS 18.7"); assert.equal(app({ua: PHONE + "Mobile/15E148", home: true}).R.system(), "iOS 18.7 or later"); assert.equal(app({BPApp: {os: "iOS 26.2", version: "1.0"}}).R.system(), "iOS 26.2");
});
test("Settings has both, and search finds them", () => {
  assert.match(html, /"Report an issue","Something broken, confusing or missing"/); assert.match(html, /also=\{report:"bug problem/); assert.match(html, /r\.dataset\.pref\|\|r\.dataset\.help/);
});
test("the class names in the Home Screen picture are its own", () => assert.doesNotMatch(cut("const scene=()=>", ";\n"), /class="me"/));
test("a shared link has a picture, and it is there", () => {
  const u = /<meta property="og:image" content="https:\/\/t-onehundred\.github\.io\/Gym-Log\/([^"]+)"/.exec(html); assert.ok(u); const f = fs.readFileSync(path.join(__dirname, "..", u[1]));
  assert.equal(f.readUInt16BE(0), 0xffd8, "a JPEG"); assert.ok(f.length < 3e5, "some messages skip a picture over 300 KB");
});
