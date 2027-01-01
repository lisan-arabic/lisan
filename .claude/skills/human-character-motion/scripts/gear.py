"""Снаряжение: закрытый шлем с визором, HANS, ремни. Жёсткие части привязаны к одной кости."""
import bpy, numpy as np
from core import Surf, Mesh, panel, sbox, Point, unary_union, loft, sweep, circle, revolve, orient, solid, curve, unit, LineString
def add(parts, bones, X):
    ix, H, nearW = X['ix'], X['H'], X['nearW']; B = len(bones)
    def push(M, bone=None, remap=None):
        for p in M.parts:
            n = len(p['P']); W = np.zeros((n, B)); 
            if bone: W[:, ix[bone]] = 1
            else: W = nearW(p['P'], 6)
            i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); parts.append(dict(k=p['k'], P=p['P'], N=p['N'], T=p['T'], C=p['c'], W=w/w.sum(1, keepdims=True), I=i))
    hd = H('head'); c = hd+np.array([0, .098, .022]); M = Mesh()
    def f(a, e): # a вокруг, e вверх; подбородок вытянут вперёд, затылок округлый
        ca, sa = np.cos(a), np.sin(a); ce, se = np.cos(e), np.sin(e); fr = np.clip(ca, 0, 1); low = np.clip(-se, 0, 1); rx = .1290-.010*low; rz = np.where(ca > 0, .158+.026*np.clip(low*1.7, 0, 1)*fr**2-.012*np.clip(se, 0, 1), .166); ry = np.where(se > 0, .142, .150)
        h = (np.abs(ce)**2.25+np.abs(se)**2.25)**(-1/2.25); rim = .004*np.exp(-((e+.02)/.05)**2)*(1-fr); return np.c_[c[0]+rx*h*ce*sa*(1+rim), c[1]+ry*h*se, c[2]+rz*h*ce*ca]
    S = Surf(f); S.flip = S.n([[0, .2]])[0, 2] < 0; import numpy as _n
    op = sbox(-1.42, -.235, 1.42, .47).buffer(-.13).buffer(.13); shell = sbox(-_n.pi, -.92, _n.pi, 1.52); wr = lambda a: a
    g = _n.array([(a, e) for a in _n.linspace(-3.1, 3.1, 75) for e in _n.linspace(-.9, 1.5, 32)])
    from shapely import affinity; slot = lambda x, y, w, h, r: affinity.rotate(sbox(x-w, y-h, x+w, y+h).buffer(-.02).buffer(.02), r)
    vent = [slot(s*.40, .96, .12, .042, s*-12) for s in (-1, 1)] # на подбородке прорезей нет: они похожи на рот
    panel(M, S, shell.difference(op).difference(unary_union(vent)), 'hel', res=.11, extra=g, bevel=.0022, depth=.014)
    panel(M, S, op.buffer(.02), 'soft', res=.10, lift=-.010, depth=.002, bevel=.0005, col=(.3, 0, 0)); panel(M, S, op.buffer(.085).buffer(0), 'vis', res=.09, extra=g, lift=.0036, depth=.0032, bevel=.0012)
    for v in vent: panel(M, S, v.buffer(.01), 'soft', res=.08, lift=-.009, depth=.002, bevel=.0005, col=(.25, 0, 0))
    for s in (-1, 1): # ось визора
        p, n = S.p([[s*1.50, .10]])[0], S.n([[s*1.50, .10]])[0]; u = unit(np.cross(n, [0, 1, 0])); v = np.cross(u, n); secs = [[p+n*h+(u*np.cos(t)+v*np.sin(t))*r for t in np.linspace(0, 2*np.pi, 24, endpoint=False)] for h, r in ((-.004, .020), (.0065, .020), (.0085, .018), (.0085, .010), (.0065, .009))]; V, F = loft(secs); solid(M, V, F, 'soft', col=(.9, 0, 0), ang=35)
    e0 = _n.linspace(-_n.pi, _n.pi, 64); V, F = sweep(S.p(np.c_[e0[:-1], np.full(63, -.92)]), circle(.0075, 8), (0, 1, 0), True); solid(M, V, F, 'soft', col=(.5, 0, 0), ang=70)
    # спойлер на затылке
    sp = [[S.p([[a_, .62]])[0]+S.n([[a_, .62]])[0]*.001+np.array(d) for d in ((0, .010, -.004), (0, .0135, -.030), (0, .009, -.034), (0, -.012, -.006))] for a_ in np.linspace(np.pi-.75, np.pi+.75, 15)]; V, F = loft(sp); solid(M, V, F, 'hel', ang=40); push(M, 'head')
    # ---- HANS: карбоновый хомут на плечах
    M = Mesh(); nk = H('neck01'); path = [(.088, nk[1]-.030, nk[2]+.075), (.096, nk[1]-.004, nk[2]+.03), (.092, nk[1]+.012, nk[2]-.025), (.062, nk[1]+.030, nk[2]-.085), (0, nk[1]+.040, nk[2]-.108), (-.062, nk[1]+.030, nk[2]-.085), (-.092, nk[1]+.012, nk[2]-.025), (-.096, nk[1]-.004, nk[2]+.03), (-.088, nk[1]-.030, nk[2]+.075)]
    V, F = sweep(curve(path, .012), [(-.026, -.004), (-.024, .006), (0, .012), (.024, .006), (.026, -.004), (0, -.008)], (0, 1, .25)); solid(M, V, F, 'carbon', ang=45)
    push(M, 'spine01')
    # ---- ремни: лежат на груди, от плеч к пряжке
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    st = [p for p in parts if p['k'] == 'suit'][0]; bv = BVHTree.FromPolygons(st['P'].tolist(), st['T'].tolist()); M = Mesh(); by = H('spine05')[1]+.03
    def on(x, y, z0=.6, lift=.0065): h = bv.ray_cast(Vector((x, y, z0)), Vector((0, 0, -1)), 2); return np.array(h[0])+[0, 0, lift] if h[0] else np.array([x, y, .05])
    def top(x, z, lift=.007): h = bv.ray_cast(Vector((x, 3, z)), Vector((0, -1, 0)), 3); return np.array(h[0])+[0, lift, 0]
    ys = H('upperarm01.L')[1]
    for s in (-1, 1):
        fr = [on(s*(.085-.062*t**1.3), ys+.005-(ys+.005-by)*t) for t in np.linspace(0, .97, 22)]; bk = [top(s*.088, z) for z in np.linspace(st['P'][:, 2].mean()-.075, fr[0][2]-.02, 7)]; p = curve(np.array(bk+fr), .012); V = []
        for i in range(3): p[1:-1] = p[1:-1]*.5+(p[:-2]+p[2:])*.25
        V, F = sweep(p, [(-.0235, -.001), (-.0235, .0018), (.0235, .0018), (.0235, -.001)], (0, .35, .94)); solid(M, V, F, 'belt', ang=30)
        a = on(s*.064, ys-.09, lift=.010); from core import rbox, place; V, F = rbox((.056, .036, .007), .003, 1); solid(M, place(V, a, (-8, 0, 0)), F, 'metal', ang=35)
    a = on(0, by, lift=.014); V, F = revolve([(-.010, .030), (.004, .031), (.008, .028), (.008, .014), (.012, .012), (.012, 1e-4)], 28); V = V[:, [1, 2, 0]]+a; V, F = orient(V, F); solid(M, V, F, 'metal', ang=30)
    push(M)
