"""Мастерская кузовов: поверхности по характерным линиям, раскрой панелей, детали."""
import numpy as np
from geo import *

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

def curve(pts, step=.01, closed=False, smooth=True):
    """Плавная кривая через точки, равномерно по длине."""
    p = np.asarray(pts, float)
    if closed: p = np.vstack([p, p[:1]])
    t = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(p, axis=0), axis=1)))] if smooth else np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    if smooth and len(p) > 2:
        f = CubicSpline(t, p, bc_type='periodic' if closed else 'natural')
    else: f = interp1d(t, p, axis=0)
    q = f(np.linspace(0, t[-1], 40 * len(p)))
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    n = max(2, int(round(L[-1] / step)) + 1)
    return interp1d(L, q, axis=0)(np.linspace(0, L[-1], n))

class Field:
    """Тонкая пластина над прямоугольником: проходит через линии, складки остаются острыми."""
    def __init__(s, u0, u1, v0, v1, h=.01, sym_v=False):
        s.nu, s.nv = int(round((u1-u0)/h))+1, int(round((v1-v0)/h))+1
        s.u, s.v = np.linspace(u0, u1, s.nu), np.linspace(v0, v1, s.nv)
        s.h = (u1-u0)/(s.nu-1); s.hv = (v1-v0)/(s.nv-1); s.P = []; s.cr = []; s.sym = sym_v
    def line(s, pts, w=1., crease=None, smooth=True):
        """pts: [(u,v,значение)]"""
        q = curve(pts, .008, smooth=smooth) if len(pts) > 1 else np.asarray(pts, float)
        s.P.append(np.c_[q, np.full(len(q), w)])
        if crease is not None: s.cr.append((q[:, :2], crease))
        return s
    def solve(s, k=30., flat=1e-4):
        nu, nv = s.nu, s.nv; N = nu*nv; I = lambda i, j: i*nv+j
        W = np.ones((nu, nv))
        U, V = np.meshgrid(s.u, s.v, indexing='ij')
        for q, c in s.cr:
            d = nearest(q, np.c_[U.ravel(), V.ravel()]).reshape(nu, nv)
            W *= c + (1-c)*np.clip((d/s.h-.75)/1.5, 0, 1)
        R, CF = [], []
        def D(rows, coefs, w):
            r = np.stack(rows+[rows[0]]*(4-len(rows)), 1); c = np.stack([x*w for x in coefs]+[0*w]*(4-len(coefs)), 1); R.append(r); CF.append(c)
        i, j = np.meshgrid(np.arange(1, nu-1), np.arange(nv), indexing='ij'); i, j = i.ravel(), j.ravel(); w = np.sqrt(W[i, j])
        D([I(i-1, j), I(i, j), I(i+1, j)], [1, -2, 1], w)
        i, j = np.meshgrid(np.arange(nu), np.arange(1, nv-1), indexing='ij'); i, j = i.ravel(), j.ravel(); w = np.sqrt(W[i, j])*(s.h/s.hv)**2
        D([I(i, j-1), I(i, j), I(i, j+1)], [1, -2, 1], w)
        i, j = np.meshgrid(np.arange(nu-1), np.arange(nv-1), indexing='ij'); i, j = i.ravel(), j.ravel(); w = np.sqrt(2*W[i, j])*(s.h/s.hv)
        D([I(i, j), I(i+1, j), I(i, j+1), I(i+1, j+1)], [1, -1, -1, 1], w)
        if s.sym: # гладко через ось
            i = np.arange(nu); D([I(i, 0*i), I(i, 0*i+1)], [1, -1], np.full(nu, 1.))
        P = np.vstack(s.P); a = np.clip((P[:, 0]-s.u[0])/s.h, 0, nu-1.001); b = np.clip((P[:, 1]-s.v[0])/s.hv, 0, nv-1.001)
        ia, ib = a.astype(int), b.astype(int); fa, fb = a-ia, b-ib; w = np.sqrt(P[:, 3]*k)*s.h; n0 = sum(map(len, R))
        D([I(ia, ib), I(ia+1, ib), I(ia, ib+1), I(ia+1, ib+1)], [(1-fa)*(1-fb), fa*(1-fb), (1-fa)*fb, fa*fb], w)
        z = band_lsq(N, 2*nv+1, np.vstack(R), np.vstack(CF), np.r_[np.zeros(n0), w*P[:, 2]]).reshape(nu, nv)
        s.z = z; s.f = RectBivariateSpline(s.u, s.v, z, kx=3, ky=3); return s
    def __call__(s, u, v): return s.f.ev(u, v)

class Surf:
    """Поверхность p(u,v) -> xyz с нормалью наружу."""
    def __init__(s, f, flip=False): s.f, s.flip = f, flip
    def p(s, q): q = np.atleast_2d(q); return s.f(q[:, 0], q[:, 1])
    def n(s, q, e=1.5e-3):
        q = np.atleast_2d(q)
        a = s.f(q[:, 0]+e, q[:, 1])-s.f(q[:, 0]-e, q[:, 1]); b = s.f(q[:, 0], q[:, 1]+e)-s.f(q[:, 0], q[:, 1]-e)
        n = unit(np.cross(a, b)); return -n if s.flip else n

class Mesh:
    def __init__(s): s.parts = []
    def add(s, P, N, T, kind, group='body', col=(1, 1, 1), zone='', name='', uv=None):
        if not len(T): return
        P, N, T = np.asarray(P, float), np.asarray(N, float), np.asarray(T, int)
        s.parts.append(dict(P=P, N=unit(N), T=T, k=kind, g=group, c=np.broadcast_to(np.asarray(col, float), P.shape).copy(), z=zone, nm=name))
    def mirror(s, skip=()):
        out = []
        for p in s.parts:
            if p['g'] in skip or p.get('one'): continue
            q = dict(p); q['P'] = p['P']*[-1, 1, 1]; q['N'] = p['N']*[-1, 1, 1]; q['T'] = p['T'][:, ::-1]
            if p['g'] == 'doorL': q['g'] = 'doorR'
            out.append(q)
        s.parts += out
    def tris(s): return sum(len(p['T']) for p in s.parts)

def polys(g):
    if g.is_empty: return []
    return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 2e-5]

def _resample(ring, res, lock):
    """Делит длинные отрезки; отрезки на общей кромке не трогает."""
    c = np.asarray(ring.coords)[:-1]; out = []; n = len(c)
    # слишком частые точки прореживаем, углы храним
    keep = np.ones(n, bool)
    last = 0
    for i in range(1, n):
        if lock is not None and lock[1](c[i]): last = i; continue
        a, b, d = c[last], c[i], c[(i+1) % n]
        t1, t2 = b-a, d-b
        ang = abs(np.arctan2(t1[0]*t2[1]-t1[1]*t2[0], t1@t2))
        if np.hypot(*t1) < res*.55 and ang < .16: keep[i] = False
        elif np.hypot(*t1) < 2e-4: keep[i] = False
        else: last = i
    c = c[keep]; n = len(c); on = np.array([lock is not None and lock[1](p) for p in c])
    weld = []
    for i in range(n):
        a, b = c[i], c[(i+1) % n]; L = np.hypot(*(b-a)); w = on[i] and on[(i+1) % n]
        k = 1 if w else max(1, int(np.ceil(L/res)))
        ts = list(np.arange(k)/k)
        if not w and L > .014: # рядом с общей кромкой точка в 5 мм: блик не растекается
            if on[i]: ts = [0, .0055/L]+[t for t in ts if t*L > .010]
            if on[(i+1) % n]: ts = [t for t in ts if (1-t)*L > .010]+[1-.0055/L]
        for q in ts: out.append(a+(b-a)*q); weld.append((w, on[i] and q == 0))
    return np.array(out), np.array([w for w, _ in weld]), np.array([o for _, o in weld])

def panel(M, S, poly, kind='paint', group='body', res=.03, lock=None, bevel=.0018, depth=.012, extra=None, col=(1, 1, 1), lift=0., zone='', name='', back=False, edge_kind=None):
    """Раскраивает поверхность S по контуру poly: лицевая сторона, фаска и отбортовка.
    lock=(KDTree-функция нормали, проверка точки на общей кромке)."""
    for pg in polys(poly):
        pg = Polygon(pg.exterior.simplify(1e-5).coords if lock is None else pg.exterior.coords, [h.coords for h in pg.interiors if Polygon(h).area > 1e-5])
        V, Sg, H, rings = [], [], [], []
        for ri, ring in enumerate([pg.exterior, *pg.interiors]):
            r, weld, on = _resample(ring, res, lock); o = len(V) and sum(map(len, V)) or 0; n = len(r)
            V.append(r); Sg.append(np.c_[np.arange(n), (np.arange(n)+1) % n]+o); rings.append((o, n, weld, on))
            if ri: H.append(Polygon(ring).representative_point().coords[0])
        B = np.vstack(V); nb = len(B); pts = [B]
        if extra is not None and len(extra):
            e = np.asarray(extra); inn = pg.buffer(-.0042)
            e = e[contains_xy(inn, e[:, 0], e[:, 1])]
            if lock is not None: # ровный ряд точек в 5,5 мм под общей кромкой, точно напротив её точек: блик не идёт зубцами.
                # Ближе 16 мм других точек нет: иначе треугольник (Делоне) тянется от кромки мимо ряда
                G_, D_ = [], []
                for (o, n, weld, on), r in zip(rings, V):
                    for i in np.where(on & (weld | np.roll(weld, 1)))[0]:
                        p0, p1 = r[i-1] if weld[i-1] else r[i], r[(i+1) % n] if weld[i] else r[i]; t_ = p1-p0; l_ = np.hypot(*t_)
                        if l_ < 1e-9: continue
                        nn_ = np.array([-t_[1], t_[0]])/l_
                        if not contains_xy(pg, *(r[i]+nn_*1e-3)[:, None])[0]: nn_ = -nn_
                        G_.append(r[i]+nn_*.0055)
                        if weld[i]: D_ += [r[i]+(p1-r[i])*u for u in (0, .25, .5, .75)]
                        else: D_.append(r[i])
                if G_:
                    G_, D_ = np.array(G_), np.array(D_); G_ = G_[contains_xy(pg.buffer(-.0035), G_[:, 0], G_[:, 1])]; ne = np.where(~contains_xy(pg.buffer(-.0172), e[:, 0], e[:, 1]))[0]
                    if len(ne): dd = np.array([np.hypot(*(D_-q).T).min() for q in e[ne]]); e = np.delete(e, ne[dd < .0162], 0)
                    e = np.vstack([e, G_])
            pts.append(e)
        d = dict(vertices=np.vstack(pts), segments=np.vstack(Sg))
        if H: d['holes'] = np.array(H)
        t = tr.triangulate(d, f'pYYq22a{res*res*.55:.8f}')
        q, T = t['vertices'], t['triangles']
        P, N = S.p(q), S.n(q); P = P+N*lift
        e1, e2 = P[T[:, 1]]-P[T[:, 0]], P[T[:, 2]]-P[T[:, 0]]
        fl = np.einsum('ij,ij->i', np.cross(e1, e2), N[T].sum(1)) < 0; T = T.copy(); T[fl] = T[fl][:, ::-1]
        if lock is not None:
            for o, n, weld, on in rings:
                k = np.where(on)[0]+o
                if len(k): P[k], N[k] = lock[0](q[k])
        M.add(P, N, T, kind, group, col, zone, name)
        # кромка
        for o, n, weld, on in rings:
            k = np.arange(n)+o; Pk, Nk = P[k], N[k]; tn = unit(np.roll(Pk, -1, 0)-np.roll(Pk, 1, 0)) # касательная
            # у стыка с общей кромкой касательная берётся по резу
            fw = unit(np.roll(Pk, -1, 0)-Pk); bw = unit(Pk-np.roll(Pk, 1, 0)); pw = np.roll(weld, 1)
            tn = np.where((weld & ~pw)[:, None], bw, tn); tn = np.where((~weld & pw)[:, None], fw, tn)
            out = unit(np.cross(tn, Nk)); m = q[k].mean(0)
            # наружу от материала
            step = S.p(q[k]+0)*0; c2 = q[k]; t2 = np.roll(c2, -1, 0)-np.roll(c2, 1, 0); nn = unit(np.c_[t2[:, 1], -t2[:, 0]]); pr = nn*2e-4
            ins = contains_xy(pg, c2[:, 0]+pr[:, 0], c2[:, 1]+pr[:, 1]); nn[ins] *= -1
            o3 = S.p(c2+nn*1e-3)-S.p(c2); sg = np.sign(np.einsum('ij,ij->i', o3, out)); s0 = np.sign(sg.sum()) or 1; out *= s0
            r0 = Pk; r1 = Pk+out*bevel-Nk*bevel*.9; r2 = Pk+out*bevel-Nk*depth
            VV = np.vstack([r0, r1, r1, r2]); NN = np.vstack([Nk, unit(out+.25*Nk), out, out]); F = []
            for i in range(n):
                if weld[i]: continue
                j = (i+1) % n
                for a, b in ((0, n), (2*n, 3*n)):
                    F += [[a+i, b+i, b+j], [a+i, b+j, a+j]]
            if F:
                F = np.array(F); g = np.cross(VV[F[:, 1]]-VV[F[:, 0]], VV[F[:, 2]]-VV[F[:, 0]]); fl = np.einsum('ij,ij->i', g, NN[F].sum(1)) < 0; F[fl] = F[fl][:, ::-1]
                M.add(VV, NN, F, edge_kind or kind, group, col, zone, name)
        if back:
            M.add(P-N*depth, -N, T[:, ::-1], back if isinstance(back, str) else kind, group, (.02, .02, .022), zone, name)

# ---------- детали
def facet(V, F, ang=35):
    """Нормали: плавно внутри, резко на рёбрах круче ang."""
    V, F = np.asarray(V, float), np.asarray(F, int)
    # сварка
    key = np.round(V*2e4).astype(np.int64); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); V = V[ix]; F = inv[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); un = unit(fn); cs = np.cos(np.radians(ang))
    cor = F.ravel(); fi = np.repeat(np.arange(len(F)), 3); o = np.argsort(cor, kind='stable'); st = np.searchsorted(cor[o], np.arange(len(V)+1))
    PP, NN, FF = [], [], np.zeros(len(cor), int)
    for v in range(len(V)):
        c = o[st[v]:st[v+1]]
        if not len(c): continue
        f = fi[c]; G = un[f]@un[f].T > cs; used = np.zeros(len(c), bool)
        for i in range(len(c)):
            if used[i]: continue
            # связная группа
            grp = G[i].copy()
            for _ in range(4): grp = (G[grp].any(0))
            grp &= ~used; used |= grp; n = fn[f[grp]].sum(0); FF[c[grp]] = len(PP); PP.append(V[v]); NN.append(n)
    return np.array(PP), unit(np.array(NN)), FF.reshape(-1, 3)

def solid(M, V, F, kind, group='body', col=(1, 1, 1), ang=35, zone='', name='', one=False):
    P, N, T = facet(V, F, ang); M.add(P, N, T, kind, group, col, zone, name)
    if one: M.parts[-1]['one'] = 1

def grid_faces(a, b, closed_u=False, closed_v=False):
    F = []
    for i in range(a if closed_u else a-1):
        for j in range(b if closed_v else b-1):
            p, q, r, s = i*b+j, ((i+1) % a)*b+j, ((i+1) % a)*b+(j+1) % b, i*b+(j+1) % b; F += [[p, q, r], [p, r, s]]
    return np.array(F)

def rbox(size, r=.004, seg=2):
    """Коробка со скруглёнными рёбрами."""
    sx, sy, sz = np.asarray(size)/2; r = min(r, sx*.98, sy*.98, sz*.98); V, F = [], []
    a = np.linspace(-1, 1, 2); ang = np.linspace(-np.pi/4, np.pi/4, seg+1)
    g = np.r_[np.tan(ang)[:]] # сфера-куб
    ring = np.r_[-1-0*g[:0], g]
    n = len(g); lin = np.r_[g, g]; sgn = np.r_[-np.ones(n), np.ones(n)]
    # координаты по грани: два набора (у каждого угла)
    for ax in range(3):
        for s in (-1, 1):
            b, c = (ax+1) % 3, (ax+2) % 3; half = np.array([sx, sy, sz])-r; o = len(V)
            # только внешняя четверть дуги у каждого края
            t1 = np.concatenate([[-np.tan(x) for x in np.linspace(np.pi/4, 0, seg+1)], [np.tan(x) for x in np.linspace(0, np.pi/4, seg+1)]]); s1 = np.r_[-np.ones(seg+1), np.ones(seg+1)]
            m = len(t1)
            for i in range(m):
                for j in range(m):
                    d = np.zeros(3); d[ax] = s; d[b] = t1[i]; d[c] = t1[j]; d /= np.linalg.norm(d); p = d*r; p[ax] += s*half[ax]; p[b] += s1[i]*half[b]; p[c] += s1[j]*half[c]; V.append(p)
            f = grid_faces(m, m); F.append((f if s > 0 else f[:, ::-1])+o)
    return np.array(V), np.vstack(F)

def place(V, at=(0, 0, 0), rot=(0, 0, 0), scale=1):
    from math import cos, sin
    a, b, c = np.radians(rot); X = np.array([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]]); Y = np.array([[cos(b), 0, sin(b)], [0, 1, 0], [-sin(b), 0, cos(b)]]); Z = np.array([[cos(c), -sin(c), 0], [sin(c), cos(c), 0], [0, 0, 1]])
    return (np.asarray(V)*scale)@(Y@X@Z).T+np.asarray(at)

def extrude(poly, h, bevel=.0015, res=.05):
    """Пластина из контура: координаты (u,v,w), w от 0 до h, с фаской."""
    VV, FF, o = [], [], 0
    for pg in polys(poly):
        inn = pg.buffer(-bevel, join_style='mitre') if bevel else pg
        if inn.is_empty or inn.geom_type != 'Polygon': inn, b = pg, 0
        rings, V, Sg, H = [], [], [], []
        for ri, r in enumerate([pg.exterior, *pg.interiors]):
            c = np.asarray(r.coords)[:-1]; c = c if Polygon(c).exterior.is_ccw else c[::-1]; n = len(c)
            k = sum(map(len, V)); V.append(c); Sg.append(np.c_[np.arange(n), (np.arange(n)+1) % n]+k); rings.append((k, n, ri))
            if ri: H.append(Polygon(c).representative_point().coords[0])
        d = dict(vertices=np.vstack(V), segments=np.vstack(Sg))
        if H: d['holes'] = np.array(H)
        t = tr.triangulate(d, 'pYY'); c = t['vertices']; T = t['triangles']; n = len(c)
        # смещение внутрь по биссектрисе
        off = np.zeros((n, 2))
        for k, m, ri in rings:
            q = c[k:k+m]; e1 = unit(q-np.roll(q, 1, 0)); e2 = unit(np.roll(q, -1, 0)-q); n1 = np.c_[-e1[:, 1], e1[:, 0]]; n2 = np.c_[-e2[:, 1], e2[:, 0]]
            bs = unit(n1+n2); off[k:k+m] = bs/np.maximum((bs*n1).sum(1), .35)[:, None]*(1 if ri == 0 else -1)
        a = c+off*bevel; V3 = np.vstack([np.c_[a, np.zeros(n)], np.c_[c, np.full(n, bevel)], np.c_[c, np.full(n, h-bevel)], np.c_[a, np.full(n, h)]]); F = [T[:, ::-1], T+3*n]
        for k, m, ri in rings:
            for l in range(3):
                for i in range(m):
                    p, q = k+i+l*n, k+(i+1) % m+l*n; f = [[p, q, q+n], [p, q+n, p+n]]; F.append(np.array(f) if ri == 0 else np.array(f)[:, ::-1])
        VV.append(V3); FF.append(np.vstack(F)+o); o += len(V3)
    return np.vstack(VV), np.vstack(FF)

def frames(path, up=(0, 1, 0), closed=False):
    p = np.asarray(path, float); t = unit((np.roll(p, -1, 0)-np.roll(p, 1, 0)) if closed else np.gradient(p, axis=0)); u = np.broadcast_to(np.asarray(up, float), p.shape)
    b = unit(np.cross(t, u)); n = unit(np.cross(b, t)); return p, t, n, b

def sweep(path, prof, up=(0, 1, 0), closed=False, scale=None, caps=True):
    """Профиль [(вбок, вверх)] вдоль пути."""
    p, t, n, b = frames(path, up, closed); pr = np.asarray(prof, float); m = len(pr); s = np.ones(len(p)) if scale is None else np.asarray(scale)
    V = (p[:, None]+b[:, None]*pr[None, :, :1]*s[:, None, None]+n[:, None]*pr[None, :, 1:]*s[:, None, None]).reshape(-1, 3); F = grid_faces(len(p), m, closed, True)
    if not closed and caps:
        k = len(V); V = np.vstack([V, V[:m].mean(0), V[-m:].mean(0)]); o = (len(p)-1)*m
        F = np.vstack([F, [[k, i, (i+1) % m] for i in range(m)], [[k+1, o+(i+1) % m, o+i] for i in range(m)]])
    return orient(V, F)

def orient(V, F):
    V, F = np.asarray(V, float), np.asarray(F, int)
    c = np.einsum('ij,ij->i', V[F[:, 0]], np.cross(V[F[:, 1]], V[F[:, 2]])).sum(); return V, (F if c > 0 else F[:, ::-1])

def circle(r, n=12, r2=None, a0=0): a = np.linspace(0, 2*np.pi, n, endpoint=False)+a0; return np.c_[np.cos(a)*r, np.sin(a)*(r2 or r)]
def tube(path, r, n=10, closed=False, step=None, smooth=True):
    p = curve(path, step or max(.006, r*1.2), closed, smooth) if smooth else np.asarray(path, float)
    if closed: p = p[:-1]
    d = p.max(0)-p.min(0); up = np.eye(3)[np.argmin(d)]; return sweep(p, circle(r, n), up, closed)

def revolve(prof, n=48, axis='x', a0=0, a1=2*np.pi):
    """prof: [(вдоль оси, радиус)]"""
    pr = np.asarray(prof, float); full = abs(a1-a0-2*np.pi) < 1e-6; a = np.linspace(a0, a1, n, endpoint=not full); V = np.stack([np.broadcast_to(pr[:, 0], (len(a), len(pr))), np.cos(a)[:, None]*pr[:, 1], np.sin(a)[:, None]*pr[:, 1]], -1).reshape(-1, 3)
    return V, grid_faces(len(a), len(pr), full)

def loft(secs, closed_v=True, caps=True):
    """Сечения одинаковой длины подряд."""
    s = np.asarray(secs, float); a, b = s.shape[:2]; V = s.reshape(-1, 3); F = grid_faces(a, b, False, closed_v)
    if caps and closed_v:
        k = len(V); V = np.vstack([V, s[0].mean(0), s[-1].mean(0)]); o = (a-1)*b
        F = np.vstack([F, [[k, i, (i+1) % b] for i in range(b)], [[k+1, o+(i+1) % b, o+i] for i in range(b)]])
    return orient(V, F) if closed_v else (V, F)
