# ---------- фары: корпус, два диодных клинка, три линзы, стекло
ALU, STEEL = (.55, .56, .58), (.22, .23, .25)
def lathe(prof, at, d, kind, n=20, g='body', col=(1, 1, 1), zone='', ang=35):
    V, F = revolve(prof, n); d = unit(np.asarray(d, float)); u = np.array([0, 1, 0]) if abs(d[1]) < .9 else np.array([1, 0, 0]); b = unit(np.cross(d, u)); u = np.cross(b, d)
    V = V[:, :1]*d+V[:, 1:2]*u+V[:, 2:]*b+np.asarray(at); V, F = np.asarray(V), F
    fn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); pr = np.asarray(prof, float)
    # профиль задаётся так, что наружная сторона слева по ходу
    solid(M, V, F, kind, g, col, ang, zone)
pocket(TOP, lamp, (-.035, -.085, -.02), .86, wall='soft', grille=None, back=(.01, .01, .011), col=(.014, .014, .015))
lp = lambda z, x, h=.02: TOP.p([[z, x]])[0]-TOP.n([[z, x]])[0]*h
def strip(pts, r, kind, g='body', col=(1, 1, 1), flat=1., up=None, n=8):
    p = curve(pts, .02); pr = circle(r, n, r*flat); u = up if up is not None else (0, 1, 0); V, F = sweep(p, pr, u); solid(M, V, F, kind, g, col, 60)
strip([lp(2.010, .505, .012), lp(1.945, .60, .012), lp(1.82, .735, .012), lp(1.66, .840, .012), lp(1.545, .893, .010)], .0048, 'head')
strip([lp(1.975, .60, .022), lp(1.90, .70, .022), lp(1.80, .79, .022)], .0038, 'head')
strip([lp(1.975, .60, .022), lp(1.955, .575, .018), lp(1.95, .545, .013)], .0036, 'head')
for z, x, r in ((1.925, .635, .021), (1.845, .715, .021), (1.755, .785, .019)):
    c = lp(z, x, .048); d = (.12, .10, 1)
    lathe([(-.03, 0), (-.03, r*1.15), (.012, r*1.2), (.016, r*1.12), (.010, r*.98), (-.006, r*.9)][::-1], c, d, 'chrome', 20, col=(.5, .51, .53))
    lathe([(.014, 1e-4), (.0125, r*.35), (.009, r*.62), (.002, r*.85), (-.006, r*.93)], c, d, 'optic', 20)
strip([lp(1.72, .855, .03), lp(1.63, .885, .026), lp(1.56, .895, .02)], .0045, 'turn')
panel(M, TOP, lamp.buffer(-.0012), 'lens', 'body', .03, None, lift=-.0015, depth=.005, bevel=.0008)
# ---------- корма: сквозная диодная линия, когти, сетка уже внутри
rw = lambda a, y, h: (WALL.p([[a, y]])-WALL.n([[a, y]])*h)[0]
aa = lambda x: R_(x)
rl = [rw(aa(x), y, .022)*[1, 1, 1] for x, y in ((.83, .800), (.76, .818), (.6, .832), (.4, .842), (.2, .847))]+[rw(AL, .848, .022)*[0, 1, 1]]
strip(rl, .0058, 'stop', flat=1.)
strip([p-[0, .016, -.006] for p in rl], .010, 'soft', col=BLK, flat=.35)
for i, x in enumerate((.795, .715, .635)):
    a, b = rw(aa(x), .785-.0+i*.008, .020), rw(aa(x-.055), .680, .020)
    strip([a, (a+b)/2, b], .0062, 'stop'); strip([a+[.018, 0, .012], (a+b)/2+[.018, 0, .012], b+[.018, 0, .012]], .012, 'soft', col=(.05, .002, .002), flat=.5)
strip([rw(aa(.575), .776, .02), rw(aa(.535), .69, .02)], .005, 'turn')
# выхлоп: две шестигранные трубы
hexa = lambda r, n=6: [(np.cos(t), np.sin(t)) for t in np.arange(n)*np.pi*2/n]
for x in (.115,):
    c = np.array([x, .655, -2.295]); 
    pr = lambda r, z: np.array([c+[np.cos(t)*r*1.12, np.sin(t)*r, z] for t in np.radians(np.arange(0, 360, 60))])
    V, F = loft([pr(.055, .16), pr(.070, .10), pr(.074, -.035), pr(.0715, -.041), pr(.067, -.036), pr(.065, -.01)], caps=False); solid(M, V, F, 'rim', col=(.8, .75, .7), ang=25)
    V, F = loft([pr(.065, -.01), pr(.062, .06), pr(.045, .14)], caps=False); solid(M, V, F[:, ::-1], 'soft', col=(.006, .006, .006), ang=25)
    V, F = loft([pr(.080, .02), pr(.086, -.012), pr(.082, -.016), pr(.076, -.01), pr(.076, .02)], caps=False); solid(M, V, F, 'paint2', ang=25)
    M.add(pr(.05, .135), np.tile([0, 0, -1.], (6, 1)), [[0, j+1, j] for j in range(1, 5)], 'soft', col=(.002, .002, .002))
# диффузор: поддон и плавники
yz = Polygon([(-2.14, .155), (-1.50, .100), (-1.45, .100), (-1.45, .086), (-1.52, .086), (-2.30, .10), (-2.30, .118)])
def fin(x, pts, th=.007, rx=0, g='body', k='paint2'):
    V, F = extrude(Polygon(pts), th, .0015); V = np.c_[V[:, 2]+x-th/2+rx*(V[:, 1]-.1), V[:, 1], V[:, 0]]; V, F = orient(V, F); solid(M, V, F, k, g, ang=30)
for x in (.13, .33, .53, .70): fin(x, [(-1.72, .115), (-1.72, .15), (-2.08-.05*(x < .6), .27), (-2.315+.16*(x/.7)**3, .30), (-2.335+.16*(x/.7)**3, .18), (-2.30+.16*(x/.7)**3, .085), (-2.12, .078)])
# ---------- карбон: сплиттер, пороги, днище
def outline(zs_hi, zs_lo, off): k = (_q[:, 1] < zs_hi) & (_q[:, 1] > zs_lo); nx, nz = Bn(_L[k]); return np.c_[_q[k, 0]+nx*off, _q[k, 1]+nz*off]
o = outline(3, 1.70, .030)[::12]; spl = Polygon([(-.05, o[0, 1]), *o, (.90, 1.69), (.80, 1.60), (-.05, 1.60)])
def plate(pg, y, h, kind='paint2', col=(1, 1, 1), bv=.003, one=False, zone=''):
    V, F = extrude(pg, h, bv); V = np.c_[V[:, 0], V[:, 2]+y, V[:, 1]]; V, F = orient(V, F); solid(M, V, F, kind, col=col, ang=30, one=one, zone=zone)
plate(spl, .106, .013)
fl = outline(3, -2.4, -.05)[::20]; fl = Polygon([(-.02, fl[0, 1]), *fl, (-.02, fl[-1, 1])]).difference(sbox(.60, ZF-.42, 1.2, ZF+.42)).difference(sbox(.56, ZR-.42, 1.2, ZR+.42)).intersection(sbox(-.1, -1.55, 1.2, 2.4))
plate(fl, .118, .010, 'soft', DK)
plate(Polygon([(-.02, -1.5), (.82, -1.5), (.80, -2.10), (.55, -2.17), (-.02, -2.19)]).difference(sbox(.56, ZR-.42, 1.2, ZR+.42)), .12, .01, 'soft', DK)
fin(.905, [(1.70, .118), (1.99, .118), (1.96, .165), (1.84, .20), (1.72, .205)], rx=.18)
si = Polygon([(.88, .955), (.945, .950), (.985, .80), (1.0, .2), (1.022, -.5), (1.030, -.86), (.99, -.935), (.88, -.94)]); plate(si, .100, .014)
fin(1.016, [(-.55, .11), (-.93, .11), (-.945, .22), (-.90, .225), (-.80, .15)], rx=.10)
# ---------- крыло
def wing():
    xs = np.linspace(0, .84, 15); af = np.array([(0, 0), (.02, .032), (.12, .060), (.35, .075), (.65, .062), (1, .03), (1, .024), (.65, .035), (.35, .022), (.12, -.006), (.02, -.012)]); S = []
    for x in xs:
        t = x/.84; ch = .235-.03*t**2; z0 = -1.965-.03*t**2; y0 = 1.045-.022*t**2; S.append([[x, y0+b*ch*1.0+.10*a*ch*.6, z0-a*ch] for a, b in af])
    V, F = loft(S, caps=True); solid(M, V, F, 'paint2', 'body', ang=40)
    V, F = extrude(sm([(-1.945, 1.055), (-2.20, 1.085), (-2.235, 1.075), (-2.215, .965), (-2.06, .955), (-1.95, 1.0)], .012), .008, .002); V = np.c_[V[:, 2]+.838, V[:, 1], V[:, 0]]; V, F = orient(V, F); solid(M, V, F, 'paint2', ang=30)
    V, F = extrude(Polygon([(-1.885, .88), (-2.02, .88), (-2.075, .965), (-2.10, 1.060), (-2.045, 1.055), (-2.0, .975)]), .014, .003); V = np.c_[V[:, 2]+.46, V[:, 1], V[:, 0]]; V, F = orient(V, F); solid(M, V, F, 'paint2', ang=30)
wing()
# ---------- зеркала
def mirror_():
    c = np.array([.985, .880, .545]); S = []
    for t, r in ((0, .02), (.06, .55), (.22, .86), (.5, 1), (.85, .97), (1, .93)):
        a = np.linspace(0, 2*np.pi, 20, endpoint=False); e = lambda v: np.sign(v)*abs(v)**.62; S.append([[c[0]+e(np.cos(q))*.098*r+.012*t, c[1]+e(np.sin(q))*.052*r+(.012 if np.sin(q) > 0 else 0)*np.cos(q), c[2]+.055-.115*t-.03*np.cos(q)*t] for q in a])
    V, F = loft(S, caps=True); solid(M, V, F, 'paint', 'doorL', ang=50)
    b = np.array(S[-1]); cc = b.mean(0); R = cc+(b-cc)*.9+[0, 0, -.002]; M.add(np.vstack([R, cc+[0, 0, -.002]]), np.tile([0, 0, -1.], (21, 1)), [[20, (i+1) % 20, i] for i in range(20)], 'chrome', 'doorL', (.8, .82, .84))
    p = curve([(.80, .772, .575), (.86, .80, .57), (.93, .855, .555)], .02); V, F = sweep(p, [(-.030, 0), (-.018, .007), (.018, .007), (.032, 0), (.018, -.007), (-.018, -.007)], (0, 1, 0)); solid(M, V, F, 'paint2', 'doorL', ang=50)
mirror_()
# ручка двери: утопленная карбоновая
hd = sm([(S_(-.10), .735-.03), (S_(-.30), .752-.03), (S_(-.305), .735-.03), (S_(-.12), .715-.03)], .003); panel(M, WALL, hd, 'paint2', 'doorL', .03, None, lift=.0035, depth=.004, bevel=.0015)
# лючок бака
# дворники
for x0, x1 in ((.10, .50), (-.40, .06)):
    a, b = np.array([x0, .79, 1.02]), None
    pts = [CAN.p([[1.045, SC_-abs(x)*.9]])[0]*[0, 1, 1]+[x, .012, 0] for x in np.linspace(x0, x1, 7)]
    V, F = sweep(np.array(pts), [(-.006, 0), (0, .008), (.006, 0)], (0, 1, 0)); solid(M, V, F, 'soft', 'body', DK, one=True)
# ---------- колёсные ниши
for z0, r, x0 in ((ZF, .405, .58), (ZR, .412, .55)):
    V, F = revolve([(x0+.08, .05), (x0+.08, r-.03), (x0+.13, r), (.90, r)], 30, a0=np.radians(-20), a1=np.radians(200)); V = np.c_[V[:, 0], V[:, 2]+WR, V[:, 1]+z0]
    V[:, 1] = np.minimum(V[:, 1], T(V[:, 2], V[:, 0])-.022)
    n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); cc = np.array([.75, WR, z0]); fl_ = np.einsum('ij,ij->i', n, cc-V[F].mean(1)) < 0; F[fl_] = F[fl_][:, ::-1]; solid(M, V, F, 'soft', col=(.008, .008, .009), zone='deep')
# ---------- колёса: ступица в нуле, наружу +x
def flipout(V, F, s=1): # нормали от оси колеса наружу (s=-1: внутрь)
    n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V[F].mean(1); c[:, 0] -= (V[:, 0].max()+V[:, 0].min())/2
    o = (n*c).sum(); return V, (F if o*s > 0 else F[:, ::-1])
def wheel(g, w, rr):
    h = w/2; R = WR
    V, F = revolve([(-h+.030, rr-.004), (-h+.004, rr+.012), (-h, rr+.03), (-h+.002, R-.045), (-h+.016, R-.012), (-h+.036, R-.002), (0, R), (h-.036, R-.002), (h-.016, R-.012), (h-.002, R-.045), (h, rr+.03), (h-.004, rr+.012), (h-.03, rr-.004)], 72)
    V, F = flipout(V, F); solid(M, V, F, 'tyre', g, (.016, .016, .017), 50)
    V, F = revolve([(h-.012, rr+.004), (h-.004, rr+.006), (h-.003, rr-.002), (h-.016, rr-.012), (h-.035, rr-.016), (h-.06, rr-.020), (-h+.03, rr-.024), (-h+.012, rr-.002), (-h+.008, rr+.005)], 72); V, F = flipout(V, F, -1); solid(M, V, F, 'rim', g, ang=30)
    V, F = revolve([(h-.0105, rr+.0045), (h-.0032, rr+.0055), (h-.0022, rr-.0015), (h-.0125, rr-.0095)], 72); V, F = flipout(V, F, -1); solid(M, V, F, 'chrome', g, (.5, .51, .53), 30)
    # 10 спиц парами: плечо вогнуто к центру, грань проточена
    for i in range(5):
        for s in (-1, 1):
            a0 = i*2*np.pi/5; S, E = [], []
            for t in np.linspace(0, 1, 9):
                r = .050+(rr-.020-.050)*t; an = a0+s*(.13+.155*t**1.5)*(1 if t > 0 else 1); x = h-.055-.030*np.sin(min(1, t*1.1)*np.pi)*.7+.046*t**2.2; wd_ = .0185-.0075*t; dp = .036-.014*t
                er = np.array([0, np.cos(an), np.sin(an)]); et = np.array([0, -np.sin(an), np.cos(an)]); ex = np.array([1., 0, 0]); c = er*r
                S.append([c+et*(u*wd_)+ex*(x+v*dp) for u, v in ((-1, -.35), (-.8, -1), (.8, -1), (1, -.35), (.62, 0), (.25, -.10), (-.25, -.10), (-.62, 0))])
                E.append([c+et*(s*.72*wd_)+ex*(x+.0006-.0), c+et*(s*.99*wd_)+ex*(x-.33*dp+.0006)])
            V, F = loft(S); solid(M, V, F, 'rim', g, ang=35)
            V, F = loft(E, closed_v=False); nn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 0].sum(); solid(M, V, F if nn > 0 else F[:, ::-1], 'alu', g, (.62, .63, .65), ang=40)
    V, F = revolve([(h-.10, .072), (h-.066, .072), (h-.054, .062), (h-.050, .045), (h-.050, .040), (h-.060, .036)], 40); V, F = flipout(V, F); solid(M, V, F, 'rim', g, ang=30)
    V, F = revolve([(h-.062, .0365), (h-.030, .0365), (h-.022, .030), (h-.024, .022), (h-.040, .018), (h-.040, 1e-4)], 6); V, F = flipout(V, F); solid(M, V, F, 'caliper', g, ang=20)
    V, F = revolve([(h-.045, .0172), (h-.030, .0172), (h-.027, .012), (h-.027, 1e-4)], 24); V, F = flipout(V, F); solid(M, V, F, 'chrome', g, (.45, .46, .48), ang=30)
    dx = h-.155; D_ = .196
    for a, b in ((dx+.006, dx+.018), (dx-.018, dx-.006)): V, F = revolve([(a, .105), (a, D_-.001), (a+.001, D_), (b-.001, D_), (b, D_-.001), (b, .105)], 64); V, F = flipout(V, F); solid(M, V, F, 'disc', g, ang=30)
    V, F = revolve([(dx-.006, D_-.004), (dx+.006, D_-.004)], 64); solid(M, *flipout(V, F), 'soft', g, (.02, .02, .02))
    V, F = revolve([(dx-.01, .118), (dx+.020, .116), (dx+.045, .100), (dx+.052, .085), (h-.09, .070)], 48); V, F = flipout(V, F); solid(M, V, F, 'metal', g, (.03, .03, .033), ang=30)
    for i in range(10): a = i*2*np.pi/10; V, F = revolve([(dx+.018, .005), (dx+.027, .005), (dx+.0285, 1e-4)], 6); V, F = flipout(V, F); V = V+[0, .1115*np.cos(a), .1115*np.sin(a)]; solid(M, V, F, 'chrome', g, (.3, .3, .32), ang=20)
    # суппорт: моноблок с рёбрами, стоит отдельно
    k = g.replace('wheel', 'cal'); sg = -1 if g[-1] == 'F' else 1
    an = np.linspace(-.60, .60, 15)+(np.pi if sg < 0 else 0)
    S = []
    for j, a in enumerate(an):
        e = 1-.10*abs(j-7)/7-(.18 if j in (0, 14) else 0)+(.03 if j % 4 == 1 else 0); o_, i_ = .186+.040*e, .186-.062*e; er = np.array([0, np.sin(a)*0+np.sin(a), np.cos(a)]); hx = .046*e
        S.append([er*r+np.array([dx+x, 0, 0]) for x, r in ((hx, i_+.012), (hx*1.06, .19), (hx*.9, o_-.006), (hx*.6, o_), (-hx*.6, o_), (-hx*.9, o_-.006), (-hx*1.06, .19), (-hx, i_+.012), (-hx+.006, i_), (-.02, i_), (-.02, .2), (.02, .2), (.02, i_), (hx-.006, i_))])
    V, F = loft(S); solid(M, V, F, 'caliper', k, ang=28)
    for a in (an[3], an[7], an[11]):
        V, F = revolve([(dx+.040, .0135), (dx+.0525, .0135), (dx+.054, .011), (dx+.054, 1e-4)], 14); V, F = flipout(V, F); solid(M, V+[0, .168*np.sin(a), .168*np.cos(a)], F, 'caliper', k, ang=25)
    V, F = rbox((.014, .030, .075), .004, 1); solid(M, place(V, (dx, 0, 0))+[0, .200*np.sin(an[7]), .200*np.cos(an[7])], F, 'metal', k, (.1, .1, .1))
wheel('wheelF', .262, .262); wheel('wheelR', .330, .262)
WX = {'wheelF': .842, 'wheelR': .838, 'calF': .842, 'calR': .838}

# эмблема: шестигранник с вершиной горы
for S3, sgn, r_ in ((np.array([0, .458, 0]), 1, .024), (np.array([0, .772, 0]), -1, .026)):
    base = WALL.p([[0 if sgn > 0 else AL, S3[1]]])[0]*[0, 1, 1]; base[2] += .002*sgn if sgn > 0 else .03
    hx = Polygon([(np.cos(t)*r_, np.sin(t)*r_*1.1) for t in np.radians(np.arange(30, 390, 60))]); mt = Polygon([(-.016, -.010), (-.005, .010), (0, .004), (.004, .008), (.016, -.010), (.008, -.010), (.003, -.002), (0, -.007), (-.005, .0), (-.009, -.010)])
    for pg, h, k, c in ((hx, .004, 'soft', (.004, .004, .004)), (hx.difference(hx.buffer(-.0028)), .0062, 'chrome', (.6, .61, .63)), (mt, .0066, 'chrome', (.6, .61, .63))):
        V, F = extrude(pg, h, .0008); V = V*[sgn, 1, sgn]+base; solid(M, V, F, k, col=c, ang=30, one=True)
