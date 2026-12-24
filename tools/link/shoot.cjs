/* Takes link.jpg from card.html. Needs Google Chrome and ImageMagick:  node tools/link/shoot.cjs */
const {execFileSync} = require("node:child_process"), path = require("node:path"), os = require("node:os"), fs = require("node:fs");
const root = path.join(__dirname, "../.."), png = path.join(os.tmpdir(), "bothplates-link.png");
const chrome = process.env.CHROME || ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => fs.existsSync(p));
execFileSync(chrome, ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=2", "--allow-file-access-from-files", "--window-size=1200,630", "--virtual-time-budget=3000", `--screenshot=${png}`, "file://" + path.join(__dirname, "card.html")], {stdio: "ignore"});
execFileSync("convert", [png, "-resize", "1200x630!", "-strip", "-interlace", "Plane", "-sampling-factor", "4:4:4", "-quality", "86", path.join(root, "link.jpg")]);
