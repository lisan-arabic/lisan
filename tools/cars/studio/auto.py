"""Любая машина по своим линиям. Использование: см. cars/*.py
B = Body(план, плечо); B.row(...) борт; B.tl(...) верх; B.canopy(станции); B.finish(...) раскрой; дальше детали и тюнинг."""
from core import *
BLK, DK, ALU = (.006, .006, .007), (.012, .012, .013), (.55, .56, .58)
def sm(pts, r): p = pts if hasattr(pts, 'buffer') else Polygon(pts); return p.buffer(-r).buffer(2*r).buffer(-r)
def fixn(V, F, toward=None, away=None):
    n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V[F].mean(1); d = (np.asarray(toward)-c) if toward is not None else (c-np.asarray(away)); return F if np.einsum('ij,ij->', n, d) > 0 else F[:, ::-1]

class Body:
    def __init__(s, BP, SH, ybot=.14, ytop=1.2, step=.0125, hw=1.1):
        BP = np.array(BP, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(BP, axis=0), axis=1))]; cs = CubicSpline(t, BP, bc_type=((1, (1, 0)), (1, (-1, 0)))); q = cs(np.linspace(0, t[-1], 5000)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        s.q, s.L, s.AL = q, L, L[-1]; s.bx, s.bz = CubicSpline(L, q[:, 0]), CubicSpline(L, q[:, 1]); tg = np.gradient(q, L, axis=0); side = np.abs(tg[:, 1]) > .45; i = np.where(side)[0]; s.i0, s.i1 = i[0], i[-1]
        s.M = Mesh(); s.ybot = ybot; AL = s.AL; s.step = step
        ys_ = PchipInterpolator(*zip(*[(s.K(k), y) for k, y in SH])); g = np.linspace(0, AL, 64); s._ys = CubicSpline(g, ys_(g)); s.W = Field(0, AL, ybot-.06, ytop, step); s.T = Field(q[:, 1].min()-.12, q[:, 1].max()+.12, 0, hw, step, True); s.wcr = []
    def K(s, k):
        """ключ места на линии борта: число = z, ('f',x) спереди, ('r',x) сзади, 'F' 'R' ось"""
        if k == 'F': return 0.
        if k == 'R': return s.AL
        if isinstance(k, tuple):
            m = (np.arange(len(s.L)) <= s.i0+400) if k[0] == 'f' else (np.arange(len(s.L)) >= s.i1-400); x, a = s.q[m, 0], s.L[m]
            if k[0] == 'f': j = np.argmax(x >= k[1]) if (x >= k[1]).any() else len(x)-1; return float(np.interp(k[1], x[:j+1], a[:j+1]))
            x, a = x[::-1], a[::-1]; j = np.argmax(x >= k[1]) if (x >= k[1]).any() else len(x)-1; return float(np.interp(k[1], x[:j+1], a[:j+1]))
        m = slice(s.i0, s.i1+1); return float(np.interp(-k, -s.q[m, 1], s.L[m]))
    def P(s, pts): return [(s.K(k), y) for k, y in pts]
    def ys(s, a): return s._ys(a)
    def ysk(s, k): return float(s._ys(s.K(k)))
    def Bn(s, a): tx, tz = s.bx(a, 1), s.bz(a, 1); l = np.hypot(tx, tz); return -tz/l, tx/l
    def row(s, pts, w=1., crease=None):
        """[(место, y или None=плечо, смещение)]"""
        s.W.line([(s.K(k), s.ysk(k) if y is None else y, d) for k, y, d in pts], w, crease)
    def arch(s, z0, y0, r, d, w=2, lip=.055):
        s.AR = getattr(s, 'AR', [])+[(z0, r)]
        th = np.radians(np.arange(-28, 209, 12)); s.row([(z0+r*np.cos(t), y0+r*np.sin(t), d) for t in th], w); r2 = r+lip; th = np.radians(np.arange(8, 173, 10)); s.row([(z0+r2*np.cos(t), min(y0+r2*np.sin(t), s.ysk(z0+r2*np.cos(t))-.012), d-.006) for t in th], 1)
    def wall(s, k=60):
        s.W.solve(k)
        rd = getattr(s, 'rd', None); gx, gw = np.polynomial.legendre.leggauss(8); gx, gw = (gx+1)/2, gw/2
        def fw(a, y):
            a = np.asarray(a, float); y = np.asarray(y, float); nx, nz = s.Bn(a); d = s.W(a, y); h = y
            if rd: H = s.ys(a)-s.ybot; e = (y-s.ybot)/H-.60; d = d-rd[3](a)*np.where(e < 0, (e/.60)**2, (e/.40)**2*.35) # бочка: борт нигде не плоский
            if rd: # борт у плеча закругляется внутрь: y остаётся местом на чертеже, высота и вылет идут по дуге
                R, th = rd[0](a), rd[1](a); y0 = s.ys(a)-R; t = np.clip((y-y0)/R, 0, 1.15); q = th[..., None]*(t[..., None]*gx)**1.25; h = np.where(t > 0, y0+R*t*(np.cos(q)@gw), y); d = d-R*t*(np.sin(q)@gw)
            return np.c_[s.bx(a)+nx*d, h, s.bz(a)+nz*d]
        s.WALL = Surf(fw); s.WALL.flip = False; n = s.WALL.n([[s.K(0.), (s.ybot+s.ysk(0.))/2]])[0, 0]; s.WALL.flip = n < 0
        s.sa = np.linspace(0, s.AL, 261); s.SP = fw(s.sa, s.ys(s.sa)); s.SP[[0, -1], 0] = 0
    def tl(s, pts, w=1., crease=None): s.T.line([(z, x, y) for x, z, y in pts], w, crease)
    def top(s, k=60):
        if getattr(s, 'rd', None): # линии, оставшиеся за новым краем, тянули бы кромку вверх
            g = Polygon(np.vstack([s.SP[:, [2, 0]], [[s.SP[-1, 2], -1], [s.SP[0, 2], -1]]])); s.T.P = [p[contains_xy(g, p[:, 0], p[:, 1]) & (nearest(s.SP[:, [2, 0]], p[:, :2].copy()) > .035)] for p in s.T.P]
        s.T.P.append(np.c_[s.SP[:, 2], s.SP[:, 0], s.SP[:, 1], np.full(len(s.SP), 6.)]); s.T.solve(k); getattr(s, 'rd', None) and s.roll(); s.TOP = Surf(lambda z, x: np.c_[x, s.T(z, np.abs(x)), z]); s.TOP.flip = s.TOP.n([[0, .3]])[0, 1] < 0
    def roll(s):
        """верх у плеча скатывается к борту: наклон на кромке продолжает борт, дальше тонкая пластина сама переходит в общий изгиб"""
        P = s.SP[:, [2, 0]]; ins = Polygon(np.vstack([P, [[P[-1, 0], -1], [P[0, 0], -1]]])); a = s.sa; th, L = s.rd[1](a), s.rd[2](a); c = 1/np.tan(th); n = 2.2; f = lambda d, i: c[i]*L[i]/n*(1-(1-np.clip(d/L[i], 0, 1))**n)
        t = np.gradient(P, axis=0); t[[0, -1]] = [[0, 1], [0, -1]]; t = unit(t); N = np.c_[t[:, 1], -t[:, 0]]; N = N*np.sign(((P[130]*[1, 0]-P[130])*N[130]).sum()); F = Field(s.T.u[0], s.T.u[-1], s.T.v[0], s.T.v[-1], .0165, True); I = np.arange(261)
        for k, w in ((-.045, 2), (-.02, 4), (0, 12), (.02, 8), (.04, 4), (.065, 2), (.09, 1)):
            q = P+N*k; o = np.abs(nearest(P, q)-abs(k)) < .002; o &= q[:, 1] > -1e-6; F.P.append(np.c_[q[o], f(k, I[o]) if k > 0 else k*c[o], np.full(o.sum(), float(w))])
        Z, X = np.meshgrid(np.arange(P[:, 0].min(), P[:, 0].max(), .06), np.arange(0, 1.1, .06), indexing='ij'); G = np.c_[Z.ravel(), X.ravel()]; G = G[contains_xy(ins, G[:, 0], G[:, 1])]; d2 = np.sqrt(((G[:, None]-P[None])**2).sum(2)); d = d2.min(1); w = np.exp(-(d2-d[:, None])/.10); h = (w*(c*L/n)).sum(1)/w.sum(1); o = d > .15; F.P.append(np.c_[G[o], h[o], np.full(o.sum(), .6)])
        F.solve(60); g = np.meshgrid(s.T.u, s.T.v, indexing='ij'); s.T.z = s.T.z+F(g[0].ravel(), g[1].ravel()).reshape(s.T.z.shape); s.T.f = RectBivariateSpline(s.T.u, s.T.v, s.T.z, kx=3, ky=3)
    def canopy(s, ST, edge=.035, bulge=.018):
        """станции спереди назад: z, пояс x,y, рейка x,y, центр y"""
        ST = np.array(ST, float)[::-1]; z = ST[:, 0]; cv = [CubicSpline(z, ST[:, i]) for i in range(1, 6)]; NS = 61; u = np.linspace(0, 1, NS); zz = np.linspace(z[0], z[-1], 260); s.SC = 1.0; G = []
        for q in zz:
            bx, by, rx, ry, cy = [float(c(q)) for c in cv]; dx, dy = rx-bx, ry-by; l = np.hypot(dx, dy); nx, ny = dy/l, -dx/l; f = min(1, l/.3); b = bulge*f; k = edge*f
            p = np.array([(bx-dx*.25, by-dy*.25), (bx, by), (bx+dx*.5+nx*b, by+dy*.5+ny*b), (rx-dx/l*k, ry-dy/l*k), (rx-k*.9, ry+(cy-ry)*.10+.004*f), (rx*.62, ry+(cy-ry)*.62), (rx*.3, ry+(cy-ry)*.91), (0, cy), (-rx*.3, ry+(cy-ry)*.91)]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1)**.75)]; g = CubicSpline(t, p); G.append(np.vstack([g(np.linspace(t[0], t[3], NS//2+1))[:-1], g(np.linspace(t[3], t[7], NS//2+1))]))
        G = np.array(G); cx, cy_ = RectBivariateSpline(zz, u*s.SC, G[:, :, 0]), RectBivariateSpline(zz, u*s.SC, G[:, :, 1]); s.CAN = Surf(lambda z, v: np.c_[cx.ev(z, v), cy_.ev(z, v), z]); s.CAN.flip = s.CAN.n([[z.mean(), s.SC]])[0, 1] < 0; s.cz = (z[0]+.004, z[-1]-.004)
        cz, cs = np.meshgrid(np.linspace(*s.cz, 500), np.linspace(0, s.SC, 241), indexing='ij'); cp = s.CAN.p(np.c_[cz.ravel(), cs.ravel()]).reshape(500, 241, 3); d = cp[:, :, 1]-s.T(cz.ravel(), np.clip(cp[:, :, 0], 0, 1.05).ravel()).reshape(500, 241); cut = []
        for i in range(500):
            k = np.where(d[i] < 0)[0]
            if len(k) and k[-1] < 240: j = k[-1]; f = d[i, j]/(d[i, j]-d[i, j+1]); cut.append((cz[i, 0], cs[i, j]+f*(cs[i, j+1]-cs[i, j])))
            elif not len(k): cut.append((cz[i, 0], 0.))
        s.CUT = np.array(cut); s.CXZ = s.CAN.p(s.CUT); s.cv = cv
    # ---- раскрой
    def prep(s):
        sa, SP = s.sa, s.SP; SN = unit(s.WALL.n(np.c_[sa, s.ys(sa)])+s.TOP.n(SP[:, [2, 0]])); SN[[0, -1], 0] = 0; SN = unit(SN); ip, inn = interp1d(sa, SP, axis=0), interp1d(sa, SN, axis=0); shl = LineString(SP[:, [2, 0]]); sx = np.r_[0, np.cumsum(np.linalg.norm(np.diff(SP[:, [2, 0]], axis=0), axis=1))]; AL = s.AL; W, T, C, SC = s.WALL, s.TOP, s.CAN, s.SC; yi = s.ys(sa)
        def wl(q):
            a = np.clip(q[:, 0], 0, AL); P, N = W.p(q), W.n(q); k = abs(q[:, 1]-np.interp(a, sa, yi)) < 1e-6; P[k], N[k] = ip(a[k]), unit(inn(a[k])); e = (a < 1e-7) | (a > AL-1e-7); P[e, 0] = 0; N[e, 0] = 0; return P, unit(N)
        def tk(q):
            P, N = T.p(q), T.n(q)
            for i, (z, x) in enumerate(q):
                if x < 1e-7: P[i, 0] = N[i, 0] = 0
                pt = Point(z, x)
                if shl.distance(pt) < 1e-6: a = np.interp(shl.project(pt), sx, sa); P[i], N[i] = ip(a), unit(inn(a))
            return P, unit(N)
        def ck(q): P, N = C.p(q), C.n(q); e = abs(q[:, 1]-SC) < 1e-7; P[e, 0] = 0; N[e, 0] = 0; return P, unit(N)
        s.LW = (wl, lambda p: abs(p[1]-np.interp(p[0], sa, yi)) < 1e-6 or p[0] < 1e-7 or p[0] > AL-1e-7); s.LT = (tk, lambda p: p[1] < 1e-7 or shl.distance(Point(p)) < 1e-6); s.LC = (ck, lambda p: abs(p[1]-SC) < 1e-7)
        def near(c, ds): c = np.asarray(c); t = unit(np.gradient(c, axis=0)); o = np.c_[-t[:, 1], t[:, 0]]; return np.vstack([c+o*d for d in ds])
        d1, d2 = (0, .0055, -.0055, .0165, -.0165), (0, .006, -.006, .013, -.013, .024, -.024, .042, -.042)
        s.exw = np.vstack([near(np.c_[sa, yi], d1)]+[near(q[::2], d2) for q, _ in s.W.cr]); s.ext = np.vstack([near(SP[:, [2, 0]], d1)]+[near(q[::2], d2) for q, _ in s.T.cr]); g = np.meshgrid(np.linspace(*s.cz, 110), SC/2+np.array([-.05, -.034, -.02, -.008, .004, .016, .03, .046])); s.exc = np.c_[g[0].ravel(), g[1].ravel()]
        y0 = s.ybot; s.wd = Polygon(np.vstack([np.c_[sa, yi], [[AL, yi[-1]-.0055], [AL, yi[-1]-.0115]], [[AL, y] for y in np.arange(yi[-1]-.03, y0+.01, -.03)], np.c_[np.linspace(AL, 0, 200), np.full(200, y0)], [[0, y] for y in np.arange(y0+.02, yi[0]-.02, .03)], [[0, yi[0]-.0115], [0, yi[0]-.0055]]])).buffer(0)
        s.td = Polygon(np.vstack([SP[:, [2, 0]], [[SP[-1, 2]+.0055, 0], [SP[-1, 2]+.0115, 0]], [[z, 0] for z in np.arange(SP[-1, 2]+.03, SP[0, 2]-.02, .03)], [[SP[0, 2]-.0115, 0], [SP[0, 2]-.0055, 0]]])).buffer(0)
        c = s.CUT; s.cd = Polygon(np.vstack([c, [[c[-1, 0], SC]], [[z, SC] for z in np.arange(c[-1, 0]-.02, c[0, 0]+.01, -.03)], [[c[0, 0], SC]]])).buffer(0); x = s.CXZ; s.cplan = Polygon(np.vstack([x[:, [2, 0]], [[x[-1, 2], -.1], [x[0, 2], -.1]]])).buffer(0)
    def cl(s, pts, smooth=True, wall=True): return LineString(curve(s.P(pts) if wall else pts, .02, smooth=smooth))
    def seal(s, S, lines, dom, lift=-.0125, w=.013):
        for l in lines: panel(s.M, S, l.buffer(w, cap_style='flat').intersection(dom), 'soft', 'body', .05, None, depth=.002, col=BLK, lift=lift, name='seal')
    def pocket(s, S, poly, vec, shrink=.9, wall='paint2', grille=.55, back=BLK, col=None, g='body', dom=None, mk='mesh'):
        M = s.M; q = poly if dom is None else poly.intersection(dom); vec = np.asarray(vec, float); col = col or ((.30, .30, .30) if wall == 'paint2' else (.014, .014, .015))
        for pg in polys(q):
            r = np.asarray(pg.exterior.segmentize(.035).coords)[:-1]; P = S.p(r)-S.n(r)*.004; c = P.mean(0); ax = abs(P[:, 0]).min() < 1e-3 and dom is not None; c = c*[0, 1, 1] if ax else c; ring = lambda t: c+(P-c)*(1-(1-shrink)*t)+vec*t; n = len(r); A = ring(0); keep = ~((abs(A[:, 0]) < 1e-3) & (abs(np.roll(A, -1, 0)[:, 0]) < 1e-3)) if ax else np.ones(n, bool); V = np.vstack([A, ring(.15), ring(1)]); F = np.array([f for i in range(n) if keep[i] for l in (0, n) for f in ([i+l, (i+1) % n+l, (i+1) % n+l+n], [i+l, (i+1) % n+l+n, i+l+n])])
            g_ = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); fl = np.einsum('ij,ij->i', g_, c+vec*.5-V[F[:, 0]]) < 0; F[fl] = F[fl][:, ::-1]; solid(M, V, F, wall, g, col, 40, name='pocket'); t = tr.triangulate(dict(vertices=r, segments=np.c_[np.arange(n), (np.arange(n)+1) % n]), 'pYY')['triangles']
            for tt, kk, cc in ([(grille, mk, (1, 1, 1))] if grille else [])+[(1, 'soft', back)]:
                R = ring(tt); f = t.copy(); nn = np.cross(R[f[:, 1]]-R[f[:, 0]], R[f[:, 2]]-R[f[:, 0]]); k = (nn@vec) > 0; f[k] = f[k][:, ::-1]; M.add(R, np.broadcast_to(unit(-vec), R.shape), f, kk, g, cc, name='pocket')
                if tt == 1: M.add(R, np.broadcast_to(unit(-vec), R.shape), f[:, ::-1], kk, g, cc, name='pocket') # и с изнанки: на загибе взгляд сбоку проходил насквозь
    def hug(s, poly, nd, k='piano', dom=None, wall='soft', g='body', col=(.01, .01, .011)):
        M, S = s.M, s.WALL; q = poly if dom is None else poly.intersection(dom)
        for pg in polys(q):
            r = np.asarray(pg.exterior.segmentize(.02).coords)[:-1]; n = len(r); P, N = S.p(r), S.n(r); ax = P[:, 0] < 1e-3; keep = ~(ax & np.roll(ax, -1)) if dom is not None else np.ones(n, bool); V = np.vstack([P-N*.003, P-N*(nd+.002)]); F = np.array([f for i in range(n) if keep[i] for f in ([i, (i+1) % n, (i+1) % n+n], [i, (i+1) % n+n, i+n])]); c = P.mean(0)*([0, 1, 1] if dom is not None else 1); solid(M, V, fixn(V, F, toward=c), wall, g, col, 40, name='pocket')
            panel(M, S, pg.buffer(.001) if dom is None else pg.buffer(.001).intersection(dom), k, g, .04, None, lift=-nd, depth=.002, bevel=.0005, back='soft')
    def w3(s, a, y, h=.01): return (s.WALL.p([[a, y]])-s.WALL.n([[a, y]])*h)[0]
    def t3(s, z, x, h=.01): return (s.TOP.p([[z, x]])-s.TOP.n([[z, x]])*h)[0]
    def strip(s, pts, r, kind, g='body', col=(1, 1, 1), flat=1., n=8, up=(0, 1, 0), one=False): V, F = sweep(curve(pts, .02), circle(r, n, r*flat), up); solid(s.M, V, F, kind, g, col, 60, one=one)
    def blade(s, path, chord, th, kind='paint2', g='body', d=(0, 0, -1), col=(1, 1, 1), one=False):
        p = curve(path, .03); d = unit(np.asarray(d, float)); t = unit(np.gradient(p, axis=0)); n = unit(np.cross(t, d)); pr = [(0, 0), (.06, .5), (.35, 1), (.75, .8), (1, .1), (1, -.1), (.75, -.8), (.35, -1), (.06, -.5)]; V, F = loft([[a+d*u*chord+m*v*th/2 for u, v in pr] for a, m in zip(p, n)]); solid(s.M, V, F, kind, g, col, 50, one=one)
    def fin(s, x, pts, th=.007, rx=0, g='body', k='paint2', one=False): V, F = extrude(Polygon(pts), th, .0015); V = np.c_[V[:, 2]+x-th/2+rx*(V[:, 1]-.1), V[:, 1], V[:, 0]]; V, F = orient(V, F); solid(s.M, V, F, k, g, ang=30, one=one)
    def plate(s, pg, y, h, kind='paint2', col=(1, 1, 1), bv=.003, one=False, zone='', g='body'): V, F = extrude(pg, h, bv); V = np.c_[V[:, 0], V[:, 2]+y, V[:, 1]]; V, F = orient(V, F); solid(s.M, V, F, kind, g, col, 30, zone=zone, one=one)
    def outline(s, hi, lo, off): k = (s.q[:, 1] < hi) & (s.q[:, 1] > lo); nx, nz = s.Bn(s.L[k]); return np.c_[s.q[k, 0]+nx*off, s.q[k, 1]+nz*off]
    def box(s, size, at, rot=(0, 0, 0), kind='soft', col=DK, r=.006, g='body', seg=1, one=False, zone=''): V, F = rbox(size, r, seg); solid(s.M, place(V, at, rot), F, kind, g, col, 35, zone, one=one)
    def tube(s, path, r, kind, col=(1, 1, 1), g='body', n=10, one=False, closed=False, smooth=True, zone=''): V, F = tube(path, r, n, closed, smooth=smooth, step=max(.012, r*1.1) if smooth else None) if smooth else tube(np.asarray(path, float), r, n, closed, smooth=False); solid(s.M, V, F, kind, g, col, 60, zone, one=one)
    def lathe(s, prof, at, d, kind, n=24, g='body', col=(1, 1, 1), ang=35, one=False, zone=''):
        V, F = revolve(prof, n); d = unit(np.asarray(d, float)); u = np.array([0, 1, 0]) if abs(d[1]) < .9 else np.array([1, 0, 0]); b = unit(np.cross(d, u)); u = np.cross(b, d); V = V[:, :1]*d+V[:, 1:2]*u+V[:, 2:]*b+np.asarray(at); solid(s.M, V, F, kind, g, col, ang, zone, one=one)

    def finish(s, c):
        """c: словарь раскроя, все контуры борта в (место, y), верха в (z, x), фонаря в (z, доля 0 пояс .. 1 рейка .. 2 центр)"""
        s.prep(); M, G = s.M, .0019; s.c = c; half = sbox(0, -1, s.AL, 3); AL = s.AL
        arches = []
        for z0, y0, r in c['arches']: t = np.radians(np.arange(-65, 246, 4)); arches.append(Polygon([(s.K(z0+r*np.cos(a)), y0+r*np.sin(a)) for a in t]))
        wd = s.wd.difference(unary_union(arches)); ops = []
        for o in c.get('open', []): o['pg'] = sm(s.sym(o['p'], o.get('mid')), o.get('r', .010)); ops.append(o['pg'])
        for o in c.get('lamp', [])+c.get('tail', []):
            if o.get('on', 'w') == 'w': o['pg'] = sm(s.sym(o['p'], o.get('mid')), o.get('r', .008)); ops.append(o['pg'])
        low = Polygon([(0, 0), *[(s.K(k), y) for k, y in c['low']], (AL, 0)]).buffer(0) # нижний край
        wp = wd.difference(low).difference(unary_union(ops)) if ops else wd.difference(low)
        doors = [(s.cl([*a]), s.cl([*b])) for a, b in c['doors']]; lines = [l for d in doors for l in d]+[s.cl(l['p'], l.get('s', True)) for l in c.get('cuts', [])]
        clad = unary_union([Polygon(s.P(p)).buffer(0) for p in c.get('clad', [])]) if c.get('clad') else Polygon(); lines += [LineString(g.exterior.coords) for g in polys(clad)]
        dp = [Polygon([*a.coords, *list(b.coords)[::-1]]).buffer(0) for a, b in doors]; cw = unary_union([l.buffer(G) for l in lines])
        for p in polys(wp.difference(cw)):
            q = p.representative_point(); k = c.get('cladk', 'paint2') if clad.contains(q) else 'paint'; g = 'doorL' if dp and dp[0].contains(q) and k == 'paint' else 'body'; panel(M, s.WALL, p, k, g, .034, s.LW, extra=s.exw, depth=.018, back='soft' if g == 'doorL' else False, col=(1, 1, 1) if k != 'soft' else (.022, .022, .024))
        s.seal(s.WALL, lines, wp.buffer(-.001))
        # верх
        hood = Polygon([(c['hood'][0][0], -.1), *curve(c['hood'], .02), (c['hoodb'][-1][0], -.1)][:1]+[tuple(x) for x in curve(c['hood'], .02)]+[tuple(x) for x in curve(c['hoodb'], .02)]+[(c['hoodb'][-1][0], -.1)]).buffer(0); cowl = Polygon([(c['hoodb'][-1][0], -.1)]+[tuple(x) for x in curve(c['hoodb'], .02)][::-1]+[tuple(x) for x in c['cowl']]+[(c['cowl'][-1][0], -.1)]).buffer(0).difference(s.cplan)
        tb = [s.cl(l, wall=False) for l in c.get('topcuts', [])]; td = [(s.cl(a, wall=False), s.cl(b, wall=False)) for a, b in c['doort']]; tdp = [Polygon([*a.coords, *list(b.coords)[::-1]]).buffer(0) for a, b in td]; trunk = Polygon([(c['trunk'][0][0], -.1)]+[tuple(x) for x in curve(c['trunk'], .02)]+[(c['trunk'][-1][0], -.1)]).buffer(0) if c.get('trunk') else Polygon(); tops = []
        for o in c.get('topen', [])+[q for q in c.get('lamp', []) if q.get('on') == 't']: o['pg'] = sm(o['p'] if min(x for _, x in o['p']) > 0 else o['p'], o.get('r', .008)); tops.append(o['pg'])
        bed = Polygon([(z, x) for z, x in c['bed']]).buffer(0) if c.get('bed') else None
        if bed: tops.append(bed)
        tp = s.td.difference(unary_union([s.cplan.buffer(-.004), *tops])); ls = [LineString(hood.exterior.coords), LineString(cowl.exterior.coords) if cowl.geom_type == 'Polygon' else LineString([(9, 9), (9, 9.1)]), *tb, *[l for d in td for l in d]]+([LineString(trunk.exterior.coords)] if c.get('trunk') else [])
        for p in polys(tp.difference(unary_union([l.buffer(G) for l in ls]))):
            q = p.representative_point(); g, k = 'body', 'paint'
            if hood.contains(q): g, k = 'hood', 'hoodp'
            elif cowl.contains(q): k = 'soft'
            elif tdp and tdp[0].contains(q): g = 'doorL'
            elif trunk.contains(q): g = 'hatch'
            panel(M, s.TOP, p, k, g, .034, s.LT, extra=s.ext, depth=.016, back='soft' if g in ('hood', 'hatch') else False, col=(1, 1, 1) if k != 'soft' else (.016, .016, .018))
        s.seal(s.TOP, ls, tp.buffer(-.001).intersection(sbox(-4, 0, 4, 2)))
        # фонарь
        m = s.SC/2; u = lambda p: [(z, k*m) for z, k in p]; cd = s.cd; mir = lambda b: b.union(affinity.scale(b, 1, -1, origin=(0, s.SC))).buffer(1e-4); glass = [(Polygon(u(c['ws'])).buffer(0), 'glass', 'body')]+[(sm(u(p), .008), 'glass', 'doorL' if i == 0 else 'body') for i, p in enumerate(c['dlo'])]+([(Polygon(u(c['rw'])).buffer(0), 'glass', c.get('rwg', 'body'))] if c.get('rw') else [])
        roof = Polygon(u(c['roof'])).buffer(0)
        for pg, k, g in glass: panel(M, s.CAN, pg.intersection(cd), k, g, .05, s.LC, lift=-.0025, depth=.006, bevel=.001)
        panel(M, s.CAN, roof.intersection(cd), c.get('roofk', 'roof'), 'body', .04, s.LC, extra=s.exc, lift=-.0003, depth=.012, bevel=.0012)
        blk = Polygon(u(c['pill'])).buffer(0).intersection(cd).difference(unary_union([p.buffer(G) for p, _, _ in glass])) if c.get('pill') else Polygon(); fr = cd.difference(unary_union([p.buffer(G*1.3) for p, _, _ in glass]+[roof.buffer(G)]))
        for p in polys(fr):
            for p2, k in [(x, 'paint') for x in polys(p.difference(blk.buffer(.001)))]+[(x, 'piano') for x in polys(p.intersection(blk))]: panel(M, s.CAN, p2, k, 'body', .034, s.LC, extra=s.exc, depth=.016, back='soft')
        s.seal(s.CAN, [LineString(q.exterior.coords) for q, _, _ in glass]+[LineString(roof.exterior.coords)], cd.buffer(-.002).intersection(sbox(-4, 0, 4, s.SC)), w=.016)
        for q, _, g in glass: b = q.intersection(cd); panel(M, s.CAN, b.difference(mir(b).buffer(-.018)).intersection(sbox(-4, 0, 4, s.SC)), 'soft', g, .05, s.LC, col=BLK, lift=-.0045, depth=.001, name='frit')
        lin = cd.difference(unary_union([q.buffer(.006) for q, _, _ in glass])).intersection(sbox(-4, 0, 4, s.SC)); n0 = len(M.parts); panel(M, s.CAN, lin, 'alc', 'body', .07, None, col=(.030, .030, .032), lift=-.028, depth=.001, bevel=.001, zone='cab')
        for p in M.parts[n0:]: p['N'] = -p['N']; p['T'] = p['T'][:, ::-1]
        # карманы
        for o in [q for q in c.get('open', []) if q.get('nd')]: s.hug(o['pg'], o['nd'], o.get('mk', 'piano'), half if o.get('mid') else None, o.get('wall', 'soft'))
        for o in [q for q in c.get('open', []) if not q.get('nd')]: s.pocket(s.WALL, o['pg'], o['v'], o.get('sh', .85), o.get('wall', 'soft'), o.get('gr', .45), dom=half if o.get('mid') else None, mk=o.get('mk', 'mesh'))
        for o in c.get('topen', []): s.pocket(s.TOP, o['pg'], o['v'], .85, 'paint2', .8)
        for z0, y0, r in c['arches']: # ниши
            x0 = c.get('linx', .58); xo = float(s.bx(s.K(z0)))-.06; V, F = revolve([(x0+.06, .05), (x0+.06, r-.03), (x0+.11, r+.004), (xo, r+.004)], 30, a0=np.radians(-25), a1=np.radians(205)); V = np.c_[V[:, 0], V[:, 2]+y0, V[:, 1]+z0]; V[:, 1] = np.minimum(V[:, 1], s.T(V[:, 2], V[:, 0])-.022); solid(M, V, fixn(V, F, toward=[(x0+xo)/2, y0, z0]), 'soft', col=(.008, .008, .009), zone='deep')
    def sym(s, p, mid=None):
        """контур борта; mid='F'/'R' достраивает зеркало через ось"""
        q = s.P(p)
        if mid == 'F': q = q+[(-a, y) for a, y in q[::-1]]
        if mid == 'R': q = q+[(2*s.AL-a, y) for a, y in q[::-1]]
        return q
