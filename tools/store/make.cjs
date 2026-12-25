/* Makes the App Store pictures, 1320 x 2868, from what the test phone photographed. Needs Google Chrome and ImageMagick.
     node tools/store/make.cjs <folder with the test pictures> <folder to put the finished ones in>
   Side by side they are one long wall: the light runs across all of them, and the floor lines up. */
const {execFileSync} = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const root = path.join(__dirname, "../.."), [from, to] = process.argv.slice(2).map(p => path.resolve(p));
if (!from || !to) { console.error("node tools/store/make.cjs <test pictures> <output folder>"); process.exit(1); }
const chrome = process.env.CHROME || ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => fs.existsSync(p));
/* Joe's ten, picked photo against photo on 25 December 2026. Apple takes ten at most, so a new one has to replace one of these.
   The first three are what people see before they tap, so they say what it is, what it feels like, and the thing others don't do. */
const SHOTS = [
  ["today", "One for the bar.<br>One for the table.", "Lifting, cardio and meals in one log."],
  ["workout", "Load it.<br>Lift it. Log it.", "Last session’s numbers are waiting on the bar."],
  ["rest-on-the-lock-screen", "Rest, on your<br>Lock Screen.", "The countdown and your next set, phone locked."],
  ["lock-screen-run", "Lock it.<br>Keep running.", "Distance keeps counting in your pocket."],
  ["meals", "Hit your protein<br>before bed.", "Log food, water and shakes with a tap."],
  ["plan", "A week that<br>fits your week.", "Built from your days, your time and your kit."],
  ["progress", "Every best,<br>up on the board.", "Your strongest lifts, and the day you did them."],
  ["medals", "Earn it.<br>Keep it.", "Medals struck with your name on the back."],
  ["hub", "Grab it<br>off the hook.", "Cardio, photos, history and bests, one tap away."],
  ["run-after-the-lock", "Chase your<br>last run.", "See how far ahead or behind you are, live."]
];
fs.mkdirSync(to, {recursive: true}); const W = 1320, n = SHOTS.length, url = p => "file://" + p;
const page = (i, [shot, head, line]) => `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:C;font-weight:800;font-style:italic;src:url(${url(root)}/fonts/barlow-condensed-800-italic.woff2)}@font-face{font-family:B;font-weight:500;src:url(${url(root)}/fonts/barlow-500.woff2)}
*{box-sizing:border-box;margin:0}body{width:${W}px;height:2868px;overflow:hidden;position:relative;background:#050608;color:#fff}
.wall{position:absolute;top:0;left:${-i * W}px;width:${n * W}px;height:100%}
.wall b{position:absolute;top:0;bottom:0;width:2200px;background:radial-gradient(1000px 1300px at 50% 54%,#14386f 0,#0b1d3b 42%,transparent 74%)}
.floor{position:absolute;left:0;right:0;bottom:0;height:356px;background:linear-gradient(#0b1220,#050608 80%)}
.tube{position:absolute;background:#c9f5ff;border-radius:9px;box-shadow:0 0 22px 6px #4691ff,0 0 130px 36px #1d5fd0a8}
.h{height:13px}.v{width:13px}
h1{position:absolute;left:84px;top:140px;font:italic 800 178px/.92 C;text-transform:uppercase;letter-spacing:-.012em;white-space:nowrap;filter:drop-shadow(0 7px 0 #1b4f9e)}
p{position:absolute;left:88px;right:80px;top:500px;font:500 53px/1.25 B;color:#dce8f3}
.ph{position:absolute;left:50%;top:650px;width:958px;height:${Math.round(958 * 2868 / 1320)}px;margin-left:-479px;border-radius:142px;background:#0a0d11;box-shadow:0 0 0 3px #39434e,0 0 0 17px #11151a,0 0 0 20px #5d6c7b,0 0 90px 8px #2e7fe066,0 46px 70px 6px #000}
.ph i{position:absolute;inset:0;border-radius:142px;overflow:hidden}.ph img{width:100%;height:100%;display:block}
.cam{position:absolute;left:50%;top:27px;width:271px;height:80px;margin-left:-135px;border-radius:42px;background:#000}
</style>
<div class="wall">${Array.from({length: Math.ceil(n / 2) + 1}, (_, k) => `<b style="left:${k * 2 * W - 440}px"></b>`).join("")}<div class="floor"></div>
<i class="tube h" style="left:-40px;right:-40px;bottom:352px"></i>${Array.from({length: n + 1}, (_, k) => `<i class="tube v" style="left:${k * W - 6.5}px;top:-20px;bottom:352px;opacity:${k % 2 ? 1 : .0}"></i>`).join("")}</div>
<h1>${head}</h1><p>${line}</p><div class="ph"><i><img src="${url(path.join(from, shot + ".jpg"))}"></i><div class="cam"></div></div><script>const h=document.querySelector("h1");document.fonts.load("italic 800 178px C").then(()=>{const w=h.offsetWidth,most=1320-84-92;if(w>most)h.style.fontSize=178*most/w+"px"})</script>`;
SHOTS.forEach((s, i) => {
  if (!fs.existsSync(path.join(from, s[0] + ".jpg"))) { console.log("no picture called", s[0]); return; }
  const html = path.join(os.tmpdir(), `store-${i}.html`), png = path.join(os.tmpdir(), `store-${i}.png`), out = path.join(to, `${i + 1}-${s[0]}.jpg`); fs.writeFileSync(html, page(i, s));
  execFileSync(chrome, ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1", `--window-size=${W},2868`, "--virtual-time-budget=9000", "--run-all-compositor-stages-before-draw", `--screenshot=${png}`, url(html)], {stdio: "ignore"});
  execFileSync("convert", [png, "-alpha", "off", "-strip", "-sampling-factor", "4:4:4", "-quality", "92", out]); console.log("made", path.basename(out));
});
