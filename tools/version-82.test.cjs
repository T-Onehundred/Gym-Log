/* Version 82: what an Apple Watch can and can't do, said plainly. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test("the Apple Watch guide promises only what the iPhone app reads", () => {
  const g = cut("DO.apple=()=>{", "\nDO.health="), swift = read("ios/App/Health.swift");
  for (const t of ["climb", "active calories", "average and highest heart rate", "up to 90 days", "leaves those workouts out", "Live heart rate. An Apple Watch doesn’t broadcast", "route, splits", "isn’t made or endorsed by Apple"]) assert.ok(g.includes(t), t);
  for (const k of ["distance", "elevation", "energy", "avgHeartRate", "maxHeartRate"]) assert.ok(swift.includes(`out["${k}"]`), k); assert.match(swift, /90 \* 86400/);
  const inn = /names: \[HKWorkoutActivityType: String\] = \[([^\]]+)\]/.exec(swift)[1]; assert.doesNotMatch(inn, /[sS]trength/, "strength from Health isn't read, as the guide says"); assert.doesNotMatch(swift, /HKWorkoutRoute|sleepAnalysis|stepCount/);
});
test("the guide opens from Settings and from Health and devices", () => { assert.match(html, /row\("apple","watch","Your Apple Watch"/); assert.match(html, /data-c="apple">Open/); });
