#!/usr/bin/env python3
"""Puts the dinners' raw and dry foods into index.html, with every value from the official UK tables.

    python3 -I tools/food/dinners.py path/to/the-download.xlsx

The foods are listed in dinner-foods.txt. The download is the same one build.py uses.
"""
import importlib.util, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("build", HERE / "build.py")
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)

known = build.tables(sys.argv[1])
rows = []
for n, line in enumerate((HERE / "dinner-foods.txt").read_text(encoding="utf-8").splitlines(), 1):
    if not line.strip() or line.startswith("#"):
        continue
    key, name, how, code, groups, like = [c.strip() for c in line.split("|")]
    found = known.get(code, [])
    if len(found) != 1:
        sys.exit(f"Line {n}: {code} is in the tables {len(found)} times")
    source, v = found[0]
    if any(x is None for x in v[:4]):
        sys.exit(f"Line {n}: {code} has no calories, protein, carbohydrate or fat")
    # kcal, protein, carbs, fat, fibre, sugars: the planner's order
    rows.append([key, name, how, code, source, [None if x is None else round(x, 1) for x in v[:6]], groups, like])

body = "const DISH_FOOD=[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n];"
page = HERE.parent.parent / "index.html"
text = page.read_text(encoding="utf-8")
text, hits = re.subn(r"const DISH_FOOD=\[\n.*?\n\];", lambda _: body, text, count=1, flags=re.S)
if hits != 1:
    sys.exit("index.html has no DISH_FOOD list to fill")
page.write_text(text, encoding="utf-8")
print(len(rows), "foods")
