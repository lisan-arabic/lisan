"""Человек в обычной одежде на общем скелете. python3 clothes.py /tmp/civil.pkl
Части: m кость видимости (см. MASK), k вид материала. Каналы C: r тень, g узор/вставка, b шов."""
import sys, pickle, numpy as np
from body import *
K = dict(skin=0, hair=1, top=2, jacket=3, pants=4, shoe=5, sole=6, belt=7, cap=8)
MASK = dict(all=0, hair=1, tee=2, short=3, long=4, jacket=5, beanie=6, cap=7, hood=8, pack=9, nojacket=10, head=11)
def sh(d, L):
    """Гладкие функции на сфере: многочлены до степени L"""
    return np.stack([d[:, 0]**a*d[:, 1]**b*d[:, 2]**c for a in range(L+1) for b in range(L+1-a) for c in ([L-a-b] if (L-a-b) >= 0 else [])]+[d[:, 0]**a*d[:, 1]**b*d[:, 2]**(L-1-a-b) for a in range(L) for b in range(L-a)], 1)
def build(**kw):
    B = Body(**{**dict(height=1.74), **kw}); P0, F0, M, N0, H, col = B.P, B.F, B.M, B.N, B.H, B.col; parts = []
    def emit(k, m, P, F, W, r=None, g=None, b=None, N=None):
        # шея короче на 1,4 см: голова опускается вместе с волосами и шапками
        if k in ('skin', 'hair', 'cap'): P = P-np.outer(.014*np.clip((P[:, 1]-1.44)/.07, 0, 1)*(np.abs(P[:, 0]) < .2), [0, 1, 0])
        N = normals(P, F) if N is None else N; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(F.shape); f = lambda a, d: np.full(len(u), float(d)) if a is None else np.broadcast_to(a, (len(P),))[u].astype(float)
        W = W[u]; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        T = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
        parts.append(dict(k=K[k], m=MASK[m], P=P[u], N=N[u], T=T, C=np.stack([f(r, 1), f(g, 0), f(b, 0)], 1), W=w, I=i))
    head = col('head'); hand = {s: col(*[f'{b}.{s}' for b in sb.SIDE[6:]]) for s in 'LR'}; hnd = np.maximum(hand['L'], hand['R']); foot = {s: col('foot.'+s, 'toe.'+s) for s in 'LR'}
    fore = {}; arm_t = np.full(len(P0), -9.)  # t вдоль руки: 0 плечо, 1 локоть, 2 запястье
    for s in 'LR':
        a, e, w = H('upperarm01.'+s), H('lowerarm01.'+s), H('wrist.'+s); on = col(*[f'{b}.{s}' for b in sb.SIDE[1:]]) > .5; d1, d2 = unit(e-a), unit(w-e); t1, t2 = (P0-a)@d1/np.linalg.norm(e-a), (P0-e)@d2/np.linalg.norm(w-e); bis = unit(d1+d2); t = np.where((P0-e)@bis > 0, 1+np.maximum(t2, 0), np.minimum(t1, 1)); arm_t = np.where(on, t, arm_t)
    # плечи шире: дельта и верх рукава наружу, к локтю сходит на нет
    sw = np.clip((np.abs(P0[:, 0])-.09)/.08, 0, 1)*np.exp(-np.clip((1.30-P0[:, 1])/.13, 0, 9)**2)*np.clip(1-(P0[:, 1]-1.44)/.05, 0, 1)*np.clip(1-hnd, 0, 1); sw = sw*sw*(3-2*sw); P0 = P0+np.stack([np.sign(P0[:, 0])*.021*sw, .005*sw, 0*sw], 1); N0 = normals(P0, F0); B.P, B.N = P0, N0
    def lip(P, F, W, *c, depth=.007, up=.012, N=None):
        """Край одежды с толщиной: подгиб внутрь"""
        e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); e = e[e[:, 0] != e[:, 1]]; key = np.sort(e, 1); u, inv, n = np.unique(key, axis=0, return_inverse=True, return_counts=True); be = e[n[inv.ravel()] == 1]; be = be[P[be[:, 0], 1] < 1.36]
        bv, j = np.unique(be, return_inverse=True); j = j.reshape(-1, 2); N = normals(P, F) if N is None else N; fc = acc(F.ravel(), np.repeat(P[F].mean(1), 4, 0), len(P))/np.maximum(np.bincount(F.ravel(), minlength=len(P)), 1)[:, None]; inn = unit(fc[bv]-P[bv]); n0 = len(P); m = len(bv)
        Q = np.vstack([P, P[bv]-N[bv]*depth*.9, P[bv]-N[bv]*depth+inn*up]); G = np.vstack([F, np.c_[be[:, 1], be[:, 0], n0+j[:, 0], n0+j[:, 1]], np.c_[n0+j[:, 1], n0+j[:, 0], n0+m+j[:, 0], n0+m+j[:, 1]]]); return (Q, G, np.vstack([W, W[bv], W[bv]]), *[np.r_[x, x[bv]*.6, x[bv]*.3] for x in c])
    def bverts(F):
        e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, n = np.unique(e, axis=0, return_counts=True); return np.unique(u[n == 1])
    creases = []
    for s in 'LR':
        ar = H('wrist.'+s)-H('lowerarm01.'+s); ua = H('lowerarm01.'+s)-H('upperarm01.'+s); lg = H('foot.'+s)-H('lowerleg01.'+s); th = H('lowerleg01.'+s)-H('upperleg01.'+s)
        creases += [(H('lowerarm01.'+s), ar+ua, .085, .0046, 210, 1), (H('upperarm01.'+s)+[0, -.03, 0], ua, .10, .0042, 160, 2), (H('wrist.'+s)-ar*.22, ar, .07, .0042, 230, 3), (H('lowerleg01.'+s), lg+th, .11, .0056, 150, 4), (H('foot.'+s)-lg*.10, lg, .085, .0068, 170, 5), (H('upperleg01.'+s)+[0, 0, .05], th+[.12 if s == 'L' else -.12, 0, 0], .13, .0056, 120, 6)]
    creases += [(H('spine04')+[0, 0, .08], np.array([0, 1, 0.]), .15, .0042, 110, 7), (H('spine02')+[0, 0, .10], np.array([.3, 1, 0]), .16, .0022, 90, 8), (H('spine04')+[0, 0, -.10], np.array([0, 1, 0.]), .15, .0040, 100, 9)]
    def folds(P, amp=1., sd=0):
        f = .0022*(noise(P*13+sd)-.5)+.0010*(noise(P*30+sd)-.5)
        for c, ax, rad, a, fr, q in creases:
            t = (P-c)@unit(np.asarray(ax, float)); e = np.exp(-(np.linalg.norm(P-c, axis=1)/rad)**2); n = noise(P*15+q+sd); v = np.sin(t*fr+n*6.5+q+sd); big = np.clip(noise(P*7+q*3+sd)*2.2-.55, 0, 1); f += a*e*np.abs(v)**.8*np.sign(v)*(.25+n)*big*.8
        return f*amp
    # ---------- голова: гладкая форма без черт лица, уши и шея настоящие
    C = np.array([0, H('head')[1]+.055, .032]); D = P0-C; R = np.linalg.norm(D, axis=1); d = D/R[:, None]; on = np.zeros(len(P0), bool); on[B.un] = True; on &= (head > .6) & (P0[:, 1] > H('head')[1]-.055)
    ear = on & (np.abs(P0[:, 0]) > .0715) & (P0[:, 1] > 1.575) & (P0[:, 1] < 1.66) & (P0[:, 2] > -.02) & (P0[:, 2] < .055)
    out = on & ~ear & ((N0*d).sum(1) > .55) & ~((d[:, 2] > .55) & (np.abs(d[:, 0]) < .62) & (P0[:, 1] > 1.535) & (P0[:, 1] < 1.665))
    G = sh(d[out], 7); co = np.linalg.solve(G.T@G+np.eye(G.shape[1])*2e-3, G.T@R[out]); nu, nv = 40, 26
    th, ph = np.meshgrid(np.linspace(0, 2*np.pi, nu, endpoint=False), np.linspace(.0, np.pi, nv)); u = np.stack([np.sin(ph)*np.sin(th), np.cos(ph), np.sin(ph)*np.cos(th)], -1).reshape(-1, 3); rr = sh(u, 7)@co; low = np.clip((-u[:, 1]-.72)/.28, 0, 1); rr = rr*(1-low)+np.minimum(rr, .105)*low; V = C+u*rr[:, None]
    quad = np.array([[i*nu+j, (i+1)*nu+j, (i+1)*nu+(j+1) % nu, i*nu+(j+1) % nu] for i in range(nv-1) for j in range(nu)]); hw = np.zeros((1, M.shape[1])); hw[0, B.ix['head']] = 1; V = smooth(V, quad, 1., 3, .4)
    emit('skin', 'all', V, quad, np.repeat(hw, len(V), 0), 1-.18*np.clip((1.56-V[:, 1])/.04, 0, 1)*np.clip(V[:, 2]*12, 0, 1)); headV, headF = V, quad
    ef = F0[ear[F0].all(1)]; Pe = P0.copy(); Pe[bverts(ef), 0] *= .90; emit('skin', 'all', Pe, ef, np.repeat(hw, len(P0), 0), np.clip(.62+.5*(np.abs(P0[:, 0])-.070)/.02, .55, 1), N=N0)
    neck = F0[(P0[F0][:, :, 1].max(1) < 1.60) & (col('neck01', 'neck02', 'neck03', 'head', 'spine01', 'clavicle.L', 'clavicle.R')[F0].min(1) > .25) & (P0[F0][:, :, 1].min(1) > 1.40) & (np.abs(P0[F0][:, :, 0]).max(1) < .13) & (P0[F0][:, :, 2].max(1) < .105)]
    Pn = smooth(P0, neck, 1., 6, .5); dn = Pn-C; rn = np.linalg.norm(dn, axis=1); lim_ = sh(dn/rn[:, None], 7)@co*.93; inn = np.clip((P0[:, 1]-1.495)/.02, 0, 1)*(dn[:, 2] > -.02); Pn = np.where(((rn > lim_) & (inn > 0))[:, None], Pn+(C+dn/rn[:, None]*lim_[:, None]-Pn)*inn[:, None], Pn); nax = np.stack([np.zeros(len(P0)), P0[:, 1], np.interp(P0[:, 1], [1.42, 1.50, 1.60], [-.008, .010, .035])], 1); rr_ = Pn-nax; rl = np.linalg.norm(rr_, axis=1); wide = np.clip((rl-.066)/.03, 0, 1)*np.clip((1.505-P0[:, 1])/.03, 0, 1); Pn = Pn+rr_/np.maximum(rl, 1e-9)[:, None]*(.006*np.clip((1.56-P0[:, 1])/.05, 0, 1)*np.clip((P0[:, 1]-1.46)/.03, 0, 1))[:, None]-rr_/np.maximum(rl, 1e-9)[:, None]*(wide*.016)[:, None]-np.outer(wide*.012, [0, 1, 0]); emit('skin', 'all', Pn, neck, M, .78+.22*np.clip((Pn[:, 1]-1.42)/.07, 0, 1)*np.clip(1-(Pn[:, 1]-1.50)*5, .3, 1))
    # ---------- волосы: шапка от черепа с линией роста, короткая стрижка
    def cap(nu, nv, edge, pow_=1.):
        a = np.linspace(0, 2*np.pi, nu, endpoint=False); aa = np.abs((a+np.pi) % (2*np.pi)-np.pi); e0 = np.arcsin(edge(aa)); t = np.linspace(0, 1, nv)**pow_; E = e0[None]+(np.pi/2-.012-e0[None])*t[:, None]; A = np.repeat(a[None], nv, 0); u = np.stack([np.cos(E)*np.sin(A), np.sin(E), np.cos(E)*np.cos(A)], -1).reshape(-1, 3); G = np.array([[i*nu+j, i*nu+(j+1) % nu, (i+1)*nu+(j+1) % nu, (i+1)*nu+j] for i in range(nv-1) for j in range(nu)]); return u, G, np.repeat(t, nu), A.ravel(), np.maximum(sh(u, 7)@co, .05)
    hW = lambda V: np.repeat(hw, len(V), 0)
    u, G, t, a, r0 = cap(48, 15, lambda b: np.interp(b, [0, .6, .86, 1.0, 1.12, 1.25, 1.42, 1.55, 1.85, 2.0, 2.3, 3.15], [.60, .57, .48, .26, .02, -.10, -.12, .06, .06, -.34, -.52, -.60]), 1.15); nn = noise(u*6+3); nf = noise(u*[30, 14, 30]+5); el = u[:, 1]
    th_ = np.where(t == 0, -.004, .002+.0165*np.clip(t/.55, 0, 1)**.6*(.55+.45*np.clip(el+.35, 0, 1))+.006*(nn-.4)*np.clip(t*3, 0, 1)+.0035*(nf-.5)*np.clip(t*3, 0, 1)+.006*np.clip(el-.5, 0, 1)*np.clip(np.cos(a), 0, 1)); hp = C+u*(r0+th_)[:, None]; emit('hair', 'hair', hp, G, hW(hp), np.clip(.55+.55*t+.35*(nf-.5), .35, 1.1), nf)
    u, G, t, a, r0 = cap(48, 14, lambda b: np.interp(b, [0, 1.2, 2, 3.15], [.42, .16, -.05, -.14]), 1.1); fold_ = (t < .24)*1.; rib = np.sin(a*24); bp = C+u*(np.where(t == 0, r0-.002, np.maximum(r0, .094)+.0115+fold_*.0065+rib*.0011*np.clip(1-t, 0, 1)+.010*np.clip((u[:, 1]-.5)*2, 0, 1)))[:, None]; emit('cap', 'beanie', bp, G, hW(bp), .82+.18*rib*np.clip(1-t, 0, 1)-.25*((t > .2) & (t < .32)), fold_)
    u, G, t, a, r0 = cap(48, 11, lambda b: np.interp(b, [0, 1.2, 2, 3.15], [.43, .34, .24, .20])); cp = C+u*(np.where(t == 0, r0-.002, np.maximum(r0, .095)+.0105+.007*np.clip((u[:, 1]-.5)*2, 0, 1)))[:, None]; emit('cap', 'cap', cp, G, hW(cp), np.where(t == 0, .5, 1.), None, np.clip(1-np.abs(((a/(np.pi/3)) % 1)-.5)*np.cos(np.arcsin(u[:, 1]))*13, 0, 1))
    nb = 15; an = np.linspace(-1.05, 1.05, nb); vis = []
    for q, (ext, dy, thk) in enumerate(((.0, .002, 0), (.030, -.001, 0), (.058, -.007, 0), (.072, -.013, 0), (.072, -.0165, 0), (.058, -.0115, 0), (.030, -.0055, 0), (.0, -.003, 0))):
        e0 = np.interp(np.abs(an), [0, 1.2], [.455, .38]); dv = np.stack([np.sqrt(1-e0**2)*np.sin(an), e0, np.sqrt(1-e0**2)*np.cos(an)], 1); base = C+dv*((sh(dv, 7)@co)+.011)[:, None]; w = np.cos(an/1.05*np.pi/2)**.55; vis.append(base+np.stack([np.sin(an)*.35*w*ext, dy*w-np.abs(np.sin(an))*.006*ext/.07, w*ext*np.ones(nb)], 1))
    vv = np.vstack(vis); vf = np.array([[i*nb+j, i*nb+j+1, (i+1)*nb+j+1, (i+1)*nb+j] for i in range(7) for j in range(nb-1)]); vn = normals(vv, vf); emit('cap', 'cap', vv, vf if vn[nb*1+7, 1] > 0 else vf[:, ::-1], np.repeat(hw, len(vv), 0), .9, 1.)
    # ---------- кисти и голые предплечья
    for s in 'LR':
        fa = F0[hand[s][F0].max(1) > .04]; emit('skin', 'all', P0, fa, M, np.clip(.86+.14*(-(N0@np.array([.75 if s == 'R' else -.75, -.66, 0]))), .7, 1), N=N0)
    fa = F0[(arm_t[F0].min(1) > .38) & (hnd[F0].min(1) < .5)]; emit('skin', 'short', P0, fa, M, N=N0)
    # ---------- верх: футболка, свитер, куртка
    legs = col(*[f'{b}.{s}' for s in 'LR' for b in sb.LEG]); limb = np.clip(col(*[f'{b}.{s}' for s in 'LR' for b in sb.SIDE[2:]]), 0, 1); neckw = np.clip(col('neck01', 'neck02', 'neck03', 'head'), 0, 1)
    P1 = smooth(P0, F0, np.clip(1-hnd-head, 0, 1)*(1-.7*limb), 14, .5)
    def over(P, d): e = ((P-P1)*N0).sum(1); return P+N0*np.maximum(0, d-e)[:, None]
    def upper(hem, cut, off, arm_off, neck_y, sm, sub, amp, sd):
        keep = (P0[F0][:, :, 1].min(1) > hem-.014) & (arm_t[F0].max(1) < cut+.03) & (P0[F0][:, :, 1].max(1) < 1.53) & (neckw[F0].max(1) < neck_y); F = F0[keep]; P = over(smooth(P0, F, np.clip(1-limb*1.15, .12, 1), sm, .5), 0.); P = smooth(P, F, 1-limb, 3, .5); bv = bverts(F); W = M
        lowv = bv[P[bv, 1] < hem+.10]; P[lowv, 1] = hem; P[:, 1] = np.maximum(P[:, 1], hem)*(1-limb)+P[:, 1]*limb
        for s in 'LR':
            e, w, a = H('lowerarm01.'+s), H('wrist.'+s), H('upperarm01.'+s); sv = bv[(arm_t[bv] > .2) & (np.sign(P[bv, 0]) == (1 if s == 'L' else -1))]
            if len(sv): dd = unit(w-e) if cut > 1 else unit(e-a); c = e+(w-e)*(cut-1) if cut > 1 else a+(e-a)*cut; P[sv] += -np.outer((P[sv]-c)@dd, dd)
        if sub: F, P, W, lb, at, nk = subdivide(F, P, M, limb, arm_t, neckw)
        else: lb, at, nk = limb, arm_t, neckw
        N = normals(P, F); hang = np.clip((1.02-P[:, 1])/.18, 0, 1)*(1-lb); belly = np.clip(1-np.abs(P[:, 1]-1.06)/.16, 0, 1)*(1-lb); o = off*(1-lb)+arm_off*lb+hang*.013+belly*.008*np.clip(-N[:, 1]*.5+.8, 0, 1); f = folds(P, amp, sd); Q = P+N*(o+f)[:, None]
        # подол держится таза: между ног не рвётся, когда ноги врозь
        W = W.copy(); g = [B.ix[f'{b}.{s}'] for s in 'LR' for b in ('upperleg01', 'upperleg02')]; k = np.clip((1.04-P[:, 1])/.1, 0, 1)*(.25+.65*np.clip(1-np.abs(P[:, 0])/.10, 0, 1)); mv = W[:, g]*k[:, None]; W[:, g] -= mv; W[:, B.ix['root']] += mv.sum(1)
        return Q, F, W, lb, at, nk, f, N
    Q, F, W, lb, at, nk, f, N = upper(.885, .52, .0085, .011, .55, 26, 1, .8, 0); rib = np.clip(1-np.abs(at-.47)/.012, 0, 1)+np.clip(1-np.abs(Q[:, 1]-.905)/.0035, 0, 1); Qt_, Ft = Q, F; A, G2, W2, r_, b_ = lip(Q, F, W, 1+np.clip(f/.005*.35, -.4, .15), rib); emit('top', 'tee', A, G2, W2, r_, None, b_)
    Q, F, W, lb, at, nk, f, N = upper(.885, 1.93, .0085, .0095, .55, 26, 1, .9, 0); k_ = at[F].min(1) > .455; F = F[k_]; A, G2, W2, r_, b_ = lip(Q, F, W, 1+np.clip(f/.005*.35, -.4, .15), np.clip(1-np.abs(at-1.80)/.012, 0, 1), depth=.005); emit('top', 'long', A, G2, W2, r_, (A[:, 1]*0), b_)
    Q, F, W, lb, at, nk, f, N = upper(.835, 1.90, .0215, .0185, .42, 34, 1, 1.25, 3); x, y, z = Q.T; fr = N[:, 2] > .15
    zipb = np.clip(1-np.abs(x)/.0055, 0, 1)*fr*(1-lb); seam = np.maximum.reduce([np.clip(1-np.abs(at-1.82)/.014, 0, 1), np.clip(1-np.abs(y-.880)/.004, 0, 1)*(1-lb), np.clip(1-np.abs(at-.02)/.020, 0, 1)*(y > 1.28)*.8, np.clip(1-np.abs(np.abs(x)-.118+.25*(y-1.0))/.004, 0, 1)*(y > .93)*(y < 1.09)*fr*(1-lb)])
    Q = Q-N*(zipb*.003+.0035*np.clip(1-np.abs(at-1.76)/.035, 0, 1)+.003*np.clip(1-np.abs(y-.895)/.014, 0, 1)*(1-lb))[:, None]; A, G2, W2, r_, g_, b_ = lip(Q, F, W, 1+np.clip(f/.005*.38, -.45, .15), np.zeros(len(Q)), np.clip(1-np.abs(at-1.84)/.06, 0, 1), depth=.010, up=.02); emit('jacket', 'jacket', A, G2, W2, r_, g_, b_)
    nk0 = (H('neck01')+H('neck02'))/2
    def loft(S, closed=True): n = S.shape[1]; return S.reshape(-1, 3), np.array([[i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n] for i in range(len(S)-1) for j in range(n if closed else n-1)])
    def outward(V, G, c): N = normals(V, G); return G if ((V-c)*N).sum() > 0 else G[:, ::-1]
    def collar(kind, m, Q, F, prof, gap, n=44):
        """Ворот растёт из края выреза: точки края по углу вокруг шеи, дальше сечения prof (доля до шеи, высота)"""
        bv = bverts(F); bv = bv[(Q[bv, 1] > 1.40) & (np.abs(Q[bv, 0]) < .16)]; c = nk0+[0, 0, .004]; an = np.arctan2(Q[bv, 0]-c[0], Q[bv, 2]-c[2]); o = np.argsort(an); an, lp = an[o], Q[bv][o]; a = np.linspace(gap, 2*np.pi-gap, n, endpoint=gap > 0); a = (a+np.pi) % (2*np.pi)-np.pi
        L0 = np.stack([np.interp(a, an, lp[:, k], period=2*np.pi) for k in range(3)], 1)
        for _ in range(3): L0 = (np.roll(L0, 1, 0)+2*L0+np.roll(L0, -1, 0))/4 if not gap else np.vstack([L0[:1], (L0[:-2]+2*L0[1:-1]+L0[2:])/4, L0[-1:]])
        S = []
        for k, y, rad in prof: q = np.stack([np.sin(a)*rad, np.full(n, nk0[1]+y-.016*np.cos(a)), nk0[2]+.004+np.cos(a)*rad*1.04+.25*y], 1); S.append(L0*(1-k)+q*k)
        S = np.array(S); S[0] = L0+(L0-c)*[.10, 0, .10]-[0, .010, 0]; V, G = loft(S, not gap); G = outward(V, G, V.mean(0)); lv = np.repeat(np.arange(len(S)), n); emit(kind, m, V, G, B.nearW(V), np.where(lv >= len(S)-2, .5, np.where(lv == 0, .85, 1.)), None, (lv == 1)*.8)
    Qj, Fj = Q, F
    collar('top', 'nojacket', Qt_, Ft, [(0, 0, .08), (.45, -.022, .080), (.62, -.018, .074), (.66, -.026, .070), (.66, -.05, .066)], 0)
    collar('jacket', 'jacket', Qj, Fj, [(.06, -.045, .09), (.8, -.022, .088), (1, .004, .080), (1, .030, .077), (1, .038, .073), (1, .030, .069), (1, -.02, .066)], 0)
    # капюшон на спине
    S = []
    for t, wd, ht, zz in ((0, .085, .0, .035), (.25, .118, .018, -.005), (.55, .128, .030, -.050), (.8, .115, .018, -.085), (1, .080, -.045, -.100)):
        a = np.linspace(-1, 1, 17); S.append(np.stack([a*wd, nk0[1]-.012+ht*(1-a**2*.35)-.10*np.abs(a)**3*t, nk0[2]+zz-.02+.035*a**2*(1-t*.4)], 1))
    V, G = loft(np.array(S), False); G = outward(V, G, nk0+[0, -.08, .03]); G, V = subdivide(G, V); V = V+normals(V, G)*.006; A, G2, W2, r_ = lip(V, G, B.nearW(V), np.full(len(V), .95), depth=.016, up=.012); emit('jacket', 'hood', A, G2, W2, r_)
    # ---------- штаны
    F = F0[(P0[F0][:, :, 1].max(1) < .995) & (np.maximum(foot['L'], foot['R'])[F0].min(1) < .5) & (P0[F0][:, :, 1].min(1) > .050) & (arm_t[F0].max(1) < -5)]; gro = np.exp(-(np.linalg.norm((P0-[0, .845, .02])/[.11, .11, .14], axis=1))**2)
    P = smooth(P0, F, np.clip(gro*1.6, 0, 1), 60, .5); P = smooth(P, F, np.clip(.35+(P0[:, 1] < .46)*.35+(P0[:, 1] > .8)*.5, 0, 1), 14, .5); P = over(P, -.004*np.clip(1-gro*3, 0, 1)-.03*np.clip(gro*3, 0, 1)) if 0 else P; bv = bverts(F); P[bv[P[bv, 1] > .9], 1] = .985; lo = bv[P[bv, 1] < .2]; P[lo, 1] = .050+.012*np.clip((P[lo, 2]-.0)/.05, 0, 1); F, P, W = subdivide(F, P, M); N = normals(P, F); y = P[:, 1]; t = np.clip((.93-y)/.85, 0, 1)
    o = np.interp(y, [.05, .14, .30, .45, .60, .78, .86, .92, .99], [.0250, .0300, .0265, .0225, .0240, .0215, .0140, .0045, .0])
    # прямые джинсы: зазор 2 см, внутри бедра меньше, чтобы штанины не входили друг в друга
    o = o*(1-.62*np.clip(-N[:, 0]*np.sign(P[:, 0])*1.6-.3, 0, 1)*np.clip((y-.50)/.2, 0, 1)); N = unit(smooth(N, F, 1., 4, .5)); f = folds(P, 1.25, 5)+.0045*np.exp(-((y-.125)/.045)**2)*np.sin(y*190+noise(P*14)*5)*np.clip(noise(P*6+4)*2-.4, 0, 1)+.0040*np.exp(-((y-.455)/.055)**2)*np.clip(-N[:, 2]+.35, 0, 1)*np.sin(y*150+noise(P*12)*4); Q = P+N*(o+f)[:, None]; seam = np.zeros(len(Q))
    for s, sg in (('L', 1), ('R', -1)):
        a, k_, c = H('upperleg01.'+s), H('lowerleg01.'+s), H('foot.'+s); cx = np.interp(y, [c[1], k_[1], a[1]], [c[0], k_[0], a[0]]); cz = np.interp(y, [c[1], k_[1], a[1]], [c[2], k_[2], a[2]]); w = np.sign(P[:, 0]) == sg; seam = np.maximum(seam, w*np.clip(1-np.abs(P[:, 2]-cz)/.0045, 0, 1)*((P[:, 0]-cx)*sg > 0)); 
        seam = np.maximum(seam, w*np.clip(1-np.abs((y-.895)-(np.abs(P[:, 0])-.13)*-.9)/.004, 0, 1)*(N[:, 2] > .2)*(np.abs(P[:, 0]) > .075)*(y > .83)); bx, by = np.abs(np.abs(P[:, 0])-.082), np.abs(y-.865); seam = np.maximum(seam, w*(N[:, 2] < -.3)*np.clip(1-np.abs(np.maximum(bx/.052, by/.058)-1)/.07, 0, 1))
    seam = np.maximum(seam, np.clip(1-np.abs(P[:, 0])/.004, 0, 1)*(y > .83)*.9); seam = np.maximum(seam, np.clip(1-np.abs(y-.078)/.004, 0, 1)); seam *= 0
    fade = np.exp(-((y-.66)/.16)**2)*(N[:, 2] > 0)*N[:, 2]+.6*np.exp(-((y-.47)/.06)**2)*np.clip(N[:, 2], 0, 1); A, G2, W2, r_, g_, b_ = lip(Q, F, W, 1+np.clip(f/.005*.36, -.45, .15), fade, seam); emit('pants', 'all', A, G2, W2, r_, g_, b_)
    # ---------- кроссовки
    for s in 'LR':
        fv = np.intersect1d(np.where((foot[s]+col('lowerleg01.'+s, 'lowerleg02.'+s)) > .5)[0], B.un); X = P0[fv]; an = H('foot.'+s); to = H('toe.'+s); f2 = unit((to-an)*[1, 0, 1]); rt = np.array([f2[2], 0, -f2[0]]); y0 = X[:, 1].min(); L = np.c_[(X-an)@rt, X[:, 1]-y0, (X-an)@f2]; tip = L[:, 2].max(); tp = an[1]-y0; heel = L[L[:, 1] < tp, 2].min(); S = []
        up_n = 17; zs = np.linspace(heel-.004, tip+.004, 23); zs = heel-.004+(tip-heel+.008)*(.5-.5*np.cos(np.linspace(0, np.pi, 23)))*.55+(zs-heel+.004)*.45
        for z_ in zs:
            zc = np.clip(z_, heel+.016, tip-.016); q = L[(np.abs(L[:, 2]-zc) < .015) & (L[:, 1] < np.interp(z_, [heel, .02, .075, tip], [tp+.030, tp+.045, tp+.012, .09]))][:, :2]; x1, x0 = q[:, 0].max(), q[:, 0].min(); c0 = (x1+x0)/2; hw_ = min((x1-x0)/2, .047)+.0075; ht = q[:, 1].max()+.008
            eh, et = np.clip((z_-heel+.004)/.036, 0, 1), np.clip((tip+.004-z_)/.062, 0, 1); end = np.sqrt(np.maximum(1-(1-min(eh, et))**2, .02)); hw_ *= end; ht = .030+(ht-.030)*min(1, end*1.05)**.8; lift = .010*np.clip((z_-tip+.07)/.07, 0, 1)**2
            bot = [(-.86, 0), (-.4, 0), (.4, 0), (.86, 0)]; side = lambda sg: [(sg*.97, .004), (sg*1.0, .014), (sg*.985, .027)]; ring_ = [(x*hw_, y) for x, y in bot+side(1)]
            for a in np.linspace(0, np.pi, up_n): cx_, sy = np.cos(a), np.sin(a); yy = .0265+(ht-.0265)*sy**.85; ring_.append((np.sign(cx_)*abs(cx_)**.62*hw_*.965*(1-.30*np.clip((yy-.045)/.07, 0, 1)), yy))
            ring_ += [(x*hw_, y) for x, y in side(-1)[::-1]]; ring_ = np.array(ring_); S.append(np.c_[c0+ring_[:, 0], ring_[:, 1]+lift, np.full(len(ring_), z_)])
        S = np.array(S); ring_n = S.shape[1]; S = np.concatenate([S[:1]*[.02, .2, 1]+[[S[0, :, 0].mean()*.98, .018, -.001]], S, S[-1:]*[.02, .2, 1]+[[S[-1, :, 0].mean()*.98, .022, .001]]]); V, G = loft(S); hy = V[:, 1]; lz = V[:, 2]; lx = V[:, 0]-np.repeat(S[:, :, 0].mean(1), ring_n); Vw = an*[1, 0, 1]+V[:, :1]*rt+V[:, 2:]*f2+[0, 1, 0]*(V[:, 1:2]+y0); G = outward(Vw, G, Vw.mean(0)); Nn = normals(Vw, G); idx = np.tile(np.arange(ring_n), len(S))
        isup = (idx >= 7) & (idx < 7+up_n); upq = isup[G].all(1); lace = (np.abs(lx) < .021) & (lz > .030) & (lz < .105) & (Nn[:, 1] > .25); wt = np.zeros((len(Vw), M.shape[1])); tz = np.clip((lz-(to-an)@f2+.012)/.030, 0, 1); wt[:, B.ix['toe.'+s]] = tz; wt[:, B.ix['foot.'+s]] = 1-tz; Vw = Vw+Nn*(lace*.003*np.abs(np.sin(lz*330)))[:, None]
        emit('sole', 'all', Vw, G[~upq], wt, .85, 0., N=normals(Vw, G[~upq])); emit('shoe', 'all', Vw, G[upq], wt, np.clip(.72+(hy-.027)*9, 0, 1)-.25*lace*(np.sin(lz*330)**2 < .3), lace*1.+((lz < heel+.03) | (lz > tip-.045))*(hy < .055)*.9, N=normals(Vw, G[upq]))
        fa = F0[(col('lowerleg02.'+s, 'foot.'+s)[F0].min(1) > .5) & (P0[F0][:, :, 1].min(1) > .055) & (P0[F0][:, :, 1].max(1) < .21)]; emit('belt', 'all', P0+N0*.003, fa, M, .9)
    return parts, B
def ao(sets, n=64, size=.0042):
    """Тень в складках: видимость точки по 64 направлениям через карты глубины. sets: списки частей, видимых вместе"""
    import ctypes as ct, os, subprocess; so = '/tmp/people_depth.so'; src = os.path.dirname(os.path.abspath(__file__))+'/depth.c'
    if not os.path.exists(so): subprocess.check_call(['gcc', '-O3', '-march=native', '-fopenmp', '-shared', '-fPIC', src, '-o', so, '-lm'])
    L = ct.CDLL(so); pt = lambda a: a.ctypes.data_as(ct.c_void_p); i = np.arange(n)+.5; ph = np.arccos(1-2*i/n); th = np.pi*(1+5**.5)*i; S = np.c_[np.cos(th)*np.sin(ph), np.cos(ph), np.sin(th)*np.sin(ph)]
    for parts, own in sets:
        P = np.vstack([p['P'] for p in parts]); N = np.vstack([p['N'] for p in parts]); o = 0; T = []
        for p in parts: T.append(p['T']+o); o += len(p['P'])
        T = np.vstack(T).astype('i4').copy(); hit = np.zeros(len(P)); tot = np.zeros(len(P)); W = H = int(2.2/size)
        for d in S:
            if d[1] < -.55: continue
            up = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([1., 0, 0]); x = unit(np.cross(up, d)); y = np.cross(d, x); q = P-[0, .87, 0]; V = np.c_[W/2+q@x/size, H/2-q@y/size, -q@d].astype('f4').copy(); Z_ = np.full(W*H, 1e9, 'f4'); I = np.zeros(W*H*3, 'f4'); L.rast(pt(V), pt(np.zeros((len(P), 3), 'f4')), pt(T), len(T), W, H, pt(Z_), pt(I))
            k = np.clip(N@d, 0, 1)*(.65+.35*d[1]); e = q+N*.006; u = np.clip((W/2+e@x/size).astype(int), 0, W-1); v = np.clip((H/2-e@y/size).astype(int), 0, H-1); vis = (-e@d) < Z_[v*W+u]+.006; hit += k*vis; tot += k
        a = hit/np.maximum(tot, 1e-6); o = 0
        for p in parts:
            if p['m'] in own: p['ao'] = a[o:o+len(p['P'])]
            o += len(p['P'])
if __name__ == '__main__':
    parts, B = build(); pickle.dump(dict(parts=parts, bones=B.bones), open(sys.argv[1], 'wb')); inv = {v: k for k, v in K.items()}; mi = {v: k for k, v in MASK.items()}
    for p in parts: print(inv[p['k']], mi[p['m']], len(p['P']), len(p['T']))
    print(sum(len(p['T']) for p in parts))
