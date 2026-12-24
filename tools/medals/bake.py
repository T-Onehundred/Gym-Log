# Carves medals. From the root of the repo:
#   python3 -m http.server 8126 &
#   python3 tools/medals/bake.py OUT [KEY ...]      (all 18 if no key is given; about a minute each)
#   python3 tools/medals/pack.py OUT medals
import sys,base64,io,re
from playwright.sync_api import sync_playwright
from PIL import Image
out=sys.argv[1]; keys=sys.argv[2:] or re.search(r"KEYS='([^']+)'",open('tools/medals/pack.py').read()).group(1).split()
with sync_playwright() as p:
    for k in keys:
        b=p.chromium.launch(args=['--js-flags=--max-old-space-size=8000']); pg=b.new_page(); pg.set_default_timeout(600000); pg.goto('http://127.0.0.1:8126/tools/medals/bake.html')
        u=pg.evaluate("k=>bake(k,1024,4)",k); b.close(); Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('L').save(f'{out}/{k}.png'); print(k)
