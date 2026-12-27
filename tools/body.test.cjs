/* body/: cutting people out, working out their shape, the booth and the cut-outs that are kept. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), js = read("body/body.js"), css = read("body/body.css");
const MATTE = require("../body/matte.js"), SOLID = require("../body/solid.js");
const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296))(7);

/* ---------- edges ---------- */
test("a rough mask is pulled onto the real edge", () => {
  const w = 200, h = 260, px = new Uint8ClampedArray(w * h * 4), m = new Uint8Array(w * h), true_ = new Uint8Array(w * h), inside = (x, y, r) => ((x - 100) / (50 + r)) ** 2 + ((y - 130) / (95 + r)) ** 2 < 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, me = inside(x, y, 0), n = rnd() * 16 - 8; true_[i] = me ? 255 : 0; { const e = (1 - Math.hypot((x + 2 * Math.sin(y / 9) - 100) / 54, (y - 130) / 99)) * 54; m[i] = Math.max(0, Math.min(255, 128 + e * 22)); } const c = me ? [196, 140, 112] : [120, 128, 118 + (x >> 4 & 1) * 14]; for (let k = 0; k < 3; k++) px[i * 4 + k] = c[k] + n; px[i * 4 + 3] = 255; }
  const bad = a => { let s = 0; for (let i = 0; i < a.length; i++) if (a[i] > 127 !== true_[i] > 127) s++; return s; };
  const before = bad(m), after = bad(MATTE.refine(px, m, w, h, null)); assert.ok(after < before * .25, before + " to " + after);
  const b = MATTE.box(MATTE.refine(px, m, w, h, null), w, h); assert.ok(Math.abs(b.x0 - 50) < 3 && Math.abs(b.x1 - 150) < 3 && Math.abs(b.y0 - 35) < 3 && Math.abs(b.y1 - 225) < 3, JSON.stringify(b));
});
test("toes the model missed come back, and the shadow under a shoe stays on the floor", () => {
  const w = 300, h = 600, px = new Uint8ClampedArray(w * h * 4), m = new Uint8Array(w * h), T = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, body = ((x - 150) / 45) ** 2 + ((y - 170) / 140) ** 2 < 1, leg = Math.abs(x - 150) < 16 && y > 200 && y < 540, shoe = ((x - 128) / 50) ** 2 + ((y - 545) / 15) ** 2 < 1, me = body || leg || shoe, dark = y > 520 ? Math.max(.45, Math.min(1, Math.hypot((x - 128) / 70, (y - 562) / 14) * .55 + .3)) : 1;
    const c = shoe ? [44, 50, 62] : me ? [196, 142, 116] : y > 520 ? [120, 78, 50].map(v => v * dark) : [160, 152, 140]; T[i] = me ? 1 : 0; for (let k = 0; k < 3; k++) px[i * 4 + k] = c[k] + rnd() * 10 - 5; px[i * 4 + 3] = 255;
    m[i] = me && !(shoe && x < 112) ? 255 : y > 555 && y < 566 && x > 120 && x < 165 ? 170 : 0; }
  const A = MATTE.refine(px, m, w, h, null); let toes = 0, all = 0, floor = 0; for (let y = 525; y < 575; y++) for (let x = 60; x < 200; x++) { const i = y * w + x; if (T[i] && x < 108) { all++; if (A[i] > 127) toes++; } if (!T[i] && y > 561 && A[i] > 127) floor++; }
  assert.ok(toes / all > .85, `${toes} of ${all} toe pixels`); assert.ok(floor < 60, floor + " floor pixels kept");
});
test("nobody there is said, not guessed", () => assert.equal(MATTE.box(new Uint8Array(100 * 100), 100, 100), null));
test("a stripe on someone's shorts is not a gap in them", () => {
  assert.deepEqual(SOLID.tidy([100, 140, 144, 200]), [100, 200]); assert.deepEqual(SOLID.tidy([100, 140, 160, 200]), [100, 140, 160, 200]); assert.deepEqual(SOLID.tidy([20, 22, 100, 200]), [100, 200]); assert.deepEqual(SOLID.tidy([]), []);
});

/* ---------- a body whose shape is known, filmed by a leaning phone while it turns unevenly and drifts ---------- */
const round_ = (a, b) => { const h = ((a - b) / (a + b)) ** 2; return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); };
const at = y => { // [middle x, middle z, half width, half depth] of each piece at this height
  if (y > 1.80 || y < 0) return []; if (y > 1.47) return [[0, 0, .075, .09]]; const P = [];
  if (y > .80) { const t = .13 + .035 * Math.cos((y - 1.42) * 6); P.push([0, 0, t, t * .72]); if (y < 1.42 && y > .84) for (const s of [-1, 1]) P.push([s * (.235 + (1.42 - y) * .16), .02 + (1.42 - y) * .06, .04, .038]); }
  else for (const s of [-1, 1]) { if (y < .07) P.push([s * .11, .06, .045, .11]); else P.push([s * .11, 0, .05 + y * .045, .05 + y * .045]); } return P; };
function film({tip = 0, uneven = 0, drift = 0, D = 2.5, cy = 1, n = 72}) {
  const T = tip * Math.PI / 180, W = 540, H = 960, f = H / 2 / Math.tan(31 * Math.PI / 180), ang = [], R = [];
  for (let i = 0; i < n; i++) { const t = i / n, a = 360 * t + uneven * (Math.sin(2 * Math.PI * 2 * t + 1) - Math.sin(1)) + uneven * .5 * (Math.sin(2 * Math.PI * 7 * t)), sx = drift * Math.sin(2 * Math.PI * 1.3 * t), c = Math.cos(-a * Math.PI / 180), s = Math.sin(-a * Math.PI / 180), rows = Array.from({length: H}, () => []); ang.push(a);
    const span = new Map; for (let y = .002; y < 1.8; y += .0024) for (const [q, [x, z, A, B]] of at(y).entries()) for (let e = 0; e < 40; e++) { const u = e * Math.PI / 20, X = x + A * Math.cos(u), Z = z + B * Math.sin(u), Xc = c * X + s * Z + sx, Zc = c * Z - s * X, d = (D - Zc) * Math.cos(T) + (y - cy) * Math.sin(T), px = W / 2 + f * Xc / d, r = Math.round(H / 2 - f * ((y - cy) * Math.cos(T) - (D - Zc) * Math.sin(T)) / d); if (r < 0 || r >= H) continue; const k = r * 8 + q, o = span.get(k); if (!o) span.set(k, [px, px]); else { if (px < o[0]) o[0] = px; if (px > o[1]) o[1] = px; } }
    for (const [k, o] of span) rows[k >> 3].push(o); R.push(rows.map(l => { l.sort((p, q) => p[0] - q[0]); const o = []; for (const [p, q] of l) if (o.length && p <= o[o.length - 1]) o[o.length - 1] = Math.max(o[o.length - 1], q); else o.push(p, q); return o; })); }
  const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1], ys = R.map(r => { const a = r.map((e, i) => e.length ? i : -1).filter(i => i >= 0); return [a[0], a[a.length - 1] + 1]; }), y0 = mid(ys.map(q => q[0])), y1 = mid(ys.map(q => q[1])), x = W / 2;
  return {true_: ang, v: {ang: ang.map((_, i) => 360 * i / n), L: R.map(r => SOLID.place(r, y0, y1, x)), ...SOLID.stood(H / 2 - y0, y1 - H / 2, f)}};
}
const want = {waist: [1.10, "body"], arm: [1.18, "arm"], thigh: [.62, "leg"], calf: [.36, "leg"]};
const tape = (s, [y, k]) => SOLID.tape(s, SOLID.level(y), k), real = ([y, k]) => { const P = at(SOLID.yOf(SOLID.level(y))); const p = k === "arm" ? P[1] : P[0]; return round_(p[2], p[3]); };
test("a body filmed well comes back the size it is", async () => {
  const {v} = film({}); assert.ok(Math.abs(v.D - 2.5) < .08 && Math.abs(v.cy - 1) < .06, v.D + " " + v.cy); const s = await SOLID.build(await SOLID.solve(v));
  for (const n in want) { const a = tape(s, want[n]), b = real(want[n]); assert.ok(Math.abs(a / b - 1) < .035, `${n} ${(a * 100).toFixed(1)} should be ${(b * 100).toFixed(1)}`); }
});
test("turning unevenly, drifting and a leaning phone are all worked out", async () => {
  const {v, true_} = film({tip: -5, uneven: 7, drift: .015}), w = await SOLID.solve(v), off = a => { const d = a.map((q, i) => q - true_[i]), m = d.reduce((p, q) => p + q) / d.length; return Math.sqrt(d.reduce((p, q) => p + (q - m) ** 2, 0) / d.length); };
  assert.ok(off(v.ang) > 5 && off(w.ang) < 2.5, off(v.ang).toFixed(1) + " to " + off(w.ang).toFixed(1)); assert.ok(Math.abs(w.tip * 180 / Math.PI + 5) < 3, "lean " + (w.tip * 180 / Math.PI).toFixed(1)); assert.ok(w.miss < .008, w.miss);
  const s = await SOLID.build(w); for (const n in want) { const a = tape(s, want[n]), b = real(want[n]); assert.ok(Math.abs(a / b - 1) < .05, `${n} ${(a * 100).toFixed(1)} should be ${(b * 100).toFixed(1)}`); }
});
test("a change too small to trust is never shown as one", () => {
  for (const [n, cm] of Object.entries({Chest: 3, Arm: 1.5, Waist: 2, Thigh: 1, Calf: 1})) assert.ok(SOLID.least(n) >= cm, n); assert.ok(SOLID.least("Hips") >= 3);
  assert.match(js, /sure=\(d,n\)=>Math\.abs\(d\)>=C\.least\(n\)/); assert.match(js, /"About the same as "/); assert.match(js, /signed\(d\):"Same"/); assert.match(js, /this is a rough guide/); assert.match(js, /Estimate from the scan, scaled to your height/);
});

/* ---------- the finder ---------- */
test("every picture goes to the model at one size, or it goes blind after about nine", () => {
  assert.match(js, /const src=canvas\(512,512\)/); assert.equal(js.split("m.send({image:").length, 2); assert.match(js, /m\.send\(\{image:src\}\)/);
});
test("an empty cut-out is never kept", () => { assert.match(js, /if\(!b\)throw Error\("lost them"\)/); assert.match(js, /async function maskFile[\s\S]{0,900}throw Error\("mask file"\)/); });

/* ---------- the booth ---------- */
test("left and right are yours, whichever way you face", () => {
  const D = eval(/DIRS=(\[\[.*?\]\]);/.exec(js)[1]), say = (pose, dx, front) => D[pose][dx > 0 !== front ? 0 : 1]; assert.match(js, /DIRS\[pose_\]\[dx>0!==front\?0:1\]/);
  // too far to the right of a plain picture: that is your left when you face the phone, your right with your back to it
  assert.equal(say(0, .2, false), "Right a touch"); assert.equal(say(2, .2, false), "Left a touch"); assert.equal(say(1, .2, false), "Forward a touch"); assert.equal(say(0, .2, true), "Left a touch"); assert.equal(say(0, -.2, true), "Right a touch");
});
test("the booth stops with the screen it is on, and nothing is saved until you say so", () => {
  const b = js.slice(js.indexOf("async function booth"), js.indexOf("/* THE MIRROR")); assert.match(b, /addEventListener\("gone",\(\)=>\{over=true;stop\(\)/); assert.match(b, /document\.hidden\)throw Error\("away"\)/);
  assert.equal(b.split("api.save(").length, 2); assert.ok(b.indexOf('if(a==="keep")') < b.indexOf("api.save(")); assert.match(b, /api\.pending\(shots\)/);
  assert.match(html, /filming:\(\)=>spinOn\|\|boothOn/); assert.match(html, /prefs\.hidePhotos\|\|stream\|\|boothOn\|\|standing/);
});

/* ---------- where it all lives ---------- */
test("nothing here talks to the internet or writes to the log", () => {
  for (const f of ["body/body.js", "body/matte.js", "body/solid.js"]) assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|https?:\/\/(?!www\.w3\.org)/, f);
});
test("cut-outs go when the photo, the scan or the profile goes", () => {
  assert.match(html, /cutsName=name\.replace\("photos","cuts"\)/); assert.match(html, /erase=\(\)=>drop\(cutsName\)/); assert.ok(html.split("forgetCut(").length >= 3);
});
test("the plain screens take over when the new ones can't be had", () => {
  const f = html.slice(html.indexOf(" async function bodyHome(){"), html.indexOf(" const bodyLink=")); assert.match(f, /catch\(e\)\{return false\}/); assert.match(f, /plain=true/); assert.match(html, /if\(!\$\("#up"\)\)\$\("#app"\)\.removeAttribute\("data-up"\)/);
});
test("it is all in the website's offline copy and inside the iPhone app, and the model may run in both", () => {
  const sw = read("sw.js"), yml = read("ios/project.yml"), swift = read("ios/App/BundleFiles.swift");
  for (const f of ["body.js", "matte.js", "solid.js", "body.css"]) assert.ok(sw.includes(`'body/${f}'`), f); assert.match(sw, /guide\(r,CUT\)/); assert.equal(html.split("?v=\"+BUILD").length, 3, "a phone can't mix this page with older files"); assert.match(sw, /k!==CUT\)/); assert.match(sw, /map-\|cut-\)\?v/);
  assert.match(yml, /for d in [^;]*\bbody\b[^;]*;/); assert.match(swift, /script-src [^;]*'wasm-unsafe-eval'/); assert.match(swift, /case "wasm": return "application\/wasm"/); assert.match(html, /script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'/);
  const d = path.join(__dirname, "../body/cut"); for (const f of ["selfie_segmentation.js", "selfie_segmentation.tflite", "selfie_segmentation.binarypb", "selfie_segmentation_solution_simd_wasm_bin.js", "selfie_segmentation_solution_simd_wasm_bin.wasm", "LICENSE.txt"]) assert.ok(fs.statSync(path.join(d, f)).size > 300, f);
});
test("calm motion and every size of screen are thought of", () => { assert.match(js, /X\.nCalm\(\)/); assert.match(css, /@container up \(max-height:500px\)/); });
