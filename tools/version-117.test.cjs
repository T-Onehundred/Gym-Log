// Version 117: water is clear and the shake is the colour of a shake, on every screen as on Meals.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const rule = re => { const m = html.match(re); assert.ok(m, String(re)); return m[1]; };
/* how strong a colour is: 0 is grey, 1 is as strong as a screen can show */
const strength = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b);
const colours = css => [...css.matchAll(/#([0-9a-f]{6})\b/gi)].map(m => [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16))).concat([...css.matchAll(/rgba\((\d+),(\d+),(\d+)/g)].map(m => m.slice(1).map(Number)));

test("the water in the rest screen's button is pale, not bright blue", () => {
  const c = colours(rule(/#nRest \.nfill i\{([^}]*)\}/)); assert.ok(c.length > 1);
  for (const x of c) assert.ok(strength(x) < .7, x.join());
});
test("the shaker on Today holds a creamy shake: more red than blue", () => {
  const c = colours(rule(/\.pshk i::before\{([^}]*)\}/)); assert.ok(c.length > 1);
  for (const [r, , b] of c) assert.ok(r > b);
});
test("none of the old bright water colours are left", () => { for (const c of ["#2f9df4", "#167dd0", "#1c63d6", "#78d8ff"]) assert.ok(!html.includes(c), c); });
