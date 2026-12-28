/* The pictures an iPhone shows while it starts the app from the Home Screen:   node tools/launch/make.cjs      (needs playwright, Chrome and opencv-python)
   An iPhone draws nothing of its own there but white, and it only takes a picture that is exactly as big as its screen, so there is one for each size of iPhone.
   Each is a photograph of #first, the first thing in index.html, so the picture, the page and the start screen are one and the same. Run it again if #first changes. */
const {chromium} = require("playwright"), {readFileSync, writeFileSync} = require("node:fs"), {join} = require("node:path"), {execFileSync} = require("node:child_process");
const root = join(__dirname, "..", ".."), html = readFileSync(join(root, "index.html"), "utf8");
const first = /<div id="first"[\s\S]*?<\/svg><\/div>/.exec(html)[0].replace("var(--nvh,100%)", "100%");
const SIZES = [...html.matchAll(/href="launch\/(\d+)x(\d+)-(\d)\.png"/g)].map(m => m.slice(1).map(Number));
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROME || "/usr/bin/google-chrome"});
  for (const [w, h, d] of SIZES) {
    const p = await b.newPage({viewport: {width: w, height: h}, deviceScaleFactor: d}), f = join(root, "launch", `${w}x${h}-${d}.png`);
    await p.setContent(`<!DOCTYPE html><html style="background:#000"><body style="margin:0">${first}`);
    writeFileSync(f, await p.screenshot({type: "png"})); await p.close();
    /* Chrome speckles a glow to hide its steps, and speckle is all a PNG would then be made of. Away from the logo it is smoothed out again: a tenth of the size. */
    execFileSync("python3", ["-c", "import sys,cv2,numpy as np;f=sys.argv[1];i=cv2.imread(f);n=cv2.dilate((i.max(2)>120).astype('uint8'),np.ones((9,9)));m=cv2.medianBlur(cv2.medianBlur(i,5),5);cv2.imwrite(f,np.where(n[...,None]>0,i,m),[cv2.IMWRITE_PNG_COMPRESSION,9])", f]);
    console.log(f.slice(root.length + 1));
  }
  await b.close();
})();
