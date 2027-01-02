"""Кузов с местами крепления: бамперы, капот, пороги, крылья, крыша меняются целиком, стык у всех вариантов один и тот же.
Любая деталь строится на поверхности этой машины. Добавка формы гаснет к стыку, поэтому щелей и ступенек нет.
Имя группы: v.<место>.<номер>[.<петля>][:<кузова>]   петля doorL doorR hood hatch, кузова через запятую (место 5)."""
from kit import *
G = .0019
ss = lambda t: (lambda q: q*q*(3-2*q))(np.clip(t, 0, 1))

class Skin:
    """поверхность борта или верха с добавкой формы; у стыков добавка равна нулю"""
    def __init__(s, B, top=False): s.B, s.top, s.S, s.fe, s.ma = B, top, (B.TOP if top else B.WALL), [], []
    def ridge(s, pts, w, h): s.fe.append(('r', curve(pts, .01), w, h)); return s
    def pad(s, pg, h, soft=.05): s.fe.append(('p', pg, h, soft)); return s
    def keep(s, line, d0=.010, w=.05): s.ma.append((np.asarray(line, float), d0, w)); return s
    def free(s, pg): s.ma.append((pg, 0, .03)); return s
    def d(s, q):
        q = np.atleast_2d(q).astype(float); r = np.zeros(len(q))
        # расстояния считаем в метрах: по борту это длина, по верху z и x
        for k, a, b, c in s.fe:
            if k == 'r': r += c*np.exp(-(nearest(a, q)/b)**2)
            else: e = np.array(a.exterior.segmentize(.01).coords); i = contains_xy(a, q[:, 0], q[:, 1]); r += b*ss(np.where(i, nearest(e, q), 0)/c)
        m = np.ones(len(q))
        for l, d0, w in s.ma:
            if hasattr(l, 'exterior'): e = np.array(l.exterior.segmentize(.01).coords); i = contains_xy(l, q[:, 0], q[:, 1]); m *= ss(np.where(i, 0, nearest(e, q))/w)
            else: m *= ss((nearest(l, q)-d0)/w)
        return r*m
    def p(s, q): q = np.atleast_2d(q).astype(float); return s.S.p(q)+(s.S.n(q)*s.d(q)[:, None] if s.fe else 0)
    def n(s, q, e=1.5e-3):
        if not s.fe: return s.S.n(q)
        q = np.atleast_2d(q).astype(float); a = s.p(q+[e, 0])-s.p(q-[e, 0]); b = s.p(q+[0, e])-s.p(q-[0, e]); n = unit(np.cross(a, b)); k = np.einsum('ij,ij->i', n, s.S.n(q)) < 0; n[k] *= -1; return n
    def extra(s, e):
        out = [e]
        for k, a, b, c in s.fe:
            if k == 'r': t = unit(np.gradient(a, axis=0)); o = np.c_[-t[:, 1], t[:, 0]]; out += [a[::2]+o[::2]*b*f for f in (0, -.45, .45, -.9, .9, -1.4, 1.4, -2, 2)]
            else: # ряды точек вдоль края горба, иначе крутой край идёт зубцами
                for f in (-.06, .0, .12, .28, .5, .75, 1.05):
                    for pg in polys(a.buffer(-c*f)): out.append(np.array(pg.exterior.segmentize(.011).coords))
        return np.vstack(out)
    def lock(s):
        B = s.B; base = B.LT if s.top else B.LW
        if not s.fe: return base
        def f(q):
            P, N = base[0](q); d = s.d(q); N2 = s.n(q); k = d > 1e-5; P = P+N*0; P2 = s.p(q); P[k], N[k] = P2[k], N2[k]; ax = q[:, 1] < 1e-7 if s.top else (q[:, 0] < 1e-7) | (q[:, 0] > B.AL-1e-7); P[ax, 0] = 0; N[ax, 0] = 0; return P, unit(N)
        return f, base[1]

def _lowp(B, pts): p = B.P(pts) if isinstance(pts[0][0], (str, tuple)) or True else pts; return Polygon([(p[0][0]-1e-3*(p[0][0] < 1e-6), -1), *p, (p[-1][0], -1)])
def onwall(B, S, k, y, h=0.): q = [[k if isinstance(k, (float, np.floating)) else B.K(k), y]]; return (S.p(q)+S.n(q)*h)[0]

def pocket(B, S, poly, vec, shrink=.9, wall='paint2', grille=.5, back=BLK, col=None, g='body', mid=False, mk='mesh', top=False):
    """углубление по контуру на любой поверхности, стенки, сетка и дно"""
    M = B.M; half = (sbox(-9, 0, 9, 3) if top else sbox(0, -1, B.AL, 3)); q = poly.intersection(half) if mid else poly; vec = np.asarray(vec, float); col = col or ((.30, .30, .30) if wall in ('paint2', 'paint') else (.014, .014, .015))
    for pg in polys(q):
        r = np.asarray(pg.exterior.segmentize(.035).coords)[:-1]; P = S.p(r)-S.n(r)*.004; c = P.mean(0); c = c*[0, 1, 1] if mid else c
        if mid: P[abs(P[:, 0]) < 1.5e-3, 0] = 0
        ring = lambda t: c+(P-c)*(1-(1-shrink)*t)+vec*t; n = len(r); A = ring(0); keep = ~((abs(A[:, 0]) < 1e-3) & (abs(np.roll(A, -1, 0)[:, 0]) < 1e-3)) if mid else np.ones(n, bool)
        V = np.vstack([A, ring(.15), ring(1)]); F = np.array([f for i in range(n) if keep[i] for l in (0, n) for f in ([i+l, (i+1) % n+l, (i+1) % n+l+n], [i+l, (i+1) % n+l+n, i+l+n])]); g_ = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); fl = np.einsum('ij,ij->i', g_, c+vec*.5-V[F[:, 0]]) < 0; F[fl] = F[fl][:, ::-1]; solid(M, V, F, wall, g, col, 40, name='pocket')
        t = tr.triangulate(dict(vertices=r, segments=np.c_[np.arange(n), (np.arange(n)+1) % n]), 'pYY')['triangles']
        for tt, kk, cc in ([(grille, mk, (1, 1, 1))] if grille else [])+[(1, 'soft', back)]:
            R = ring(tt); f = t.copy(); nn = np.cross(R[f[:, 1]]-R[f[:, 0]], R[f[:, 2]]-R[f[:, 0]]); k = (nn@vec) > 0; f[k] = f[k][:, ::-1]; M.add(R, np.broadcast_to(unit(-vec), R.shape), f, kk, g, cc, name='pocket')
            if tt == 1: M.add(R, np.broadcast_to(unit(-vec), R.shape), f[:, ::-1], kk, g, cc, name='pocket') # дно видно и с изнанки: на загибе бампера взгляд сбоку проходил насквозь

def tub(B, pts, h=.30, sh=.90):
    """ванна багажника по контуру крышки: открытый багажник не просвечивает"""
    pocket(B, B.TOP, sm(list(pts)+[(z, -x) for z, x in pts[::-1]], .004).buffer(-.006), (0, -h, 0), sh, 'soft', 0, mid=True, top=True)

def region(B, S, reg, spec, g, lowdef, res=.034):
    """одна сменная панель борта: reg общий контур, spec вырезы и чёрные зоны"""
    M = B.M; hinge = ''; ops = []
    for o in spec.get('open', []): o['pg'] = sm(B.sym(o['p'], o.get('mid')), o.get('r', .010)); ops.append(o['pg'])
    q = reg.buffer(-G); q = q.union(reg.intersection(sbox(-1, -2, .004, 4))).union(reg.intersection(sbox(B.AL-.004, -2, B.AL+1, 4))) if spec.get('axis', True) else q # по оси машины половины смыкаются
    q = q.difference(_lowp(B, spec.get('low') or lowdef)); q = q.difference(unary_union(ops)) if ops else q
    blk = unary_union([Polygon(B.P(p)).buffer(0) for p in spec['blk']]) if spec.get('blk') else Polygon()
    for src, k in ((q.difference(blk) if spec.get('blk') else q, spec.get('k', 'paint')), (q.intersection(blk) if spec.get('blk') else Polygon(), spec.get('bk', 'paint2'))):
        for p in polys(src): panel(M, S, p, k, g, res, S.lock(), extra=S.extra(B.exw), depth=spec.get('depth', .018), col=(1, 1, 1) if k != 'soft' else (.022, .022, .024))
    for o in spec.get('open', []):
        if o.get('nd'): half = sbox(0, -1, B.AL, 3); w0 = B.WALL; B.WALL = S; B.hug(o['pg'], o['nd'], o.get('mk', 'piano'), half if o.get('mid') else None, o.get('wall', 'soft'), g); B.WALL = w0
        else: pocket(B, S, o['pg'], o['v'], o.get('sh', .85), o.get('wall', 'soft'), o.get('gr', .45), g=g, mid=bool(o.get('mid')), mk=o.get('mk', 'mesh'))
    if spec.get('add'): spec['add'](B, S, g)

def lip(B, off, th, g, z1, y, rear=False, inn=-.10, k='paint2'):
    if getattr(B, 'AR', None): z, r = (min if rear else max)(B.AR); z1 = min(z1, z-r-.01) if rear else max(z1, z+r+.01) # губа не заходит в арку
    p = B.outline(9, z1, off)[::12] if not rear else B.outline(z1, -9, off)[::12][::-1]; i = B.outline(9, z1, inn)[::12] if not rear else B.outline(z1, -9, inn)[::12][::-1]; pg = Polygon([(0, p[0, 1]), *p, *i[::-1], (0, i[0, 1])]).buffer(1e-5)
    if getattr(B, 'AR', None): pg = max(polys(pg.difference(sbox(.50, z1, 9, 9) if rear else sbox(.50, -9, 9, z1))), key=lambda q: q.area)
    B.plate(pg, y, th, k, g=g)

# ---------- крылья-накладки: плавный наплыв вокруг арки в цвет кузова
def flare(B, g, z0, y0, r, h=.045, w=.11, k='paint', a0=-34, a1=214, lo=None):
    lo = lo if lo is not None else B.ybot+.03
    th = np.radians(np.linspace(a0, a1, 46)); S = []
    for t in th:
        c, s_ = np.cos(t), np.sin(t); yy = y0+(r+w)*s_
        ring = []
        fade = 1.
        for u in np.linspace(1, 0, 9): # от кузова к кромке арки
            rr = r-.006+w*u; y = max(y0+rr*s_, lo); q = [[B.K(z0+rr*c), min(y, B.ysk(z0+rr*c)-.004)]]; p, n = B.WALL.p(q)[0], B.WALL.n(q)[0]; e = h*fade*(1-u**2.2)**.9*(1 if u > 0 else 1); ring.append(p+np.array([1., 0, 0])*e*max(.35, n[0])-n*(.0025 if u == 1 else 0))
        p0 = ring[-1]; ring.append(p0+[-.006, -s_*.004, -c*.004]); ring.append(p0+[-h-.030, 0, 0]); S.append(ring)
    V, F = loft(S, closed_v=False); solid(B.M, V, fixn(V, F, away=(0, y0, z0)), k, g, ang=42)
    for e in (S[0], S[-1]): # нижние торцы
        e = np.array(e); c = e.mean(0); V = np.vstack([e, c]); n = len(e); F = np.array([[n, i, (i+1) % n] for i in range(n)]); solid(B.M, V, fixn(V, F, away=(c[0], c[1]+1, c[2])), 'paint2', g, ang=30)

# ---------- крыло на багажнике или на кромке крыши
AF = np.array([(0, 0), (.02, .032), (.12, .060), (.35, .075), (.65, .062), (1, .03), (1, .024), (.65, .035), (.35, .022), (.12, -.006), (.02, -.012)])
def wing(B, g, yf, zz, ww, h, ch, xs=.42, plates=True, post=True, tilt=.10, kind='paint2'):
    """yf(z,x) высота опоры, zz передняя кромка профиля"""
    yy = yf(zz-ch*.5, 0)+h; S = [[[x, yy-.02*(x/ww)**2+b*ch+tilt*a*ch*.6, zz-a*ch*(1-.12*(x/ww)**2)] for a, b in AF] for x in np.linspace(-ww, ww, 21)]; V, F = loft(S); solid(B.M, V, F, kind, g, ang=40, one=True)
    if plates: V, F = extrude(sm([(zz+.03, yy+.03), (zz-ch-.03, yy+.055), (zz-ch-.045, yy-.06), (zz-ch*.4, yy-.07), (zz+.02, yy-.03)], .012), .008, .002); V = np.c_[V[:, 2]+ww-.004, V[:, 1], V[:, 0]]; solid(B.M, *orient(V, F), kind, g, ang=30)
    if post: a, b = zz+.01, zz-.11; V, F = extrude(Polygon([(a, yf(a, xs)-.008), (b, yf(b, xs)-.008), (zz-ch*.62, yy+.01), (zz-ch*.28, yy+.012), (zz-.02, (yf(a, xs)+yy)/2)]), .013, .003); V = np.c_[V[:, 2]+xs, V[:, 1], V[:, 0]]; solid(B.M, *orient(V, F), kind, g, ang=30)
def ducktail(B, g, yf, ze, w, rise, run, k): # губа или утиный хвост от поверхности
    S = []
    for x in np.linspace(-w, w, 21): e = max(.25, 1-abs(x/w)**4); S.append([[x, yf(ze+run, x)-.003, ze+run], [x, yf(ze+run*.5, x)+rise*.34*e, ze+run*.5], [x, yf(ze+.02, x)+rise*e, ze-.012], [x, yf(ze+.02, x)+rise*e-.010, ze-.016], [x, yf(ze+.03, x)-.004, ze+.015]])
    V, F = loft(S); solid(B.M, V, F, k, g, ang=40, one=True)

def spoilers(B, sfx, yf, ze, w, hinge='hatch', big=1.):
    h = ('.'+hinge if hinge else ''); N = lambda n: f'v.8.{n}{h}{sfx}'
    ducktail(B, N(1), yf, ze, w, .032, .16, 'paint2'); ducktail(B, N(5), yf, ze, w, .080*big, .32 if hinge == 'hatch' else .16, 'paint')
    wing(B, N(2), yf, ze+.14, w*.97, .15*big, .20); wing(B, N(3), yf, ze+.16, w*1.06, .29*big, .27, xs=.36); wing(B, N(4), yf, ze+.14, w*.97, .15*big, .18); wing(B, N(4), yf, ze+.07, w*.95, .28*big, .15, post=False)
    y1, y2 = yf(ze+.05, 0)+.15*big, yf(ze-.005, 0)+.28*big
    for q in (-1, 1): B.box((.010, y2-y1+.05, .085), (q*(w*.95-.006), (y1+y2)/2, ze+.02), kind='paint2', col=(1, 1, 1), r=.003, g=N(4), one=True) # стойки второго яруса

def roofkit(B, sfx, z0, z1):
    """z0 передний край крыши, z1 задний"""
    N = lambda n: f'v.19.{n}{sfx}'; tab = {}
    def can(z, x):
        k = round(z, 4)
        if k not in tab: p = B.CAN.p(np.c_[np.full(40, z), np.linspace(B.SC/2, B.SC, 40)]); tab[k] = (-p[:, 0], p[:, 1])
        return float(np.interp(-abs(x), *tab[k]))
    za = z1+.18; zs = np.linspace(za, z1+.03, 7); base = [(z, can(z, 0)-.006) for z in zs]; yr = can(z1+.05, 0); V, F = extrude(Polygon(base+[(z1+.012, yr+.060), (z1+.030, yr+.072), (z1+.085, yr+.048)]), .016, .006); V = np.c_[V[:, 2]-.008, V[:, 1], V[:, 0]]; solid(B.M, *orient(V, F), 'paint2', N(1), ang=40, one=True)
    a, b = z0-.10, max(z1+.05, z0-.95); S = [[[.17*x*(1-.35*t), can(a+(b-a)*t, .17*x*(1-.35*t))+.085*(1-t**2.2)*(1-abs(x)**3)+.001, a+(b-a)*t] for x in np.linspace(-1, 1, 13)] for t in np.linspace(0, 1, 10)]; V, F = loft(S, closed_v=False); solid(B.M, V, fixn(V, F, away=(0, 0, (a+b)/2)), 'paint2', N(2), ang=45, one=True); f = S[0]; V = np.array(f+[[x, can(a-.03, x), a-.03] for x, y, z in f]); F = np.array([q for i in range(12) for q in ([i, i+1, i+14], [i, i+14, i+13])]); solid(B.M, V-[0, .004, .002], fixn(V, F, toward=(0, yr, 9)), 'soft', N(2), (.006, .006, .006), one=True)
    zl = z0-.06; yl = can(zl, 0)+.055; hw = min(.49, B.CAN.p([[zl, B.SC/2]])[0, 0]-.10); n = int(hw*2/.118); B.box((hw*2, .055, .07), (0, yl, zl), (-6, 0, 0), 'soft', DK, .018, N(3), 2, True)
    for i in range(n): x = (i-(n-1)/2)*.118; B.box((.100, .038, .012), (x, yl+.003, zl+.034), (-6, 0, 0), 'chrome', (.5, .51, .53), .006, N(3), 1, True); B.box((.088, .026, .010), (x, yl+.0035, zl+.038), (-6, 0, 0), 'head', (1, 1, 1), .005, N(3), 1, True)
    for s in (-1, 1): B.tube([(s*(hw-.03), yl, zl), (s*(hw+.0), can(zl, hw)-.002, zl-.01)], .012, 'soft', DK, N(3), 8, one=True, smooth=False)

def hoods(B, hood, o, lk):
    """капоты: гладкий, с ноздрями, с горбом, под нагнетатель. Карбоновый это гладкий из карбона"""
    M = B.M; z0, z1 = o['hood']; hm = (z0+z1)/2; L = z0-z1; hw = o.get('hoodw', .50); rim = np.array(hood.exterior.segmentize(.01).coords); rim = rim[rim[:, 1] > 1e-4]; reg = hood.buffer(-G).union(hood.intersection(sbox(-9, -1, 9, .004))).intersection(sbox(-9, 0, 9, 3)); res = .034
    def put(n, S, pg, k='hoodp'):
        for p in polys(pg): panel(M, S, p, k, f'v.7.{n}.hood', res, S.lock(), extra=S.extra(B.ext), depth=.016, back='soft')
    flat = Skin(B, True); put(0, flat, reg)
    # ноздри: два косых проёма с лопатками
    v = sm([(hm+.17*L, hw*.42), (hm+.10*L, hw*.80), (hm-.14*L, hw*.88), (hm-.20*L, hw*.76), (hm-.02*L, hw*.48)], .012); S = Skin(B, True).keep(rim).ridge([(hm+.19*L, hw*.36), (hm+.13*L, hw*.84)], .03, .010); put(1, S, reg.difference(v)); g = 'v.7.1.hood'; pocket(B, S, v, (0, -.07, -.02), .95, 'soft', .9, g=g, top=True)
    for k in (.18, .42, .66): B.blade([S.p([[hm+.15*L-.28*L*k, hw*.46+.05*k]])[0]-[0, .006, 0], S.p([[hm+.10*L-.27*L*k, hw*.79+.05*k]])[0]-[0, .006, 0]], .055, .007, g=g, d=(0, .30, -.95))
    # горб с зевом
    S = Skin(B, True).keep(rim); w = hw*.50; h = o.get('scoop', .055); pg = Polygon([(hm+.24*L, -.1), (hm+.24*L, w*.86), (hm+.20*L, w), (z1+.10*L, w*1.25), (z1+.03*L, w*1.2), (z1+.03*L, -.1)]); mouth = sm([(hm+.245*L, -w*.72), (hm+.245*L, w*.72), (hm+.215*L, w*.80), (hm+.17*L, w*.78), (hm+.17*L, -w*.78), (hm+.215*L, -w*.80)], .006)
    S.fe.append(('p', Polygon([(x, y) for x, y in np.array(Polygon([(hm+.27*L, -w*1.5), (hm+.27*L, w*1.1), (z1+.0*L, w*1.7), (z1+.0*L, -w*1.7)]).buffer(-.075).buffer(.075, 12).exterior.coords)]), h, .10)); put(2, S, reg.difference(mouth)); pocket(B, S, mouth, (0, -.05, -.16), .9, 'soft', .6, g='v.7.2.hood', mid=True, top=True); a = [S.p([[hm+.168*L, x]])[0]+[0, .004, 0] for x in np.linspace(-w*.78, w*.78, 13)]; B.tube(a, .007, 'paint2', g='v.7.2.hood', n=8, one=True)
    # проём под нагнетатель
    bz = o.get('blow', hm-.10*L); hole = sm([(bz+.26, -.175), (bz+.26, .175), (bz-.26, .175), (bz-.26, -.175)], .03); S = Skin(B, True); put(4, S, reg.difference(hole)); g = 'v.7.4.hood'; r = np.asarray(hole.intersection(sbox(-9, 0, 9, 3)).exterior.segmentize(.03).coords)[:-1]; pocket(B, S, hole, (0, -.10, 0), .98, 'soft', 0, g=g, mid=True, top=True); y0 = float(B.T(bz, 0))
    sl = float(B.T(bz-.2, 0)-B.T(bz+.2, 0))/.4; an = np.degrees(np.arctan(sl)); n0 = len(M.parts); kw = dict(g=g, one=True)
    B.box((.29, .144, .44), (0, -.032, 0), kind='metal', col=(.34, .35, .37), r=.02, seg=2, **kw)
    for i in range(8): B.box((.305, .012, .014), (0, .035, -.19+i*.054), kind='metal', col=(.42, .43, .45), r=.004, **kw)
    V, F = loft([[[x*k, y, z*q+.03] for x, z in ((-.13, -.13), (-.10, -.15), (.10, -.15), (.13, -.13), (.13, .13), (.10, .15), (-.10, .15), (-.13, .13))] for y, k, q in ((.035, 1.05, 1.05), (.06, 1, 1), (.115, .97, .95), (.13, .85, .85))]); solid(M, V, F, 'paint2', g, ang=30, one=True)
    for x in (-.08, 0, .08): B.lathe([(0, .026), (.02, .032), (.03, .030), (.02, .022)], [x, .085, .172], (0, .05, 1), 'caliper', 18, **kw)
    B.lathe([(-.025, .05), (-.02, .075), (.02, .075), (.025, .05)], (0, -.02, .25), (0, 0, 1), 'metal', 24, col=(.12, .12, .13), **kw)
    c_, s_ = np.cos(np.radians(-an)), np.sin(np.radians(-an)); R_ = np.array([[1, 0, 0], [0, c_, -s_], [0, s_, c_]])
    for p in M.parts[n0:]: p['P'] = p['P']@R_.T+[0, y0, bz]; p['N'] = p['N']@R_.T

def exhausts(B, o):
    """трубы проходят через чёрный низ заднего бампера; место под них у всех бамперов одинаковое"""
    S, y, x0 = Skin(B), o['exy'], o.get('exx', .56); r = o.get('exr', .042)
    def tip(x, r, g, sq=False, one=False):
        a = B.K(('r', x)) if x > .02 else B.AL; p = onwall(B, S, float(a), y); z = p[2]-.030; pipe(B, x, y, z, r, g, sq, L=.20, one=one)
    tip(x0, r, 'v.14.0', o.get('exsq', False)); tip(x0-.055, r, 'v.14.1'); tip(x0+.055, r, 'v.14.1'); tip(.062, r*1.15, 'v.14.2'); tip(.055, r*.95, 'v.14.4'); tip(.155, r*.95, 'v.14.4')
    zr, ar, yb = o['zr'], o['ar'], o.get('sy', B.ybot+.02); x = float(B.bx(B.K(zr+ar+.25))); V, F = tube([(x-.16, yb+.02, zr+ar+.66), (x-.03, yb+.005, zr+ar+.50), (x+.045, yb+.0, zr+ar+.32), (x+.066, yb+.0, zr+ar+.15)], .036, 14); solid(B.M, V, F, 'chrome', 'v.14.3', (.34, .34, .36), 60); p = V[-15:-1] if False else None
    t = np.linspace(0, 2*np.pi, 14, endpoint=False); c = np.array([x+.068, yb, zr+ar+.145]); d = unit(np.array([.021, 0, -.17])); u = unit(np.cross(d, [0, 1, 0])); w = np.cross(u, d); R = np.array([c+u*np.cos(q)*.030+w*np.sin(q)*.030 for q in t]); M = B.M; F = np.array([[0, j, j+1] for j in range(1, 13)]); M.add(R, np.tile(d, (14, 1)), fixn(R, F, away=c-d), 'soft', 'v.14.3', (.004, .004, .004))

def sills(B, reg, o, lowdef):
    zf, zr, ar = o['zf'], o['zr'], o['ar']; top = np.array([(B.K(z), y) for z, y in curve(o['sill'], .02)]); a0, a1 = B.K(zf-ar), B.K(zr+ar); ends = np.array([(a, y) for a in (a0, a1) for y in np.arange(0, .6, .01)]); yb = o.get('sy', B.ybot+.02); k = o.get('sillk', 'paint2')
    region(B, Skin(B), reg, dict(k=k, axis=False), 'v.17.0', lowdef)
    mid = float(np.mean(top[:, 1])); yl = yb+.035; yp = yb+(.010 if 'sy' in o else -.012)
    for n, hh in ((1, .050), (2, .045)):
        S = Skin(B).keep(top, .012, .04).keep(ends, .0, .09).ridge([(B.K(zf-ar-.10), yl), (B.K(0.), yl), (B.K(zr+ar+.10), yl)], .055, hh); region(B, S, reg, dict(k='paint', axis=False, blk=[[(zf-ar+.1, yb+.03), (zr+ar-.1, yb+.03), (zr+ar-.1, -.2), (zf-ar+.1, -.2)]]), f'v.17.{n}', lowdef)
        zz = np.linspace(zf-ar-.06, zr+ar+.06, 16); ed = [(float(onwall(B, S, B.K(z), yl)[0])+(.018 if n == 1 else .012)*min(1, (min(zf-ar-z, z-zr-ar))/.12), z) for z in zz]; B.plate(Polygon(ed+[(x-.11, z) for x, z in ed][::-1]), yp, .012, g=f'v.17.{n}')
    x = float(onwall(B, Skin(B), B.K(zr+ar+.2), yl)[0]); z = zr+ar; S = Skin(B)
    for i in range(3): B.blade([onwall(B, S, B.K(zf-ar-.16-i*.06), yb+.06, .0), onwall(B, S, B.K(zf-ar-.13-i*.06), yb+.11, .0)], .05, .006, g='v.17.1', d=(.35, 0, -1))
    B.tube([(x-.030, yp-.004, z) for x, z in ed[1:-1]], .005, 'ambient', (1, .42, .05), 'v.17.2', 6)

def cross(s, l):
    """линия двери по верху режет всю полку под стеклом: от борта до фонаря. Не дошла до фонаря: полка остаётся балкой поперёк открытой двери"""
    p = np.array(l.coords); p = p if p[0, 1] > p[-1, 1] else p[::-1]; in_ = s.cplan.buffer(-.02)
    if any(in_.contains(Point(q)) for q in p): return LineString(p)
    d = unit(p[-1]-p[-3]); d = unit(d*[.5, 1]); return LineString(np.vstack([p, [p[-1]+d*t for t in np.arange(.02, .5, .02)]]))
def rim(B, e, dp, g, gd):
    """уплотнитель открытого проёма: над дверью он едет вместе с дверью"""
    run = []
    for p in e+[None]:
        d = None if p is None else bool(dp is not None and dp.contains(Point(p[2], p[0])))
        if run and d != run[0]:
            q = run[1:]+([p] if p is not None else [])
            if len(q) > 1: B.tube(q, .011, 'soft', DK, gd if run[0] else g, 8, smooth=False)
            run = []
        if p is not None: run = run or [d]; run.append(p)
def top_panels(B, c, sfx, first):
    """верх, фонарь и стёкла одного варианта кузова"""
    s, M = B, B.M; g0 = 'body' if not sfx else 'v.5.'+sfx[1:]; hg = lambda h: g0+'.'+h if sfx else h
    hood = Polygon([tuple(x) for x in curve(c['hood'], .02)]+[tuple(x) for x in curve(c['hoodb'], .02)]+[(c['hoodb'][-1][0], -.1), (c['hood'][0][0], -.1)]).buffer(0); cowl = Polygon([(c['hoodb'][-1][0], -.1)]+[tuple(x) for x in curve(c['hoodb'], .02)][::-1]+[tuple(x) for x in c['cowl']]+[(c['cowl'][-1][0], -.1)]).buffer(0).difference(s.cplan)
    tb = [s.cl(l, wall=False) for l in c.get('topcuts', [])]; td = [(cross(s, s.cl(a, wall=False)), cross(s, s.cl(b, wall=False))) for a, b in c['doort']]; tdp = [Polygon([*a.coords, *list(b.coords)[::-1]]).buffer(0) for a, b in td]; trunk = Polygon([(c['trunk'][0][0], -.1)]+[tuple(x) for x in curve(c['trunk'], .02)]+[(c['trunk'][-1][0], -.1)]).buffer(0) if c.get('trunk') else Polygon(); tops = []
    for o in c.get('topen', [])+[q for q in c.get('lamp', []) if q.get('on') == 't']: o['pg'] = sm(o['p'], o.get('r', .008)); tops.append(o['pg'])
    bed = Polygon([(z, x) for z, x in c['bed']]).buffer(0) if c.get('bed') else None
    if bed: tops.append(bed)
    s.hoodpg = hood.intersection(s.td)
    tp = s.td.difference(unary_union([s.cplan.buffer(-.004), *tops, hood.buffer(G)])); ls = [LineString(hood.exterior.coords), LineString(cowl.exterior.coords) if cowl.geom_type == 'Polygon' else LineString([(9, 9), (9, 9.1)]), *tb, *[l for d in td for l in d]]+([LineString(trunk.exterior.coords)] if c.get('trunk') else [])
    for p in polys(tp.difference(unary_union([l.buffer(G) for l in ls]))):
        q = p.representative_point(); g, k = g0, 'paint'
        if cowl.contains(q): k = 'soft'
        elif tdp and p.intersection(tdp[0]).area > .5*p.area: g = hg('doorL')
        elif trunk.contains(q): g = hg('hatch')
        panel(M, s.TOP, p, k, g, .034, s.LT, extra=s.ext, depth=.016, back='soft' if 'hatch' in g or 'door' in g else False, col=(1, 1, 1) if k != 'soft' else (.016, .016, .018))
    n0 = len(M.parts); s.seal(s.TOP, ls, tp.buffer(-.001).intersection(sbox(-4, 0, 4, 2)))
    SC = s.SC; m = SC/2; u = lambda p: [(z, k*m) for z, k in p]; cd = s.cd; mir = lambda b: b.union(affinity.scale(b, 1, -1, origin=(0, SC))).buffer(1e-4); glass = [(Polygon(u(c['ws'])).buffer(0), 'glass', g0)]+[(sm(u(p), .008), 'glass', hg('doorL') if i == 0 else g0) for i, p in enumerate(c['dlo'])]+([(Polygon(u(c['rw'])).buffer(0), 'glass', hg('hatch') if c.get('rwg') else g0)] if c.get('rw') else [])
    roof = Polygon(u(c['roof'])).buffer(0) if c.get('roof') else Polygon(); inner = sbox(-4, 0, 4, SC); cut = Polygon(u(c['cutc'])).buffer(0) if c.get('cutc') else None # cutc: чего нет (кабриолет, кузов пикапа)
    if cut is not None: cd = cd.difference(cut)
    if c.get('frame'): # кабриолет: остаётся рамка лобового стекла, проём с уплотнителем
        cd = cd.intersection(glass[0][0].buffer(c['frame'])); e = s.CXZ; e = e[e[:, 2] < c.get('rimz', .9)][::-1]; e = np.vstack([e[::6], e[-1:], [[0, float(s.T(e[-1, 2], 0)), e[-1, 2]]]]) if len(e) else e; rim(B, [p+[0, .002, 0] for p in e], tdp[0] if tdp else None, g0, hg('doorL'))
    for pg, k, g in glass: panel(M, s.CAN, pg.intersection(cd), k, g, .05, s.LC, lift=-.0025, depth=.006, bevel=.001)
    if c.get('roof'): panel(M, s.CAN, roof.intersection(cd), c.get('roofk', 'roof'), g0, .04, s.LC, extra=s.exc, lift=-.0003, depth=.012, bevel=.0012)
    blk = Polygon(u(c['pill'])).buffer(0).intersection(cd).difference(unary_union([p.buffer(G) for p, _, _ in glass])) if c.get('pill') else Polygon(); fr = cd.difference(unary_union([p.buffer(G*1.3) for p, _, _ in glass]+([roof.buffer(G)] if c.get('roof') else [])))
    for p in polys(fr):
        for p2, k in [(x, 'paint') for x in polys(p.difference(blk.buffer(.001)))]+[(x, 'piano') for x in polys(p.intersection(blk))]: panel(M, s.CAN, p2, k, g0, .034, s.LC, extra=s.exc, depth=.016, back='soft')
    s.seal(s.CAN, [LineString(q.exterior.coords) for q, _, _ in glass]+([LineString(roof.exterior.coords)] if c.get('roof') else []), cd.buffer(-.002).intersection(inner), w=.016)
    for q, _, g in glass: b = q.intersection(cd); panel(M, s.CAN, b.difference(mir(b).buffer(-.018)).intersection(inner), 'soft', g, .05, s.LC, col=BLK, lift=-.0045, depth=.001, name='frit')
    for p in M.parts[n0:]:
        if p['g'] == 'body': p['g'] = g0
    lin = cd.difference(unary_union([q.buffer(.006) for q, _, _ in glass])).intersection(inner); n0 = len(M.parts); panel(M, s.CAN, lin, 'alc', g0, .07, None, col=(.030, .030, .032), lift=-.028, depth=.001, bevel=.001, zone='cab')
    for p in M.parts[n0:]: p['N'] = -p['N']; p['T'] = p['T'][:, ::-1]
    for o in c.get('topen', []): s.pocket(s.TOP, o['pg'], o['v'], .85, 'paint2', .8, g=g0)
    if c.get('add'): c['add'](s, g0, hg, sfx)

def finish(B, c, o):
    """c: раскрой. o: места крепления (колёса, стыки, выхлоп). c['styles'] варианты кузова {номер: изменения}"""
    s, M = B, B.M; o.setdefault('ar', .41); sty = c.get('styles') or {0: {}}; multi = len(sty) > 1; s.meta_styles = sorted(sty)
    for i, n in enumerate(sorted(sty)):
        d = {**c, **sty[n]}; s.canopy(d['can'], d.get('edge', .060), d.get('bulge', .026)); s.prep(); sfx = f':{n}' if multi else ''
        if i == 0: walls(B, c, o)
        top_panels(B, d, sfx, i == 0)
        if i == 0: hoods(B, s.hoodpg, o, None); s.hoodpg0 = s.hoodpg
        if d.get('roof'): roofkit(B, sfx, *d['roofz'])
        dk = d['deck'] # место крыла
        yt = lambda z, x: float(B.T(z, abs(x)))
        if dk['on'] == 'none' or dk['on'] == 'deck' and i and dk == c['deck']: continue
        if dk['on'] == 'deck': spoilers(B, sfx if dk != c['deck'] else '', yt, dk['ze'], dk['w'], dk.get('h', 'hatch'), dk.get('big', 1.))
        else:
            tab = {}
            def yc(z, x):
                z = max(z, dk['ze']+.012); k = round(z, 4)
                if k not in tab: p = B.CAN.p(np.c_[np.full(40, z), np.linspace(B.SC/2, B.SC, 40)]); tab[k] = (-p[:, 0], p[:, 1])
                return float(np.interp(-abs(x), *tab[k]))
            spoilers(B, sfx, yc, dk['ze'], dk['w'], '', dk.get('big', .7))
    exhausts(B, o)
    for z0, y0, r in c['arches']: flare(B, 'v.9.1', z0, y0, r, o.get('fl', .045), o.get('flw', .11), lo=o.get('sy', B.ybot+.02)+.02)

def walls(B, c, o):
    s, M = B, B.M; AL = s.AL; half = sbox(0, -1, AL, 3); arches = []
    for z0, y0, r in c['arches']: t = np.radians(np.arange(-65, 246, 4)); arches.append(Polygon([(s.K(z0+r*np.cos(a)), y0+r*np.sin(a)) for a in t]))
    wd = s.wd.difference(unary_union(arches)); ar_ = [np.array(a.exterior.coords) for a in arches]
    fb = B.P([(z, y) for z, y in c['fb']]); rb = B.P(c['rb']); FB = Polygon([*curve(fb, .02), (0, -1), (fb[0][0], -1)]).intersection(wd); RB = Polygon([*curve(rb, .02), (AL, -1), (rb[0][0], -1)]).intersection(wd); si = curve([(B.K(z), y) for z, y in curve(o['sill'], .05)], .02); SI = Polygon([*si, (si[-1][0], -1), (si[0][0], -1)]).intersection(wd)
    low = _lowp(B, c['low']); ops = []
    for q in c.get('open', [])+[q for q in c.get('lamp', []) if q.get('on', 'w') == 'w']: q['pg'] = sm(s.sym(q['p'], q.get('mid')), q.get('r', .010)); ops.append(q['pg'])
    regs = unary_union([FB.buffer(G), RB.buffer(G), SI.buffer(G)]); wp = wd.difference(low).difference(regs); wp = wp.difference(unary_union(ops)) if ops else wp
    doors = [(s.cl([*a]), s.cl([*b])) for a, b in c['doors']]; lines = [l for d in doors for l in d]+[s.cl(l['p'], l.get('s', True)) for l in c.get('cuts', [])]; dp = [Polygon([*a.coords, *list(b.coords)[::-1]]).buffer(0) for a, b in doors]
    clad = unary_union([Polygon(s.P(p)).buffer(0) for p in c.get('clad', [])]) if c.get('clad') else Polygon(); cl2 = [LineString(g.exterior.coords) for g in polys(clad)]
    for p in polys(wp.difference(unary_union([l.buffer(G) for l in lines+cl2]))):
        q = p.representative_point(); k = c.get('cladk', 'paint2') if not clad.is_empty and clad.contains(q) else 'paint'; g = 'doorL' if dp and dp[0].contains(q) else 'body'; panel(M, s.WALL, p, k, g, .034, s.LW, extra=s.exw, depth=.018, back='soft' if g == 'doorL' else False, col=(1, 1, 1) if k != 'soft' else (.022, .022, .024))
    edge = [LineString(x) for x in (curve(fb, .02), curve(rb, .02), si)]; s.seal(s.WALL, lines+cl2+edge, wd.difference(low).difference(unary_union(ops)).buffer(-.001) if ops else wd.difference(low).buffer(-.001)); B.edges = [np.array(e.coords) for e in edge]
    fs, rs = curve(fb, .01), curve(rb, .01)
    for n, sp in enumerate(c['front']):
        S = Skin(B); [S.keep(x) for x in (fs, ar_[0])]
        for f in sp.get('fe', []): S.fe.append(f(B))
        region(B, S, FB, sp, f'v.6.{n}', c['low'])
    ex = [Polygon([(B.K(('r', x)) if x > .02 else AL, y) for x, y in ((o.get('exx', .56)+.13, o['exy']-.06), (o.get('exx', .56)+.13, o['exy']+.06), (.0, o['exy']+.06), (.0, o['exy']-.06))]).buffer(0)]
    for n, sp in enumerate(c['rear']):
        S = Skin(B); [S.keep(x) for x in (rs, ar_[-1])]; [S.free(e) for e in ex]
        for f in sp.get('fe', []): S.fe.append(f(B))
        region(B, S, RB, sp, f'v.18.{n}', c['low'])
    sills(B, SI, o, c['low'])
    for q in [q for q in c.get('open', []) if q.get('nd')]: s.hug(q['pg'], q['nd'], q.get('mk', 'piano'), half if q.get('mid') else None, q.get('wall', 'soft'))
    for q in [q for q in c.get('open', []) if not q.get('nd')]: pocket(B, s.WALL, q['pg'], q['v'], q.get('sh', .85), q.get('wall', 'soft'), q.get('gr', .45), mid=bool(q.get('mid')), mk=q.get('mk', 'mesh'))
    for q in [q for q in c.get('lamp', []) if q.get('on', 'w') == 'w']: s.hug(q['pg'], q.get('nd', .04), q.get('mk', 'piano'), half if q.get('mid') else None, 'soft'); q.get('lens', 1) and [panel(M, s.WALL, p, 'lens', 'body', .05, None, lift=-.0035, depth=.001, bevel=.0004) for p in polys(q['pg'].buffer(-.0012).intersection(half))]
    for z0, y0, r in c['arches']:
        x0 = c.get('linx', .58); xo = float(s.bx(s.K(z0)))-.06; V, F = revolve([(x0+.06, .05), (x0+.06, r-.03), (x0+.11, r+.004), (xo, r+.004)], 30, a0=np.radians(-25), a1=np.radians(205)); V = np.c_[V[:, 0], V[:, 2]+y0, V[:, 1]+z0]; V[:, 1] = np.maximum(np.minimum(V[:, 1], s.T(V[:, 2], V[:, 0])-.022), c.get('liny', -9)); solid(M, V, fixn(V, F, toward=[(x0+xo)/2, y0, z0]), 'soft', col=(.008, .008, .009), zone='deep')

# ---------- типовые бамперы по размерам кузова
def fronts(stock, yt, yb, xm=.46, xc=.84, zc=1.95, bar=False, hook=.40, dp=1.):
    """yt верх зоны бампера по оси, yb низ, xm полуширина середины, xc угол, zc край у арки. Возвращает 4 бампера"""
    f = lambda x: ('f', x); H = yt-yb; y = lambda t: yb+H*t
    def add1(B, S, g):
        lip(B, .022, .012, g, zc-.0, yb-.004)
        for t in (.30, .52): B.blade([onwall(B, S, f(xc+.012), y(t+.03), -.016), onwall(B, S, f((xc+xm+.13)/2), y(t+.015), -.006), onwall(B, S, f(xm+.085), y(t), -.016)], .05, .008, g=g, d=(0, 0, 1))
        for x in (-1, 1): pass
    def add2(B, S, g):
        for t in (.28, .46): B.strip([onwall(B, S, f(xm+.13), y(t), -.022), onwall(B, S, f(xm+.02), y(t), -.006), onwall(B, S, f(xm*.6), y(t)+.004, -.006), onwall(B, S, 0., y(t)+.005, -.006)*[0, 1, 1]], .011, 'alu', g, (.42, .43, .45), flat=.6)
        if bar:
            z0 = float(onwall(B, S, 0., y(.5))[2]); p = [onwall(B, S, f(.60), y(.30), -.03), onwall(B, S, f(.58), y(.62), .05), onwall(B, S, f(.52), y(1.15), .075), onwall(B, S, f(.30), y(1.22), .075)]; q = [*p, p[-1]*[-1, 1, 1], p[-2]*[-1, 1, 1], p[-3]*[-1, 1, 1], p[-4]*[-1, 1, 1]]; B.tube(q, .026, 'rim', (1, 1, 1), g, 14, one=True); B.tube([onwall(B, S, f(.74), y(.30), -.03), onwall(B, S, f(.66), y(.34), .05), onwall(B, S, f(.3), y(.34), .065), onwall(B, S, 0., y(.34), .068)*[0, 1, 1]], .024, 'rim', (1, 1, 1), g, 14)
            B.box((.34, .09, .10), (0, y(.34)+.07, z0+.03), kind='metal', col=(.05, .05, .055), r=.02, g=g, one=True, seg=2); B.lathe([(-.10, .030), (.10, .030)], (0, y(.34)+.07, z0+.085), (1, 0, 0), 'alu', 16, g, (.5, .5, .5), one=True)
            for s in (-1, 1): c = np.array(p[2])*[s, 1, 1]+[-s*.14, .075, .0]; B.lathe([(-.05, .02), (-.045, .060), (0, .072), (.012, .072), (.012, .062)], c, (0, 0, 1), 'rim', 24, g, one=True); B.lathe([(.006, .063), (.010, 1e-4)], c, (0, 0, 1), 'head', 22, g, one=True)
        else:
            lip(B, .014, .020, g, zc, yb-.008)
            for s in (-1, 1): e = onwall(B, S, f(hook*.62), yb+.05)*[s, 1, 1]; B.tube([e+[0, .012, -.02], e+[0, .020, .035], e+[0, -.020, .040], e+[0, -.026, -.02]], .008, 'caliper', (1, 1, 1), g, 8, one=True)
    def add3(B, S, g):
        lip(B, .060, .012, g, zc+.0, yb-.010); z = float(onwall(B, S, 0., yb+.05)[2])
        for x in (.26,): e = onwall(B, S, f(x), y(.42), .002); B.tube([e-[0, 0, .01], [x, yb+.000, e[2]+.052]], .0055, 'alu', ALU, g, 8, smooth=False)
        for t in (.40, .68):
            a0, a1 = B.K(zc+.03), B.K(f(xc-.015)); p = [onwall(B, S, a0+(a1-a0)*k, y(t)+.035*(1-k), .0) for k in (.12, .5, .9)]; n = S.n([[(a0+a1)/2, y(t)]])[0]; B.blade(p, .075, .007, g=g, d=n*.95+np.array([0, .12, 0]))
        for x in (xm*.55,): B.fin(x, [(z+.0, y(.16)), (z+.0, y(.66)), (z-.08, y(.66)), (z-.08, y(.16))], .008, g=g)
    chin = lambda h, w=.055: (lambda B: ('r', curve([(B.K(zc), yb+.03), (B.K(f(xc-.1)), yb+.03), (B.K(f(.4)), yb+.03), (0, yb+.03)], .01), w, h))
    return [stock,
        dict(fe=[chin(.016)], open=[dict(p=[('F', y(.66)), (f(xm), y(.66)), (f(xm+.07), y(.52)), (f(xm-.02), y(.16)), ('F', y(.16))], mid='F', v=(0, .01, -.15)), dict(p=[(f(xm+.14), y(.62)), (f(xc-.015), y(.74)), (f(xc), y(.34)), (f(xm+.10), y(.16))], v=(-.03*dp, .01, -.13*dp))], add=add1),
        dict(fe=[chin(.028, .07)], open=[dict(p=[('F', y(.60)), (f(xm+.06), y(.60)), (f(xm+.10), y(.50)), (f(xm+.05), y(.18)), ('F', y(.18))], mid='F', v=(0, .01, -.15)), dict(p=[(f(xm+.18), y(.50)), (f(xc-.02), y(.54)), (f(xc-.02), y(.26)), (f(xm+.17), y(.22))], nd=.035*min(1, dp*1.5), mk='mesh')], blk=[[(zc-.3, y(.10)), (f(xc), y(.10)), (f(.3), y(.10)), ('F', y(.10)), ('F', -.3), (zc-.3, -.3)]], add=add2),
        dict(fe=[chin(.020)], open=[dict(p=[('F', y(.76)), (f(xm+.10), y(.76)), (f(xc-.03), y(.60)), (f(xc-.015), y(.20)), (f(xm), y(.12)), ('F', y(.12))], mid='F', v=(0, .01, -.16*dp), sh=.9)], add=add3)]

def rears(stock, yt, yb, o, zc=-1.95, xc=.84, fins=(.255, .325, .395)):
    """yt верх зоны по оси, yb низ. Три задних бампера"""
    r = lambda x: ('r', x); H = yt-yb; y = lambda t: yb+H*t; ye = o['exy']
    def fin_(B, S, g, d, xs, h):
        z = float(onwall(B, S, B.AL, yb+.05)[2]); lip(B, -.004+d*.3, .012, g, zc-.0, yb-.006, rear=True, inn=-.30)
        for x in xs: zz = float(onwall(B, S, r(x), yb+.04)[2]); B.fin(x, [(zz+.24, yb), (zz+.02, yb+h), (zz-.018-d, yb+h*.92), (zz-.030-d, yb-.018), (zz+.10, yb-.022)], g=g)
    def add1(B, S, g): fin_(B, S, g, .02, fins, min(.13, H*.42))
    def add2(B, S, g):
        fin_(B, S, g, .06, fins, min(.17, H*.55)); z = float(onwall(B, S, B.AL, yb+.05)[2]); B.plate(Polygon([(0, z+.36), (.44, z+.36), (.44, z-.035), (.30, z-.065), (0, z-.07)]), yb-.016, .011, g=g); B.box((.10, .030, .018), (0, y(.60), float(onwall(B, S, B.AL, y(.60))[2])-.004), kind='stop', col=(1, 1, 1), r=.005, g=g, one=True)
        for k in (.3, .7): a = [onwall(B, S, B.K(r(xc-.03))*(1-k)+B.K(r(xc-.13))*k, y(t), -.004) for t in (.42, .80)]; B.blade(a, .04, .006, g=g, d=(.2, 0, -1))
    val = lambda t: [(zc+.3, y(t)), (r(xc), y(t)), (r(.55), y(t+.05)), (r(.3), y(t+.05)), ('R', y(t+.05)), ('R', -.3), (zc+.3, -.3)]
    return [stock, dict(blk=[val(.45)], add=add1), dict(fe=[lambda B: ('r', curve([(B.K(r(xc-.06)), y(.95)), (B.K(r(xc-.02)), y(.50)), (B.K(r(xc-.08)), y(.1))], .01), .05, .014)], open=[dict(p=[(r(xc-.16), y(.84)), (r(xc-.03), y(.80)), (r(xc-.02), y(.42)), (r(xc-.10), y(.38))], v=(-.03, .0, .11))], blk=[val(.52)], add=add2)]
