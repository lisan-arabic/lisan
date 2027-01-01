SECT = []
def sec(n): SECT.append((n, len(M.parts)))
# ---------- салон. Детали с one=True не зеркалятся
LE, AC, RD = (.016, .016, .017), (.011, .011, .012), (.32, .010, .010)
n0 = len(M.parts)
def box_(size, at, rot=(0, 0, 0), kind='leather', col=LE, r=.006, g='body', seg=2, one=False, ang=35, bend=None):
    V, F = rbox(size, r, seg)
    if bend: V = bend(V)
    solid(M, place(V, at, rot), F, kind, g, col, ang, 'cab', one=one)
def put(V, F, kind, col=(1, 1, 1), ang=35, g='body', one=False): solid(M, V, F, kind, g, col, ang, 'cab', one=one)
def cyl(a, b, r, kind, col=(1, 1, 1), n=18, ch=.0015, r2=None, one=False, g='body'):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b-a; L = np.linalg.norm(d); d /= L; u = np.array([0, 1, 0]) if abs(d[1]) < .9 else np.array([1, 0, 0]); u = unit(np.cross(d, u)); v = np.cross(d, u); r2 = r2 or r
    S = [[a+d*h+(u*np.cos(t)+v*np.sin(t))*R_ for t in np.linspace(0, 2*np.pi, n, endpoint=False)] for h, R_ in ((0, r-ch), (ch, r), (L-ch, r2), (L, r2-ch))]; V, F = loft(S); put(V, F, kind, col, 35, g, one)
sec('tub')
# пол, тоннель, перегородка
box_((.60, .02, 1.45), (.42, .145, .30), kind='soft', col=(.008, .008, .009))
box_((1.44, .72, .03), (0, .48, -.50), (-10, 0, 0), 'alc', AC, .01, one=True)
V, F = loft([[[.13+.02*(z > .6), .14, z], [.125, y-.03, z], [.110, y-.008, z], [.085, y, z], [0, y+.002, z], [-.085, y, z], [-.110, y-.008, z], [-.125, y-.03, z], [-.13-.02*(z > .6), .14, z]] for z, y in ((-.48, .44), (-.1, .425), (.15, .43), (.32, .47), (.45, .535), (.58, .60), (.95, .62))], closed_v=False); nn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 1].sum(); put(V, F if nn > 0 else F[:, ::-1], 'leather', LE, 30, one=True)
sec('console')
# карбоновая накладка тоннеля со строчкой по краю
def ribbon(path, w, th, kind, col=(1, 1, 1), g='body', one=False, up=(0, 1, 0)):
    V, F = sweep(curve(path, .025), [(-w, 0), (-w, th*.5), (-w+th*.6, th), (w-th*.6, th), (w, th*.5), (w, 0)], up); put(V, F, kind, col, 30, g, one)
ribbon([(0, .446, -.45), (0, .428, -.1), (0, .434, .15), (0, .474, .32), (0, .539, .45), (0, .602, .57)], .074, .005, 'paint2', one=True)
# селектор, кнопка пуска под красной скобой, тумблеры
tn = lambda z: float(np.interp(z, (-.48, -.1, .15, .32, .45, .58), (.44, .425, .43, .47, .535, .60)))+.006
cyl((0, tn(.06)-.002, .06), (0, tn(.06)+.006, .06), .040, 'alu', ALU, 32, one=True); cyl((0, tn(.06)+.006, .06), (0, tn(.06)+.030, .062), .029, 'rim', n=32, r2=.026, one=True); cyl((0, tn(.06)+.030, .062), (0, tn(.06)+.0315, .062), .0235, 'alu', ALU, 32, .0006, one=True)
cyl((0, tn(.19)-.004, .188), (0, tn(.19)+.008, .183), .024, 'alu', (.45, .46, .48), 6, one=True); cyl((0, tn(.19)+.006, .183), (0, tn(.19)+.012, .181), .0165, 'btnred', (.6, .01, .01), 24, one=True)
V, F = tube([(-.028, tn(.215), .222), (-.029, tn(.215)+.035, .205), (-.022, tn(.2)+.045, .185), (.022, tn(.2)+.045, .185), (.029, tn(.215)+.035, .205), (.028, tn(.215), .222)], .0035, 8); put(V, F, 'caliper', ang=50, one=True)
for i, x in enumerate(np.linspace(-.052, .052, 5)):
    z = .30; y = tn(z); box_((.016, .010, .030), (x, y+.001, z), (-14, 0, 0), 'rim', r=.003, seg=1, one=True); V, F = loft([[[x+np.cos(t)*r, y+.006+h, z+.004+np.sin(t)*r+h*.5] for t in np.linspace(0, 2*np.pi, 10, endpoint=False)] for h, r in ((0, .0028), (.014, .0032), (.019, .0045), (.022, .0035))]); put(V, F, 'alu', ALU, 40, one=True)
    V, F = tube([(x-.0125, y+.002, z-.01), (x-.0125, y+.024, z+.006), (x-.0125, y+.005, z+.024)], .0016, 6); put(V, F, 'alu', ALU, 50, one=True)
box_((.10, .018, .17), (0, tn(-.22)+.006, -.22), (2, 0, 0), 'alc', AC, .008, one=True)
sec('dash')
# ---------- торпедо: сечения вдоль x, верх алькантара, пояс карбон, низ кожа
xs = np.linspace(-.755, .755, 61)
def dsec(x):
    e = abs(x)/.755; k = e**4; dr = np.exp(-((x-.36)/.20)**4); md = np.exp(-(x/.16)**4)
    zf = .545+.07*k+.0*dr; top = .738-.022*k+.012*dr
    return dict(top=[(1.03-.12*e**2, .715), (.92-.05*e**2, top-.008), (.78, top), (.66, top-.002), (zf+.045, top-.012), (zf+.015, top-.030), (zf+.008, top-.040)],
                belt=[(zf+.008, top-.040), (zf+.004, top-.044), (zf+.012, top-.070), (zf+.022, top-.100), (zf+.028, top-.104)],
                low=[(zf+.028, top-.104), (zf+.020, top-.108), (zf+.022, top-.120), (zf+.060, top-.170), (zf+.125, top-.235), (zf+.22, top-.265), (.95, .44)])
for key, kind, col in (('top', 'alc', AC), ('belt', 'paint2', (1, 1, 1)), ('low', 'leather', LE)):
    S = [[[x, y, z] for z, y in dsec(x)[key]] for x in xs]; V, F = loft(S, closed_v=False); n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V[F].mean(1); s = (n@np.array([0, .6, -1.])).sum(); put(V, F if s > 0 else F[:, ::-1], kind, col, 45, one=True)
# линия подсветки и хромовая кромка под поясом
def along(fn, r, kind, col, x0=-.74, x1=.74): V, F = tube([(x, *fn(x)) for x in np.linspace(x0, x1, 25)], r, 6, step=.03); put(V, F, kind, col, 60, one=True)
along(lambda x: (dsec(x)['belt'][-1][1]-.001, dsec(x)['belt'][-1][0]-.005), .0022, 'ambient', (1, .25, .02)); along(lambda x: (dsec(x)['belt'][0][1]+.001, dsec(x)['belt'][0][0]-.004), .0018, 'alu', ALU)
# строчка по верху
def stitch(path, g='body', one=False, col=(.45, .015, .012), L=.007, gap=.0045, r=.0009):
    p = curve(path, .002); k = int((L+gap)/.002)
    VV, FF, o = [], [], 0
    for i in range(0, len(p)-k, k):
        q = p[i:i+int(L/.002)+1:max(1, int(L/.004))]; 
        if len(q) < 2: continue
        V, F = sweep(q, circle(r, 4), (0, 1, 0) if abs(unit(q[-1]-q[0])[1]) < .8 else (1, 0, 0)); VV.append(V); FF.append(F+o); o += len(V)
    put(np.vstack(VV), np.vstack(FF), 'thread', col, 80, g, one)
for dz in (.050, .056): stitch([(x, dsec(x)['top'][4][1]+.0035, dsec(x)['top'][4][0]+dz-.045) for x in np.linspace(-.72, .72, 41)], one=True)
# дефлекторы: шестигранники с поворотным ядром
def vent_(x, rr=.038):
    z, y = dsec(x)['belt'][2]; c = np.array([x, y+.002, z-.004]); d = np.array([0, .12, -1.]); d /= np.linalg.norm(d); u = np.array([1., 0, 0]); v = np.cross(u, d)
    R6 = lambda r, h, n=6: [c+d*h+(u*np.cos(t)+v*np.sin(t))*r for t in np.linspace(0, 2*np.pi, n, endpoint=False)]
    V, F = loft([R6(rr+.004, -.01), R6(rr+.004, .010), R6(rr+.001, .013), R6(rr-.004, .011), R6(rr-.007, -.02)], caps=False); put(V, F, 'alu', (.35, .36, .38), 30, one=True)
    M.add(np.array(R6(rr-.006, -.018)), np.tile(d, (6, 1)), [[0, j, j+1] for j in range(1, 5)], 'soft', col=(.002, .002, .002), zone='cab'); M.parts[-1]['one'] = 1; t_ = M.parts[-1]; nn = np.cross(t_['P'][1]-t_['P'][0], t_['P'][2]-t_['P'][0]); t_['T'] = t_['T'] if nn@d > 0 else t_['T'][:, ::-1]
    for h in np.linspace(-.022, .022, 5): box_((2*(rr-.007)*(1-abs(h)/rr*.45), .0022, .016), c+v*h-d*.004, (-7+18, 0, 0), 'rim', r=.0008, seg=1, one=True)
    cyl(c-d*.006, c+d*.008, .008, 'alu', ALU, 16, one=True)
for x in (.66, -.66, .115, -.115): vent_(x)
# центральный экран на ножке
def screen(c, w, h, rot, kind, r=.008):
    box_((w+.012, h+.012, .012), c, rot, 'rim', r=.005, one=True); q = place([[-w/2, -h/2, -.0066], [w/2, -h/2, -.0066], [w/2, h/2, -.0066], [-w/2, h/2, -.0066]], c, rot); n = place([[0, 0, -1]], (0, 0, 0), rot)[0]; M.add(q, np.tile(n, (4, 1)), [[0, 2, 1], [0, 3, 2]], kind, zone='cab'); M.parts[-1]['one'] = 1
screen((0, .795, .640), .215, .105, (14, 0, 0), 'screen'); cyl((0, .735, .655), (0, .775, .650), .012, 'rim', one=True)
# приборный щиток с козырьком
scr = (.36, .752, .600)
V, F = loft([[[.36+x*w, y0+yy*h, z] for x, yy in [(-1, 0), (-1, .55), (-.93, .82), (-.78, .97), (-.5, 1), (0, 1.02), (.5, 1), (.78, .97), (.93, .82), (1, .55), (1, 0)]] for z, w, y0, h in ((.80, .120, .725, .035), (.70, .150, .715, .085), (.60, .160, .705, .105), (.555, .163, .703, .112), (.552, .158, .705, .106), (.600, .150, .707, .098))], closed_v=False); n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 1].sum(); put(V, F if n > 0 else F[:, ::-1], 'alc', AC, 40, one=True)
screen(scr, .262, .088, (16, 0, 0), 'dash')
stitch([(.36+x*.161, .7045+h*.112, .5525) for x, h in ((-.95, .6), (-.9, .85), (-.75, .985), (-.4, 1.015), (0, 1.03), (.4, 1.015), (.75, .985), (.9, .85), (.95, .6))], one=True)
sec('seat')
# ---------- сиденья: карбоновый ковш, подушки, ремни
def seat(cx):
    C = lambda p: np.asarray(p)+[cx, 0, 0]
    # спинка: линия центра (z,y), ширина, глубина боков
    bk = [(.06, .160, .20, .03), (-.13, .136, .215, .075), (-.222, .222, .215, .085), (-.27, .42, .225, .09), (-.31, .56, .238, .085), (-.345, .70, .225, .06), (-.37, .80, .150, .035), (-.385, .90, .112, .022), (-.39, .935, .085, .012)]
    bk = np.array(bk); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(bk[:, :2], axis=0), axis=1))]; f = CubicSpline(t, bk); tt = np.linspace(0, t[-1], 34); q = f(tt); d = unit(np.gradient(q[:, :2], axis=0)); nrm = np.c_[d[:, 1], -d[:, 0]]  # (z,y) вперёд-вверх
    fwd = np.where((nrm@np.array([.5, 1]))[:, None] > 0, nrm, -nrm)
    us = np.linspace(-1, 1, 21)
    def skin(off, wmul, deep): return [[C([u*w*wmul, y+n[1]*(off+deep*dp*abs(u)**4), z+n[0]*(off+deep*dp*abs(u)**4)]) for u in us] for (z, y, w, dp), n in zip(q, fwd)]
    def sheet(S, kind, col=(1, 1, 1), rev=False):
        V, F = loft(S, closed_v=False); V = np.asarray(V); n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); s = (n@np.array([0, .5, .5])).sum(); F = F if (s > 0) != rev else F[:, ::-1]; put(V, F, kind, col, 50)
    A, B = np.array(skin(-.012, 1.03, 1.0)), np.array(skin(0, 1.0, 1.0)); sheet(A, 'paint2', rev=True); sheet(B, 'paint2')
    for e in (0, -1): # кромка ковша
        V, F = tube(((A[:, e]+B[:, e])/2)[::3], .0075, 8); put(V, F, 'paint2', ang=60)
    V, F = tube(((A[-1]+B[-1])/2)[::4], .0075, 8); put(V, F, 'paint2', ang=60)
    AC = (.030, .030, .033); LE = (.022, .022, .024)
    def pad(u0, u1, t0, t1, th, kind, col, nu=9, nt=14, ch=0, sh=.16):
        U, TT = np.linspace(u0, u1, nu), np.linspace(t0, t1, nt); S = []
        for a in TT:
            z, y, w, dp = f(a); k = np.argmin(abs(tt-a)); n = fwd[k]; row_ = []
            for u in U:
                eu = min(u-u0, u1-u)/(u1-u0)*2; et = min(a-t0, t1-a)/(t1-t0)*(t1-t0)/(.045); h = th*min(1, eu/sh)**.5*min(1, et)**.5 if min(eu, et) > 0 else 0
                if ch: h *= .80+.20*abs(np.sin(np.pi*(a-t0)/ch))**.5
                b = .002+dp*abs(u)**4*1.0+h; row_.append(C([u*w, y+n[1]*b, z+n[0]*b]))
            S.append(row_)
        sheet(S, kind, col)
    T_ = t[-1]
    pad(-.60, .60, .02, .185, .045, 'alc', AC, 13, 20, .041); pad(-.60, .60, .225, .62, .038, 'alc', AC, 13, 42, .0494)
    for s in (-1, 1):
        a, b = sorted((s*.63, s*.985)); pad(a, b, .015, .20, .050, 'leather', LE, 11, 12, sh=.5); pad(a, b, .215, .60, .046, 'leather', LE, 11, 22, sh=.5)
        pp = lambda tau, u, h: (lambda v, n: C([u*v[2], v[1]+n[1]*(h+v[3]*abs(u)**4), v[0]+n[0]*(h+v[3]*abs(u)**4)]))(f(tau), fwd[np.argmin(abs(tt-tau))])
        stitch([pp(a_, s*.615, .012) for a_ in np.linspace(.23, .61, 14)]); stitch([pp(a_, s*.615, .012) for a_ in np.linspace(.03, .18, 7)])
        # ремень
        V, F = sweep(np.array([pp(a_, s*.30*(1-(a_-.25)*.1), .048 if .22 < a_ < .62 else .02) for a_ in np.linspace(.235, .74, 24)]), [(-.024, 0), (-.024, .0025), (.024, .0025), (.024, 0)], (0, .5, .86)); put(V, F, 'belt', RD, 30)
        box_((.055, .034, .008), pp(.44, s*.29, .056), (-12, 0, 0), 'alu', ALU, .004)
    pad(-.80, .80, .665, .80, .040, 'alc', AC, 11, 12)
    box_((.07, .07, .016), C([0, .222, -.140]), (-35, 0, 0), 'rim', r=.012); cyl(C([0, .224, -.132]), C([0, .232, -.125]), .017, 'caliper', n=20)
    for s in (-1, 1): box_((.03, .03, .42), C([s*.17, .145, -.06]), kind='metal', col=(.05, .05, .055), r=.006, seg=1)
seat(.37)
sec('steer')
# ---------- руль: сначала в плоскости XY, центр в нуле, водитель смотрит вдоль +z (лицевая сторона -z)
SW = []; _mp = M.parts; M.parts = SW
def rim_path(a): r = .168*(1+.06*np.cos(4*a+np.pi)*.9); x, y = np.cos(a)*r*1.04, np.sin(a)*r*.98; return (x, max(y, -.136-.006*np.cos(a*2)), 0)
A_ = np.linspace(0, 2*np.pi, 96, endpoint=False); pth = np.array([rim_path(a) for a in A_])
V, F = sweep(pth, [(np.cos(t)*.0175*(1+.12*np.cos(2*t)), np.sin(t)*.0145) for t in np.linspace(0, 2*np.pi, 14, endpoint=False)], (0, 0, 1), True); put(V, F, 'alc', AC, 60)
k12 = np.array([pth[i]*1.0 for i in range(21, 28)]); V, F = sweep(k12[2:5], [(np.cos(t)*.0183*(1+.12*np.cos(2*t)), np.sin(t)*.0153) for t in np.linspace(0, 2*np.pi, 14, endpoint=False)], (0, 0, 1)); put(V, F, 'caliper', ang=60)
stitch([p*.895+[0, 0, -.006] for p in pth[::4]]+[pth[0]*.895+[0, 0, -.006]])
hubp = sm([(-.088, .040), (-.060, .062), (.060, .062), (.088, .040), (.078, -.050), (.035, -.076), (-.035, -.076), (-.078, -.050)], .012)
V, F = extrude(hubp, .030, .006); V = V*[1, 1, 1]-[0, 0, .018]; put(*orient(V, F), 'leather', LE, 35)
for s in (-1, 1):
    V, F = extrude(sm([(s*.070, .036), (s*.160, .030), (s*.164, -.012), (s*.075, -.030)], .006), .012, .003); put(*orient(V-[0, 0, .012], F), 'paint2', ang=30)
    V, F = extrude(sm([(s*.028, -.070), (s*.064, -.055), (s*.086, -.128), (s*.060, -.134)], .005), .011, .003); put(*orient(V-[0, 0, .008], F), 'paint2', ang=30)
    for i, (x, y, kd, cc) in enumerate(((.100, .018, 'alu', ALU), (.122, .018, 'btn', (.35, .01, .01)), (.102, -.006, 'btn', (.02, .02, .022)), (.124, -.004, 'btn', (.02, .02, .022)))): cyl((s*x, y, -.011), (s*x, y, -.018), .0085, kd, cc, 16, .0012)
    V, F = extrude(sm([(s*.090, .020), (s*.125, .088), (s*.150, .094), (s*.158, .020), (s*.120, -.050), (s*.095, -.040)], .010), .004, .0012); put(*orient(V+[0, 0, .034], F), 'paint2', ang=30)
cyl((0, 0, -.018), (0, 0, -.0205), .024, 'alu', ALU, 32, .0008); cyl((0, 0, -.0205), (0, 0, -.0215), .0205, 'caliper', n=32, ch=.0005)
cyl((-.045, -.094, .004), (-.045, -.094, -.014), .016, 'alu', ALU, 20); cyl((.045, -.094, .004), (.045, -.094, -.014), .016, 'btn', (.4, .01, .01), 20)
for i in range(9): box_((.0085, .004, .003), ((i-4)*.0115, .0505, -.0185), (0, 0, 0), 'ambient', ((.1, 1, .2) if i < 4 else (1, .6, .05) if i < 7 else (1, .05, .03)), .001, seg=1)
cyl((0, 0, .01), (0, 0, .33), .030, 'soft', DK, 20, r2=.046)
M.parts = _mp; HUB = np.array([.36, .640, .280]); TILT = 20
for p in SW: p['P'] = place(p['P'], HUB, (TILT, 0, 0)); p['N'] = place(p['N'], (0, 0, 0), (TILT, 0, 0)); p['g'] = 'steer'; p['one'] = 1; M.parts.append(p)
sec('front')
# моторный щит и боковины ног
box_((1.50, .56, .02), (0, .42, .985), kind='soft', col=(.010, .010, .011), one=True)
V, F = loft([[[x, y, z] for y in (.13, .45, .76)] for z, x in ((1.0, .66), (.86, .72), (.70, .84), (.66, .90))], closed_v=False); nn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 0].sum(); put(V, F if nn < 0 else F[:, ::-1], 'soft', (.012, .012, .013))
# ---------- педали, зеркало, потолок
sec('pedals')
_p = M.parts # подвижные детали: отдельные группы со своими осями
def part(g, fn):
    global _p
    M.parts = []; fn(); got = M.parts; M.parts = _p
    for q in got: q['g'] = g; q['one'] = 1; M.parts.append(q)
def pedal(x, w, h):
    pg = sbox(-w/2, -h/2, w/2, h/2).buffer(.004).difference(unary_union([Point(a*.018, b*.018).buffer(.005, 6) for a in (-1, 0, 1) for b in (-2, -1, 0, 1, 2) if abs(a*.018) < w/2-.008 and abs(b*.018) < h/2-.008])); V, F = extrude(pg, .006, .0012); put(place(V, (x, .32, .760), (28, 0, 0)), F, 'alu', ALU, 30)
    cyl((x, .325, .772), (x, .50, .835), .007, 'metal', (.1, .1, .1))
part('pedG', lambda: pedal(.28, .050, .110)); part('pedB', lambda: pedal(.40, .075, .070))
V, F = extrude(sbox(-.045, -.075, .045, .075).buffer(.004), .008, .0015); put(place(V, (.50, .30, .760), (34, 0, 0)), F, 'alu', ALU, 30, one=True)
sec('lever')
def lever():
    cyl((.03, .455, .290), (.03, .548, .272), .0062, 'alu', ALU, 14); V, F = revolve([(-.024, .009), (-.018, .015), (0, .0205), (.012, .0195), (.020, .012), (.023, 1e-4)], 22); V = V[:, [1, 0, 2]]*[1, 1, 1]+[.03, .565, .270]; put(*orient(V, F), 'alc', AC, 60)
    cyl((.03, .586, .2665), (.03, .5895, .266), .009, 'caliper', n=16, ch=.0008)
part('lever', lever); V, F = loft([[[.03+np.cos(t)*r, y, .288+np.sin(t)*r*1.2] for t in np.linspace(0, 2*np.pi, 18, endpoint=False)] for y, r in ((.435, .040), (.462, .030), (.475, .020), (.490, .0125), (.494, .008))]); put(V, F, 'leather', LE, 60, one=True)
sec('nitro')
# кнопка нитро на пульте справа от руля
box_((.060, .050, .050), (.165, .690, .492), (8, 0, 0), 'rim', r=.010, one=True); cyl((.165, .690, .470), (.165, .6905, .4625), .0195, 'alu', ALU, 28, one=True); stitch([(.140, .7125, .4662), (.190, .7125, .4662)], one=True)
part('nbtn', lambda: (cyl((.165, .6905, .4640), (.165, .691, .4545), .0145, 'btnred', (.02, .16, .75), 28, .002)))
V, F = tube([(.165, .690, .51), (.165, .700, .58)], .010, 12); put(V, F, 'soft', DK, 60, one=True)
sec('mirror')
box_((.20, .055, .022), (0, .985, .44), (-14, 0, 0), 'rim', r=.010, one=True); q = place([[-.094, -.022, -.0115], [.094, -.022, -.0115], [.094, .022, -.0115], [-.094, .022, -.0115]], (0, .985, .44), (-14, 0, 0)); M.add(q, np.tile([0, -.24, -.97], (4, 1)), [[0, 2, 1], [0, 3, 2]], 'chrome', col=(.8, .82, .84), zone='cab'); M.parts[-1]['one'] = 1; cyl((0, 1.0, .445), (0, 1.045, .40), .007, 'rim', one=True)
sec('own')
# обшивка изнутри: стойки и потолок
for dom, lf in ((can_d.difference(ws.buffer(.010)).difference(sg_.buffer(.012)).intersection(sbox(-.50, 0, .9, SC_)), -.030),): panel(M, CAN, dom, 'alc', 'body', .06, None, col=AC, lift=lf, depth=-.012, bevel=.001, zone='cab')
p = M.parts[-1]
for p in M.parts[-2:]:
    if p['k'] == 'alc' and p['z'] == 'cab': p['N'] = -p['N']; p['T'] = p['T'][:, ::-1]
# ---------- дверная карта
inn_ = lambda z, y, h: (WALL.p([[S_(z), y]])-WALL.n([[S_(z), y]])*h)[0]
Zc, Yc = np.linspace(.70, -.33, 22), np.linspace(0, 1, 15)
def card(z, k):
    yb, yt = .235, ysd(S_(z))-.012; y = yb+(yt-yb)*k; h = .075+.018*np.sin(np.pi*np.clip((k-.42)/.28, 0, 1))+.012*(k < .30); p_ = inn_(z, y, 0); return np.array([min(p_[0], .93)-h, y, z])
for a, b, kd, cl_ in ((0, 5, 'leather', LE), (5, 9, 'alc', AC), (9, 15, 'leather', LE)):
    V, F = loft([[card(z, k) for k in Yc[a:b+(b < 15)]] for z in Zc], closed_v=False); nn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 0].sum(); put(V, F if nn < 0 else F[:, ::-1], kd, cl_, 45, 'doorL')
top_ = np.array([card(z, 1) for z in Zc]); ot = np.array([[ .775, ysd(S_(z))+.006, z] for z in Zc]); V, F = loft([[a, (a+b)/2+[0, .006, 0], b] for a, b in zip(top_, ot)], closed_v=False); nn = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 1].sum(); put(V, F if nn > 0 else F[:, ::-1], 'leather', LE, 50, 'doorL')
sh_ = lambda k, d: [card(z, k)-[d, 0, 0] for z in np.linspace(.62, -.28, 12)]
V, F = tube(sh_(Yc[9], .001), .0022, 6); put(V, F, 'ambient', (1, .25, .02), 60, 'doorL'); stitch(sh_(.70, .0012), 'doorL'); stitch(sh_(Yc[5]-.02, .0012), 'doorL')
V, F = loft([[card(z, .46)+[.01, y, 0]-[w*q, 0, 0] for q, y in ((0, .018), (.8, .020), (1, .010), (1, -.004), (.8, -.016), (0, -.022))] for z, w in zip(np.linspace(.30, -.26, 14), .055*np.sin(np.linspace(.35, 2.8, 14))**.5)]); put(V, F, 'paint2', g='doorL', ang=40)
V, F = tube([card(.34, .66)+[.01, 0, 0], card(.32, .66)-[.03, 0, 0], card(.20, .68)-[.035, 0, 0], card(.18, .68)+[.01, 0, 0]], .006, 10); put(V, F, 'alu', ALU, 60, 'doorL')
V, F = revolve([(0, .004), (.004, .050), (.006, .058), (.002, .064), (-.006, .066)], 32); c = card(.50, .22); V = V*[-1, 1, 1]+c-[.002, 0, 0]; F = F; n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])[:, 0].sum(); put(V, F if n < 0 else F[:, ::-1], 'metal', (.05, .05, .055), 40, 'doorL')
# порог
ribbon([(.80, .225, .80), (.80, .225, 0), (.80, .225, -.42)], .07, .012, 'paint2'); ribbon([(.80, .238, .45), (.80, .238, -.05)], .03, .003, 'alu', ALU)
sec('engine')
# ---------- мотор V8 под стеклом
def eng():
    Z0 = -1.10
    box_((.44, .30, .62), (0, .46, Z0), kind='metal', col=(.10, .10, .105), r=.02, one=True)
    for s in (-1, 1):
        box_((.17, .11, .60), (s*.215, .655, Z0), (0, 0, s*-32), 'caliper', (1, 1, 1), .022, one=True)
        for i in range(7): box_((.13, .006, .56), (s*(.222+.0*i)+s*(i-3)*.019*.85, .716-(i-3)*.019*.53-.0, Z0), (0, 0, s*-32), 'caliper', r=.002, seg=1, one=True) if i % 2 == 0 else None
        for i in range(4):
            z = Z0+.21-i*.14; V, F = tube([(s*.17, .70, z), (s*.13, .765, z), (s*.06, .79, z), (s*.0, .785, z)], .024, 12); put(V, F, 'alu', (.34, .35, .37), 60, one=True)
            V, F = tube([(s*.31, .60, z), (s*.38, .56, z), (s*.41, .48, z-.03), (s*.40, .42, z-.06)], .020, 10); put(V, F, 'metal', (.20, .15, .12), 60, one=True)
        V, F = tube([(s*.40, .42, Z0+.2), (s*.40, .42, Z0-.3), (s*.3, .5, Z0-.55), (s*.13, .62, Z0-.8), (s*.115, .655, -2.14)], .040, 14); put(V, F, 'metal', (.20, .17, .15), 60, one=True)
    V, F = loft([[[np.cos(t)*w, .800+np.sin(t)*h, z] for t in np.linspace(0, 2*np.pi, 18, endpoint=False)] for z, w, h in ((Z0+.30, .05, .03), (Z0+.28, .085, .042), (Z0, .092, .045), (Z0-.27, .085, .042), (Z0-.29, .05, .03))]); put(V, F, 'paint2', ang=50, one=True)
    box_((.05, .004, .34), (0, .846, Z0), kind='alu', col=ALU, r=.002, seg=1, one=True)
    for s in (-1, 1):
        V, F = tube([(s*.50, .80, -.62), (0, .880, -1.08), (-s*.46, .80, -1.55)], .016, 12); put(V, F, 'paint2', ang=60, one=True)
    for s in (-1, 1): V, F = tube([(s*.06, .80, Z0+.28), (s*.18, .78, Z0+.40), (s*.34, .74, Z0+.42), (s*.50, .64, Z0+.36)], .036, 14); put(V, F, 'soft', DK, 60, one=True)
    plate(Polygon([(-.56, -.56), (.56, -.56), (.52, -2.05), (-.52, -2.05)]).difference(sbox(-.34, -1.48, .34, -.72)), .50, .012, 'soft', (.012, .012, .013), one=True, zone='deep')
eng()
sec('own')
# ---------- передний багажник
V, F = loft([[[w*x, y, z0+(z-z0)*k] for x, z in ((-1, 1.18), (-.5, 1.18), (0, 1.18), (.5, 1.18), (1, 1.18), (.92, 1.5), (.78, 1.88), (.4, 1.93), (0, 1.94), (-.4, 1.93), (-.78, 1.88), (-.92, 1.5))] for y, w, k, z0 in ((.645, .46, 1, 1.5), (.60, .44, .98, 1.5), (.37, .40, .90, 1.5))], caps=False)
Vt = V.copy(); Vt[:, 1] = np.where(Vt[:, 1] > .63, T(Vt[:, 2], abs(Vt[:, 0]))-.055, np.minimum(Vt[:, 1], T(Vt[:, 2], abs(Vt[:, 0]))-.075)); n = np.cross(Vt[F[:, 1]]-Vt[F[:, 0]], Vt[F[:, 2]]-Vt[F[:, 0]]); c = Vt[F].mean(1)-[0, .5, 1.5]; F = F[:, ::-1] if (n*c).sum() > 0 else F; solid(M, Vt, F, 'soft', col=(.014, .014, .015), ang=30, zone='deep', one=True)
plate(Polygon([(-.38, 1.23), (.38, 1.23), (.30, 1.88), (-.30, 1.88)]), .365, .01, 'soft', (.02, .02, .022), one=True, zone='deep')
