"""Детали, общие для всех кузовов: низ, зеркала, ручки, отсеки, дверные карты и сменный тюнинг (группы v.<слот>.<номер>)."""
from auto import *
LE, AC = (.022, .022, .024), (.030, .030, .033)
# номера слотов как в гараже: 6 бампер, 7 капот, 8 крыло, 9 крылья, 14 выхлоп, 17 пороги, 18 диффузор, 19 крыша
def mirrors(B, at, k='paint', s=1.): # at: середина корпуса
    M = B.M; c = np.array(at, float); S = []
    for t, r in ((0, .02), (.06, .55), (.22, .86), (.5, 1), (.85, .97), (1, .93)):
        a = np.linspace(0, 2*np.pi, 20, endpoint=False); e = lambda v: np.sign(v)*abs(v)**.62; S.append([[c[0]+e(np.cos(q))*.100*r*s+.012*t, c[1]+e(np.sin(q))*.060*r*s, c[2]+.055-.115*t-.03*np.cos(q)*t] for q in a])
    V, F = loft(S); solid(M, V, F, k, 'doorL', ang=50); b = np.array(S[-1]); cc = b.mean(0); R = cc+(b-cc)*.9+[0, 0, -.002]; M.add(np.vstack([R, cc+[0, 0, -.002]]), np.tile([0, 0, -1.], (21, 1)), [[20, (i+1) % 20, i] for i in range(20)], 'chrome', 'doorL', (.8, .82, .84)); x0 = c[0]-.17
    yb = float(B.T(c[2]+.02, min(x0, .98))) if x0 < 1 else c[1]; V, F = sweep(curve([(x0, min(yb, c[1]-.03)-.01, c[2]+.03), (x0+.05, c[1]-.035, c[2]+.025), (c[0]-.05, c[1]-.02, c[2]+.01)], .02), [(-.030, 0), (-.018, .009), (.018, .009), (.032, 0), (.018, -.009), (-.018, -.009)]); solid(M, V, F, 'soft', 'doorL', DK, 50)
def handle(B, z, y, k='paint', g='doorL'):
    p = [B.w3(B.K(z+d), y+h, -o) for d, h, o in ((.095, 0, .002), (.075, .002, .022), (0, .004, .030), (-.075, .006, .024), (-.095, .006, .002))]; V, F = sweep(curve(p, .012), [(-.010, -.004), (-.010, .004), (.010, .004), (.010, -.004)], (0, 1, 0)); solid(B.M, V, F, k, g, (1, 1, 1) if k == 'paint' else DK, 45); q = sm([(B.K(z+.07), y-.016), (B.K(z-.07), y-.012), (B.K(z-.07), y+.020), (B.K(z+.07), y+.016)], .006); panel(B.M, B.WALL, q, 'soft', g, .05, None, col=(.01, .01, .011), lift=.0012, depth=.001, bevel=.0006)
def wipers(B, z, y=None):
    for x0, x1 in ((.06, .56), (-.50, 0.)):
        pts = []
        for x in np.linspace(x0, x1, 7):
            u = B.SC-abs(x)*.72; p = B.CAN.p([[z-.03*abs(x), u]])[0]; pts.append([x, p[1]+.010, p[2]])
        V, F = sweep(np.array(pts), [(-.007, 0), (0, .009), (.007, 0)], (0, 1, 0)); solid(B.M, V, F, 'soft', 'body', DK, one=True)
def under(B, arches, y=None, x0=.60):
    y = y or B.ybot+.02; o = B.outline(9, -9, -.115)[::20]; fl = Polygon([(-.02, o[0, 1]), *o, (-.02, o[-1, 1])]).buffer(0)
    for z, _, r in arches: fl = fl.difference(sbox(x0, z-r-.02, 1.4, z+r+.02))
    B.plate(fl, y, .012, 'soft', DK, zone='deep')
def doorcard(B, z0, z1, ylo, accent=(1, .25, .02), g='doorL'):
    M = B.M; Zc, Yc = np.linspace(z0, z1, 20), np.linspace(0, 1, 15); ysd = lambda z: B.ysk(z)
    def card(z, k): yb, yt = ylo, ysd(z)-.012; y = yb+(yt-yb)*k; h = .075+.018*np.sin(np.pi*np.clip((k-.42)/.28, 0, 1))+.012*(k < .30); p = B.w3(B.K(z), y, 0); return np.array([p[0]-h, y, z])
    put = lambda V, F, kd, c, a=45: solid(M, V, fixn(V, F, toward=(0, .6, 0)), kd, g, c, a, 'cab')
    for a, b, kd, c in ((0, 5, 'leather', LE), (5, 9, 'alc', AC), (9, 15, 'leather', LE)): V, F = loft([[card(z, k) for k in Yc[a:b+(b < 15)]] for z in Zc], closed_v=False); put(V, F, kd, c)
    tp = np.array([card(z, 1) for z in Zc]); xb = [float(B.cv[0](z)) for z in Zc]; ot = np.array([[x-.01, max(ysd(z), float(B.T(z, x)))+.004, z] for z, x in zip(Zc, xb)]); V, F = loft([[a, (a+b)/2+[0, .006, 0], b] for a, b in zip(tp, ot)], closed_v=False); solid(M, V, fixn(V, F, away=(0, -3, 0)), 'leather', g, LE, 50, 'cab')
    B.tube([card(z, Yc[9])-[.001, 0, 0] for z in np.linspace(z0-.06, z1+.06, 10)], .0022, 'ambient', accent, g, 6, zone='cab')
    V, F = loft([[card(z, .46)+[.01, y, 0]-[w*q, 0, 0] for q, y in ((0, .018), (.8, .020), (1, .010), (1, -.004), (.8, -.016), (0, -.022))] for z, w in zip(np.linspace(z0-.30, z1+.06, 12), .06*np.sin(np.linspace(.35, 2.8, 12))**.5)]); solid(M, V, F, 'paint2', g, ang=40, zone='cab'); zz = z0-.28
    B.tube([card(zz+.08, .66)+[.01, 0, 0], card(zz+.06, .66)-[.03, 0, 0], card(zz-.06, .68)-[.035, 0, 0], card(zz-.08, .68)+[.01, 0, 0]], .006, 'alu', ALU, g, 8, zone='cab')
def trim(B, z0, z1, ylo, g='body'): # обшивка борта за дверью, чтобы сквозь стекло не было видно изнанку
    zz, kk = np.linspace(z0, z1, 12), np.linspace(0, 1, 8); G_ = []
    for z in zz:
        r = []
        for k in kk: y = ylo+(B.ysk(z)-.010-ylo)*k; p = B.w3(B.K(z), y, 0); r.append([p[0]-.045-.03*np.sin(np.pi*k), y, z])
        xb = float(B.cv[0](z)) if z > B.cz[0] else p[0]-.05; r.append([max(min(xb, p[0]-.02)-.03, .3), max(B.ysk(z), float(B.T(z, min(xb, .98))))-.012, z]); G_.append(r)
    V, F = loft(G_, closed_v=False); solid(B.M, V, fixn(V, F, toward=(0, .6, (z0+z1)/2)), 'alc', g, AC, 50, 'cab')
def cabin(B, yf, z0, z1, hw=.74, rear=None):
    """пол, моторный щит, задняя стенка; rear=(z подушки, y) второй ряд"""
    B.box((2*hw, .02, z0-z1), (0, yf, (z0+z1)/2), kind='soft', col=(.010, .010, .011), one=True, zone='cab'); yt = float(B.T(z0, 0))-.05; B.box((2*hw, yt-yf, .02), (0, (yt+yf)/2, z0), kind='soft', col=(.010, .010, .011), one=True, zone='cab'); yb = float(B.T(z1, 0))-.04; B.box((2*hw, yb-yf, .02), (0, (yb+yf)/2, z1), (-6, 0, 0), 'alc', AC, one=True, zone='cab')
    V, F = loft([[[x, y, z] for y in (yf, (yf+yt)/2, yt+.02)] for z, x in ((z0, hw-.10), (z0-.16, hw-.03), (z0-.34, hw+.13))], closed_v=False); solid(B.M, V, fixn(V, F, toward=(0, yf+.3, z0-.5)), 'soft', col=(.012, .012, .013), zone='cab')
    if rear:
        zr, yr = rear
        for s in (-1, 1): # сиденье второго ряда: подушка и спинка с валиками
            for i in range(5): B.box((.50, .05, .085), (s*.31, yr+.02, zr+.19-i*.082), (-6, 0, 0), 'leather', LE, .022, seg=2, one=True, zone='cab')
            for i in range(6): B.box((.50, .085, .05), (s*.31, yr+.09+i*.083, zr-.19-i*.028), (-18, 0, 0), 'leather', LE, .022, seg=2, one=True, zone='cab')
            B.box((.26, .15, .07), (s*.31, yr+.64, zr-.385), (-14, 0, 0), 'leather', LE, .03, seg=2, one=True, zone='cab')
def bay(B, z0, z1, x0, x1, yb, g0='deep', col=(.014, .014, .015)):
    """отсек под капотом или багажник"""
    R = []
    for lv in (0, 1, 2):
        r = []
        for x, z in [(x0*t, z0) for t in np.linspace(-1, 1, 5)]+[(x0+(x1-x0)*.5, (z0+z1)/2)]+[(x1*t, z1) for t in np.linspace(1, -1, 5)]+[(-(x0+(x1-x0)*.5), (z0+z1)/2)]: h = float(B.T(z, abs(x))); k = [1, .985, .90][lv]; r.append([x*k, [h-.055, h-.085, yb][lv], (z0+z1)/2+(z-(z0+z1)/2)*k])
        R.append(r)
    V, F = loft(R, caps=False); solid(B.M, V, fixn(V, F, toward=(0, yb+.1, (z0+z1)/2)), 'soft', col=col, ang=30, zone=g0, one=True); B.plate(Polygon([(-x0*.9, z0), (x0*.9, z0), (x1*.9, z1), (-x1*.9, z1)]).buffer(-.02), yb, .01, 'soft', col, one=True, zone=g0)
def ring(B, c, d, r, kind='head', w=.0045, g='body'): d = unit(np.asarray(d, float)); u = unit(np.cross(d, [0, 1, .01])); v = np.cross(u, d); B.tube([np.asarray(c)+u*np.cos(t)*r+v*np.sin(t)*r for t in np.linspace(0, 2*np.pi, 28, endpoint=False)], w, kind, closed=True, n=6, g=g)
def projector(B, c, d, r, g='body'): B.lathe([(-.03, 0), (-.03, r*1.15), (.012, r*1.2), (.016, r*1.12), (.010, r*.98), (-.006, r*.9)][::-1], c, d, 'chrome', 22, g, (.5, .51, .53)); B.lathe([(.014, 1e-4), (.0125, r*.35), (.009, r*.62), (.002, r*.85), (-.006, r*.93)], c, d, 'optic', 22, g)
def badge(B, z_sign, y, off=.004, r=.030):
    a = 0 if z_sign > 0 else B.AL; base = B.WALL.p([[a, y]])[0]*[0, 1, 1]; base[2] += off*z_sign; hx = Polygon([(np.cos(t)*r, np.sin(t)*r*1.1) for t in np.radians(np.arange(30, 390, 60))]); f = r/.024; mt = Polygon([(x*f, y_*f) for x, y_ in [(-.016, -.010), (-.005, .010), (0, .004), (.004, .008), (.016, -.010), (.008, -.010), (.003, -.002), (0, -.007), (-.005, .0), (-.009, -.010)]])
    for pg, h, k, c in ((hx, .004, 'soft', (.004, .004, .004)), (hx.difference(hx.buffer(-.0032)), .0062, 'chrome', (.6, .61, .63)), (mt, .0066, 'chrome', (.6, .61, .63))): V, F = extrude(pg, h, .0008); solid(B.M, V*[z_sign, 1, z_sign]+base, F, k, col=c, ang=30, one=True)
def pipe(B, x, y, z, r, g='body', sq=False, L=.16, one=False):
    n = 24; e = (lambda t: (np.sign(np.cos(t))*abs(np.cos(t))**.45*1.25, np.sign(np.sin(t))*abs(np.sin(t))**.45*.85)) if sq else (lambda t: (np.cos(t), np.sin(t))); rr = lambda k, d: np.array([[x+e(t)[0]*r*k, y+e(t)[1]*r*k, z+d] for t in np.linspace(0, 2*np.pi, n, endpoint=False)])
    V, F = loft([rr(.94, L), rr(1, 0), rr(.985, -.006), rr(.90, -.004), rr(.88, .02)], caps=False); solid(B.M, V, fixn(V[:3*n], F[:2*n*2], away=(x, y, z+L/2)) if False else F, 'chrome', g, (.34, .34, .36), 40, one=one); V, F = loft([rr(.88, .02), rr(.80, L)], caps=True); solid(B.M, V, F[:, ::-1], 'soft', g, (.006, .006, .006), 40, one=one)

def tuning(B, o):
    """сменные детали на любом кузове. o: zf,zr (колёса), ar радиус арки, ys порога, nose y, bar (силовой бампер труба)"""
    M, AL = B.M, B.AL; zn, zt = B.SP[0, 2], B.SP[-1, 2]; yb = o.get('lip', B.ybot+.02); zf, zr, ar = o['zf'], o['zr'], o['ar']
    def lip(off, th, g, z1, y): p = B.outline(9, z1, off)[::12]; i = B.outline(9, z1, -.10)[::12]; B.plate(Polygon([(0, p[0, 1]), *p, *i[::-1], (0, i[0, 1])]).buffer(1e-5), y, th, g=g)
    zc = zf+ar+.03
    # 6: передний бампер
    lip(.030, .013, 'v.6.1', zc, yb-.022); a = B.K(zc+.02); q = B.w3(a, yb+.04, -.012); B.fin(q[0], [(zc+.0, yb-.012), (zc+.20, yb-.012), (zc+.17, yb+.045), (zc+.07, yb+.075), (zc+.01, yb+.08)], rx=.18, g='v.6.1')
    if o.get('bar'):
        h = o['bar']; ps = [B.w3(B.K(('f', .62)), h-.02, -.05), B.w3(B.K(('f', .55)), h+.16, -.10), B.w3(B.K(('f', .40)), h+.20, -.12)]; f = lambda p, s: [p[0]*s, p[1], p[2]]; B.tube([f(ps[0], 1), f(ps[1], 1), f(ps[2], 1), f(ps[2], -1), f(ps[1], -1), f(ps[0], -1)], .027, 'rim', (1, 1, 1), 'v.6.2', 14, one=True); B.tube([B.w3(B.K(('f', .72)), h-.06, -.055), B.w3(B.K(('f', .3)), h-.06, -.085), B.w3(0, h-.06, -.09)], .027, 'rim', (1, 1, 1), 'v.6.2', 14)
        for s in (-1, 1): B.lathe([(-.05, .02), (-.045, .060), (0, .072), (.012, .072), (.012, .062)], [s*.30, h+.10, B.SP[0, 2]+.11], (0, 0, 1), 'rim', 26, 'v.6.2', one=True); B.lathe([(.006, .063), (.010, 1e-4)], [s*.30, h+.10, B.SP[0, 2]+.11], (0, 0, 1), 'head', 24, 'v.6.2', one=True)
    else:
        lip(.018, .034, 'v.6.2', zc, yb-.03)
        for s in (-1, 1): B.tube([[s*.40, yb+.06, B.SP[0, 2]-.03], [s*.40, yb+.075, B.SP[0, 2]+.045], [s*.40, yb+.035, B.SP[0, 2]+.055], [s*.40, yb+.03, B.SP[0, 2]-.03]], .010, 'caliper', (1, 1, 1), 'v.6.2', 8, one=True)
    lip(.065, .013, 'v.6.3', zc, yb-.024)
    for x in (.28,): B.tube([B.w3(B.K(('f', x)), yb+.12, .004), [x, yb-.010, B.SP[0, 2]+.045]], .0055, 'alu', ALU, 'v.6.3', 8, smooth=False)
    for dy in (.10, .19): a0, a1 = B.K(zc+.16), B.K(zc+.03); p = [B.w3(a0, yb+dy, .004), B.w3((a0+a1)/2, yb+dy+.025, .004), B.w3(a1, yb+dy+.055, .004)]; n = B.WALL.n([[(a0+a1)/2, yb+dy]])[0]; B.blade(p, .085, .007, g='v.6.3', d=n*.95+[0, .10, 0])
    # 7: капот
    hz = o['hood']; hm = (hz[0]+hz[1])/2
    for s in (0,):
        v = sm([(hm+.16, .17), (hm+.10, .34), (hm-.13, .38), (hm-.20, .33), (hm-.04, .21)], .010); panel(M, B.TOP, v, 'soft', 'v.7.1', .04, None, col=(.01, .01, .011), lift=.003, depth=.003)
        for k in (.2, .45, .7): B.blade([B.t3(hm+.16-.2*k, .175+.02*k, -.004), B.t3(hm+.10-.24*k, .34+.03*k, -.004)], .06, .007, g='v.7.1', d=(0, .25, -.95))
    def scoop(g, z0, z1, w, h, k): # горб с открытым зевом
        S = []
        for t in np.linspace(0, 1, 12): z = z0+(z1-z0)*t; hh = h*(1-max(0, (t-.35)/.65)**2)*(.86+.14*min(1, t*6)); S.append([[w*x, float(B.T(z, abs(w*x)))+hh*(1-abs(x)**3.2)+.002, z] for x in np.linspace(-1, 1, 15)])
        V, F = loft(S, closed_v=False); solid(M, V, fixn(V, F, away=(0, 0, (z0+z1)/2)), k, g, ang=45, one=True); f = S[0]; V = np.array(f+[[x, float(B.T(z, abs(x)))+.001, z-.03] for x, y, z in f]); F = np.array([q for i in range(14) for q in ([i, i+1, i+16], [i, i+16, i+15])]); solid(M, V-[0, .004, .002], fixn(V, F, toward=(0, V[:, 1].mean(), 9)), 'soft', g, (.006, .006, .006), one=True)
    scoop('v.7.2', hm+.22, hz[1]+.02, .25, o.get('scoop', .060), 'hoodp')
    # нагнетатель: корпус с рёбрами, три заслонки
    y0 = float(B.T(hm-.1, 0)); z0 = hm-.12; B.box((.30, .12, .46), (0, y0+.05, z0), kind='metal', col=(.34, .35, .37), r=.02, g='v.7.4', one=True, seg=2)
    for i in range(9): B.box((.315, .012, .014), (0, y0+.10, z0-.20+i*.05), kind='metal', col=(.42, .43, .45), r=.004, g='v.7.4', one=True)
    B.box((.27, .11, .26), (0, y0+.165, z0+.04), kind='paint2', col=(1, 1, 1), r=.03, g='v.7.4', one=True, seg=2)
    for x in (-.08, 0, .08): B.lathe([(0, .030), (.02, .036), (.03, .034), (.02, .026)], [x, y0+.18, z0+.165], (0, .15, 1), 'caliper', 18, 'v.7.4', one=True)
    B.lathe([(-.02, .05), (-.02, .085), (.02, .085), (.02, .05)], [0, y0+.03, z0+.27], (0, 0, 1), 'metal', 26, 'v.7.4', (.3, .3, .32), one=True)
    # 8: крыло
    ze = o.get('tail', zt); w = o.get('ww', .78); yt = lambda x, z: float(B.T(z, abs(x)))
    V, F = loft([[[x, yt(x, ze+.16)-.002, ze+.16], [x, yt(x, ze+.07)+.012, ze+.07], [x, yt(x, ze+.05)+.036-.02*(x/w)**4, ze-.004], [x, yt(x, ze+.05)+.028-.02*(x/w)**4, ze-.006], [x, yt(x, ze+.05)-.004, ze+.02]] for x in np.linspace(-w, w, 21)]); solid(M, V, F, 'paint2', 'v.8.1', ang=40, one=True)
    V, F = loft([[[x, yt(x, ze+.34)-.002, ze+.34], [x, yt(x, ze+.18)+.030, ze+.18], [x, yt(x, ze+.05)+.085-.03*(x/w)**4, ze+.02], [x, yt(x, ze+.05)+.076-.03*(x/w)**4, ze+.01], [x, yt(x, ze+.05)-.004, ze+.02]] for x in np.linspace(-w, w, 21)]); solid(M, V, F, 'paint', 'v.8.5', ang=40, one=True)
    af = np.array([(0, 0), (.02, .032), (.12, .060), (.35, .075), (.65, .062), (1, .03), (1, .024), (.65, .035), (.35, .022), (.12, -.006), (.02, -.012)])
    def wing(g, h, ch0, ww, dz=0, post=True, xs=.42, plates=True):
        zz = ze+.13+dz; yy = yt(0, ze+.15)+h; S = [[[x, yy-.02*(x/ww)**2+b*ch0+.10*a*ch0*.6, zz-a*ch0*(1-.12*(x/ww)**2)] for a, b in af] for x in np.linspace(-ww, ww, 23)]; V, F = loft(S); solid(M, V, F, 'paint2', g, ang=40, one=True)
        if plates: V, F = extrude(sm([(zz+.03, yy+.03), (zz-ch0-.03, yy+.055), (zz-ch0-.045, yy-.06), (zz-ch0*.4, yy-.07), (zz+.02, yy-.03)], .012), .008, .002); V = np.c_[V[:, 2]+ww-.004, V[:, 1], V[:, 0]]; solid(M, *orient(V, F), 'paint2', g, ang=30)
        if post: yb_ = yt(xs, zz)-.01; V, F = extrude(Polygon([(zz+.05, yb_), (zz-.09, yb_), (zz-ch0*.62, yy+.01), (zz-ch0*.30, yy+.012), (zz-.03, yb_+h*.45)]), .013, .003); V = np.c_[V[:, 2]+xs, V[:, 1], V[:, 0]]; solid(M, *orient(V, F), 'paint2', g, ang=30)
    wing('v.8.2', .15, .20, w*.98); wing('v.8.3', .30, .27, w*1.10, xs=.36); wing('v.8.4', .16, .18, w*.98); wing('v.8.4', .29, .15, w*.96, dz=-.06, post=False)
    # 9: широкие арки
    for z0, yy, r in o['arches']:
        a = np.radians(np.linspace(-32, 212, 40)); P, N = [], []
        for t in a: q = [[B.K(z0+r*np.cos(t)), yy+r*np.sin(t)]]; P.append(B.WALL.p(q)[0]); N.append(B.WALL.n(q)[0])
        P, N = np.array(P), np.array(N); c = np.array([0, yy, z0]); e = unit((P-c)*[0, 1, 1]); S = [[p-e_*.004, p-e_*.004+[.050, 0, 0], p+e_*.022+[.050, 0, 0], p+e_*.045+[.030, 0, 0], p+e_*.066+[.002, 0, 0]] for p, e_ in zip(P, e)]; V, F = loft(S, closed_v=False); solid(M, V, fixn(V, F, away=(0, yy, z0)), 'paint2', 'v.9.1', ang=40)
        for t in a[3:-3:5]: q = [[B.K(z0+(r+.045)*np.cos(t)), yy+(r+.045)*np.sin(t)]]; p = B.WALL.p(q)[0]+[.026, 0, 0]; B.lathe([(0, .0085), (.005, .0075), (.006, 1e-4)], p, (1, 0, 0), 'chrome', 6, 'v.9.1', (.4, .4, .42), 20)
    # 17: пороги
    zz = np.linspace(zf-ar-.02, zr+ar+.02, 14); ed = lambda off: [(float(B.bx(B.K(z)))+off, z) for z in zz]
    for g, off in (('v.17.1', .045), ('v.17.2', .040)):
        B.plate(Polygon(ed(off)+ed(-.07)[::-1]), yb-.015, .013, g=g); x = float(B.bx(B.K(zr+ar)))+off-.006; B.fin(x, [(zr+ar+.34, yb), (zr+ar+.03, yb), (zr+ar+.02, yb+.10), (zr+ar+.07, yb+.10), (zr+ar+.18, yb+.035)], rx=.1, g=g)
    B.tube([(x-.012, yb-.016, z) for x, z in ed(.036)], .005, 'ambient', (1, .42, .05), 'v.17.2', 6)
    # 18: диффузор
    for g, xs_, d in (('v.18.1', (.18, .42), .0), ('v.18.2', (.10, .28, .46, .62), .05)):
        zb = zt; B.plate(Polygon([(0, zb+.45), (.68, zb+.45), (.68, zb+.02-d), (.40, zb-.02-d), (0, zb-.03-d)]), yb-.005, .012, g=g)
        for x in xs_: B.fin(x, [(zb+.42, yb), (zb+.35, yb+.06), (zb+.0-d, yb+.15), (zb-.035-d, yb+.13), (zb-.05-d, yb-.03), (zb+.1, yb-.035)], g=g)
    # 19: крыша
    zr_ = o['roof']; yr = float(B.CAN.p([[zr_[1]+.12, B.SC]])[0, 1]); V, F = extrude(Polygon([(zr_[1]+.20, yr-.02), (zr_[1]+.10, yr+.045), (zr_[1]+.03, yr+.075), (zr_[1]+.01, yr+.072), (zr_[1]+.03, yr-.02)]), .016, .006); V = np.c_[V[:, 2]-.008, V[:, 1], V[:, 0]]; solid(M, *orient(V, F), 'paint2', 'v.19.1', ang=40, one=True)
    can = lambda z, x: float(np.interp(-abs(x), -B.CAN.p(np.c_[np.full(40, z), np.linspace(B.SC/2, B.SC, 40)])[:, 0], B.CAN.p(np.c_[np.full(40, z), np.linspace(B.SC/2, B.SC, 40)])[:, 1])); z0, z1 = zr_[0]-.08, zr_[1]+.05; S = [[[.17*x*(1-.35*t), can(z0+(z1-z0)*t, .17*x)+.085*(1-t**2.2)*(1-abs(x)**3)+.001, z0+(z1-z0)*t] for x in np.linspace(-1, 1, 13)] for t in np.linspace(0, 1, 10)]; V, F = loft(S, closed_v=False); solid(M, V, fixn(V, F, away=(0, 0, (z0+z1)/2)), 'paint2', 'v.19.2', ang=45, one=True); f = S[0]; V = np.array(f+[[x, can(z0-.03, x), z0-.03] for x, y, z in f]); F = np.array([q for i in range(12) for q in ([i, i+1, i+14], [i, i+14, i+13])]); solid(M, V-[0, .004, .002], fixn(V, F, toward=(0, yr, 9)), 'soft', 'v.19.2', (.006, .006, .006), one=True)
    zl = zr_[0]-.04; yl = can(zl, 0)+.055; B.box((.98, .055, .07), (0, yl, zl), (-6, 0, 0), 'soft', DK, .018, 'v.19.3', 2, True)
    for i in range(8): x = (i-3.5)*.118; B.box((.100, .038, .012), (x, yl+.003, zl+.034), (-6, 0, 0), 'chrome', (.5, .51, .53), .006, 'v.19.3', 1, True); B.box((.088, .026, .010), (x, yl+.0035, zl+.038), (-6, 0, 0), 'head', (1, 1, 1), .005, 'v.19.3', 1, True)
    for s in (-1, 1): B.tube([(s*.46, yl, zl), (s*.50, can(zl, .50)+.0, zl-.01)], .012, 'soft', DK, 'v.19.3', 8, one=True, smooth=False)
    # 14: выхлоп
    ye, ze2 = o.get('ex', (yb+.07, zt-.02)); pipe(B, o.get('exx', .55), ye, ze2, .044, 'v.14.0', o.get('exsq', False)); pipe(B, .50, ye, ze2, .042, 'v.14.1'); pipe(B, .61, ye, ze2, .042, 'v.14.1'); pipe(B, .075, ye, ze2-.03, .055, 'v.14.2'); pipe(B, .06, ye, ze2-.03, .042, 'v.14.4'); pipe(B, .165, ye, ze2-.03, .042, 'v.14.4')
    x = float(B.bx(B.K(zr+ar+.25))); V, F = tube([(x-.14, yb+.01, zr+ar+.62), (x-.02, yb+.02, zr+ar+.48), (x+.035, yb+.02, zr+ar+.30), (x+.05, yb+.02, zr+ar+.16)], .036, 14); solid(M, V, F, 'chrome', 'v.14.3', (.34, .34, .36), 60); M.add(np.array([[x+.052+.030*np.cos(t)*0, yb+.02+.030*np.sin(t), zr+ar+.158+.030*np.cos(t)] for t in np.linspace(0, 2*np.pi, 12, endpoint=False)]), np.tile([0, 0, -1.], (12, 1)), [[0, j+1, j] for j in range(1, 11)], 'soft', 'v.14.3', (.004, .004, .004))
