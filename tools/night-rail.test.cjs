const {test} = require("node:test");
const assert = require("node:assert/strict");
const {existsSync, readFileSync} = require("node:fs");
const {join} = require("node:path");

const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const engine = cut("class NSpring{", "/* One clock for everything") + cut("const nSwing=new Map(),nGAP=88;", "/* no need to redraw a tool") + cut("const nPush=", "\n");

function rail(calm = false) {
  let step;
  const el = () => ({isConnected: true, style: {}, querySelector: () => ({isConnected: true, style: {}, dataset: {t: "plates"}})});
  const api = new Function("nCalm", "nLoop", "nTurn", "nSeen", "nClamp", "nK", "nS", "nBuzz", engine + ";return {nSwing,nSway}")(
    () => calm, (_, f) => { step = f; }, () => {}, () => true, (x, a, b) => Math.min(b, Math.max(a, x)), 1, {ring() {}}, () => {});
  const tools = [84, 220, 356].map((home, i) => {
    const e = el(), parts = [{style: {}}, {style: {}}, {style: {}}];
    api.nSway("hub-" + i, e, 0, parts);
    return Object.assign(api.nSwing.get("hub-" + i), {home, row: 0, e, parts});
  });
  return {tools, at: i => tools[i].home + tools[i].x, run: (s, hz = 60, each) => { for (let i = 0; i < s * hz; i++) { step(1 / hz); each?.(); } }};
}

test("the front and back of a hook always move together", () => {
  const r = rail(), [a] = r.tools;
  r.tools.forEach(o => o.hot = true);
  let x = 0;
  r.run(.5, 60, () => { a.tx = x += 5; for (const o of r.tools) assert.equal(o.parts[1].style.transform, o.e.style.transform); });
  a.tx = null;
  r.run(2, 60, () => { for (const o of r.tools) assert.equal(o.parts[1].style.transform, o.e.style.transform); });
});

test("a press never moves or shrinks the hook", () => {
  const r = rail(), [a] = r.tools;
  a.p.to = .93;
  r.run(.3);
  assert.ok(a.p.x < .96);
  assert.doesNotMatch(a.e.style.transform, /scale/);
  assert.match(a.cv.style.transform, /scale/);
  assert.match(html, /#hubGrid>button\{[^}]*scale:none!important;filter:none!important;transform:none!important/);
});

test("hooks shove each other but never pass, and all glide home", () => {
  for (const hz of [30, 60, 120]) {
    const r = rail(), [a] = r.tools;
    r.tools.forEach(o => o.hot = true);
    a.x = 60; a.xv = 1500;
    let closest = 1e9, moved = 0;
    r.run(3, hz, () => { closest = Math.min(closest, r.at(1) - r.at(0), r.at(2) - r.at(1)); moved = Math.max(moved, r.tools[1].x); });
    assert.ok(closest > 87, hz + " frames a second: closest " + closest);
    assert.ok(moved > 10, "the next one was shoved");
    for (const o of r.tools) assert.ok(Math.abs(o.x) < .5, "home again");
  }
});

test("reduced motion keeps everything still", () => {
  const r = rail(true);
  r.run(.2);
  for (const o of r.tools) assert.equal(o.e.style.transform, "");
});

test("nothing but the rail is painted over the back of a hook", () => {
  const z = sel => +new RegExp(sel.replace(/[.#:]/g, "\\$&") + "\\{[^}]*?z-index:(-?\\d+)").exec(html)[1];
  const back = z("\n.nhkb"), rail = z("#hubGrid .nbar"), wall = z("#hubGrid::before");
  assert.ok(wall < back, "the lit wall is behind the hooks");
  assert.ok(back < rail && rail < 0, "the rail is between the back and the front");
});

test("both halves of the hook and its reflection are kept for offline", () => {
  const sw = readFileSync(join(__dirname, "..", "sw.js"), "utf8");
  for (const f of ["hook-back2.webp", "hook-front2.webp", "hook-cast.webp"]) {
    assert.ok(existsSync(join(__dirname, "..", "night", f)), f);
    assert.ok(html.includes(f) && sw.includes("'" + f + "'"), f);
  }
});

test("the Hub is never clipped on one side only, which Safari draws a point off", () => {
  const css = html.slice(html.indexOf('<style id="night">'), html.indexOf("</style>", html.indexOf('<style id="night">'))).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/hub/i.test(sel)) assert.doesNotMatch(body, /overflow-[xy]:\s*clip/, sel.trim());
});

test("every rail is the same rail, so every hook rests on it the same way", () => {
  assert.equal((html.match(/#hubGrid \.nbar[^{]*\{[^}]*background-image:url\(([^)]+)\)/g) || []).length, 1);
});
