const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");

const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
const src = html.slice(html.indexOf("/* Works out what it is running on"), html.indexOf("</script>", html.indexOf("/* Works out what it is running on")));

function phone({ua = "iPhone", w, h, sw = w, sh = h, home = false, memory, cores, typing}) {
  const classes = new Set(), vars = {}, on = {};
  const window = {innerWidth: w, innerHeight: h}, screen = {width: sw, height: sh};
  const document = {activeElement: typing ? {tagName: "INPUT"} : {tagName: "BODY"}, documentElement: {classList: {toggle: (k, v) => v ? classes.add(k) : classes.delete(k), add: k => classes.add(k)}, style: {setProperty: (k, v) => vars[k] = v}}};
  const navigator = {userAgent: ua, maxTouchPoints: 5, standalone: home, deviceMemory: memory, hardwareConcurrency: cores};
  new Function("window", "screen", "document", "navigator", "matchMedia", "addEventListener", "setInterval", "clearInterval", src)(window, screen, document, navigator, () => ({matches: false}), (n, f) => on[n] = f, () => 0, () => {});
  return {D: window.nDevice, classes, vars, window, document, on};
}

test("the phone is worked out before anything is drawn", () => {
  assert.ok(html.indexOf("window.nDevice=") < html.indexOf("<style"), "it comes before the first style");
  assert.ok(html.indexOf("window.nDevice=") < html.indexOf("<body"));
});

test("an iPhone that says it is too tall is put right", () => {
  const a = phone({w: 440, h: 1018, sw: 440, sh: 956, home: true});
  assert.equal(a.D.h, 956);
  assert.equal(a.vars["--nvh"], "956px");
  assert.equal(phone({w: 440, h: 956, home: true}).D.h, 956);
  assert.equal(phone({w: 440, h: 860, sw: 440, sh: 956}).D.h, 860, "in a browser, the browser knows best");
  assert.equal(phone({w: 956, h: 440, sw: 440, sh: 956, home: true}).D.h, 440, "turned on its side");
  assert.match(html, /html\.d-home #app\{max-height:var\(--nvh\)\}/);
});

test("any size is fitted, known or not", () => {
  const se = phone({w: 320, h: 568, home: true}), next = phone({w: 455, h: 990, home: true}), fold = phone({ua: "Android", w: 690, h: 829});
  assert.ok(se.classes.has("d-short") && se.classes.has("d-slim"));
  assert.ok(next.classes.has("d-tall") && next.classes.has("d-ios"), "a phone that is not out yet");
  assert.equal(next.D.name()[0], "iPhone");
  assert.ok(fold.classes.has("d-wide") && fold.classes.has("d-android"));
  assert.deepEqual(phone({w: 440, h: 956, home: true}).D.name(), ["iPhone, Pro Max size", "440 \u00d7 956, from the Home Screen"]);
});

test("a change of size is passed on once, and a keyboard is not a new phone", () => {
  const a = phone({ua: "Android", w: 412, h: 915});
  let n = 0;
  a.D.on.add(() => n++);
  a.on.resize(); a.on.resize();
  assert.equal(n, 0, "nothing changed");
  a.document.activeElement = {tagName: "INPUT"}; a.window.innerHeight = 520; a.on.resize();
  assert.equal(n, 1);
  assert.ok(!a.classes.has("d-short"), "the keyboard opening does not make it a short phone");
});

test("phones short of power are drawn lighter", () => {
  assert.equal(phone({ua: "Android", w: 360, h: 780, memory: 2, cores: 8}).D.lite, true);
  assert.equal(phone({ua: "Android", w: 412, h: 915, memory: 8, cores: 8}).D.lite, false);
  assert.equal(phone({w: 390, h: 844, cores: 4}).D.lite, false, "an iPhone does not say, so it is judged by how the start screen runs");
});
