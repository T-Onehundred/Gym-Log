/* Draws every line of the tutorial in the app's own lettering, as see-through pictures for cut.py.   node tools/tutorial/words.cjs <folder> */
const fs = require("node:fs"), path = require("node:path"), {chromium} = require("playwright");
const dir = path.resolve(process.argv[2] || "film"), F = path.join(__dirname, "../../fonts"), font = n => `url(data:font/woff2;base64,${fs.readFileSync(path.join(F, n)).toString("base64")}) format("woff2")`;
const film = JSON.parse(fs.readFileSync(dir + "/film.json")), caps = film.log.filter(e => e.k === "cap"), html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8");
const mark = html.match(/<path fill="var\(--mark,var\(--acc\)\)"[^>]*? d="([^"]+)"/)[1];
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/* Lines break between sentences where they can, and 25 × 8 stays together. */
const tie = s => esc(s).split(/(?<=\.) (?=[A-Z0-9])/).map(x => `<span>${x}</span>`).join(" ").replace(/(\d+) × (\d+)/g, "<nobr>$1 × $2</nobr>").replace(/(\d+) kg/g, "<nobr>$1 kg</nobr>").replace(/8 to 12|8 times|three more|Tap \w+\.|to save it\./g, "<nobr>$&</nobr>");
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--disable-background-networking", "--force-color-profile=srgb"]}), p = await b.newPage({viewport: {width: 1080, height: 620}});
  await p.setContent(`<style>@font-face{font-family:H;font-weight:800;font-style:italic;src:${font("barlow-condensed-800-italic.woff2")}}@font-face{font-family:T;font-weight:600;src:${font("barlow-600.woff2")}}
   body{margin:0;background:transparent;color:#fff;-webkit-font-smoothing:antialiased}#h,#s{position:absolute;left:0;width:1080px;box-sizing:border-box;padding:0 64px}
   #h{top:40px;font:italic 800 128px/.94 H;text-transform:uppercase;letter-spacing:-.005em;text-shadow:0 4px 22px rgba(0,0,0,.7);text-wrap:balance}#h.title{font-size:168px;text-shadow:0 3px 0 #348EE0,0 6px 0 #2f80cb,0 9px 0 #2a72b5,0 12px 0 #235f97,0 22px 34px rgba(0,0,0,.8)}
   #s{top:40px;font:600 50px/1.24 T;color:#dbe7f0;text-shadow:0 2px 14px rgba(0,0,0,.8);text-wrap:pretty}#s span{display:inline-block}</style><div id="h"></div><div id="s"></div>`);
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => Promise.all([document.fonts.load("italic 800 100px H"), document.fonts.load("600 40px T")]));
  const out = [];
  for (const [i, c] of caps.entries()) {
    const m = await p.evaluate(([h, s, k]) => { const H = document.querySelector("#h"), S = document.querySelector("#s"); H.innerHTML = h; H.className = k || ""; S.innerHTML = s; const n = e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(q => Math.round(q.top / 20))).size; }; return {hh: H.offsetHeight, sh: S.offsetHeight, hn: n(H), sn: n(S)}; }, [tie(c.head), tie(c.sub), c.kind]);
    for (const [id, o] of [["h", "s"], ["s", "h"]]) { await p.evaluate(([a, b]) => { document.getElementById(a).style.visibility = ""; document.getElementById(b).style.visibility = "hidden"; }, [id, o]); await p.screenshot({path: `${dir}/${id}${i}.png`, omitBackground: true, clip: {x: 0, y: 0, width: 1080, height: (id === "h" ? m.hh : m.sh) + 100}}); }
    out.push(m);
  }
  fs.writeFileSync(dir + "/words.json", JSON.stringify(out));
  await p.setContent(`<style>body{margin:0;background:transparent}</style><svg width="300" height="325" viewBox="0 0 491 532" fill="#8fe9ff" fill-rule="evenodd"><path d="${mark}"/></svg>`); await p.screenshot({path: dir + "/mark.png", omitBackground: true, clip: {x: 0, y: 0, width: 300, height: 325}});
  console.log(out.map((m, i) => `${caps[i].head}: ${m.hn}+${m.sn} lines`).join("\n")); await b.close();
})();
