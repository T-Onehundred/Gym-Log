#!/usr/bin/env python3
"""Makes food/uk.json from tools/food/list.txt, tools/food/more.txt and the official UK food tables.

The tables are McCance and Widdowson's Composition of Foods Integrated Dataset
2021 (CoFID), Crown copyright, used under the Open Government Licence v3.0:
https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid

    pip install openpyxl
    python3 -I tools/food/build.py path/to/the-download.xlsx
"""
import json, pathlib, re, sys
import openpyxl

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / "food" / "uk.json"


def number(cell):
    """Tr is a trace, so 0. N and blanks mean nobody measured it, so None."""
    if cell is None:
        return None
    if isinstance(cell, (int, float)):
        return float(cell)
    text = str(cell).strip().strip("()[]").strip()
    if text.lower() == "tr":
        return 0.0
    try:
        return float(text)
    except ValueError:
        return None


def tables(path):
    """code -> list of (name, [kcal, protein, carbs, fat, fibre, sugars, salt])."""
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    main = list(book["1.3 Proximates"].iter_rows(values_only=True))
    salts = list(book["1.4 Inorganics"].iter_rows(values_only=True))
    # Columns are looked up by their headings, so a changed layout fails here.
    for sheet, col, word in [(main, 9, "protein"), (main, 10, "fat"), (main, 11, "carbohydrate"),
                             (main, 12, "kcal"), (main, 16, "total sugars"), (main, 25, "aoac"),
                             (salts, 7, "sodium")]:
        if word not in " ".join(str(r[col]) for r in sheet[:3]).lower():
            sys.exit(f"Column {col} should be {word}. The spreadsheet's layout has changed.")
    # One code (13-669) is used twice in the 2021 file, so the name is part of the key.
    sodium = {(r[0], " ".join(str(r[1]).split())): number(r[7]) for r in salts[3:] if r[0]}
    foods = {}
    for r in main[3:]:
        if not r[0]:
            continue
        name = " ".join(str(r[1]).split())
        na = sodium.get((r[0], name))
        foods.setdefault(str(r[0]).strip(), []).append((name, [
            number(r[12]), number(r[9]), number(r[11]), number(r[10]), number(r[25]), number(r[16]),
            None if na is None else na * 2.5 / 1000]))
    return foods


def tidy(values):
    out = []
    for i, v in enumerate(values):
        if v is None:
            out.append(None)
            continue
        v = round(v, 0 if i == 0 else 2 if i == 6 else 1)
        out.append(int(v) if v == int(v) else v)
    return out


def split(text, mark):
    """Splits on a mark that is not inside [ ]."""
    parts, depth, word = [], 0, ""
    for ch in text:
        depth += (ch == "[") - (ch == "]")
        if ch == mark and not depth:
            parts.append(word)
            word = ""
        else:
            word += ch
    return [p.strip() for p in parts + [word] if p.strip()]


def portions(text, where):
    out = []
    # "1 slice, 1 egg 123" keeps its comma, because the first half has no weight.
    held = ""
    for bit in text.split(","):
        bit = (held + "," + bit if held else bit).strip()
        m = re.fullmatch(r"(.*\S)\s+(\d+(?:\.\d+)?)", bit)
        if not m or not re.search(r"[A-Za-z]", m[1]):
            held = bit
            continue
        held = ""
        label = (m[1][0].upper() + m[1][1:]).replace("1/2 ", "½ ").replace("1/4 ", "¼ ")
        grams = float(m[2])
        out.append([label, int(grams) if grams == int(grams) else grams])
    if held or not out:
        sys.exit(f"{where}: can't read the portions '{text}'")
    return [p for p in out if p[0] != "100 g"]


def build(xlsx):
    known = tables(xlsx)
    cats, foods, wrong = [], [], []

    def values(recipe, food):
        """One code, or several with grams of each: 16-368*170 + 13-485*280."""
        parts, ids = [], []
        for bit in recipe.replace(" ", "").split("+"):
            code, _, grams = bit.partition("*")
            found = known.get(code)
            if not found:
                wrong.append(f"{food}: no such code {code}")
                return None
            if len(found) > 1:
                word = food.split()[0].lower()
                found = [f for f in found if word in f[0].lower() or (word == "lettuce" and "watercress" in f[0].lower())]
                if len(found) != 1:
                    wrong.append(f"{food}: {code} is used twice in the tables")
                    return None
            parts.append((found[0][1], float(grams or 1)))
            ids.append(code)
        weight = sum(g for _, g in parts)
        per = [None if any(v[i] is None for v, _ in parts) else sum(v[i] * g for v, g in parts) / weight
               for i in range(7)]
        if per[0] is None or per[1] is None:
            wrong.append(f"{food}: {recipe} has no calories or protein in the tables")
            return None
        return tidy(per), "+".join(ids)

    lines = [(name, n, line) for name in ("list.txt", "more.txt")
             for n, line in enumerate((HERE / name).read_text(encoding="utf-8").splitlines(), 1)]
    cat = None
    for name, n, line in lines:
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("=="):
            cat = line[2:].strip()
            if cat not in cats:
                if name != "list.txt":
                    sys.exit(f"{name} line {n}: no heading '{cat}' in list.txt")
                cats.append(cat)
            continue
        m = re.fullmatch(r"([^(\[]+?)\s*(?:\(([^)]*)\))?\s*\[([^\]]*)\]\s*(ml)?\s*:\s*(.+)", line)
        if not m:
            sys.exit(f"{name} line {n}: can't read '{line[:60]}'")
        food = {"n": m[1], "c": cats.index(cat)}
        if name == "more.txt":
            food["x"] = 1  # only shown when it is searched for
        if m[2]:
            food["a"] = [a.strip() for a in m[2].split(",") if a.strip()]
        if m[4]:
            food["u"] = "ml"
        food["p"] = portions(m[3], m[1])
        food["v"] = []
        for var in split(m[5], ";"):
            v = re.fullmatch(r"(.*?\S)\s+(\d\d-\d+[\d\-*+ .]*?)\s*(?:\[([^\]]*)\])?", var)
            if not v:
                sys.exit(f"{name} line {n}: can't read '{var}'")
            got = values(v[2], m[1])
            if not got:
                continue
            entry = {"l": v[1], "id": got[1], "per": got[0]}
            if v[3]:
                entry["p"] = portions(v[3], m[1])
            food["v"].append(entry)
        foods.append(food)
    if wrong:
        sys.exit("\n".join(wrong))
    names = [f["n"] for f in foods]
    twice = {n for n in names if names.count(n) > 1}
    if twice:
        sys.exit(f"Listed twice: {', '.join(sorted(twice))}")
    return {"v": 1, "src": "CoFID 2021", "cats": cats, "foods": foods}


if __name__ == "__main__":
    data = build(sys.argv[1])
    body = ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in data["foods"])
    head = json.dumps({k: data[k] for k in ("v", "src", "cats")}, ensure_ascii=False)
    OUT.write_text(head[:-1] + ',"foods":[\n' + body + "\n]}\n", encoding="utf-8")
    print(len(data["foods"]), "foods,", sum(len(f["v"]) for f in data["foods"]), "variations,",
          OUT.stat().st_size // 1024, "KB")
