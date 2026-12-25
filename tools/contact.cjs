/* Puts the support address everywhere it is needed: Report an issue in the app, the privacy page and the support page.
     node tools/contact.cjs hello@example.com
   The address becomes public, so use one made for BothPlates. */
const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");
const to = (process.argv[2] || "").trim();
if (!/^[^\s@"<>]+@[^\s@"<>]+\.[a-z]{2,}$/i.test(to)) { console.error("Give one email address:  node tools/contact.cjs hello@example.com"); process.exit(1); }
const edit = (file, f) => { const p = path.join(root, file), was = fs.readFileSync(p, "utf8"), now = f(was); if (now === was && !was.includes(to)) throw Error(file + " has no place for the address"); fs.writeFileSync(p, now); console.log("done", file); };
edit("index.html", s => s.replace(/const SUPPORT="[^"]*"/, `const SUPPORT="${to}"`));
for (const f of ["privacy.html", "support.html"]) edit(f, s => s.replace(/<a data-contact href="mailto:[^"]*">[^<]*<\/a>/g, `<a data-contact href="mailto:${to}">${to}</a>`));
