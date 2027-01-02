"""Своя замена scipy, shapely и triangle: сплайны, контуры, триангуляция (счёт в native/native.c)."""
import numpy as np, ctypes as ct, os, subprocess
_d = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists('/tmp/st_native.so') or os.path.getmtime('/tmp/st_native.so') < os.path.getmtime(_d+'/native/native.c'): subprocess.check_call([_d+'/native/build.sh'])
L = ct.CDLL('/tmp/st_native.so'); _p = lambda a: a.ctypes.data_as(ct.c_void_p)
F8, I4 = np.float64, np.int32

# ---------- сплайны
def _m(x, y, bc):
    """вторые производные кубического сплайна; y: (n, k)"""
    n = len(x); h = np.diff(x); d = np.diff(y, axis=0)/h[:, None]
    if bc == 'periodic':
        m = n-1; A = np.zeros((m, m)); r = np.zeros((m, y.shape[1]))
        for i in range(m): a, b = h[i-1], h[i]; A[i, i-1] += a/6; A[i, i] += (a+b)/3; A[i, (i+1) % m] += b/6; r[i] = d[i]-d[i-1]
        M = np.linalg.solve(A, r); return np.vstack([M, M[:1]])
    lo, di, up, r = np.zeros(n), np.ones(n), np.zeros(n), np.zeros((n, y.shape[1])); lo[1:-1] = h[:-1]/6; di[1:-1] = (h[:-1]+h[1:])/3; up[1:-1] = h[1:]/6; r[1:-1] = d[1:]-d[:-1]
    nk = bc == 'not-a-knot' and n > 3
    if bc == 'not-a-knot' and n == 3: # парабола
        c = (d[1]-d[0])/(h[0]+h[1])*2; return np.repeat(c[None], 3, 0)
    if nk: # M0 = M1 + (M1-M2)*h0/h1
        k = h[0]/h[1]; di[1] += lo[1]*(1+k); up[1] -= lo[1]*k; lo[1] = 0; k2 = h[-1]/h[-2]; di[-2] += up[-2]*(1+k2); lo[-2] -= up[-2]*k2; up[-2] = 0
    if isinstance(bc, tuple):
        (_, a), (_, b) = bc; di[0] = h[0]/3; up[0] = h[0]/6; r[0] = d[0]-np.asarray(a, float); di[-1] = h[-1]/3; lo[-1] = h[-1]/6; r[-1] = np.asarray(b, float)-d[-1]
    c = up.copy(); M = r.copy()
    for i in range(1, n): w = lo[i]/di[i-1]; di[i] -= w*c[i-1]; M[i] -= w*M[i-1]
    M[-1] /= di[-1]
    for i in range(n-2, -1, -1): M[i] = (M[i]-c[i]*M[i+1])/di[i]
    if nk: M[0] = M[1]+(M[1]-M[2])*k; M[-1] = M[-2]+(M[-2]-M[-3])*k2
    return M
class CubicSpline:
    def __init__(s, x, y, bc_type='not-a-knot'):
        s.x = np.asarray(x, float); y = np.asarray(y, float); s.sh = y.shape[1:]; s.y = y.reshape(len(y), -1)
        if len(s.x) == 2 and bc_type == 'not-a-knot': bc_type = 'natural'
        s.M = _m(s.x, s.y, bc_type)
    def __call__(s, q, nu=0):
        q = np.asarray(q, float); f = q.ravel(); i = np.clip(np.searchsorted(s.x, f, 'right')-1, 0, len(s.x)-2); h = s.x[i+1]-s.x[i]; b = (f-s.x[i])/h; a = 1-b; H = h[:, None]; a, b = a[:, None], b[:, None]
        if nu == 0: r = a*s.y[i]+b*s.y[i+1]+((a**3-a)*s.M[i]+(b**3-b)*s.M[i+1])*H*H/6
        else: r = (s.y[i+1]-s.y[i])/H+(-(3*a*a-1)*s.M[i]+(3*b*b-1)*s.M[i+1])*H/6
        return r.reshape(q.shape+s.sh)
class PchipInterpolator:
    def __init__(s, x, y):
        s.x, s.y = np.asarray(x, float), np.asarray(y, float); h = np.diff(s.x); d = np.diff(s.y)/h; n = len(s.x); m = np.zeros(n)
        for i in range(1, n-1):
            if d[i-1]*d[i] > 0: w1, w2 = 2*h[i]+h[i-1], h[i]+2*h[i-1]; m[i] = (w1+w2)/(w1/d[i-1]+w2/d[i])
        def e(h0, h1, d0, d1):
            v = ((2*h0+h1)*d0-h0*d1)/(h0+h1)
            return 0 if v*d0 <= 0 else 3*d0 if d0*d1 < 0 and abs(v) > 3*abs(d0) else v
        m[0], m[-1] = (e(h[0], h[1], d[0], d[1]), e(h[-1], h[-2], d[-1], d[-2])) if n > 2 else (d[0], d[0]); s.m = m
    def __call__(s, q): q = np.asarray(q, float); i = np.clip(np.searchsorted(s.x, q, 'right')-1, 0, len(s.x)-2); h = s.x[i+1]-s.x[i]; t = (q-s.x[i])/h; return (1+2*t)*(1-t)**2*s.y[i]+t*(1-t)**2*h*s.m[i]+t*t*(3-2*t)*s.y[i+1]+t*t*(t-1)*h*s.m[i+1]
def interp1d(x, y, axis=0):
    x, y = np.asarray(x, float), np.asarray(y, float); f = y.reshape(len(y), -1)
    def g(q): q = np.asarray(q, float); return np.stack([np.interp(q.ravel(), x, f[:, k]) for k in range(f.shape[1])], -1).reshape(q.shape+y.shape[1:])
    return g
class RectBivariateSpline:
    def __init__(s, u, v, z, kx=3, ky=3, s_=0, **k):
        s.u, s.v, s.z = np.asarray(u, float), np.asarray(v, float), np.asarray(z, float); s.a = _m(s.u, s.z, 'not-a-knot'); s.b = _m(s.v, s.z.T, 'not-a-knot').T; s.c = _m(s.v, s.a.T, 'not-a-knot').T
    def ev(s, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); sh = x.shape; x = np.clip(x.ravel(), s.u[0], s.u[-1]); y = np.clip(y.ravel(), s.v[0], s.v[-1]); i = np.clip(np.searchsorted(s.u, x, 'right')-1, 0, len(s.u)-2); j = np.clip(np.searchsorted(s.v, y, 'right')-1, 0, len(s.v)-2)
        hu, hv = s.u[i+1]-s.u[i], s.v[j+1]-s.v[j]; b = (x-s.u[i])/hu; a = 1-b; d = (y-s.v[j])/hv; c = 1-d; cc, dd = (c**3-c)*hv*hv/6, (d**3-d)*hv*hv/6; f = lambda Z, M, k: c*Z[k, j]+d*Z[k, j+1]+cc*M[k, j]+dd*M[k, j+1]
        return (a*f(s.z, s.b, i)+b*f(s.z, s.b, i+1)+((a**3-a)*f(s.a, s.c, i)+(b**3-b)*f(s.a, s.c, i+1))*hu*hu/6).reshape(sh)
def nearest(P, Q): P, Q = np.ascontiguousarray(P, F8), np.ascontiguousarray(Q, F8); o = np.zeros(len(Q)); L.nearest(_p(P), len(P), _p(Q), len(Q), _p(o)); return o
def band_lsq(n, bw, I, C, rhs):
    I, C, rhs = np.ascontiguousarray(I, I4), np.ascontiguousarray(C, F8), np.ascontiguousarray(rhs, F8); x = np.zeros(n); e = L.band_lsq(n, bw, len(I), I.shape[1], _p(I), _p(C), _p(rhs), _p(x)); assert e == 0, e; return x

# ---------- контуры
def _area(c): x, y = c[:, 0], c[:, 1]; return .5*float(np.sum(x*np.roll(y, -1)-np.roll(x, -1)*y))
class Coords(list):
    def __array__(s, dtype=None, copy=None): return np.array(list(s), dtype or float)
class LineString:
    geom_type = 'LineString'
    def __init__(s, c): s.a = np.array([(p[0], p[1]) for p in (c.tolist() if hasattr(c, 'tolist') else c)], float)
    @property
    def coords(s): return Coords(map(tuple, s.a.tolist()))
    is_empty = property(lambda s: len(s.a) < 2); length = property(lambda s: float(np.linalg.norm(np.diff(s.a, axis=0), axis=1).sum())); is_ccw = property(lambda s: _area(s.a[:-1]) > 0)
    def _near(s, p):
        p = np.asarray(p, float); a, b = s.a[:-1], s.a[1:]; d = b-a; l2 = np.maximum((d*d).sum(1), 1e-30); t = np.clip(((p-a)*d).sum(1)/l2, 0, 1); r = np.linalg.norm(a+d*t[:, None]-p, axis=1); i = int(np.argmin(r)); return r[i], i, t[i]
    def distance(s, o): return float(s._near(o.a)[0])
    def project(s, o): r, i, t = s._near(o.a); l = np.linalg.norm(np.diff(s.a, axis=0), axis=1); return float(l[:i].sum()+l[i]*t)
    def simplify(s, tol):
        a = s.a; keep = np.zeros(len(a), bool); keep[[0, -1]] = True; st = [(0, len(a)-1)]
        if np.allclose(a[0], a[-1]): k = int(np.argmax(np.linalg.norm(a-a[0], axis=1))); keep[k] = True; st = [(0, k), (k, len(a)-1)]
        while st:
            i, j = st.pop()
            if j-i < 2: continue
            d = a[j]-a[i]; l = np.hypot(*d); q = a[i+1:j]-a[i]; r = np.abs(d[0]*q[:, 1]-d[1]*q[:, 0])/l if l > 1e-15 else np.linalg.norm(q, axis=1); k = int(np.argmax(r))
            if r[k] > tol: k += i+1; keep[k] = True; st += [(i, k), (k, j)]
        return LineString(a[keep])
    def segmentize(s, m):
        o = []
        for p, q in zip(s.a[:-1], s.a[1:]): n = max(1, int(np.ceil(np.hypot(*(q-p))/m))); o += [p+(q-p)*k/n for k in range(n)]
        return LineString(np.array(o+[s.a[-1]]))
    def buffer(s, r, cap_style='round', **k): return _offs([np.vstack([s.a, s.a[-2:0:-1]])], r, [(0, len(s.a)-1)], cap_style) if len(s.a) > 2 else _offs([s.a], r, [(0, 1)], cap_style)
class Point:
    geom_type = 'Point'
    def __init__(s, *p): s.a = np.array(p[0] if len(p) == 1 else p, float)[:2]
    @property
    def coords(s): return Coords([tuple(s.a.tolist())])
    def buffer(s, r, n=16, **k): t = np.linspace(0, 2*np.pi, n*4, endpoint=False); return Polygon(s.a+np.c_[np.cos(t), np.sin(t)]*r)
    def distance(s, o): return o.distance(s) if hasattr(o, '_near') else float(np.hypot(*(s.a-o.a)))
class Geo:
    def rs(s): return [r for p in s.pp for r in p]
    def edges(s):
        r = s.rs(); return np.vstack([np.c_[c, np.roll(c, -1, 0)] for c in r]) if r else np.zeros((0, 4))
    is_empty = property(lambda s: not s.pp); area = property(lambda s: sum(_area(r) for r in s.rs())); bounds = property(lambda s: (*np.vstack(s.rs()).min(0), *np.vstack(s.rs()).max(0)))
    def intersection(s, o): return _op(s, o, 1) if s.pp and o.pp else Polygon()
    def difference(s, o): return _op(s, o, 2) if s.pp and o.pp else s
    def union(s, o): return _op(s, o, 0) if s.pp and o.pp else (s if s.pp else o)
    def buffer(s, r, join_style='round', **k): return (_over(s.edges(), None, 3) if r == 0 else _offs(s.rs(), r, None, 'round', join_style)) if s.pp else s
    def contains(s, p): return bool(contains_xy(s, p.a[:1], p.a[1:2])[0])
    def representative_point(s):
        e = s.edges(); y0, y1 = e[:, 1].min(), e[:, 1].max(); best = (-1, None)
        for f in (.5, .37, .61, .25, .75, .12, .88):
            y = y0+(y1-y0)*f+1.234e-9; k = (e[:, 1] <= y) != (e[:, 3] <= y); q = e[k]; x = np.sort(q[:, 0]+(q[:, 2]-q[:, 0])*(y-q[:, 1])/(q[:, 3]-q[:, 1]))
            for a, b in zip(x[::2], x[1::2]):
                if b-a > best[0]*(1.5 if best[1] is not None else 1): best = (b-a, ((a+b)/2, y))
        return Point(best[1])
class Polygon(Geo):
    geom_type = 'Polygon'
    def __init__(s, ext=None, holes=()):
        s.pp = []
        if ext is None: return
        f = lambda c, sg: (lambda a: a if _area(a)*sg >= 0 else a[::-1])(_open(np.array([(p[0], p[1]) for p in (c.a if hasattr(c, 'a') else c)], float)))
        c = f(ext, 1); s.pp = [[c]+[f(h, -1) for h in holes]] if len(c) > 2 else []
        s.raw = _open(np.array([(p[0], p[1]) for p in (ext.a if hasattr(ext, 'a') else ext)], float))
    _ring = lambda s, r: LineString(np.vstack([r, r[:1]]))
    exterior = property(lambda s: s._ring(s.pp[0][0] if s.pp[0][0] is not None else s.raw)); interiors = property(lambda s: [s._ring(r) for r in s.pp[0][1:]])
class MultiPolygon(Geo):
    geom_type = 'MultiPolygon'
    def __init__(s, pp): s.pp = pp
    geoms = property(lambda s: [_poly(p) for p in s.pp])
def _open(a): return a[:-1] if len(a) > 1 and np.abs(a[0]-a[-1]).max() < 1e-12 else a
def _poly(p): q = Polygon(); q.pp = [p]; return q
def _mk(pp): return Polygon() if not pp else _poly(pp[0]) if len(pp) == 1 else MultiPolygon(pp)
def _over(ea, eb, op):
    e = np.ascontiguousarray(ea if eb is None else np.vstack([ea, eb]), F8); n = len(e); wa = np.r_[np.ones(len(ea), I4), np.zeros(n-len(ea), I4)].astype(I4); wb = (1-wa).astype(I4)
    m = L.overlay(_p(e), _p(wa), _p(wb), n, op); nv = L.ov_nv(); v, d = np.zeros((nv, 2)), np.zeros((m, 2), I4); L.ov_get(_p(v), _p(d))
    if not m: return Polygon()
    o, st = np.zeros(m+1, I4), np.zeros(m+2, I4); k = L.rings(_p(v), nv, _p(d), m, _p(o), _p(st)); ex, ho = [], []
    for i in range(k):
        r = v[o[st[i]:st[i+1]]]
        if len(r) < 3: continue
        a = _area(r)
        if abs(a) > 1e-12: (ex if a > 0 else ho).append((a, r))
    pp = [[r] for _, r in ex]
    for a, h in ho:
        c = [i for i in range(len(pp)) if ex[i][0] > -a and _inring(pp[i][0], h)]
        if c: pp[min(c, key=lambda i: ex[i][0])].append(h)
    return _mk(pp)
def _inring(r, h):
    e = np.ascontiguousarray(np.c_[r, np.roll(r, -1, 0)]); m = (h+np.roll(h, -1, 0))/2; d = np.roll(h, -1, 0)-h; nn = np.c_[-d[:, 1], d[:, 0]]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-15)[:, None]; q = np.ascontiguousarray(m-nn*1e-8); out = np.zeros(len(q), np.int8); L.pip(_p(e), len(e), _p(q), len(q), _p(out)); return out.mean() > .5
def _op(a, b, op): return _over(a.edges(), b.edges(), op)
def unary_union(l):
    l = [g for g in l if g is not None and not g.is_empty]
    return l[0] if len(l) == 1 else Polygon() if not l else _over(np.vstack([g.edges() for g in l]), None, 0)
def _offs(rings, r, caps, cap='round', join='round', qs=10):
    E = []; da = np.pi/2/qs
    for c in rings:
        c = c[np.linalg.norm(c-np.roll(c, 1, 0), axis=1) > 1e-10]; n = len(c)
        if n < 2: continue
        t = np.roll(c, -1, 0)-c; t /= np.linalg.norm(t, axis=1)[:, None]; N = np.c_[t[:, 1], -t[:, 0]]; o = []; ends = [] if caps is None else [np.argmin(np.abs(c-rings[0][k]).sum(1)) for k in caps[0]]
        for i in range(n):
            p, n0, n1 = c[i], N[i-1], N[i]; cr = n0[0]*n1[1]-n0[1]*n1[0]; dt = n0@n1
            if caps is not None and i in ends and dt < -.999:
                if cap == 'flat': o += [p+n0*r, p+n1*r]; continue
                a0 = np.arctan2(n0[1], n0[0]); o += [p+r*np.array([np.cos(a), np.sin(a)]) for a in np.linspace(a0, a0+np.pi, 2*qs+1)]; continue
            if cr*r >= 0 or abs(cr) < 1e-12 and dt > 0:
                ang = np.arctan2(abs(cr), dt)
                if join == 'mitre' and dt > -.9: o.append(p+(n0+n1)/(1+dt)*r)
                elif ang < 1e-3: o.append(p+(n0+n1)/(1+dt)*r)
                else: k = max(1, int(np.ceil(ang/da))); a0 = np.arctan2(n0[1], n0[0]); sg = np.sign(cr) or 1; o += [p+r*np.array([np.cos(a0+sg*ang*j/k), np.sin(a0+sg*ang*j/k)]) for j in range(k+1)]
            elif -cr*np.sign(r) < .25 and dt > 0 and min(np.linalg.norm(c[i-1]-p), np.linalg.norm(c[(i+1) % n]-p)) > abs(r)*.5: o.append(p+(n0+n1)/(1+dt)*r)
            else: o += [p+n0*r, p, p+n1*r]
        o = np.array(o); E.append(np.c_[o, np.roll(o, -1, 0)])
    return _over(np.vstack(E), None, 0) if E else Polygon()
def box(a, b, c, d): return Polygon([(a, b), (c, b), (c, d), (a, d)])
sbox = box
def contains_xy(g, x, y):
    e = np.ascontiguousarray(g.edges()); q = np.ascontiguousarray(np.c_[x, y], F8); o = np.zeros(len(q), np.int8)
    if len(e) and len(q): L.pip(_p(e), len(e), _p(q), len(q), _p(o))
    return o.astype(bool)
class affinity:
    @staticmethod
    def scale(g, x=1, y=1, origin=(0, 0)):
        k, o = np.array([x, y]), np.array(origin); return _mk([[(r-o)*k+o if x*y > 0 else ((r-o)*k+o)[::-1] for r in p] for p in g.pp])
    @staticmethod
    def translate(g, dx=0, dy=0): return _mk([[r+[dx, dy] for r in p] for p in g.pp])

class tr:
    @staticmethod
    def triangulate(d, opt='p'):
        import re; V, S = np.ascontiguousarray(d['vertices'], F8), np.ascontiguousarray(d['segments'], I4); m = re.search(r'q(\d+)a([\d.]+)', opt); rm = np.zeros(len(V), I4); n = L.triang(_p(V), len(V), _p(S), len(S), ct.c_double(float(m[2]) if m else 0.), ct.c_double(float(m[1]) if m else 0.), _p(rm))
        if n <= -1000: tr.bad = getattr(tr, 'bad', 0)+1; n = -1
        if n == -1: nt_ = 0; P = np.zeros((L.tri_np(), 2)); T = np.zeros((len(P)*3+50, 3), I4); L.tri_get(_p(P), _p(T), len(V)); raise ValueError('триангуляция не сошлась')
        P = np.zeros((L.tri_np(), 2)); T = np.zeros((max(n, 1), 3), I4); L.tri_get(_p(P), _p(T), len(V)); N = len(V); T = T[:n]; T = np.where(T >= N+3, T-3, T); P = np.vstack([P[:N], P[N+3:]]); return dict(vertices=P, triangles=T.astype(np.int64))
