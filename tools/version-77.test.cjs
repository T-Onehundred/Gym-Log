/* Version 77: one button for a Garmin on Today and Cardio, and an honest way there on an iPhone. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
function page({ios = false, bluetooth = null, app = false} = {}) {
  const sheets = [], told = [], on = {}, clock = {t: 1e12}, ctx = {APP: app, D: null, L: null, view: "home", prefs: {}, navigator: bluetooth ? {bluetooth} : {}, nDevice: {ios}, now: () => clock.t, HZ: () => ({max: 0}), run: () => false, pk: k => k, ls: {get: (k, d) => d, set: () => true}, LOGIN: {keep() {}},
    K: {hrNew: () => ({}), hrAdd() {}, zoneOf: () => 0}, ic: () => "", esc: String, toast() {}, sheet: t => sheets.push(t), jot() {}, renderLive() {}, paintHR() {}, setInterval: () => 1, clearInterval() {}, setTimeout() {}, DO: {}, $: q => q === "#hrBox" ? null : {classList: {contains: () => true}, querySelector: () => null},
    document: {hidden: false, querySelectorAll: () => [], addEventListener: (k, f) => on[k] = f}, BPApp: {call: async () => ({ok: true}), tell: t => told.push(t)}};
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(cut("const SN={", "DO.hr=()=>{sheet(").replace(/^const SN/, "var SN") + ";this.api={idle,hrBox,gmRow,heard}", ctx);
  return {ctx, sheets, told, on, clock, SN: ctx.SN, DO: ctx.DO, ...ctx.api};
}
function watch() {
  const asked = [], ch = {startNotifications: async () => {}, addEventListener() {}, removeEventListener() {}}, dev = {id: "1", name: "Forerunner", addEventListener() {}, gatt: {disconnect() { dev.off = true; }, connect: async () => ({getPrimaryService: async () => ({getCharacteristic: async () => ch})})}};
  return {dev, asked, requestDevice: async o => { asked.push(JSON.stringify(o)); return dev; }};
}
const settle = () => new Promise(r => setTimeout(r));

test("one tap opens the browser's own list of watches", async () => {
  const w = watch(), p = page({bluetooth: w}); assert.match(p.gmRow(), /Connect Garmin/); p.DO.gmGo(); assert.equal(w.asked.length, 1, "asked within the tap itself, or a browser refuses"); await settle();
  assert.equal(p.SN.st, "on"); assert.match(p.gmRow(), /Connected.*Forerunner/); p.heard(92); assert.match(p.gmRow(), /92 bpm/); p.DO.gmGo(); assert.equal(w.asked.length, 1, "a second tap shows the reading and doesn't ask again");
});
test("a watch connected before training waits 15 minutes, and is then let go", async () => {
  const w = watch(), p = page({bluetooth: w}); p.DO.gmGo(); await settle(); p.clock.t += 14 * 60e3; p.idle(); assert.equal(p.SN.st, "on"); p.clock.t += 2 * 60e3; p.idle(); assert.equal(p.SN.st, "off"); assert.ok(w.dev.off);
});
test("it is let go when the workout ends, however soon", async () => {
  const p = page({bluetooth: watch()}); p.DO.gmGo(); await settle(); p.ctx.D = {start: p.clock.t}; p.idle(); p.ctx.D = null; p.idle(); assert.equal(p.SN.st, "off");
});
test("the iPhone app lets go when it leaves the screen with nothing open, but not during a workout", () => {
  const p = page({app: true}); p.SN.st = "on"; p.SN.hold = p.clock.t + 1e6; p.ctx.D = {}; p.ctx.document.hidden = true; p.on.visibilitychange(); assert.equal(p.SN.st, "on"); p.ctx.D = null; p.on.visibilitychange(); assert.equal(p.SN.st, "off"); assert.deepEqual(p.told, ["heart.off"]);
});
test("on an iPhone without Bluetooth the button says what works, who makes it, and that the log is separate", () => {
  const p = page({ios: true}); p.DO.gmGo(); assert.equal(p.sheets.length, 1); const t = p.hrBox(); for (const x of ["Bluefy", "another company", "separate log", "Back up", "https://apps.apple.com/app/id1492822055"]) assert.ok(t.includes(x), x);
  assert.doesNotMatch(page().hrBox(), /Bluefy/, "a computer is pointed to Chrome instead"); assert.doesNotMatch(html + read("support.html") + read("README.md"), /no browser on an iPhone can/i);
});
test("the button is on Today, for new people too, and on Cardio", () => {
  assert.equal(cut("function home(){", "DO.notNow=").split("gmRow()").length, 3); assert.match(cut("function nLaneHTML(){", "function nLnSay("), /CV\.gmRow\(\)/);
});
test("a browser with Bluetooth on an iPhone isn't sent back to Safari", () => assert.match(html, /const way=\(\)=>nDevice\.home\|\|!canUpdate\|\|nDevice\.ios&&navigator\.bluetooth\?""/));
