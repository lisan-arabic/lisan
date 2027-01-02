"""Форма новой машины из немногих чисел. Каждая машина задаёт свои: план, плечо, складки, крышу, лицо. Остальное (крепления, салон, тюнинг) общее."""
from swap import *
F_, R_ = (lambda x: ('f', x)), (lambda x: ('r', x))

def plan(zn, zt, w, cf=(.34, 3.0), cr=(.24, 3.4), xn=.90, xt=.92):
    """w: [(z, полуширина)] от носа к корме; cf, cr: глубина угла и его квадратность"""
    w = sorted(w, reverse=True); ww = CubicSpline([a for a, _ in w][::-1], [b for _, b in w][::-1], bc_type='natural'); P = []
    def corner(z0, s, d, p, X): return [(X*np.sin(t)**(2/p), z0-s*d*(1-np.cos(t)**(2/p))) for t in np.linspace(0, np.pi/2, 8)[:-1]]
    a, b = zn-cf[0], zt+cr[0]; P += corner(zn, 1, cf[0], cf[1], float(ww(a))); P += [(float(ww(z)), z) for z in np.linspace(a, b, 15)]; P += corner(zt, -1, cr[0], cr[1], float(ww(b)))[::-1]
    P = np.array(P); P[0] = (0, zn); P[-1] = (0, zt); return [tuple(p) for p in P]

# как у настоящих машин: борт у плеча уходит внутрь дугой, верх скатывается к нему. (радиус зоны, угол в градусах, ширина ската, бочка борта)
RD = dict(f=(.13, 62, .20, .060), c=(.15, 58, .18, .050), h=(.15, 55, .16, .030), d=(.10, 50, .08, .045), q=(.13, 52, .13, .030), e=(.12, 56, .14, .040), r=(.10, 56, .13, .050))
HATCH = dict(r=(.045, 24, .045, .045), e=(.075, 38, .07, .040)) # корма, на которую опирается задняя дверь: скат маленький
def soft(B, o):
    """f нос, c угол носа, h над передним колесом, d дверь, q над задним колесом, e угол кормы, r корма"""
    if o.get('rd') is False: return
    t = {**RD, **(o.get('rd') or {})}; zf, zr = o['zf'], o['zr']; k = [('F', 'f'), (F_(.5), 'f'), (F_(.80), 'c'), (zf, 'h'), (zf-.75, 'd'), (zr+.75, 'd'), (zr, 'q'), (R_(.80), 'e'), (R_(.5), 'r'), ('R', 'r')]
    a = np.array([B.K(x) for x, _ in k]); v = np.array([t[n] for _, n in k], float); g = np.linspace(0, B.AL, 200); w = np.exp(-((g[:, None]-g[None])/.09)**2); w /= w.sum(1, keepdims=True); f = [w@np.interp(g, a, v[:, i]) for i in range(4)]; f[1] = np.radians(f[1]); B.rd = [(lambda q, c=CubicSpline(g, c_): c(np.clip(q, 0, B.AL))) for c_ in f]

def sides(B, o, tuck=.016, crease=(), low=.02, belly=0., face=(), tailr=()):
    """борт: подворот у плеча, складки, низ, арки. crease: [(точки (z,y,вылет), сила, острота)]"""
    zf, zr, r, ar = o['zf'], o['zr'], o['r'], o['ar']; yb = B.ybot; t = tuck; k = lambda z: (z, None, -t)
    B.row([('F', None, 0), (F_(.5), None, -.002), (F_(.80), None, -t*.6), k(zf+.42), k(zf), k(.5), k(-.3), k(zr), k(zr-.35), (R_(.80), None, -t*.7), (R_(.45), None, -.003), ('R', None, 0)], 3)
    B.row([('F', yb+.02, -low), (F_(.7), yb+.02, -low*.8), (zf+ar+.05, yb+.02, 0), (zf-ar, yb+.02, -low), (0., yb+.02, -low*1.3), (zr+ar, yb+.02, -low), (zr-ar-.05, yb+.03, -low*.4), (R_(.78), yb+.04, -low*1.6), ('R', yb+.04, -low*2)], 3)
    B.arch(zf, o.get('yf', r), ar, o.get('lipf', .016)); B.arch(zr, o.get('yr', r)+.004, ar+.006, o.get('lipr', .020))
    for p, w, c in crease: B.row(p, w, c)
    for p, w, c in face: B.row(p, w, c)
    soft(B, o); B.wall()

def deck(B, hood, tail, crown=.012, ribs=(), hw=.72, rear=None, rise=.045):
    """верх: высота по оси [(z,y)] от носа до кормы; ribs: рёбра капота [(точки (x,z,y), сила, острота)]"""
    pts = sorted(hood+tail, reverse=True); ysh = lambda z: float(np.interp(-z, -B.SP[:, 2], B.SP[:, 1])); zz = np.linspace(pts[0][0], pts[-1][0], 40)
    if getattr(B, 'rd', None): # по оси верх не ниже плеча на 4,5 см, вместе со скатом выходит 8-10 см, как у настоящих
        y = np.interp(-zz, [-p[0] for p in pts], [p[1] for p in pts]); e = np.minimum(1, np.minimum(zz[0]-zz, zz-zz[-1])/.45); u = np.maximum(0, [rise*k-(b-ysh(z)) for z, b, k in zip(zz, y, e)]); w = np.exp(-((zz[:, None]-zz[None])/.22)**2); u = (w@u)/w.sum(1); pts = [(z, b+float(np.interp(-z, -zz, u))) for z, b in pts]; print('подъём оси', round(float(u.max()), 3))
    B.tl([(0, z, y) for z, y in pts], 2); f = PchipInterpolator([z for z, _ in pts][::-1], [y for _, y in pts][::-1]); B.axis = f
    sh = lambda z: float(np.interp(-z, -B.SP[:, 2], B.SP[:, 1])); sx = lambda z: float(np.interp(-z, -B.SP[:, 2], B.SP[:, 0]))
    for u, w in ((.55, 1.2), (.86, 2.)): # между осью и плечом поверхность выпуклая
        q = [z for z in np.linspace(pts[0][0]-.28, pts[-1][0]+.20, 11)]; B.tl([(sx(z)*u, z, float(f(z))*(1-u**2.4)+sh(z)*u**2.4+crown*(1-u)*2*u) for z in q], w)
    for p, w, c in ribs: B.tl(p, w, c)
    B.top()

def seat(B, L):
    """задний конец фонаря уходит под багажник, а не висит над ним"""
    z, bx, by, rx, ry, cy = np.array(sorted(L, reverse=True)).T; a, c = ry[-1]-min(float(B.T(z[-1], rx[-1])), float(B.T(z[-1], bx[-1])))+.060, cy[-1]-float(B.T(z[-1], 0))+.022
    if max(a, c) > .16: return L # открытый кузов: фонарь кончается наверху
    w = np.clip(1-(z-z[-1])/.38, 0, 1)**2; return [tuple(map(float, q)) for q in zip(z, bx, by-.05*w**.7, rx, ry-max(a, 0)*w**.7, cy-max(c, 0)*w)]
def cab(B, st, dense=26, taper=.07, crown=.012, lift=.02):
    """фонарь: (z, пояс x, рейка x, рейка y, центр y); высота пояса берётся с кузова"""
    st = sorted(st, reverse=True); T_, W_ = B.SP[130:, 2], B.SP[130:, 0]; sx = lambda v: np.interp(-np.asarray(v), -T_, W_); ze = float(T_[-1])+.014; hatch = st[-1][0] < ze+.14
    if hatch: # задняя дверь до кормы: последний ряд ложится на кузов, углы идут по скруглению кормы
        st = [s for s in st if s[0] > ze+.05]; w = min(st[-1][2], float(sx(ze))*.9); st.append((ze, min(st[-1][1], float(sx(ze))), w, float(B.T(ze, w))-lift+.004, float(B.T(ze, 0))-crown-lift+.004))
    z = np.array([s[0] for s in st])[::-1]; f = [PchipInterpolator(z, np.array([s[i] for s in st])[::-1]) for i in range(1, 5)]; q = np.linspace(z[0], z[-1], dense); S = np.array([[float(g(v)) for g in f] for v in q])
    zm = z[-1]-.42*(z[-1]-z[0]); e = np.clip((zm-q)/(zm-z[0]), 0, 1)**2; S[:, 1] *= 1-taper*e; S[:, 0] *= 1-taper*.45*e; S[:, 3] += crown; S[:, 2:] += lift*np.clip((S[:, 2].max()-S[:, 2:3])/.35, 0, 1) # в плане фонарь сужается к корме
    for _ in range(2): S[1:-1] = S[1:-1]*.5+(S[:-2]+S[2:])*.25
    if hatch: S[:, 0] = np.minimum(S[:, 0], sx(q)-.022); S[:, 1] = np.minimum(S[:, 1], S[:, 0]-.02); S[0, 2:] = [float(B.T(q[0], S[0, 1]))+.004, float(B.T(q[0], 0))+.004]
    L = [(float(v), s[0], float(B.T(v, min(s[0], .98)))+.006, s[1], s[2], s[3]) for v, s in zip(q[::-1], S[::-1])]; return L if hatch else seat(B, L)

def glass(zh, ze, zd, a0, a1, pillars, back, top=.92, gap=.032, seal=1.075, zw=1.9):
    """zh верх лобового, ze конец крыши, zd низ заднего стекла, a0 a1 передний угол окна снизу и сверху, pillars центры стоек, back (сверху, посередине, снизу) задний край последнего окна"""
    arc = lambda z, c, n=14: [(z+c*(1-((2-u)/.92)**2.2), u) for u in np.linspace(1.10, 2, n)]+[(z+c, 2.2)] # кромка через крышу выгнута, а не прямая
    ws = [(zw, 1.06), (zh+.40, 1.06), (zh+.09, 1.07)]+arc(zh-.01, .055)+[(zw, 2.2)]; roof = arc(zh-.035, .055)[::-1]+[(zh+.03, 1.085), (zh-.01, seal), (ze+.11, seal), (ze+.03, 1.11)]+arc(ze-.01, -.040)
    rw = arc(ze-.035, -.040)[::-1]+[(ze-.08, 1.10), (zd+.10, 1.13)]+arc(zd+.02, -.02)[2:] if zd else None; d = []; z = a0
    ed = [None, *pillars, None]
    for i in range(len(pillars)+1):
        L = [(a0, .46), (a1, top-.03), (a1-.16, top)] if i == 0 else [(ed[i]-gap, -.1), (ed[i]-gap+.006, top-.06), (ed[i]-gap-.05, top)]; R = [(back[0]+.10, top), (back[0], top-.05), (back[1], .45), (back[2], .12), (back[2]+.03, -.1)] if i == len(pillars) else [(ed[i+1]+gap+.05, top), (ed[i+1]+gap, top-.06), (ed[i+1]+gap-.006, -.1)]; d.append(L+R+([(a0+.06, -.1)] if i == 0 else []))
    return dict(ws=ws, roof=roof, rw=rw, dlo=d, pill=[(pillars[0]+gap+.012, -.1), (pillars[0]+gap+.012, top+.035), (pillars[0]-gap-.012, top+.035), (pillars[0]-gap-.012, -.1)] if pillars else None)

# ---------- свет
def lens3(B, xs, ys, depth, r, side='f', ring_=True):
    for x, y in zip(xs, ys): a = B.K((side, x)); p = B.w3(a, y, depth); d = B.WALL.n([[a, y]])[0]*[.5, .3, 1]; projector(B, p, d, r); ring_ and ring(B, p+unit(d)*r*.3, d, r*1.45, 'optic', .003)
def line(B, pts, h, r, kind, flat=1., side='f', up=(0, 1, 0)):
    p = [B.w3(B.AL if (k == 'R') else B.K((side, k) if isinstance(k, float) and abs(k) < 1.2 and side else k), y, h)*([0, 1, 1] if k in ('F', 'R') else [1, 1, 1]) for k, y in pts]; B.strip(p, r, kind, flat=flat, up=up)
def rlight(B, x, y, r, h=.02, side='f', kind='head', n=1, k=(.6, .2, 1)): # круглая фара: чаша, линза, кольцо
    a = B.K((side, x)); p = B.w3(a, y, h); d = unit(B.WALL.n([[a, y]])[0]*np.array(k)); B.lathe([(-.030, .004), (-.026, r*.6), (-.006, r*.92), (.004, r), (.010, r*1.03), (.012, r*.97)][::-1], p, d, 'chrome', 32, col=(.5, .52, .55)); projector(B, p-d*.004, d, r*.42); ring(B, p+d*.006, d, r*.86, kind, r*.055)
def bars(B, x0, x1, ys, h, r, kind='paint2', side='f', col=(1, 1, 1), flat=.6): # перекладины решётки через ось
    for y in ys: B.strip([B.w3(B.K((side, x1)), y, h+.012), B.w3(B.K((side, x0+(x1-x0)*.5)), y, h), B.w3(B.K((side, x0)) if x0 > .02 else (0. if side == 'f' else B.AL), y, h)*([1, 1, 1] if x0 > .02 else [0, 1, 1])], r, kind, flat=flat, col=col)

def halo(B, pg, w=.012, kind='stop', lift=-.018, inset=.006, clip=None, mid=False, g='body'):
    """светящийся контур внутри фары или фонаря; w=0 сплошной"""
    a = pg.buffer(-inset); a = a.difference(a.buffer(-w)) if w else a; a = a.intersection(sbox(0, -1, B.AL, 3)) if mid else a; a = a.intersection(Polygon(B.P(clip)).buffer(0)) if clip else a
    for p in polys(a): panel(B.M, B.WALL, p, kind, g, .05, None, lift=lift, depth=.006, bevel=.0006)
def shelf(B, z0, z1, d=.045): # полка багажника: под ней не видно изнанку задней стенки
    S = []
    for z in np.linspace(z0, z1, 12):
        w = float(np.interp(-z, -B.SP[:, 2], B.SP[:, 0]))*.985-.075; xs = np.linspace(-w, w, 15); S.append([[x, float(B.T(z, abs(x)))-d, z] for x in xs])
    V, F = loft(S, closed_v=False); solid(B.M, V, fixn(V, F, toward=(0, 9, (z0+z1)/2)), 'alc', 'body', AC, 50, 'cab')
def inside(B, o, door, floor, zc, back, seats=None):
    """салон: пол, карты дверей, обшивка до задней стенки"""
    doorcard(B, door[0]-.10, door[1]+.05, floor+.06); hw = min(.74, float(B.bx(B.K(zc-.34)))-.165, float(B.bx(B.K(back)))-.12); cabin(B, floor, zc, back, hw=hw, rear=seats); trim(B, door[1]+.03, back-.02, floor+.05); under(B, [(o['zf'], 0, o['ar']), (o['zr'], 0, o['ar'])])

def meta(id, nm, o, off, eng, plate, hood, hatch, rim=0, tyre='S', wF=.235, wR=.245, xF=.80, xR=.80, door=None, hsw=-.85, tsw=1.0, **kw):
    d = door or .84; m = dict(id=id, name=nm, wheel=dict(wb=(o['zf']-o['zr'])/2, r=o['r'], xF=xF, xR=xR, wF=wF, wR=wR, rim=rim, tyre=tyre), off=off, eng=eng, plate=(0, plate, None), piv=dict(doorL=(o.get('dx', .84), .6, d), doorR=(-o.get('dx', .84), .6, d), hood=hood, hatch=hatch), swing=dict(doorL=dict(y=-1.05), doorR=dict(y=1.05), hood=dict(x=hsw), hatch=dict(x=tsw)), **kw)
    m['cab'] = {k: off for k in ('dash', 'seat', 'console', 'steer', 'mirror')}; return m
def overlay(b, S, z0, y0, r, t0, t1, g, lo=-9, hi=9, ymin=.40, w=.085):
    """накладка на арку по поверхности S между высотами lo и hi: части кузова и бампера встречаются на одном шве"""
    R_ = []
    for t in np.radians(np.linspace(t0, t1, max(8, int((t1-t0)/5)))):
        row = []
        for rr, h in ((w, -.003), (w-.005, .010), (w*.72, .016), (w*.5, .018), (w*.28, .020), (-.003, .020), (-.006, -.022)):
            z = z0+(r+rr)*np.cos(t); k = b.K(z); y = min(max(y0+(r+rr)*np.sin(t), ymin, lo), b.ysk(z)-.006, hi); q = [[k, y]]; row.append(S.p(q)[0]+S.n(q)[0]*h)
        R_.append(row)
    R_ = np.array(R_); cap = lambda a: a-(a-a.mean(0))*.0-np.array([.03, 0, 0]); V, F = loft(np.concatenate([[cap(R_[0])], R_, [cap(R_[-1])]]), closed_v=False); solid(b.M, V, fixn(V, F, away=(0, y0, z0)), 'paint2', g, ang=35)
def withadd(L, f):
    """добавить одно и то же ко всем вариантам бампера"""
    def mk(d): a = d.get('add'); return {**d, 'add': (lambda b, S, g: (a(b, S, g) if a else None, f(b, S, g)))}
    return [mk(d) for d in L]
