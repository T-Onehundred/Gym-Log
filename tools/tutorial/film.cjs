/* Films the tutorial: opens BothPlates as a new person, does a first workout, and keeps every frame.
   node tools/tutorial/film.cjs <folder> [--quick]      --quick keeps two frames a second, to check the story before the long run.
   The story is in story() at the bottom. cut.py turns what this makes into the finished video. */
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const {chromium} = require("playwright");
const ROOT = path.join(__dirname, "../.."), OUT = path.resolve(process.argv[2] || "film"), QUICK = process.argv.includes("--quick");
const FPS = 30, W = 393, H = 852, SHARP = 2.5;
const TYPE = {html: "text/html", js: "text/javascript", json: "application/json", webp: "image/webp", png: "image/png", woff2: "font/woff2", webmanifest: "application/json"};
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type": TYPE[f.split(".").pop()] || "application/octet-stream"}); r.end(d); }); });

(async () => {
  fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT + "/f", {recursive: true});
  await new Promise(ok => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`;
  const b = await chromium.launch({executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--disable-background-networking", "--disable-component-update", "--force-color-profile=srgb"]});
  const c = await b.newContext({viewport: {width: W, height: H}, deviceScaleFactor: SHARP, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/London", locale: "en-GB",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"});
  await c.addInitScript(() => Object.defineProperty(navigator, "standalone", {get: () => true}));
  await c.addInitScript({path: path.join(__dirname, "clock.js")});
  const p = await c.newPage(), cdp = await c.newCDPSession(p); p.on("pageerror", e => console.log("page error:", e.message));
  let f = 0; const log = [], say = (k, x = {}) => log.push({k, f, ...x});
  const step = (ms, n = 1) => p.evaluate(([ms, n]) => { const was = __now(); for (let i = 0; i < n; i++) __step(ms); return [was, __now()]; }, [ms, n]), when = [];
  /* off camera: time passes, nothing is kept */
  const skip = async (ms, by = 1000 / 60) => { for (let t = 0; t < ms; t += by * 12) { await step(by, 12); await new Promise(r => setTimeout(r, 12)); } };
  const shot = async () => { const {data} = await cdp.send("Page.captureScreenshot", {format: "jpeg", quality: 92, optimizeForSpeed: true, clip: {x: 0, y: 0, width: W, height: H, scale: SHARP}}); fs.writeFileSync(`${OUT}/f/${String(f).padStart(5, "0")}.jpg`, Buffer.from(data, "base64")); };
  /* on camera: s seconds, at `rate` times normal speed */
  const roll = async (s, rate = 1) => { for (let i = Math.round(s * FPS); i > 0; i--) { when.push(await step(1000 / FPS / 2 * rate, 2)); if (!QUICK || f % 15 === 0) await shot(); f++; } };
  const at = async sel => { const r = await (typeof sel === "string" ? p.locator(sel).first() : sel).boundingBox(); if (!r) throw Error("not on screen: " + sel); return r; };
  const mid = r => [r.x + r.width / 2, r.y + r.height / 2];
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: type === "touchEnd" ? [] : [{x, y}]});
  /* the finger is drawn later, by cut.py: it needs about half a second to arrive */
  const tap = async (sel, after = .5, lead = .55) => { await roll(lead); const [x, y] = mid(await at(sel)); say("tap", {x, y}); await touch("touchStart", x, y); await roll(4 / FPS); await touch("touchEnd", x, y); await calm(); await roll(after); };
  /* the browser draws a keyboard ring round what was tapped here. A thumb on a real phone never sees one. */
  const calm = () => p.evaluate(() => { const e = document.activeElement; if (e && e.matches("button,[role=button]")) e.blur(); });
  const quiet = async (sel, ms = 900) => { await (typeof sel === "string" ? p.locator(sel).first() : sel).evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) e.scrollIntoView({block: "center"}); }); const [x, y] = mid(await at(sel)); await touch("touchStart", x, y); await step(17, 2); await touch("touchEnd", x, y); await calm(); await skip(ms); };
  const btn = re => p.locator("button.nslab:not(.tick)", {hasText: re}).last();
  const say2 = (head, sub, kind) => say("cap", {head, sub, kind}), cam = (s, y, d = .9, x = W / 2) => say("cam", {s, y, x, d});
  /* lights up one thing: a button, or just the words inside it */
  const spot = async (sel, pad = 8, words) => { const r = words ? await p.locator(sel).first().evaluate(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return {x: q.x, y: q.y, width: q.width, height: q.height}; }) : await at(sel); say("spot", {r: [r.x - pad, r.y - pad, r.width + pad * 2, r.height + pad * 2]}); }, unspot = () => say("spot", {r: null});
  const chapter = (id, name) => say("chapter", {id, name}), cut = () => say("cut");

  await p.goto(url); await skip(2500);
  /* ---- the setup questions, off camera, answered by someone new to lifting ---- */
  await p.touchscreen.tap(196, 500); await skip(6000);
  await p.fill("#su-name", "Alex"); await p.fill("#su-age", "24"); const next = () => quiet("#suNext", 500), pick = t => quiet(p.locator("#suBody button", {hasText: t}).first(), 200);
  await next(); await p.fill("#su-ht", "172"); await p.fill("#su-wt", "70"); await next();
  await pick("Build muscle"); await next(); await pick("New to lifting"); await next(); await pick("3 days"); await pick("45 min"); await next(); await pick("Full gym"); await next(); await next(); await next();
  /* the last button saves the plan and opens the app again from the top */
  await Promise.all([p.waitForEvent("load"), quiet("#suNext", 10).catch(() => 0)]); await skip(2500); await p.touchscreen.tap(196, 500).catch(() => 0); await skip(6000);
  /* sounds are off for a new person. The film wants them, and the card that offers this very film must not be in it. */
  await p.evaluate(() => { const id = JSON.parse(localStorage.getItem("gym.profiles"))[0].id, k = `p.${id}.`; localStorage.setItem(k + "gl-preferences", JSON.stringify({effects: true, sound: true, effectVolume: .35})); localStorage.setItem(k + "gl-tour", '{"done":1}'); });
  await Promise.all([p.waitForEvent("load"), p.evaluate(() => location.reload()).catch(() => 0)]); await skip(2500); await p.touchscreen.tap(196, 500).catch(() => 0); await skip(6000);
  await skip(3000);
  if (process.env.PROBE) { await quiet("#nStart", 2500); console.log(await p.evaluate(() => [...document.querySelectorAll("#track .slide:first-child *")].filter(e => /each/.test(e.textContent) && !e.children.length || /each side/.test(e.textContent) && e.children.length < 3).map(e => e.outerHTML.slice(0, 200)).join("\n"))); process.exit(); }
  if (await p.evaluate(() => nDevice.lite)) throw Error("the app thinks this phone is slow, so it would be filmed with less detail");
  await story({p, roll, skip, tap, quiet, btn, cap: say2, cam, spot, unspot, chapter, cut, at});
  const snd = await p.evaluate(() => __audio);
  fs.writeFileSync(OUT + "/film.json", JSON.stringify({fps: FPS, w: W, h: H, sharp: SHARP, frames: f, quick: QUICK, log, when, snd}));
  console.log(`${f} frames, ${(f / FPS).toFixed(1)} s`); await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });

/* ---------- the story ---------- */
async function story({p, roll, skip, tap, quiet, btn, cap, cam, spot, unspot, chapter, cut, at}) {
  const ALL = 1.7, track = i => `#track .slide:nth-child(${i}) `;
  chapter("start", "Start"); cam(ALL, 250, 0); cam(ALL, 362, 1.6); cap("Your first workout", "How BothPlates works, start to finish.", "title"); await roll(2.8);

  cap("Ready and waiting", "Open the app and today’s workout is there. Tap Start."); cam(ALL, 426, .8); await roll(1.6); cam(2.2, 640); await tap("#nStart", 1.5, 1.1);

  chapter("move", "See the move"); cap("Never done it?", "Tap the little picture to see the move."); cam(2.45, 250); await roll(.9); await spot(track(1) + ".nx-f", 4); await roll(1.3); unspot(); await tap(track(1) + ".nx-f", .3);
  cam(2.1, 330, .7); await roll(1.2); cap("Copy the figure", "It loops. The muscles it works are below."); await roll(4.2); await tap(p.locator('[aria-label="Close illustration"]'), .5);

  chapter("weight", "Warm up and weight"); cap("Warm up first", "25 × 8 means lift 25 kg, 8 times. Keep these easy."); cam(2.6, 210); await roll(.5); await spot(track(1) + ".nwarm", 2); await roll(4.4); unspot();
  cap("Set the weight", "Start with the one it suggests. Too easy? Tap plus."); cam(2.5, 355); await roll(1.8); await tap('[aria-label="More weight"]', .5); await tap('[aria-label="More weight"]', 1.1, .3);
  cap("Load both ends", "This is how much goes on each side."); await roll(.3); await spot(track(1) + ".rigt", 11, true); await roll(3); unspot();

  chapter("reps", "Reps and sets"); cap("Count your reps", "One rep is one full push and back. Aim for 8 to 12."); cam(2.5, 520); await roll(2.2); await tap('[aria-label="One more rep"]', .35); await tap('[aria-label="One more rep"]', 1, .25);
  cap("Keep a little back", "Stop when you could only do about three more."); await roll(3);
  cap("Log it", "One go of those reps is called a set. Tap to save it."); cam(2.4, 590); await roll(1); await tap(".tick.nslab", 1.6);

  chapter("rest", "Rest"); cap("Now rest", "The lights run down as you rest. When it says Go, start set 2."); cam(1.95, 470); await roll(1.8); await roll(4.2, 27.4); await roll(1.3); await tap(btn(/^go/i), 1.2, .75);
  cap("Do every set", "Then it takes you to the next lift."); cam(2.2, 480); await roll(1); await tap(".tick.nslab", .9); await skip(20e3, 100); await quiet(btn(/^go/i), 1200); cut(); await roll(.5); await tap(".tick.nslab", .9); await tap(btn(/^go/i), 1.6, .5);

  chapter("super", "Supersets"); cap("Superset?", "Two lifts, taking turns. It flips between them for you."); cam(2.45, 270); await roll(.8); const here = "#track .slide:nth-child(2) "; await spot(here + ".nx-t i", 6, true); await roll(3.4); unspot();

  chapter("swap", "Swap a lift"); cap("Machine taken?", "Tap Swap and pick another for the same muscles."); cam(ALL, 426); await roll(1.2); await tap('[aria-label="Swap this lift"]', 1.5); await tap(p.locator(".nswp").nth(1), .9, .5);
  cap("Start light", "A new lift has no number yet. Tap plus to set one."); cam(2.4, 380); await roll(1); for (let i = 0; i < 3; i++) await tap(here + '[aria-label="More weight"]', i < 2 ? .12 : 1.5, i ? .2 : .5);

  /* the rest of the session happens off camera */
  const on = () => p.evaluate(() => { const s = [...document.querySelectorAll(".tick.nslab")].find(b => { const r = b.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= 393; }); if (!s) return ""; s.setAttribute("data-now", ""); return "[data-now]"; });
  for (let i = 0; i < 40; i++) { const g = btn(/^go/i); if (await btn(/^finish/i).isVisible().catch(() => false)) break; if (await g.isVisible().catch(() => false)) { await skip(20e3, 100); if (await g.isVisible()) await quiet(g, 1100); await skip(70e3, 400); continue; } await p.evaluate(() => document.querySelectorAll("[data-now]").forEach(e => e.removeAttribute("data-now"))); if (!await on()) break; await skip(36e3, 400); await quiet("[data-now]", 900); }
  cut(); chapter("finish", "Finish"); cap("Last set done?", "Tap Finish. It’s saved on your phone."); cam(1.95, 560, 0); await roll(1.3); await tap(btn(/^finish/i), .4); cam(1.95, 330, .6); cap("That’s a workout", "Everything you lifted, added up."); await roll(3.6);
  await p.evaluate(() => { const v = document.querySelector("#v-done"), t = document.querySelector("#dRev").getBoundingClientRect().top; __glide(v, {left: 0, top: v.scrollTop + t - 330}); });
  cap("It remembers", "Next time, it tells you what to beat."); cam(2.3, 460); await roll(4);

  await quiet("#dHome", 2600).catch(async () => { await p.evaluate(() => document.querySelector("#dHome").scrollIntoView()); await quiet("#dHome", 2600); });
  cut(); chapter("look", "Look around"); const tab = n => p.locator("#tabs button", {hasText: n}).first();
  cap("Look around", "The rest is along the bottom."); cam(ALL, 426, 0); await roll(1.3);
  await tap(tab("Progress"), .2); cap("Progress", "Your bests, and how far you’ve come."); await roll(2.4);
  await tap(tab("Plan"), .2); cap("Plan", "Change your days or your exercises."); await roll(2.4);
  await tap(tab("Meals"), .2); cap("Meals", "Food, water and protein."); await roll(2.4);
  await tap(tab("Hub"), .2); cap("Hub", "Cardio, photos, settings and the rest."); await roll(2.6);
  await tap(p.locator("#hubPanel [data-act=close]"), .4, .3); cap("Stuck? Ask Coach", "It’s always up here."); await tap("#coachBtn", 2.6, .7);
  await p.evaluate(() => document.querySelector("#coach [data-co=close]").click()); await p.evaluate(() => show("home")); await skip(2600);
  cut(); chapter("end", "Go"); cap("That’s all of it", "Now go and lift something.", "title"); cam(ALL, 362, 0); await roll(3.6);
}
