from body import *
from shapely import affinity
M = Mesh(); BLK, DK = (.006, .006, .007), (.012, .012, .013)
SN = unit(WALL.n(np.c_[sa, ys(sa)])+TOP.n(np.c_[SP[:, 2], SP[:, 0]])); SN[[0, -1], 0] = 0; SN = unit(SN)
_ip, _in = interp1d(sa, SP, axis=0), interp1d(sa, SN, axis=0)
def iN(a): return unit(_in(a))
shl = LineString(SP[:, [2, 0]])
_sxz = np.r_[0, np.cumsum(np.linalg.norm(np.diff(SP[:, [2, 0]], axis=0), axis=1))]
def wl(q): # борт: плечо и оси
    a = np.clip(q[:, 0], 0, AL); P, N = WALL.p(q), WALL.n(q); k = abs(q[:, 1]-np.interp(a, sa, ys(sa))) < 1e-6; P[k], N[k] = _ip(a[k]), iN(a[k]); e = (a < 1e-7) | (a > AL-1e-7); P[e, 0] = 0; N[e, 0] = 0; return P, unit(N)
LW = (wl, lambda p: abs(p[1]-np.interp(p[0], sa, ys(sa))) < 1e-6 or p[0] < 1e-7 or p[0] > AL-1e-7)
def tlk(q):
    P, N = TOP.p(q), TOP.n(q)
    for i, (z, x) in enumerate(q):
        if x < 1e-7: P[i, 0] = N[i, 0] = 0
        pt = Point(z, x)
        if shl.distance(pt) < 1e-6: a = np.interp(shl.project(pt), _sxz, sa); P[i], N[i] = _ip(a), iN(a)
    return P, unit(N)
LT = (tlk, lambda p: p[1] < 1e-7 or shl.distance(Point(p)) < 1e-6)
def clk(q): P, N = CAN.p(q), CAN.n(q); P[:, 0] = np.where(abs(q[:, 1]-SC_) < 1e-7, 0, P[:, 0]); N[:, 0] = np.where(abs(q[:, 1]-SC_) < 1e-7, 0, N[:, 0]); return P, unit(N)
LC = (clk, lambda p: abs(p[1]-SC_) < 1e-7)
def near(c, d=.006, n=.03): # точки рядом с линией, чтобы кромка читалась скруглённой
    c = np.asarray(c)[::max(1, 1)]; t = unit(np.gradient(c, axis=0)); o = np.c_[-t[:, 1], t[:, 0]]; return np.vstack([c+o*d, c-o*d, c+o*d*3, c-o*d*3, c])
def near2(q): c = q[::2]; t = unit(np.gradient(c, axis=0)); o = np.c_[-t[:, 1], t[:, 0]]; return np.vstack([c+o*d for d in (0, .006, -.006, .013, -.013, .024, -.024, .042, -.042)])
ex_w = np.vstack([near(np.c_[sa, ys(sa)], .0055)]+[near2(q) for q, _ in W.cr])
ex_t = np.vstack([near(SP[:, [2, 0]], .0055)]+[near2(q) for q, _ in T.cr])
_g = np.meshgrid(np.linspace(-1.9, 1.1, 90), SC_/2+np.array([-.05, -.034, -.02, -.008, .004, .016, .03, .046])); ex_c = np.c_[_g[0].ravel(), _g[1].ravel()]
G = .0019 # половина зазора
ax = np.arange(0, 1.0001, .03)
wd = Polygon(np.vstack([np.c_[sa, ys(sa)], [[AL, ysd(AL)-.0055], [AL, ysd(AL)-.0115]], [[AL, y] for y in np.arange(.9, .13, -.03)], np.c_[np.linspace(AL, 0, 200), np.full(200, .13)], [[0, y] for y in np.arange(.15, .47, .03)], [[0, ysd(0)-.0115], [0, ysd(0)-.0055]]]))
td = Polygon(np.vstack([SP[:, [2, 0]], [[SP[-1, 2]+.0055, 0], [SP[-1, 2]+.0115, 0]], [[z, 0] for z in np.arange(SP[-1, 2]+.03, SP[0, 2]-.02, .03)], [[SP[0, 2]-.0115, 0], [SP[0, 2]-.0055, 0]]]))
cutp = Polygon(np.vstack([CUT, [[CUT[-1, 0], SC_]], [[z, SC_] for z in np.arange(CUT[-1, 0]-.02, CUT[0, 0]+.01, -.03)], [[CUT[0, 0], SC_]]])).buffer(0)
can_d = cutp
can_plan = Polygon(np.vstack([np.c_[CXZ[:, 2], CXZ[:, 0]], [[CXZ[-1, 2], -.1], [CXZ[0, 2], -.1]]])).buffer(0)
zy = lambda pts, **k: [(S_(z), y) for z, y in pts]
def sm(pts, r): # скруглить углы многоугольника
    p = Polygon(pts); return p.buffer(-r).buffer(2*r).buffer(-r)
cl = lambda pts, smooth=True: LineString(curve(pts, .02, smooth=smooth))
# ---------- арки
def arch(z0, y0, r): t = np.radians(np.arange(-60, 241, 4)); return Polygon([(S_(z0+r*np.cos(a)), y0+r*np.sin(a)) for a in t])
AF_, AR_ = arch(ZF, WR, .398), arch(ZR, WR+.006, .405)
wd = wd.difference(AF_).difference(AR_)
# ---------- линии разъёма
door_f = [(.86, .84), (.815, .72), (.79, .6), (.765, .4), (.72, .10)]
door_r = [(-.335, .95), (-.35, .8), (-.372, .70), (-.40, .60), (-.42, .48), (-.40, .32), (-.37, .10)]
w_door_f, w_door_r = cl(zy(door_f)), cl(zy(door_r))
sill = cl(zy([(1.2, .205), (.5, .198), (-.4, .205), (-1.2, .225)]))
w_fb = cl([(.845, .70), (.865, .56), (.93, .515), (1.03, .50), (1.25, .50)], False)
w_rb = cl(zy([(-1.98, .95), (-1.97, .80), (-1.93, .66), (-1.84, .575), (-1.6, .54)]))
dif_l = cl([(S_(-1.55), .30), (S_(-1.95), .315), (R_(.80), .355), (R_(.55), .375), (AL+.1, .375)])
# ---------- вырезы борта
i_cor = sm([(.345, .352), (.74, .418), (.985, .492), (1.012, .425), (.915, .205), (.50, .182), (.385, .235)], .010)
i_cen = sm([(-.28, .322), (.27, .322), (.305, .275), (.255, .182), (-.255, .182), (-.305, .275)], .010)
i_slit = sm([(-.37, .436), (.37, .436), (.475, .426), (.40, .398), (.33, .385), (-.33, .385), (-.40, .398), (-.475, .426)], .006)
i_side = sm(zy([(-.452, .595), (-.60, .690), (-.815, .738), (-.872, .70), (-.845, .60), (-.800, .43), (-.72, .335), (-.60, .315), (-.50, .385)]), .012)
i_rear = sm([(R_(.845)-.02, .838), (R_(.845)-.035, .70), (R_(.72), .60), (R_(.42), .585), (R_(.36), .53), (AL+.4, .53), (AL+.4, .868), (R_(.5), .862)], .012)
carb = unary_union([Polygon([(S_(1.2), 0), (S_(1.2), .205), *[c for c in sill.coords], (S_(-1.2), 0)]), Polygon([*dif_l.coords, (AL+.1, 0), (S_(-1.55), 0)])]).buffer(0)
wp = wd.difference(unary_union([i_cor, i_cen, i_slit, i_side, i_rear]))
bot = Polygon([(0, 0), (S_(1.3), 0), (S_(1.3), .148), (0, .148)]); wp = wp.difference(bot)
cw = unary_union([l.buffer(G) for l in (w_door_f, w_door_r, sill, w_fb, w_rb, dif_l)])
pw = wp.difference(cw)
door_w = Polygon([*w_door_f.coords, *list(w_door_r.coords)[::-1]])
for p in polys(pw):
    c = p.representative_point(); k = 'paint2' if carb.contains(c) else 'paint'; g = 'doorL' if door_w.contains(c) and k == 'paint' else 'body'
    panel(M, WALL, p, k, g, .032, LW, extra=ex_w, depth=.02 if k == 'paint' else .012, back='soft' if g == 'doorL' else False)
# уплотнитель под зазорами
def seal(S, lines, dom, lift=-.0125, w=.013):
    for l in lines: panel(M, S, l.buffer(w, cap_style='flat').intersection(dom), 'soft', 'body', .04, None, depth=.002, col=BLK, lift=lift, name='seal')
seal(WALL, [w_door_f, w_door_r, sill, w_fb, w_rb, dif_l], wp.buffer(-.001))
# ---------- верх
h_side = [(2.085, 0), (2.075, .12), (2.02, .30), (1.93, .395), (1.75, .435), (1.4, .492), (1.15, .545), (1.0, .60)]
hood = Polygon([*curve([(z, x) for z, x in h_side], .02), (.975, .60), *curve([(1.02, .585), (1.10, .46), (1.16, .25), (1.18, 0)], .02)[1:]]).buffer(0)
hood = Polygon([(z, x) for z, x in [(1.17, -.1), (2.085, -.1), *curve([(2.085, 0), (2.07, .14), (2.01, .31), (1.90, .40), (1.6, .455), (1.3, .512), (1.05, .575)], .02), *curve([(1.03, .572), (1.09, .46), (1.15, .25), (1.17, 0)], .02)]])
cowl = Polygon([(1.17, -.1), (1.17, 0), *curve([(1.17, 0), (1.15, .25), (1.09, .46), (1.03, .572)], .02)[1:], (.90, .655), (.84, .69), (.80, .60), (.9, -.1)]).buffer(0).difference(can_plan)
lamp = sm([(2.055, .46), (1.995, .625), (1.845, .795), (1.60, .893), (1.47, .893), (1.62, .795), (1.80, .668), (1.915, .525)], .006)
vent = sm([(1.69, .215), (1.60, .375), (1.36, .435), (1.255, .40), (1.40, .285), (1.52, .21)], .010)
t_door_f = cl([(.86, .99), (.835, .90), (.79, .80), (.76, .70), (.74, .62)])
t_door_r = cl([(-.33, 1.0), (-.335, .9), (-.345, .80), (-.37, .70)])
deck = cl([(-.60, .66), (-.85, .672), (-1.25, .60), (-1.7, .565), (-1.98, .60), (-2.06, .70), (-2.05, .78), (-1.985, .90), (-1.97, 1.0)])
t_lamp_b = cl([(1.995, .625), (2.02, .74), (2.10, .80)], False)
t_lamp_i = cl([(1.93, .55), (1.85, .47), (1.84, .43)], False)
hatch_t = Polygon([*curve([(-.60, .66), (-.85, .672), (-1.25, .60), (-1.7, .565), (-1.98, .60)], .02), *curve([(-2.02, .58), (-2.10, .40), (-2.13, 0)], .02), (-1.2, -.1), (-.6, -.1)]).buffer(0)
slot = lambda z: sm([(z, .0-.5), (z, .30), (z+.055, .345), (z+.085, .345), (z+.045, .28), (z+.045, -.5)], .006)
tp = td.difference(unary_union([can_plan.buffer(-.004), lamp, vent]))
tail_cut = LineString([c for c in hatch_t.exterior.coords])
ct = unary_union([hood.exterior.buffer(G), cowl.exterior.buffer(G), t_door_f.buffer(G), t_door_r.buffer(G), t_lamp_b.buffer(G), t_lamp_i.buffer(G), hatch_t.exterior.buffer(G), cl([(-1.985, .90), (-1.97, 1.0)]).buffer(G), cl([(-2.02, .58), (-2.04, .72), (-1.985, .90)]).buffer(G)])
ct = ct.difference(sbox(-3, -1, 3, -.001)) if False else ct
door_t = Polygon([*t_door_f.coords, *list(t_door_r.coords)[::-1]])
for p in polys(tp.difference(ct)):
    c = p.representative_point(); g, k = 'body', 'paint'
    if hood.contains(c): g = 'hood'
    elif cowl.contains(c): k = 'paint2'
    elif door_t.contains(c): g = 'doorL'
    elif hatch_t.contains(c): g = 'hatch'
    panel(M, TOP, p, k, g, .032, LT, extra=ex_t, depth=.018, back='soft' if g in ('hood', 'hatch') else False)
seal(TOP, [LineString(hood.exterior.coords), t_door_f, t_door_r, t_lamp_b, t_lamp_i, LineString(hatch_t.exterior.coords)], tp.buffer(-.001).intersection(sbox(-3, 0, 3, 2)))
# ---------- фонарь
m = SC_/2
ws = Polygon([(1.3, m+.030), (.80, m+.028), (.45, m+.034), (.335, m+.05), (.30, m+.12), (.285, SC_+.1), (1.3, SC_+.1)])
roof = Polygon([(.262, SC_+.1), (.278, m+.12), (.305, m+.055), (.25, m+.036), (-.30, m+.036), (-.375, m+.06), (-.40, m+.14), (-.41, SC_+.1)])
sg_ = Polygon([*curve([(.83, .30), (.70, m-.040), (.45, m-.036), (.0, m-.034), (-.20, m-.040)], .03), *curve([(-.24, m-.05), (-.38, .30), (-.50, .20), (-.56, 0)], .03, smooth=False), (.9, 0)]).buffer(0)
rg = Polygon([(-.436, SC_+.1), (-.43, m+.14), (-.41, m+.075), (-.46, m+.045), (-1.20, m+.050), (-1.66, m+.055), (-1.70, SC_+.1)])
inn = can_d.buffer(-.004).union(can_d.intersection(sbox(-1.9, SC_-.05, 1.1, SC_+.01))) # низ стекла чуть выше кузова
inn = can_d
dcut = cl([(-.345, -.1), (-.36, .12), (-.5, .2)]) # нижний угол двери закрыт стеклом
glass_e = .0022
for poly, k, g, lf in ((ws, 'glass', 'body', -.002), (sg_, 'glass', 'doorL', -.0025), (roof, 'paint2', 'body', -.0005)):
    panel(M, CAN, poly.intersection(inn).buffer(-glass_e, join_style='mitre').union(poly.intersection(inn).buffer(-glass_e, join_style='mitre').intersection(sbox(-9, 9, 9, 10))) if k == 'x' else poly.intersection(inn), k, g, .045, LC, extra=ex_c if k == 'paint2' else None, lift=lf, depth=.006 if k == 'glass' else .012, bevel=.001)
fr = can_d.difference(unary_union([ws.buffer(G*1.3), sg_.buffer(G*1.3), roof.buffer(G), rg.buffer(G)]))
for p in polys(fr): panel(M, CAN, p, 'paint', 'body', .03, LC, extra=ex_c, depth=.018, back='soft')
seal(CAN, [LineString(q.exterior.coords) for q in (ws, sg_, roof, rg)], can_d.buffer(-.002).intersection(sbox(-2, 0, 2, SC_)), w=.016)
# чёрная окантовка стёкол
for q, g in ((ws, 'body'), (sg_, 'doorL')):
    b = q.intersection(can_d); b2 = b.union(affinity.scale(b, 1, -1, origin=(0, SC_))).buffer(1e-4); panel(M, CAN, b.difference(b2.buffer(-.020)).intersection(sbox(-3, 0, 3, SC_)), 'soft', g, .04, LC, col=BLK, lift=-.0045, depth=.001, name='frit')
# моторный отсек: рамка, стекло, ламели
fr2 = rg.intersection(can_d); win = sm([(-.49, SC_+.3), (-.485, m+.11), (-.53, m+.082), (-1.33, m+.085), (-1.40, m+.13), (-1.42, SC_+.3)], .01)
panel(M, CAN, fr2.difference(win), 'paint', 'hatch', .03, LC, extra=ex_c, depth=.016, back='soft')
panel(M, CAN, win.intersection(can_d).buffer(.004).intersection(can_d), 'glass', 'hatch', .05, LC, lift=-.010, depth=.004)
for i, z in enumerate((-.66, -.84, -1.02, -1.20)):
    # ламель: наклонная карбоновая лопасть поперёк
    xs = np.linspace(0, .97, 13); s_e = m+.088; s_ = np.linspace(SC_, s_e, 13); top = CAN.p(np.c_[np.full(13, z), s_]); rr = CAN.p(np.c_[np.full(13, z-.125), s_])
    secs = []
    for a, b in zip(top, rr):
        a = a+[0, .004, 0]; b = b+[0, .030, 0]; up = np.array([0, .007, 0]); secs.append([a, a+up*.6, (a+b)/2+up*1.3, b+up, b, (a+b)/2])
    V, F = loft(np.array(secs)[:, :]); solid(M, V, F, 'paint2', 'hatch', ang=40)
# ---------- карманы: стенки уходят внутрь, в глубине сетка
def pocket(S, poly, vec, shrink=.9, wall='paint2', grille=.55, back=BLK, col=BLK, g='body', dom=None, mk='mesh'):
    q = poly if dom is None else poly.intersection(dom)
    for pg in polys(q):
        r = np.asarray(pg.exterior.segmentize(.03).coords)[:-1]; P = S.p(r)-S.n(r)*.004; c = P.mean(0); vec_ = np.asarray(vec, float)
        if dom is not None and abs(P[:, 0]).min() < 1e-3: c = c*[0, 1, 1]
        def ring(t): return c+(P-c)*(1-(1-shrink)*t)+vec_*t
        n = len(r); A, B = ring(0), ring(1); keep = ~((abs(A[:, 0]) < 1e-3) & (abs(np.roll(A, -1, 0)[:, 0]) < 1e-3))
        V = np.vstack([A, ring(.15), B]); F = []
        for i in range(n):
            if not keep[i]: continue
            j = (i+1) % n
            for l in (0, n): F += [[i+l, j+l, j+l+n], [i+l, j+l+n, i+l+n]]
        F = np.array(F); g_ = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); F[np.einsum('ij,ij->i', g_, c+vec_*.5-V[F[:, 0]]) < 0] = F[np.einsum('ij,ij->i', g_, c+vec_*.5-V[F[:, 0]]) < 0][:, ::-1]
        solid(M, V, F, wall, g, (.30, .30, .30) if wall == 'paint2' else (.016, .016, .018), 40, name='pocket')
        t = tr.triangulate(dict(vertices=r, segments=np.c_[np.arange(n), (np.arange(n)+1) % n]), 'pYY')['triangles']
        for tt, kk, cc in ([(grille, mk, (1, 1, 1))] if grille else [])+[(1, 'soft', back)]:
            R = ring(tt); f = t.copy(); nn = np.cross(R[f[:, 1]]-R[f[:, 0]], R[f[:, 2]]-R[f[:, 0]]); f[(nn@vec_) > 0] = f[(nn@vec_) > 0][:, ::-1]; M.add(R, np.broadcast_to(unit(-vec_), R.shape), f, kk, g, cc, name='pocket')
        return ring
half = sbox(-1, 0, AL, 2)
rc = pocket(WALL, i_cor, (-.05, .03, -.24), .78, grille=.45)
pocket(WALL, i_cen, (0, .01, -.20), .85, grille=.45, dom=half)
pocket(WALL, i_slit, (0, .02, -.14), .9, grille=.6, dom=half)
pocket(WALL, i_side, (-.17, .02, -.22), .72, grille=.6)
pocket(WALL, i_rear, (0, 0, .10), .97, grille=.55, dom=half)
pocket(TOP, vent, (0, -.09, .05), .85, grille=.8)
# карбоновые лопасти во входах
def blade(path, chord, th, kind='paint2', g='body', d=(0, 0, -1), col=(1, 1, 1)):
    p = curve(path, .03); d = unit(np.asarray(d, float)); t = unit(np.gradient(p, axis=0)); n = unit(np.cross(t, d)); pr = [(0, 0), (.06, .5), (.35, 1), (.75, .8), (1, .1), (1, -.1), (.75, -.8), (.35, -1), (.06, -.5)]
    V, F = loft([[a+d*u*chord+m_*v*th/2 for u, v in pr] for a, m_ in zip(p, n)]); solid(M, V, F, kind, g, col, 50)
w3 = lambda a, y, inn=.01: (WALL.p([[a, y]])-WALL.n([[a, y]])*inn)[0]
blade([w3(.365, .292, .012), w3(.6, .302, .012), w3(.80, .325, .012), w3(.955, .362, .012)], .10, .013, d=(-.1, 0, -1))
blade([w3(.66, .395, .02), w3(.63, .30, .02), w3(.585, .19, .02)], .12, .011, d=(-.1, 0, -1))
blade([w3(0, .255, .012), w3(.15, .255, .012), w3(.295, .262, .012)], .09, .012)
for u in (.095, .19): blade([w3(u, .325, .02), w3(u-.01, .19, .02)], .09, .007)
blade([w3(S_(-.53), .635, .016), w3(S_(-.62), .50, .02), w3(S_(-.655), .33, .016)], .14, .012, d=(-.6, 0, -.8))
blade([w3(S_(-.47), .505, .02), w3(S_(-.64), .545, .02), w3(S_(-.85), .60, .012)], .14, .010, d=(-.6, 0, -.8))
for k in (.33, .66): blade([TOP.p([[1.69-.19*k, .215+(.0)*k]])[0]-[0, .012, 0], TOP.p([[1.60-.25*k, .375+.05*k]])[0]-[0, .012, 0]], .07, .006, d=(0, -.6, .6))
