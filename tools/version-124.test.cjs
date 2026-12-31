/* Version 124: a backup file that also holds photos, 360 scans and route maps. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path"), zlib = require("node:zlib");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8"), html = read("index.html"), sw = read("sw.js");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const ZIP = vm.runInNewContext(cut("const ZIP=", "\nconst dec=") + ";ZIP", {Blob, TextEncoder, TextDecoder, DecompressionStream, Uint8Array, Uint32Array, DataView, Error, Map});
const say = s => new TextEncoder().encode(s), text = b => new TextDecoder().decode(b);
const sample = () => { const z = ZIP.make(); z.put("photos/2026-09-10-front-1.jpg", new Uint8Array(5000).map((_, i) => i * 7), "2026-09-10"); z.put("backup.json", say('{"app":"gym-log"}'), "2026-12-31"); return z.end(); };
const bytes = async b => Buffer.from(await b.arrayBuffer());

test("app and offline copy carry the same number, 124 or later", () => {
  const n = +html.match(/const BUILD=(\d+)/)[1]; assert.ok(n >= 124); assert.ok(sw.includes(`gym-log-v${n}`));
});
test("what goes in the file comes out the same, and the sums match the zip standard", async () => {
  const blob = sample(), z = await ZIP.open(blob); assert.equal(text(await z.get("backup.json", 1e3)), '{"app":"gym-log"}');
  const p = await z.get("photos/2026-09-10-front-1.jpg", 1e4); assert.equal(p.length, 5000); assert.equal(p[3], 21);
  const b = await bytes(blob); assert.equal(b.readUInt32LE(14), zlib.crc32(Buffer.from(p))); assert.equal(b.readUInt32LE(0), 0x04034b50);
});
test("a damaged, cut short, oversized or missing picture is refused, never passed on", async () => {
  const b = await bytes(sample()), name = "photos/2026-09-10-front-1.jpg"; b[500] ^= 255;
  await assert.rejects((await ZIP.open(new Blob([b]))).get(name, 1e4), /damaged/); await assert.rejects(ZIP.open(new Blob([b.subarray(0, 3000)])), /damaged/);
  const z = await ZIP.open(sample()); await assert.rejects(z.get(name, 100), /damaged/); await assert.rejects(z.get("photos/none.jpg", 1e4), /damaged/);
  const other = ZIP.make(); other.put("a.txt", say("hi"), "2026-01-01"); await assert.rejects(ZIP.open(other.end()), /other/);
});
test("the pictures sit behind the photo PIN, and wrong tries are counted there too", async () => {
  const kept = {pin: {salt: [1], value: "123456"}}, run = vm.runInNewContext("let lockKey='pin';const pinRecord=()=>ls.get(lockKey,null),pinVerifier=async c=>c;" + cut("async function pinTry(code){", ' root.addEventListener("submit"') + ";pinTry", {ls: {get: k => kept[k], set: (k, v) => { kept[k] = v; return true; }}, Date, Math});
  assert.equal(await run("12"), "Enter six digits."); for (let i = 0; i < 4; i++) assert.equal(await run("000000"), "Incorrect photo PIN.");
  assert.match(await run("000000"), /Too many attempts/); assert.match(await run("123456"), /Try again in/); kept.pin.until = 0; assert.equal(await run("123456"), ""); assert.equal(kept.pin.misses, undefined);
  assert.match(html, /want\[k\]=!!have\[k\]\?\.n&&!shut\(k\)/);
});
test("maps come back only for sessions that are here, unspoilt, and never where maps are turned off", () => {
  const go = (CS, room = 9) => { const kept = {"m-b": "own"}, K = {routeRead: s => typeof s === "string" && s[0] === "r" ? [1] : []}, ls = {get: (k, d) => kept[k] ?? d, set: (k, v) => room-- > 0 && (kept[k] = v, true)};
    const o = vm.runInNewContext("({" + cut(" maps(){const o={}", "\n /* Restores a backup: sessions") + "})", {C: [{id: "a"}, {id: "b"}, {id: "c"}], CS, K, ls, mapKey: id => "m-" + id}); return [JSON.parse(JSON.stringify(o.putMaps({a: "r1", b: "r2", c: "<b>", d: "r4"}))), kept]; };
  assert.deepEqual(go({map: true}), [{n: 1, full: false, off: false}, {"m-b": "own", "m-a": "r1"}]); assert.equal(go({map: false})[0].off, true); assert.equal(go({map: true}, 0)[0].full, true);
});
test("a code still leaves out pictures and maps, and the screens say what a file holds", () => {
  assert.match(html, /const backupCode=\(more=\{\},write=enc\)=>/); assert.doesNotMatch(cut("const backupCode=", "\n"), /MAPS|PICS/);
  assert.doesNotMatch(html, /Keep your originals, as backup codes|don’t come across/); assert.doesNotMatch(read("support.html"), /don’t come across/);
});
