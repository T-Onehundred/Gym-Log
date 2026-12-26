# What the start screen needs from the logo and the room:  python3 tools/start/make.py      (needs numpy, opencv-python, pillow, scipy, svgpathtools and mapbox-earcut)
#   1. nHalves, the BP mark as two solid halves: rings of points, and the triangles that fill them. Printed, for index.html.
#   2. POSE, where the sign hangs on the wall. Printed, for index.html. Only changes if the room does.
#   3. night-ice/wall-*.webp (and night/, which has to hold the same names): the wall with no sign on it, for each corner of the gym, so there is somewhere for it to land.
import json, math, os
import cv2, numpy as np, mapbox_earcut as earcut
from PIL import Image
from scipy.optimize import least_squares
from svgpathtools import parse_path
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "")

# ---- 1. the logo. 0,0 is the middle, and it is 2 high.
def ring(sub):
    p = []
    for s in sub:
        a = (s.start.real, s.start.imag)
        if not p or math.dist(a, p[-1]) > .5: p.append(a)
    if math.dist(p[0], p[-1]) < .5: p.pop()
    side = lambda a, b, c: abs((a[0] - b[0]) * (c[1] - a[1]) - (a[1] - b[1]) * (c[0] - a[0])) > 1
    return [a for i, a in enumerate(p) if side(a, p[i - 1], p[(i + 1) % len(p)])]
at = lambda p: ((p[0] - 245) / 266, (266 - p[1]) / 266)
subs = [ring(s) for s in parse_path(json.load(open(R + "brand/identity.json"))["symbol"]).continuous_subpaths()]
out = []
for part in (subs[:3], subs[3:]):  # B and its two windows, then P and its one
    rings = []
    for i, p in enumerate(part):
        q = [at(a) for a in p]; area = sum(q[j - 1][0] * q[j][1] - q[j][0] * q[j - 1][1] for j in range(len(q)))
        rings.append([[round(x, 4), round(y, 4)] for x, y in (q[::-1] if (area > 0) != (i == 0) else q)])  # the solid is always on the left
    v = np.array([a for r in rings for a in r]); t = []
    for a, b, c in earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1, 3):
        A, B, C = v[a], v[b], v[c]; up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; t += [int(a), int(b), int(c)] if up else [int(a), int(c), int(b)]
    out.append({"r": rings, "t": t})
print("nHalves =", json.dumps(out, separators=(",", ":")))

# ---- 2. six corners of the sign, measured in the 440 x 956 picture. The wall runs away to the right, and the camera is 608 back at a height of 450.
seen = np.array([(57.4, 263.2), (104.4, 273.3), (109.9, 282.5), (126, 308.2), (131.4, 316.8), (65.4, 374.6)])
mark = np.array([at(p) for p in [(69, 0), (330, 0), (365, 40), (455, 160), (491, 202), (106, 532)]])
along = np.array([766, 0, -608.]); along /= np.linalg.norm(along)
def shown(p):
    c, s = math.cos(p[0]), math.sin(p[0]); q = mark @ np.array([[c, s], [-s, c]]); P = np.array([p[2], p[3], -1700]) + p[1] * (q[:, :1] * along + q[:, 1:] * np.array([0, 1., 0]))
    return np.stack([220 - 608 * P[:, 0] / P[:, 2], 450 + 608 * P[:, 1] / P[:, 2]], 1)
fit = least_squares(lambda p: (shown(p) - seen).ravel(), [-.1, 150, -350, 350])
print("POSE =", [round(float(a), 4) for a in fit.x], " furthest corner is out by", round(float(np.abs(fit.fun).max()), 2), "points")

# ---- 3. the bare wall
X0, Y0, X1, Y1 = [int(a * 1.75) for a in (14, 236, 160, 404)]
for n in ("bench", "curl", "hack2", "incline", "tower"):
    off = cv2.imread(f"{R}night-ice/{n}-off.webp"); g = off.astype(float); box = np.zeros(off.shape[:2], np.uint8); box[Y0:Y1, X0:X1] = 1
    navy = ((g[..., 0] - g[..., 2]) > 9).astype(np.uint8) * box  # an unlit sign is the only dark blue thing on the wall
    _, l, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(navy, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))
    if n == "hack2": l[Y1 - 100:, X0 + 190:] = 0
    sign = np.isin(l, [i for i in range(1, len(st)) if st[i, 4] > 150]).astype(np.uint8); area = cv2.dilate(sign, np.ones((41, 41), np.uint8))
    # the wall is one smooth grey, so work that out from around the sign and lay it over the sign and its shadow
    yy, xx = np.mgrid[0:off.shape[0], 0:off.shape[1]]; X, Y = (xx - 150) / 150, (yy - 560) / 150; B = np.stack([np.ones_like(X), X, Y, X * Y, X * X, Y * Y], -1)
    ok = (box > 0) & (area == 0) & (np.ptp(g, axis=2) < 9) & (g.mean(2) > 42)
    for _ in range(5): grey = B @ np.linalg.lstsq(B[ok], g[ok], rcond=None)[0]; ok &= np.abs(g - grey).max(2) < 7
    grey += np.random.default_rng(1).normal(0, 1.1, off.shape[:2])[..., None]
    keep = np.zeros_like(sign)  # the lat bar hangs in front of the sign
    if n == "tower": cv2.fillPoly(keep, [np.array([(0, 118), (28, 52), (44, 45), (128, -4), (170, -4), (52, 66), (43, 72), (12, 146), (0, 146)]) + (X0, Y0)], 1)
    a = cv2.GaussianBlur(cv2.dilate(sign, np.ones((29, 29), np.uint8)).astype(np.float32), (0, 0), 5) * (1 - cv2.GaussianBlur(keep.astype(np.float32), (0, 0), .8))  # soft edges, so nothing else on the wall is doubled
    im = np.dstack([grey[..., ::-1], a * 255]).clip(0, 255).astype(np.uint8)[Y0:Y1, X0:X1]
    for d in ("night-ice", "night"): Image.fromarray(im, "RGBA").save(f"{R}{d}/wall-{n}.webp", quality=82, alpha_quality=90)
    print(n, os.path.getsize(f"{R}night-ice/wall-{n}.webp"), "bytes")
