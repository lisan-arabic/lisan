"""Остров «Большой край» 16×16 км: рельеф, реки, озёра, единая сеть дорог, места. Пишет assets/w-island.bin и снимок карты.
Координаты игры: x растёт на запад, z на север. В описании ниже пары (восток, север) в километрах."""
import ctypes, sys, struct, json
import numpy as np
from PIL import Image, ImageDraw
C = ctypes.CDLL('/tmp/core.so'); F = np.ctypeslib.ndpointer
C.erode.argtypes = [F(np.float32), F(np.float32), ctypes.c_int, ctypes.c_float, ctypes.c_int]
C.slump.argtypes = [F(np.float32), F(np.float32), ctypes.c_int, ctypes.c_float, ctypes.c_int]
C.route.argtypes = [F(np.float32), F(np.float32), F(np.uint8), ctypes.c_int, ctypes.c_float, ctypes.c_int, ctypes.c_int, ctypes.c_float, ctypes.c_float, ctypes.c_float, F(np.int32)]
N = 513; S = 16000; D = S / (N - 1); ax = np.arange(N) * D - S / 2
X, Z = np.meshgrid(ax, ax); E, No = -X / 1000, Z / 1000
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def noise(seed, fx, fy=None, ox=0, oy=0):
    fy = fy or fx; r = np.random.default_rng(seed); T = r.random((256, 256)) * 2 * np.pi; gx, gy = np.cos(T), np.sin(T)
    u, v = (E + 20 + ox) * fx, (No + 20 + oy) * fy; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; q = lambda t: t ** 3 * (t * (6 * t - 15) + 10)
    g = lambda di, dj: gx[(j + dj) % 256, (i + di) % 256] * (a - di) + gy[(j + dj) % 256, (i + di) % 256] * (b - dj)
    A, B = q(a), q(b); return 1.5 * ((g(0, 0) * (1 - A) + g(1, 0) * A) * (1 - B) + (g(0, 1) * (1 - A) + g(1, 1) * A) * B)
fbm = lambda s, f, n, k=.5: sum(noise(s + i, f * 2 ** i) * k ** i for i in range(n))
def ridge(s, f, n):
    t, a, w = 0, .5, 1
    for i in range(n): q = (1 - np.abs(noise(s + i, f * 2 ** i))) ** 2 * w; w = np.clip(q * 1.6, 0, 1); t = t + q * a; a *= .5
    return t
def seg(pts):  # расстояние до ломаной и параметр
    d = np.full(E.shape, 1e9); val = np.zeros(E.shape)
    for (a, b, ha), (c, e, hb) in zip(pts, pts[1:]):
        L = (c - a) ** 2 + (e - b) ** 2; t = np.clip(((E - a) * (c - a) + (No - b) * (e - b)) / L, 0, 1); q = np.hypot(E - a - t * (c - a), No - b - t * (e - b)); m = q < d; d = np.where(m, q, d); val = np.where(m, ha + t * (hb - ha), val)
    return d, val
box = lambda e, n, we, wn: np.maximum(np.abs(E - e) - we, np.abs(No - n) - wn)
# --- берег
coast = 7.45 + .3 * fbm(3, .35, 4)
R = (np.abs(E) ** 3 + np.abs(No) ** 3) ** (1 / 3); shore = coast - R
bay = lambda e, n, r: (np.hypot(E - e, No - n) - r) * .8 + .28 * r * fbm(8 + int(r * 10), .9, 4)
shore = np.minimum(shore, bay(-5.6, -6.3, 1.5)); shore = np.minimum(shore, bay(7.5, -.2, 1.0)); shore = np.minimum(shore, bay(3.1, -7.3, .95)); shore = np.minimum(shore, bay(-7.5, 3.4, 1.0))
# --- горы
d1, v1 = seg([(-6.0, 1.3, 430), (-4.3, 1.7, 620), (-2.1, 1.5, 560), (.2, 2.0, 820), (2.0, 2.9, 900), (4.0, 2.9, 700), (5.4, 4.2, 480)])
d2, v2 = seg([(2.0, 2.9, 860), (1.6, 4.4, 980), (2.6, 5.5, 520)]); d3, v3 = seg([(-4.3, 1.7, 500), (-5.2, 3.4, 420)]); d4, v4 = seg([(4.0, 2.9, 600), (4.9, 1.2, 380)])
wob = 1 + .22 * fbm(21, .8, 3)
prof = lambda d, v, w: v * np.exp(-(d * wob / w) ** 1.55)
M = np.maximum.reduce([prof(d1, v1, 1.15), prof(d2, v2, 1.0), prof(d3, v3, .8), prof(d4, v4, .8)])
hills = 26 + 42 * (fbm(31, .55, 4) * .5 + .35); H = hills * sm(0, 1.6, shore) + 6
PASS = [[(-2.75, -.6), (-2.9, .5), (-3.25, 1.4), (-2.9, 2.3), (-3.3, 3.2), (-3.7, 4.0)], [(.95, -.4), (1.25, .7), (.95, 1.7), (.8, 2.6), (.5, 3.4), (.55, 4.4), (.9, 5.4), (1.4, 6.3)], [(3.3, -.6), (3.45, .7), (3.1, 1.7), (3.3, 2.7), (3.1, 3.7), (3.7, 4.7), (3.9, 6.0)]]
for P in PASS: d, _ = seg([(a, b, 0) for a, b in P]); M = M * (1 - .74 * np.exp(-(d / .42) ** 2) - .12 * np.exp(-(d / .9) ** 2))
RING = [(-3.45, -5.3), (-4.9, -4.2), (-5.9, -2.2), (-6.3, -.7), (-7.0, .6), (-6.9, 2.0), (-6.1, 3.5), (-4.6, 4.85), (-3.7, 5.75), (-2.75, 5.75), (-1.4, 6.3), (1.4, 6.45), (4.0, 6.2), (5.6, 5.3), (6.7, 4.1), (6.85, 2.9), (6.45, 1.6), (5.9, .2), (6.2, -1.2), (6.05, -2.6)]
d, _ = seg([(a, b, 0) for a, b in RING]); M = M * (1 - .9 * np.exp(-(d / .6) ** 2))
mk = sm(40, 420, M); H = H + M * (.52 + .78 * ridge(41, .62, 6)) * (.55 + .45 * mk) + mk * 30 * fbm(51, 2.2, 4)
H = np.where(shore < .55, 2.2 + (H - 2.2) * sm(-.02, .55, shore), H); H = np.where(shore < 0, -14 * sm(0, .35, -shore) - .5, H)
# --- города на ровных площадках
CITY = [('Каменград', -1.2, -4.25, 2.55, 2.45, 9), ('Белый Мыс', 5.0, -3.7, 1.35, 1.45, 8), ('Верхний Яр', -3.7, 4.85, 1.2, 1.15, 96)]
K = np.ones_like(H)
for _, e, n, we, wn, y in CITY:
    b = box(e, n, we, wn) + .12 * noise(61, 1.6); k = 1 - sm(0, .75, b); land = sm(.0, .12, shore); yy = y + 5 * noise(62, .7) * (1 if y < 100 else 2.4); H = np.where(land > 0, H + (yy - H) * k * land, H); K *= 1 - k
# --- озёра и река
LAKE = [(-.75, 5.35, .40), (2.75, -.75, .36), (-5.0, -.35, .42), (4.75, 3.35, .25)]; L2 = []
for e, n, r in LAKE:
    y = round(float(np.percentile(H[np.hypot(E - e, No - n) < r + .15], 22)), 1); y = max(y, 6); L2.append((e, n, r, y))
    q = np.hypot(E - e, No - n) * (1 + .18 * noise(71, 2.3)); k = 1 - sm(r, r + .55, q); H = H + (np.maximum(y + 2.5, np.minimum(H, y + 14)) - H) * k; H = np.where(q < r, y - 7 * sm(r, r * .55, q) + .0, H); H = np.where((q >= r) & (q < r + .12), np.maximum(H, y + 2.2 * (q - r) / .12), H); K *= sm(r + .1, r + .4, q)
K = (K * sm(.05, .6, shore)).astype(np.float32); H = H.astype(np.float32).copy()
C.erode(H, K, N, D, 420000); C.slump(H, K, N, 1.05 * D, 12)
LAKE = L2; print('озёра', LAKE)
RIV = [(.55, 1.05), (.95, .55), (1.25, .1), (1.75, -.35), (2.05, -1.2), (2.0, -2.1), (2.35, -3.1), (2.3, -4.2), (2.75, -5.2), (2.8, -6.2), (3.0, -6.95)]
def spline(P, step):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        n = max(1, int(np.ceil(np.linalg.norm(Q[i + 1] - Q[i]) / step)))
        for t in np.arange(n) / n: o.append(.5 * (2 * Q[i] + (Q[i + 1] - Q[i - 1]) * t + (2 * Q[i - 1] - 5 * Q[i] + 4 * Q[i + 1] - Q[i + 2]) * t * t + (3 * Q[i] - Q[i - 1] - 3 * Q[i + 1] + Q[i + 2]) * t ** 3))
    o.append(P[-1]); return np.array(o)
def at(A, x, z):
    u, v = np.clip((np.asarray(x) + S / 2) / D, 0, N - 1.001), np.clip((np.asarray(z) + S / 2) / D, 0, N - 1.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    return A[j, i] * (1 - a) * (1 - b) + A[j, i + 1] * a * (1 - b) + A[j + 1, i] * (1 - a) * b + A[j + 1, i + 1] * a * b
rv = spline(RIV, .03); rx, rz = -rv[:, 0] * 1000, rv[:, 1] * 1000; rh = at(H, rx, rz) - 3; rh = np.minimum.accumulate(rh); rh = np.maximum(rh, .15)
for _ in range(60): rh[1:-1] = np.minimum(rh[1:-1], (rh[:-2] + rh[2:]) / 2 + .02)
rh = np.minimum.accumulate(rh)
# долина реки
dr = np.full(H.shape, 1e9); hr = np.zeros(H.shape)
for x, z, h in zip(rx, rz, rh): q = np.hypot(X - x, Z - z); m = q < dr; dr = np.where(m, q, dr); hr = np.where(m, h, hr)
bank = hr + 2.5 + np.maximum(0, dr - 30) * (.10 + .55 * sm(60, 300, hr)); H = np.minimum(H, bank).astype(np.float32)
# --- сеть дорог: один граф клеток 62,5 м
n2 = 257; cell = S / (n2 - 1); Hc = H[::2, ::2].copy(); Ec, Nc = E[::2, ::2], No[::2, ::2]
ban = np.zeros((n2, n2), np.float32); ban[(Hc < 2.5) | (shore[::2, ::2] < .28)] = 1e7
for e, n, r, y in LAKE: ban[np.hypot(Ec - e, Nc - n) < r + .1] = 1e7
ban[dr[::2, ::2] < 90] += 2; ban[Hc > 560] += 2
edge = np.zeros((n2, n2), np.uint8); kind = {}; DX = [1, 1, 0, -1, -1, -1, 0, 1]; DY = [0, 1, 1, 1, 0, -1, -1, -1]
cid = lambda e, n: int(round((n * 1000 + S / 2) / cell)) * n2 + int(round((-e * 1000 + S / 2) / cell))
def near(c):  # ближайшая разрешённая клетка
    if ban.flat[c] < 1e6: return c
    y, x = divmod(c, n2); q = (np.arange(n2)[:, None] - y) ** 2 + (np.arange(n2)[None] - x) ** 2; return int(np.argmin(np.where(ban < 1e6, q, 1e9)))
total = 0
def road(k, pts, g=.07, reuse=.95, straight=.25, snap=True):
    out = np.zeros(200000, np.int32); cs = [near(cid(*p)) for p in pts]
    if snap and kind:  # концы и точки пути липнут к готовой дороге ближе 400 м
        V = np.array(sorted({a for q in kind for a in q})); cs = [int(V[i]) if (d := np.hypot(V % n2 - c % n2, V // n2 - c // n2))[i := int(np.argmin(d))] < 6.5 else c for c in cs]
    for a, b in zip(cs, cs[1:]):
        if a == b: continue
        m = C.route(Hc, ban, edge, n2, cell, a, b, g, reuse, straight, out); assert m, ('нет пути', k, a, b)
        p = out[:m][::-1]
        for u, v in zip(p, p[1:]):
            d = [i for i in range(8) if v - u == DY[i] * n2 + DX[i]][0]; edge.flat[u] |= 1 << d; edge.flat[v] |= 1 << ((d + 4) % 8); q = (min(u, v), max(u, v)); kind[q] = min(kind.get(q, 9), k)
HW, AV, RD, MT, GR = 0, 1, 2, 3, 4
# проспекты городов
def grid(k, es, ns, j, s):  # внутренние улицы тянутся от края до края
    r = np.random.default_rng(s); P = [[(e + r.uniform(-j, j), n + r.uniform(-j, j)) for e in es] for n in ns]
    for row in P: road(k, row, .5, .6, .05, False)
    for q in zip(*P): road(k, q, .5, .6, .05, False)
grid(AV, [-3.45, -2.45, -1.2, -.05, 1.05], [-6.35, -5.3, -4.25, -3.1, -2.0], .13, 5); grid(AV, [4.0, 5.0, 6.05], [-4.8, -3.7, -2.6], .1, 6); grid(RD, [-4.6, -3.7, -2.75], [3.95, 4.85, 5.75], .1, 7)
grid(RD, [-2.95, -1.85, -.62, .5], [-5.85, -4.75, -3.7, -2.55], .06, 8); grid(RD, [4.5, 5.55], [-4.25, -3.15], .06, 9); grid(RD, [-4.15, -3.2], [4.4, 5.3], .06, 10)
# Великое кольцо, перевалы, предгорья, грунтовки
road(HW, RING, .05); road(HW, [(4.0, -4.8), (3.5, -5.9), (2.6, -6.0), (1.05, -6.35)], .05); road(HW, [(1.05, -3.1), (4.0, -3.7)], .05)
road(RD, [(-6.3, -.7), (-5.6, -.9), (-4.0, -.6), (-2.75, -.6), (-2.0, -1.1), (-1.2, -2.0)], .07); road(RD, [(-1.2, -2.0), (-.3, -.7), (.95, -.4), (2.1, -1.5), (3.3, -.6), (4.6, -.2), (5.9, .2)], .07)
for P in PASS: road(MT, P, .1, .95, .06)
road(RD, [(-2.75, 4.85), (-1.7, 4.6), (-.6, 4.5), (.55, 4.4)], .08); road(GR, [(-5.9, -2.2), (-4.6, -1.9), (-3.45, -2.0)], .1); road(GR, [(3.45, .7), (4.4, .5), (5.9, .2)], .11); road(GR, [(-4.0, -.6), (-3.9, .4), (-2.9, .5)], .11); road(GR, [(3.7, 4.7), (4.6, 4.9), (5.6, 5.3)], .11); road(GR, [(-.6, 4.5), (-1.5, 5.3), (-1.4, 6.3)], .11)
# --- цепочки между перекрёстками
adj = {}
for (u, v), k in kind.items(): adj.setdefault(u, {})[v] = k; adj.setdefault(v, {})[u] = k
while True:  # тупики никуда не ведут: убираем
    dead = [c for c, q in adj.items() if len(q) == 1]
    if not dead: break
    for c in dead:
        for v in list(adj[c]): adj[v].pop(c, None)
        del adj[c]
adj = {c: q for c, q in adj.items() if q}
J = {c for c, q in adj.items() if len(q) != 2 or len(set(q.values())) > 1}; pos = lambda c: np.array([c % n2 * cell - S / 2, c // n2 * cell - S / 2], float)
# соседние перекрёстки слипаются в один
par = {c: c for c in J}
def find(c):
    while par[c] != c: c = par[c]
    return c
for u in list(J):
    for v in adj[u]:
        if v in J and find(u) != find(v): par[find(u)] = find(v)
grp = {}
for c in J: grp.setdefault(find(c), []).append(c)
jp = {c: np.mean([pos(q) for q in g], 0) for c, g in grp.items()}; chains = []; seen = set()
for u in J:
    for v in adj[u]:
        if (u, v) in seen: continue
        ch = [u, v]; k = adj[u][v]; seen.add((u, v))
        while ch[-1] not in J: w = [q for q in adj[ch[-1]] if q != ch[-2]][0]; seen.add((ch[-1], w)); ch.append(w)
        seen.add((ch[-1], ch[-2])); a, b = find(ch[0]), find(ch[-1])
        if a == b and len(ch) < 6: continue
        chains.append((k, a, b, [jp[a]] + [pos(c) for c in ch[1:-1]] + [jp[b]]))
# сглаживание и шаг около 30 м
def resample(P, st):
    P = np.array(P); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(2, int(round(L[-1] / st))); s = np.linspace(0, L[-1], n + 1); return np.c_[np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]
roads = []
for k, a, b, P in chains:
    P = resample(P, 24)
    for _ in range({HW: 60, AV: 40, RD: 45, MT: 16, GR: 22}[k]): P[1:-1] += .5 * ((P[:-2] + P[2:]) / 2 - P[1:-1])
    roads.append([k, a, b, resample(P, 30 if k != MT else 22)])
# --- образцовый район: прямые улицы режут крупные кварталы, пересечения становятся перекрёстками
TOWNS = [dict(x0=1126, x1=2438, z0=-5184, z1=-4374), dict(x0=62, x1=1125, z0=-5188, z1=-4125)]
TOWN = dict(x0=62, x1=2438, z0=-5188, z1=-4125)  # общий лист карты дворов
def cross(P, Q):  # первое пересечение ломаных: (i, t, j, u, точка)
    for i in range(len(P) - 1):
        a, d = P[i], P[i + 1] - P[i]
        for j in range(len(Q) - 1):
            c, e = Q[j], Q[j + 1] - Q[j]; k = d[0] * e[1] - d[1] * e[0]
            if abs(k) < 1e-9: continue
            w = c - a; t = (w[0] * e[1] - w[1] * e[0]) / k; u = (w[0] * d[1] - w[1] * d[0]) / k
            if 0 <= t < 1 and 0 <= u < 1: return i, t, j, u, a + d * t
def street(A, B):
    line = np.array([A, B], float); cuts = []
    for r in list(roads):
        c = cross(r[3], line)
        if c is None: continue
        i, t, _, u, p = c; L = np.r_[0, np.cumsum(np.hypot(*np.diff(r[3], axis=0).T))]; s0 = L[i] + t * (L[i + 1] - L[i])
        if s0 < 26 or L[-1] - s0 < 26: cuts.append((u, r[1] if s0 < 26 else r[2], r[3][0] if s0 < 26 else r[3][-1])); continue
        key = ("t", len(roads), i); roads[:] = [q for q in roads if q is not r]; one = np.vstack([r[3][:i + 1], p]); two = np.vstack([p, r[3][i + 1:]])
        for q, x, y in ((one, r[1], key), (two, key, r[2])): roads.append([r[0], x, y, resample(q, 30)])
        cuts.append((u, key, p))
    cuts.sort(key=lambda q: q[0])
    for (u, x, p), (v, y, q) in zip(cuts, cuts[1:]): roads.append([RD, x, y, resample([p, q], 26)])
street((1490, -4180), (1490, -5230)); street((2150, -4340), (2150, -5230)); street((2470, -4600), (1090, -4600)); street((2470, -4960), (1090, -4960))
street((1160, -4600), (40, -4600)); street((1160, -4960), (40, -4960)); street((1160, -4360), (40, -4360)); street((844, -4090), (844, -5230)); street((340, -4080), (340, -5230))
# --- высоты по всей сети сразу
ids = {}; XY = []; idx = []
for k, a, b, P in roads:
    I = []
    for i, p in enumerate(P):
        key = a if i == 0 else b if i == len(P) - 1 else None
        if key is not None and key in ids: I.append(ids[key]); continue
        XY.append(p); I.append(len(XY) - 1)
        if key is not None: ids[key] = I[-1]
    idx.append(I)
XY = np.array(XY); T0 = at(H, XY[:, 0], XY[:, 1]); low = np.full(len(XY), 3.6); q = np.array([np.min(np.hypot(rx - x, rz - z)) for x, z in XY]); w = np.array([rh[np.argmin(np.hypot(rx - x, rz - z))] for x, z in XY]); low = np.where(q < 60, np.maximum(low, w + 5.5), low)
Ed = np.array([(I[i], I[i + 1], {HW: .055, AV: .05, RD: .075, MT: .095, GR: .11}[r[0]]) for r, I in zip(roads, idx) for i in range(len(I) - 1)]); u, v, g = Ed[:, 0].astype(int), Ed[:, 1].astype(int), Ed[:, 2]; L = np.hypot(*(XY[u] - XY[v]).T); deg = np.bincount(np.r_[u, v], minlength=len(XY)); h = np.maximum(T0, low)
nearJ = np.zeros(len(XY), bool); nearJ[[c for c in ids.values() if deg[c] > 2]] = True; g = np.where(nearJ[u] | nearJ[v], np.minimum(g, .022), g)  # у перекрёстков почти ровно
for it in range(5000):
    avg = (np.bincount(u, h[v], len(XY)) + np.bincount(v, h[u], len(XY))) / deg; h = h * .5 + avg * .47 + np.maximum(T0, low) * .03; h = np.maximum(h, low)
    for _ in range(2): d = h[v] - h[u]; ex = np.sign(d) * np.maximum(0, np.abs(d) - g * L) * .5; h += (np.bincount(u, ex, len(XY)) - np.bincount(v, ex, len(XY))) / np.maximum(1, deg) * 1.0
fill = h - at(H, XY[:, 0], XY[:, 1]); wet = at(H, XY[:, 0], XY[:, 1]) < 1.5
br = (fill > 6.5) | (q < 26) | wet
for r, I in zip(roads, idx):  # мост: не короче трёх точек, соседи тоже
    b = br[I].copy(); b[1:] |= br[I][:-1]; b[:-1] |= br[I][1:]; r.append(b & (r[0] != AV))
km = sum(np.sum(np.hypot(*np.diff(r[3], axis=0).T)) for r in roads) / 1000; print('дорог', round(km, 1), 'км; участков', len(roads), 'перекрёстков', sum(1 for c in ids.values() if deg[c] > 2), 'мостов км', round(sum(np.sum(r[4]) * 28 for r in roads) / 1000, 2), 'насыпь', round(float(fill.max()), 1), 'выемка', round(float(fill.min()), 1), 'макс. уклон', round(float(np.max(np.abs(h[u] - h[v]) / L)), 3), 'по видам', [round(sum(np.sum(np.hypot(*np.diff(r[3], axis=0).T)) for r in roads if r[0] == k) / 1000, 1) for k in range(5)])
# --- места у дорог
KIND = dict(f=(10, 21), g=(10, 21), v=(24, 37), o=(9, 20), c=(77, 96)); HWD = [9.5, 8, 5, 4.6, 3.8]; sites = []; rng = np.random.default_rng(3)
def site(kd, e, n, name, only=None):
    r0, off = KIND[kd]; best = None
    for (k, a, b, P, B), I in zip(roads, idx):
        if only is not None and k not in only: continue
        for i in range(4, len(P) - 4):
            if np.any(B[max(0, i - 3):i + 4]): continue
            t = P[i + 1] - P[i - 1]; t /= np.linalg.norm(t); t2 = P[min(len(P) - 1, i + 3)] - P[max(0, i - 3)]; t2 /= np.linalg.norm(t2); gr = abs(h[I[i + 1]] - h[I[i - 1]]) / 56; dd = np.hypot(-P[i][0] / 1000 - e, P[i][1] / 1000 - n)
            if t @ t2 < .985 or dd > 2.2: continue
            for s in (1, -1):
                o = off + HWD[k] - 6; x, z = P[i][0] - t[1] * s * o, P[i][1] + t[0] * s * o
                if np.min(np.hypot(XY[:, 0] - x, XY[:, 1] - z)) < min(o - 2, r0 + 7) or any(np.hypot(x - q[1], z - q[2]) < r0 + q[4] + 40 for q in sites): continue
                ry = at(H, x, z); 
                if ry < 3 or at(dr, x, z) < r0 + 45: continue
                sc = dd * 1.0 + abs(ry - h[I[i]]) * .05 + gr * 8
                if best is None or sc < best[0]: best = (sc, x, z, h[I[i]], r0, np.arctan2(P[i][0] - x, P[i][1] - z), o)
    if not best: print('нет места:', name); return
    sites.append((kd, best[1], best[2], best[3], best[4], best[5], best[6], name))
site('c', -1.9, -4.7, 'Каменград', [AV])
for a in [('v', -5.3, -3.0, 'Сосновка'), ('v', -5.9, 1.2, 'Чёрный Брод'), ('v', .2, -.6, 'Кленовка'), ('v', 4.5, -.2, 'Ореховый Хутор'), ('v', -1.3, 5.0, 'Тихий Бор'), ('v', 4.6, 6.0, 'Дальний Берег'), ('v', 3.4, .9, 'Высокая Поляна'), ('v', -3.0, .3, 'Каменка'), ('f', -4.3, -4.6, 'Заправка «Запад»'), ('f', -6.3, 2.8, 'Заправка «Побережье»'), ('f', 0, 6.5, 'Заправка «Север»'), ('f', 6.2, 1.6, 'Заправка «Восток»'), ('f', 1.7, -3.2, 'Заправка «Мост»'), ('f', -2.6, -1.4, 'Заправка «Предгорье»'), ('f', 1.2, .6, 'Заправка «Перевал»'), ('g', -3.3, -3.6, 'Мастерская «Каменград»'), ('g', 4.6, -3.2, 'Мастерская «Мыс»'), ('g', -3.3, 4.5, 'Мастерская «Яр»'), ('g', 5.6, 3.9, 'Мастерская «Кольцо»'), ('o', -3.1, 1.6, 'Смотровая «Седло»'), ('o', .9, 3.0, 'Смотровая «Крыша острова»'), ('o', 3.3, 2.9, 'Смотровая «Орлиная»'), ('o', -6.4, -.6, 'Смотровая «Закат»'), ('o', 1.9, 6.4, 'Смотровая «Северный берег»'), ('o', 2.3, -1.3, 'Смотровая «Озеро»')]: site(*a)
def put_site(kd, x0, z0, name):  # место в районе ставится точно: ближайшая точка проспекта
    r0, off = KIND[kd]; best = None
    for (k, a, b, P, B), I in zip(roads, idx):
        if k != AV: continue
        for i in range(len(P) - 1):
            d = P[i + 1] - P[i]; t = np.clip(np.dot([x0, z0] - P[i], d) / (d @ d), 0, 1); q = P[i] + d * t; e = np.hypot(*(q - [x0, z0]))
            if best is None or e < best[0]: best = (e, q, h[I[i]] * (1 - t) + h[I[i + 1]] * t, k)
    e, q, y, k = best; o = off + HWD[k] - 6; n_ = (np.array([x0, z0]) - q) / e; x, z = q + n_ * o
    sites.append((kd, x, z, y, r0, np.arctan2(q[0] - x, q[1] - z), o, name))
put_site('f', 2400, -4672, 'Заправка «Центр»'); put_site('g', 2250, -4710, 'Мастерская «Центр»')
# --- запись
Hq = np.round((H + 64) * 8).astype(int).clip(0, 65535); pred = np.zeros_like(Hq); pred[1:, 1:] = Hq[1:, :-1] + Hq[:-1, 1:] - Hq[:-1, :-1]; pred[0, 1:] = Hq[0, :-1]; pred[1:, 0] = Hq[:-1, 0]; res = Hq - pred; zz = np.where(res >= 0, 2 * res, -2 * res - 1).ravel()
bits = bytearray(); acc = 0; nb = 0; mean = 32.
for s0 in range(0, len(zz), 32):  # код Райса: параметр на каждые 32 числа
    q = zz[s0:s0 + 32]; k = min(range(16), key=lambda k: int(np.sum(q >> k)) + len(q) * (k + 1)); acc |= k << nb; nb += 4
    for v0 in q:
        v0 = int(v0); p = v0 >> k; acc |= ((1 << p) - 1) << nb; nb += p + 1; acc |= (v0 & ((1 << k) - 1)) << nb; nb += k
        while nb >= 8: bits.append(acc & 255); acc >>= 8; nb -= 8
bits.append(acc & 255); bits += b'\0\0\0\0'
b = bytearray(); put = lambda f, *a: b.extend(struct.pack('<' + f, *a))
q4 = lambda v: int(round(v * 4)); jn = {n_: i for i, n_ in enumerate([c for c in ids.values() if deg[c] > 2])}
put('H', len(roads))
for (k, a, bb, P, B), I in zip(roads, idx):
    put('BHhh', k, len(P), jn.get(I[0], -1), jn.get(I[-1], -1))
    P = np.array(P); t = np.gradient(P, axis=0); t /= np.hypot(*t.T)[:, None]; fl = np.array(B, int)
    for bit, sd in ((2, 1), (4, -1)):  # отбойник там, где рядом обрыв
        o = HWD[k] + 9; drop = h[I] - at(H, P[:, 0] - t[:, 1] * sd * o, P[:, 1] + t[:, 0] * sd * o); w = (drop > (2.6 if k != GR else 99)) | np.array(B)
        w[1:-1] |= w[:-2] & w[2:]; w[:1] = w[-1:] = False
        if deg[I[0]] > 2: w[:2] = False
        if deg[I[-1]] > 2: w[-2:] = False
        fl |= np.where(w, bit, 0)
    for p, i, f in zip(P, I, fl): put('hhHB', q4(p[0]), q4(p[1]), int(round(h[i] * 64)), int(f))
put('H', len(rx[::2])); [put('hhH', q4(x), q4(z), int(round(y * 16))) for x, z, y in zip(rx[::2], rz[::2], rh[::2])]
put('H', len(LAKE)); [put('hhhH', q4(-e * 1000), q4(n * 1000), int(r * 1000), int(y * 16)) for e, n, r, y in LAKE]
js = json.dumps(dict(town=TOWN, towns=TOWNS, sites=[dict(k=s[0], x=round(s[1], 2), z=round(s[2], 2), y=round(float(s[3]), 2), r=s[4], a=round(float(s[5]), 4), off=round(float(s[6]), 2), n=s[7]) for s in sites], city=[dict(n=c[0], x=-c[1] * 1000, z=c[2] * 1000, w=c[3] * 1000, h=c[4] * 1000) for c in CITY]), ensure_ascii=False).encode()
out = struct.pack('<4sIII', b'ISL2', len(bits), len(b), len(js)) + bytes(bits) + bytes(b) + js; open(sys.argv[1], 'wb').write(out); print('файл', len(out) // 1024, 'КБ: высоты', len(bits) // 1024, 'дороги', len(b) // 1024, 'высота до', round(float(H.max())))
# --- снимок карты: север вверху, восток справа
gy, gx = np.gradient(H, D); sh = np.clip(.75 + (gx * -.6 + gy * .7) * .9, .35, 1.35); col = np.zeros(H.shape + (3,)); t = np.clip(H / 700, 0, 1)[..., None]; col[:] = (np.array([96, 120, 72]) * (1 - t) + np.array([170, 160, 150]) * t) * sh[..., None]; col[H > 620] = np.array([235, 240, 245]) * sh[H > 620][:, None]; col[H < 0] = [52, 96, 124]
im = Image.fromarray(col.clip(0, 255).astype(np.uint8)[::-1, ::-1]).resize((1400, 1400), 3); dw = ImageDraw.Draw(im); px = lambda x, z: ((S / 2 - x) / S * 1400, (S / 2 - z) / S * 1400)
for e, n, r, y in LAKE: c = px(-e * 1000, n * 1000); k = r * 87; dw.ellipse([c[0] - k, c[1] - k, c[0] + k, c[1] + k], fill=(60, 120, 150))
dw.line([px(x, z) for x, z in zip(rx, rz)], fill=(60, 120, 150), width=4)
for k, a, bb, P, B in roads:
    dw.line([px(*p) for p in P], fill=[(255, 120, 60), (255, 220, 120), (250, 250, 240), (255, 180, 200), (150, 110, 70)][k], width=[6, 4, 3, 3, 2][k])
    for p, f in zip(P, B):
        if f: c = px(*p); dw.ellipse([c[0] - 3, c[1] - 3, c[0] + 3, c[1] + 3], fill=(220, 0, 0))
for s in sites: c = px(s[1], s[2]); dw.rectangle([c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4], fill=(40, 60, 255))
im.save(sys.argv[2])
