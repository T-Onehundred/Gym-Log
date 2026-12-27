#!/usr/bin/env python3
"""Turns what film.cjs and words.cjs made into the tutorial.   python3 tools/tutorial/cut.py <folder> out.mp4   or   ... --still 90,400 stills/
The camera, the finger, the spotlight and the words are all added here, so any of them can change without filming again."""
import json, os, subprocess, sys
import cv2, numpy as np

D = sys.argv[1]; F = json.load(open(D + "/film.json")); W, H, FPS = 1080, 1920, F["fps"]
AW, AH, SH, N = F["w"], F["h"], F["sharp"], F["frames"]; LOG = F["log"]; MID = 1165; TOP = 386
of = lambda k: [e for e in LOG if e["k"] == k]
ease = lambda u: 0 if u <= 0 else 1 if u >= 1 else (4 * u ** 3 if u < .5 else 1 - (-2 * u + 2) ** 3 / 2)
out = lambda u: 0 if u <= 0 else 1 if u >= 1 else 1 - (1 - u) ** 3

# ---- the camera: where it is on every frame ----
cam = np.zeros((N + 1, 3)); cams = of("cam"); cur = np.array([cams[0]["s"], cams[0]["y"], cams[0]["x"]], float); frm = cur.copy(); ev = None; k = 0
for f in range(N + 1):
    while k < len(cams) and cams[k]["f"] <= f:
        ev = cams[k]; frm = cur.copy(); k += 1
    to = np.array([ev["s"], ev["y"], ev["x"]], float); u = 1 if ev["d"] <= 0 else ease((f - ev["f"]) / (ev["d"] * FPS)); cur = frm + (to - frm) * u; cam[f] = cur

# ---- still things ----
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
glow = np.exp(-(((xx - 540) / 620) ** 2 + ((yy - 1050) / 900) ** 2)); rng = np.random.default_rng(1)
BG = np.clip(np.stack([10 + 34 * glow, 7 + 20 * glow, 5 + 9 * glow], -1) + rng.normal(0, .9, (H, W, 1)), 0, 255).astype(np.uint8)
FADE = np.clip((yy[:, 0] - (TOP - 40)) / 120, 0, 1); FADE = (FADE * FADE * (3 - 2 * FADE))[:, None].astype(np.float32)
cw, ch, rad = round(AW * SH), round(AH * SH), round(47 * SH)
def rounded(w, h, r, x0=0, y0=0, x1=None, y1=None):
    m = np.zeros((h, w), np.uint8); x1 = w if x1 is None else x1; y1 = h if y1 is None else y1; r = int(min(r, (x1 - x0) / 2, (y1 - y0) / 2))
    cv2.rectangle(m, (x0 + r, y0), (x1 - r - 1, y1 - 1), 255, -1); cv2.rectangle(m, (x0, y0 + r), (x1 - 1, y1 - r - 1), 255, -1)
    for c in ((x0 + r, y0 + r), (x1 - r - 1, y0 + r), (x0 + r, y1 - r - 1), (x1 - r - 1, y1 - r - 1)): cv2.circle(m, c, r, 255, -1, cv2.LINE_AA)
    return m
PAD = 30; body = np.zeros((ch + PAD * 2, cw + PAD * 2), np.uint8); body[PAD:-PAD, PAD:-PAD] = rounded(cw, ch, rad)
e = 9; edge = cv2.subtract(rounded(cw + PAD * 2, ch + PAD * 2, rad + e, PAD - e, PAD - e, cw + PAD + e, ch + PAD + e), body)

def load(path):
    i = cv2.imread(path, cv2.IMREAD_UNCHANGED); return i[..., :3].astype(np.float32), i[..., 3:].astype(np.float32) / 255
caps = of("cap"); words = json.load(open(D + "/words.json")); spr = [(load(f"{D}/h{i}.png"), load(f"{D}/s{i}.png")) for i in range(len(caps))]
def put(img, sp, x, y, a):
    c, al = sp; h, w = al.shape[:2]; x, y = int(round(x)), int(round(y)); X0, Y0, X1, Y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if a <= .004 or X1 <= X0 or Y1 <= Y0: return
    q = al[Y0 - y:Y1 - y, X0 - x:X1 - x] * a; z = img[Y0:Y1, X0:X1]; z[:] = np.clip(z * (1 - q) + c[Y0 - y:Y1 - y, X0 - x:X1 - x] * q + .5, 0, 255).astype(np.uint8)

# ---- the finger: a soft disc of light with a bright rim ----
def disc(r, press):
    s = 4; n = int(r * 2 + 60); g = np.hypot(*(np.mgrid[0:n * s, 0:n * s].astype(np.float32) / s - n / 2)); inner = np.clip(r - g, 0, 1) * (.26 + .34 * press); rim = np.clip(3.2 - abs(g - r + 2), 0, 1) * .95; halo = np.exp(-np.maximum(0, g - r) / 11) * .30 * (g > r - 1)
    a = np.clip(np.maximum(np.maximum(inner, rim), halo), 0, 1); a = cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)[..., None]; c = np.zeros((n, n, 3), np.float32); c[:] = (255, 244, 226); return c, a
DISC = [disc(46 - 9 * i / 6, i / 6) for i in range(7)]
taps = of("tap"); IN, OUTF = 15, 12
def finger(f):
    """app x, y, how far pressed, how visible, seconds since it touched"""
    for i, t in enumerate(taps):
        a, p = t["f"] - IN, (t["f"], t["f"] + 4); near = i and t["f"] - taps[i - 1]["f"] < 34; nxt = i + 1 < len(taps) and taps[i + 1]["f"] - t["f"] < 34
        end = taps[i + 1]["f"] - 9 if nxt else p[1] + OUTF + 4
        if near: a = t["f"] - 9
        if not a <= f < end: continue
        x, y, v = t["x"], t["y"], 1.0
        if f < p[0]:
            u = out((f - a) / (p[0] - a))
            if near: x0, y0 = taps[i - 1]["x"], taps[i - 1]["y"]
            else: x0, y0 = x + (46 if x < 250 else -46), y + 74; v = min(1, (f - a) / 7)
            x, y = x0 + (x - x0) * u, y0 + (y - y0) * u
        elif f > p[1] + 4 and not nxt: v = max(0, 1 - (f - p[1] - 4) / OUTF)
        pr = min(1, max(0, (f - p[0] + 2) / 2)) if f <= p[1] else max(0, 1 - (f - p[1]) / 5)
        return x, y, pr, v, f - p[0]

spots = of("spot")
def spot(f):
    a, r = 0., None
    for i, s in enumerate(spots):
        if s["f"] > f: break
        u = min(1, (f - s["f"]) / 9); a, r = (u, s["r"]) if s["r"] else (1 - u, spots[i - 1]["r"])
    return a, r

cutsat = [e["f"] for e in of("cut")]; memo = {}
have = sorted(int(x[:-4]) for x in os.listdir(D + "/f"))
def frame(f):
    if F["quick"]: f = max([h for h in have if h <= f] or have[:1])
    return cv2.imread(f"{D}/f/{f:05d}.jpg")
def stage(f):
    s, y, x = cam[f]; k = s / SH; M = np.array([[k, 0, 540 - x * s], [0, k, MID - y * s]], np.float32); key = tuple(M.ravel().round(3))
    if memo.get("key") != key:
        P = M.copy(); P[:, 2] -= PAD * k; fl = cv2.INTER_AREA if k < .6 else cv2.INTER_LINEAR
        m = cv2.warpAffine(body, P, (W, H), flags=fl).astype(np.float32) / 255 * FADE; g = cv2.warpAffine(edge, P, (W, H), flags=fl).astype(np.float32) / 255 * FADE
        lit = np.array([84, 66, 52], np.float32); base = np.clip(BG * (1 - g[..., None]) + lit * g[..., None], 0, 255).astype(np.uint8); memo.update(key=key, m=m, base=base)
    img = cv2.warpAffine(frame(f), M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a, r = spot(f)
    if a > 0:
        a = ease(a); X0, Y0, X1, Y1 = r[0] * s + M[0, 2], r[1] * s + M[1, 2], (r[0] + r[2]) * s + M[0, 2], (r[1] + r[3]) * s + M[1, 2]; g = 10 * (1 - a); X0, Y0, X1, Y1 = (int(round(v)) for v in (X0 - g, Y0 - g, X1 + g, Y1 + g)); R = min(30, (Y1 - Y0) / 2)
        hole = rounded(W, H, R, max(3, X0), Y0, min(W - 3, X1), Y1); ring = cv2.subtract(rounded(W, H, R + 5, max(0, X0 - 5), Y0 - 5, min(W, X1 + 5), Y1 + 5), hole).astype(np.float32) / 255 * a
        w = 1 - .66 * a * (1 - hole.astype(np.float32) / 255); img = cv2.blendLinear(img, np.zeros_like(img), w, 1 - w); tint = np.empty_like(img); tint[:] = (253, 239, 150); img = cv2.blendLinear(img, tint, 1 - ring, ring)
    return cv2.blendLinear(memo["base"], img, 1 - memo["m"], memo["m"]), M, s
last = None
def draw(f, chain=True):
    global last
    img, M, s = stage(f)
    c = [q for q in cutsat if q <= f < q + 9]
    if c and c[-1] > 0:
        if last is None or last[0] != c[-1]: last = (c[-1], stage(c[-1] - 1)[0])
        u = ease((f - c[-1] + 1) / 10); img = cv2.addWeighted(last[1], 1 - u, img, u, 0)
    t = finger(f)
    if t:
        x, y, pr, v, since = t; X, Y = x * s + M[0, 2], y * s + M[1, 2]
        if 0 <= since < 15:
            u = since / 15; ov = img.copy(); cv2.circle(ov, (int(X * 8), int(Y * 8)), int((40 + 74 * out(u)) * 8), (253, 239, 170), 5, cv2.LINE_AA, 3); img = cv2.addWeighted(ov, .75 * (1 - u) * v, img, 1 - .75 * (1 - u) * v, 0)
        d = DISC[int(round(pr * 6))]; n = d[1].shape[0]; put(img, d, X - n / 2, Y - n / 2, v)
    i = max([j for j, q in enumerate(caps) if q["f"] <= f] or [-1])
    for j in (i - 1, i):
        if j < 0: continue
        a = f - caps[j]["f"]; b = f - caps[j + 1]["f"] if j + 1 < len(caps) else -1; y = 84
        ga = 1 if caps[j]["f"] == 0 else out((a - 4) / 9); gb = 1 if caps[j]["f"] == 0 else out((a - 8) / 9); off = 0
        if b >= 0: q = 1 - min(1, b / 5); ga *= q; gb *= q; off = -16 * (1 - q)
        put(img, spr[j][0], 0, y - 40 + 26 * (1 - ga if b < 0 else 0) + off, ga); put(img, spr[j][1], 0, y - 40 + words[j]["hh"] + 18 + 22 * (1 - gb if b < 0 else 0) + off, gb)
    n = N - f
    if n < 1: pass
    return img

def extras(to):
    """the words as text, a poster to show while the film loads, and the small picture on the Today card"""
    ch_, now = [], None
    for e in LOG:
        if e["k"] == "chapter" and e["id"] != "end": now = {"t": round(e["f"] / FPS, 2), "name": e["name"], "lines": []}; ch_.append(now)
        elif e["k"] == "cap": now["lines"].append([e["head"], e["sub"]])
    json.dump({"secs": round(N / FPS, 2), "chapters": ch_}, open(to + "/steps.json", "w"), ensure_ascii=False, indent=1)
    p = draw(50); cv2.imwrite(to + "/poster.webp", cv2.resize(p, (720, 1280), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 72])
    a = frame(50); w = a.shape[1]; k = int(w * .46); x, y = int(w * .02), int(w * .5); cv2.imwrite(to + "/thumb.webp", cv2.resize(a[y:y + k, x:x + k], (174, 174), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])

if "--extras" in sys.argv: extras(sys.argv[2])
elif "--still" in sys.argv:
    a = sys.argv.index("--still"); fs = [int(x) for x in sys.argv[a + 1].split(",")]; o = sys.argv[a + 2]; os.makedirs(o, exist_ok=True)
    for f in fs: cv2.imwrite(f"{o}/{f:05d}.jpg", draw(min(f, N - 1)), [1, 90])
else:
    to = sys.argv[2]; wav = D + "/sound.wav"; tmp = to + ".tmp.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *(["-i", wav] if os.path.exists(wav) else []), "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", os.environ.get("PRESET", "veryfast"), "-crf", os.environ.get("CRF", "30"), "-profile:v", "high", "-level", "4.1", "-g", "60", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", *(["-af", "acompressor=threshold=-30dB:ratio=2.5:attack=2:release=140:makeup=5dB,alimiter=limit=0.7", "-c:a", "aac", "-b:a", "80k", "-shortest"] if os.path.exists(wav) else []), "-movflags", "+faststart", "-map_metadata", "-1", tmp]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(N): ff.stdin.write(cv2.cvtColor(draw(f), cv2.COLOR_BGR2RGB).tobytes())
    ff.stdin.close()
    if ff.wait(): sys.exit("ffmpeg failed")
    os.replace(tmp, to); print(to, os.path.getsize(to))
