/* Version 90: barcodes are looked up again, and the iPhone app draws the streets behind a route again. Version 86 had renamed one word too many. */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test("a scanned barcode is looked up, and the food opens", async () => {
  const run = async answer => { const got = {asked: [], opened: [], said: []};
    const c = vm.createContext({scans: () => [], navigator: {onLine: true}, Date, AbortController, setTimeout: () => 1, clearTimeout() {}, scanSay() {}, $: () => ({isConnected: true, classList: {contains: () => false}}), offURL: x => "off/" + x, FOOD: {product: o => o.product}, keepScan() {}, scanFood: x => x, openFood: x => got.opened.push(x), scanSheet: x => got.said.push(x),
      fetch: async (u, o) => { got.asked.push([u, o.signal instanceof AbortSignal]); return answer; }});
    vm.runInContext(cut("async function lookUp(c){", "\n}\n") + "\n};this.lookUp=lookUp", c); await c.lookUp("5000159407236"); return got; };
  const g = await run({ok: true, status: 200, json: async () => ({product: {name: "Oats", per: {kcal: 370}}})});
  assert.deepEqual(g.asked, [["off/5000159407236", true]]); assert.equal(g.opened.length, 1); assert.equal(g.opened[0].name, "Oats"); assert.deepEqual(g.said, []);
});
test("the iPhone app fetches streets for the map, and stops when the map says so", async () => {
  const asked = [], ctl = new AbortController(); let ask;
  const c = vm.createContext({APP: true, URL, document: {baseURI: "https://x.test/app/"}, maplibregl: {addProtocol: (n, f) => { assert.equal(n, "streets"); ask = f; }}, fetch: async (u, o) => { asked.push([String(u), o.signal === ctl.signal]); return {ok: true, json: async () => ({list: 1}), arrayBuffer: async () => "squares"}; }});
  vm.runInContext(cut('if(APP)maplibregl.addProtocol("streets"', "\n"), c);
  assert.equal((await ask({url: "streets://planet", type: "json"}, ctl)).data.list, 1); assert.equal((await ask({url: "streets://planet/1/2/3/4.pbf", type: "arrayBuffer"}, ctl)).data, "squares");
  assert.deepEqual(asked, [["https://x.test/app/tiles/planet", true], ["https://x.test/app/tiles/planet/1/2/3/4.pbf", true]]);
});
test("everything that can be called off names something that exists", () => {
  /* the stop button of a fetch has to be made, or handed in, just above where it is used */
  const uses = [...html.matchAll(/signal:([A-Za-z_$][\w$]*)\.signal/g)]; assert.ok(uses.length >= 3);
  for (const m of uses) { const before = html.slice(Math.max(0, m.index - 1500), m.index), n = m[1].replace(/\$/g, "\\$"); assert.match(before, new RegExp(`(?:(?:const|let|var)\\s[^;\\n]*\\b${n}\\s*=\\s*(?:new AbortController)|[(,]\\s*${n}\\s*\\)\\s*=>)`), `${m[1]} at line ${html.slice(0, m.index).split("\n").length}`); }
});
