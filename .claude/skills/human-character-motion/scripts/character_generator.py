"""Человек по параметрам: фигура, скелет, одежда гонщика.
python3 -I character_generator.py '{"height":1.80,"muscle":0.7,"weight":0.5}' выход.pkl
Каналы цвета вершины: r тень в складках, g поле узора (порог 0.5 в шейдере), b поле шва."""
import sys, os, json, pickle, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '../../../../tools/cars/studio')]
import skeleton_builder as sb, hand_rig
from scipy import sparse as sp
from scipy.spatial import cKDTree, ConvexHull
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
Z = np.load(HERE+'/../data/base.npz')

def figure(sex='male', muscle=.6, weight=.5, height=1.8, race='caucasian', torso=1., legs=1., arms=1.):
    def tri(x): x = np.clip(x, 0, 1); return {'min': max(0, 1-2*x), 'average': 1-abs(2*x-1), 'max': max(0, 2*x-1)}
    P = Z['V'].astype(float)+Z[f'T_{sex}-{race}']; mu, we = tri(muscle), tri(weight)
    for a, x in mu.items():
        for b, y in we.items():
            if x*y > 1e-4: P = P+Z[f'T_{sex}-{a}-{b}']*x*y
    used = np.unique(Z['F']); P /= 10; P *= height/np.ptp(P[used, 1]); P[:, 1] -= P[used, 1].min(); return P

def normals(P, F):
    n = np.zeros_like(P); a, b, c, d = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]], P[F[:, 3]]; f = np.cross(c-a, d-b)
    for k in range(4): np.add.at(n, F[:, k], f)
    return unit(n)

def adj(F, n):
    i = F.ravel(); j = np.roll(F, -1, 1).ravel(); A = sp.csr_matrix((np.ones(len(i)*2), (np.r_[i, j], np.r_[j, i])), (n, n)); A.data[:] = 1; return A
def smooth(P, F, mask, it=10, k=.5):
    A = adj(F, len(P)); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1); P = P.copy()
    for _ in range(it): Q = (A@P)/d[:, None]; P += (Q-P)*(mask*k)[:, None]
    return P
def subdivide(F, n):
    """Один шаг Кэтмулла-Кларка: (матрица новых вершин, новые грани)"""
    m = len(F); e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); es = np.sort(e, 1); deg = es[:, 0] == es[:, 1]; u, inv = np.unique(es, axis=0, return_inverse=True); inv = inv.ravel(); fi = np.repeat(np.arange(m), 4); ne = len(u)
    FP = sp.csr_matrix((np.full(m*4, .25), (fi, F.ravel())), (m, n)); cnt = np.bincount(inv, minlength=ne)
    E0 = sp.csr_matrix((np.full(ne*2, .5), (np.repeat(np.arange(ne), 2), u.ravel())), (ne, n)); EF = sp.csr_matrix((np.ones(m*4), (inv, fi)), (ne, m)); inner = cnt == 2
    Ef = sp.diags(1/np.maximum(cnt, 1))@EF@FP; E = sp.diags(np.where(inner, .5, 1.))@E0+sp.diags(np.where(inner, .5, 0.))@Ef
    VF = sp.csr_matrix((np.ones(m*4), (F.ravel(), fi)), (n, m)); val = np.asarray(VF.sum(1)).ravel(); VE = sp.csr_matrix((np.ones(ne*2), (u.ravel(), np.repeat(np.arange(ne), 2))), (n, ne)); ve = np.maximum(np.asarray(VE.sum(1)).ravel(), 1)
    bd = np.zeros(n, bool); bd[u[cnt == 1].ravel()] = True; k = np.maximum(val, 1)
    V1 = sp.diags(1/k/k)@VF@FP+sp.diags(2/k/ve)@VE@E0+sp.diags((k-3)/k); Be = sp.diags((cnt == 1).astype(float)); bn = np.maximum(np.asarray((VE@Be).sum(1)).ravel(), 1); V2 = sp.diags(.5/bn)@VE@Be@E0+sp.diags(np.full(n, .5))
    Vn = sp.diags((~bd & (val > 0)).astype(float))@V1+sp.diags((bd & (val > 0)).astype(float))@V2+sp.diags((val == 0).astype(float))
    A = sp.vstack([Vn, E, FP]).tocsr(); ei = inv.reshape(m, 4)+n; f = np.arange(m)+n+ne; G = np.concatenate([np.stack([F[:, k_], ei[:, k_], f, ei[:, (k_-1) % 4]], 1) for k_ in range(4)]); return A, G

rng = np.random.default_rng(7); _h = rng.random((64, 64, 64))
def noise(p):
    i = np.floor(p).astype(int); f = p-i; f = f*f*(3-2*f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o+_h[(i[:, 0]+a) % 64, (i[:, 1]+b) % 64, (i[:, 2]+c) % 64]*np.where(a, f[:, 0], 1-f[:, 0])*np.where(b, f[:, 1], 1-f[:, 1])*np.where(c, f[:, 2], 1-f[:, 2])
    return o

def driver(**kw):
    P0 = figure(**{k: kw[k] for k in kw if k in ('sex', 'muscle', 'weight', 'height', 'race')}); F0 = Z['F']; bones, w4, i4, M = sb.build(Z, P0); ix = {b['name']: i for i, b in enumerate(bones)}; hr = hand_rig.rig(bones, P0, M); H = lambda n: bones[ix[n]]['head']
    col = lambda *n: sum(M[:, ix[a]] for a in n); parts = []
    hand = {s: col(*[f'{b}.{s}' for b in sb.SIDE[6:]]) for s in 'LR'}; foot = {s: col('foot.'+s, 'toe.'+s) for s in 'LR'}; headw = col('head')
    def emit(kind, P, F, W, r=None, g=None, b=None, N=None, tri=False):
        N = normals(P, F if F.shape[1] == 4 else np.c_[F, F[:, 2]]) if N is None else N
        T = F if F.shape[1] == 3 else np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; u, inv = np.unique(T, return_inverse=True); T = inv.reshape(-1, 3); f = lambda a, d: np.full(len(u), d) if a is None else np.asarray(a)[u]
        W = W[u]; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = w/np.maximum(w.sum(1, keepdims=True), 1e-9); parts.append(dict(k=kind, P=P[u], N=N[u], T=T, C=np.stack([f(r, 1.), f(g, 0.), f(b, 0.)], 1), W=w, I=i))
    near = cKDTree(P0[np.unique(F0)]); un = np.unique(F0); nearW = lambda Q, k=4: M[un[near.query(Q, k)[1]]].mean(1)
    # ---- комбинезон: тело без головы, кистей и стоп; рельеф тела сглажен, складки у суставов
    hmax = np.maximum(hand['L'], hand['R']); fmax = np.maximum(foot['L'], foot['R'])
    keep = ~((headw[F0].min(1) > .35) | (hmax[F0].min(1) > .75) | (fmax[F0].min(1) > .6)); Fs = F0[keep]; torso = np.clip(col('root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'upperleg01.L', 'upperleg01.R'), 0, 1)
    Ps = smooth(P0, Fs, .25+.75*torso, 9, .5); A, Fd = subdivide(Fs, len(Ps)); Pd = A@Ps; Md = A@M; N = normals(Pd, Fd); d = np.full(len(Pd), .0095); fold = np.zeros(len(Pd))
    def crease(c, axis, rad, amp, freq, sd):
        nonlocal fold
        t = (Pd-c)@unit(np.asarray(axis, float)); q = np.linalg.norm(Pd-c, axis=1); e = np.exp(-(q/rad)**2); nn = noise(Pd*16+sd); s_ = np.sin(t*freq+nn*6.5+sd); fold += amp*e*(np.abs(s_)**.7*np.sign(s_))*(.5+nn)
    for s in 'LR':
        arm = H('wrist.'+s)-H('lowerarm01.'+s); ua = H('lowerarm01.'+s)-H('upperarm01.'+s); leg = H('foot.'+s)-H('lowerleg01.'+s); th = H('lowerleg01.'+s)-H('upperleg01.'+s)
        crease(H('lowerarm01.'+s), arm+ua, .085, .0042, 250, 1); crease(H('upperarm01.'+s)+[0, -.03, 0], ua, .10, .0036, 190, 2); crease(H('wrist.'+s)-arm*.18, arm, .06, .003, 300, 3)
        crease(H('lowerleg01.'+s), leg+th, .11, .0052, 200, 4); crease(H('foot.'+s)-leg*.16, leg, .075, .0050, 230, 5); crease(H('upperleg01.'+s)+[0, 0, .05], th+[.12 if s == 'L' else -.12, 0, 0], .13, .0050, 150, 6)
    crease(H('spine04')+[0, 0, .08], [0, 1, 0], .15, .0045, 150, 7); crease(H('spine02')+[0, 0, .10], [.3, 1, 0], .16, .0022, 110, 8); fold += .0016*(noise(Pd*30)-.5)
    Q = Pd+N*(d+fold)[:, None]; Na = normals(Q, Fd)
    # узор: лампасы по наружной стороне рук и ног, плечи; швы
    lat = np.abs(N[:, 0]); limb = np.clip(Md[:, [ix[f'{b}.{s}'] for s in 'LR' for b in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02')]].sum(1), 0, 1); g = np.zeros(len(Q)); b_ = np.zeros(len(Q))
    for s, sg in (('L', 1), ('R', -1)):
        for a, c, kk in (('upperarm01', 'lowerarm01', 'arm'), ('lowerarm01', 'wrist', 'arm'), ('upperleg01', 'lowerleg01', 'leg'), ('lowerleg01', 'foot', 'leg')):
            p, q = H(f'{a}.{s}'), H(f'{c}.{s}'); ax = unit(q-p); out = np.array([sg, .35 if kk == 'arm' else 0, 0.]); out = unit(out-ax*(out@ax)); r = Q-p; t = r@ax; r = r-np.outer(t, ax); an = np.arctan2(r@np.cross(ax, out), r@out); dist = np.abs(an)*np.linalg.norm(r, axis=1); wd = Md[:, [ix[f'{b}.{s}'] for b in (('upperarm01', 'upperarm02') if a == 'upperarm01' else ('lowerarm01', 'lowerarm02') if a == 'lowerarm01' else ('upperleg01', 'upperleg02') if a == 'upperleg01' else ('lowerleg01', 'lowerleg02'))]].sum(1)
            wid = .019 if kk == 'arm' else .024; g += wd*np.clip(.5+(wid-dist)/.03, 0, 1); b_ = np.maximum(b_, wd*np.clip(1-np.abs(dist-wid-.009)/.012, 0, 1)); ins = np.pi*np.linalg.norm(r, axis=1)-dist; b_ = np.maximum(b_, wd*np.clip(1-ins/.010, 0, 1))
    front = N[:, 2] > 0; zip_ = (1-np.clip(limb*1.5, 0, 1))*front; b_ = np.maximum(b_, zip_*np.clip(1-np.abs(Q[:, 0])/.010, 0, 1)*(Q[:, 1] > H('root')[1]-.02)); belt_y = H('spine05')[1]+.045; b_ = np.maximum(b_, (1-np.clip(limb*1.5, 0, 1))*np.clip(1-np.abs(np.abs(Q[:, 1]-belt_y)-.021)/.009, 0, 1))
    A_ = adj(Fd, len(Q)); dg = np.maximum(np.asarray(A_.sum(1)).ravel(), 1)
    for _ in range(3): g = .5*g+.5*(A_@g)/dg
    shade = np.clip(1+fold/.005*.35, .45, 1.15); emit('suit', Q, Fd, Md, shade*.85, g, b_, Na)
    # воротник
    def ring(c, rx, rz, n, y, tilt=0): a = np.linspace(0, 2*np.pi, n, endpoint=False); return np.stack([c[0]+np.cos(a)*rx, np.full(n, y)+np.sin(a)*tilt, c[2]+np.sin(a)*rz], 1)
    nk = (H('neck01')+H('neck02'))/2; S = [ring(nk, rx, rz, 40, nk[1]+y, -.022) for rx, rz, y in ((.088, .092, -.022), (.084, .088, .002), (.079, .083, .020), (.074, .078, .026), (.069, .073, .020), (.066, .070, -.01))]
    V = np.vstack(S); G = np.array([[i*40+j, i*40+(j+1) % 40, (i+1)*40+(j+1) % 40, (i+1)*40+j] for i in range(5) for j in range(40)])[:, ::-1]; emit('suit', V, G, nearW(V), np.full(len(V), .85), None, np.repeat([0, 0, 1., 0, 0, 0], 40))
    nf = F0[(headw[F0].min(1) <= .9) & (col('neck01', 'neck02', 'neck03')[F0].max(1) > .15)]; Pn = P0+normals(P0, F0)*.004; emit('soft', Pn, nf, M, np.full(len(Pn), .5))
    # ---- перчатки: кисть в двойной подробности, накладки на костяшках, швы по бокам пальцев
    for s in 'LR':
        R = hr[s]; palm = np.array(R['palm']); wr = H('wrist.'+s); fo = unit(wr-H('lowerarm01.'+s)); fa = F0[(hand[s][F0].max(1) > .05) | ((col('lowerarm02.'+s)[F0].max(1) > .5) & (((P0-wr)@fo)[F0].min(1) > -.085))]
        A1, F1 = subdivide(fa, len(P0)); A2, F2 = subdivide(F1, A1.shape[0]); AA = A2@A1; Pg = AA@P0; Mg = AA@M; us = np.unique(F2); N = normals(Pg, F2); t = (Pg-wr)@fo; cuff = np.clip((-t-.012)/.03, 0, 1); off = .0016+cuff*.0135; back = -(N@palm); sf = np.zeros(len(Pg)); pad = np.zeros(len(Pg)); kn = np.zeros(len(Pg))
        for f in range(1, 6):
            for j in range(1, 4):
                n_ = f'finger{f}-{j}.{s}'; b = bones[ix[n_]]; dr = unit(b['tail']-b['head']); ax = np.array(R['fingers'][f][j-1]['axis']); r = Pg-b['head']; r = r-np.outer(r@dr, dr); wj = Mg[:, ix[n_]]; L = np.linalg.norm(r, axis=1); side = np.abs(r@ax)/np.maximum(L, 1e-6)
                sf = np.maximum(sf, np.clip(wj*1.6, 0, 1)*np.clip(1-np.abs(np.arcsin(np.clip(side, 0, 1))-np.pi/2)*L/.0022, 0, 1))
                if j < 3 and f > 1: # складки перчатки на сгибе
                    q = Pg-b['tail']; off = off+.0007*np.exp(-(np.linalg.norm(q, axis=1)/.010)**2)*np.sin((q@dr)*1500)*(back > 0)
            if f > 1:
                c = H(f'finger{f}-1.{s}')-palm*.010; q = np.linalg.norm((Pg-c)*1., axis=1); pad = np.maximum(pad, np.clip(1-(q/.0125)**4, 0, 1)*(back > .25)); kn = np.maximum(kn, np.clip(.5+(.0125-q)/.005, 0, 1)*(back > .2))
                c = H(f'finger{f}-2.{s}')-palm*.007; q = np.linalg.norm(Pg-c, axis=1); pad = np.maximum(pad, .6*np.clip(1-(q/.0085)**4, 0, 1)*(back > .3)); kn = np.maximum(kn, np.clip(.5+(.0085-q)/.004, 0, 1)*(back > .25))
        off = off+pad*.0026; wrl = np.exp(-((t+.004)/.014)**2); off = off+wrl*.0016*np.sin(t*900+noise(Pg*40)*3); sf = np.maximum(sf, np.clip(1-np.abs(t+.068)/.004, 0, 1)); sf = np.maximum(sf, np.clip(1-np.abs(t+.022)/.004, 0, 1)*(back > -.2)); Q = Pg+N*off[:, None]
        emit('glove', Q, F2, Mg, np.clip(.82+.18*back-.5*wrl*.3+cuff*.0, .4, 1), kn, sf)
    # ---- ботинки: сечения веером от носка через пятку к голени
    for s in 'LR':
        fw = foot[s]+col('lowerleg02.'+s, 'lowerleg01.'+s); fv = np.where((foot[s]+col('lowerleg01.'+s, 'lowerleg02.'+s)) > .5)[0]; fv = np.intersect1d(fv, un); X = P0[fv]; an = H('foot.'+s); to = H('toe.'+s); f2 = unit((to-an)*[1, 0, 1]); rt = np.array([f2[2], 0, -f2[0]]); L = np.c_[(X-an)@rt, X[:, 1]-X[:, 1].min(), (X-an)@f2]; tip, top = L[:, 2].max(), an[1]-X[:, 1].min()
        ft = F0[np.isin(F0, fv).all(1)]; loc = np.full((len(P0), 3), np.nan); loc[fv] = L; E = np.unique(np.sort(np.vstack([ft[:, [0, 1]], ft[:, [1, 2]], ft[:, [2, 3]], ft[:, [3, 0]]]), 1), axis=0); ea, eb = loc[E[:, 0]], loc[E[:, 1]]
        heel = L[L[:, 1] < top, 2].min()
        def loft_(plan, blunt):
            secs = []
            for o, n, ok in plan: # сечение плоскостью -> выпуклая оболочка -> 32 луча
                o, n = np.array(o, float), np.array(n, float); da, db = (ea[:, 1:]-o)@n, (eb[:, 1:]-o)@n; k = da*db < 0; t_ = (da[k]/(da[k]-db[k]))[:, None]; q = ea[k]+(eb[k]-ea[k])*t_; q = q[ok(q)]; u_ = np.array([-n[1], n[0]]); q = np.c_[q[:, 0], (q[:, 1:]-o)@u_]
                if len(q) < 6: continue
                c = (q.max(0)+q.min(0))/2; hv = q[ConvexHull(q).vertices]-c; ed = np.roll(hv, -1, 0)-hv; rr = []
                for an_ in np.linspace(0, 2*np.pi, 32, endpoint=False):
                    d_ = np.array([np.cos(an_), np.sin(an_)]); den = d_[0]*ed[:, 1]-d_[1]*ed[:, 0]; den = np.where(abs(den) < 1e-12, 1e-12, den); t2 = (hv[:, 0]*ed[:, 1]-hv[:, 1]*ed[:, 0])/den; uu = (hv[:, 0]*d_[1]-hv[:, 1]*d_[0])/den; g_ = (t2 > 0) & (uu >= -1e-6) & (uu <= 1+1e-6); rr.append(np.r_[c+d_*(t2[g_].max()+.0065)])
                pts = np.array(rr); secs.append(np.c_[pts[:, 0], o[0]+pts[:, 1]*u_[0], o[1]+pts[:, 1]*u_[1]])
            S = np.array(secs)
            for e_, d_ in blunt: # закрыть торец куполом
                q = S[e_]; c = q.mean(0); S = np.concatenate(([[c+(q-c)*.02+np.array(d_)], [c+(q-c)*.55+np.array(d_)*.85]] if e_ == 0 else [])+[S]+([[c+(q-c)*.55+np.array(d_)*.85], [c+(q-c)*.02+np.array(d_)]] if e_ else []))
            return S
        low = loft_([((0, z), (0, 1), (lambda q, z=z: q[:, 1] < top+.012+.03*np.clip(1-(z-.03)/.05, 0, 1))) for z in np.linspace(tip-.006, heel+.008, 22)], [(0, (0, -.004, .012)), (-1, (0, -.004, -.010))])
        shaft = loft_([((y, 0), (1, 0), (lambda q: q[:, 2] < .085)) for y in np.linspace(top-.012, top+.165, 14)], [])
        low[:, :, 1] = np.maximum(low[:, :, 1], .003)
        for S in (low, shaft):
          for _ in range(2): S[1:-1] = S[1:-1]*.5+(S[:-2]+S[2:])*.25
          m_ = len(S); V = S.reshape(-1, 3); W_ = np.c_[V[:, 0:1]*rt+V[:, 2:]*f2+an*[1, 0, 1]]; W_[:, 1] = V[:, 1]+X[:, 1].min(); G = np.array([[i*32+j, i*32+(j+1) % 32, (i+1)*32+(j+1) % 32, (i+1)*32+j] for i in range(m_-1) for j in range(32)]); up_ = S is shaft
          nn = normals(W_, G); ctr = S.mean(1).repeat(32, 0); 
          if (nn*(V[:, 0:1]*rt+V[:, 2:]*f2+[0, 1, 0]*V[:, 1:2]-(ctr[:, 0:1]*rt+ctr[:, 2:]*f2+[0, 1, 0]*ctr[:, 1:2]))).sum() < 0: G = G[:, ::-1]
          A, G2 = subdivide(G, len(W_)); Q = A@W_; sec = (A@np.repeat(np.arange(m_), 32).astype(float)); hy = Q[:, 1]-X[:, 1].min(); sole = np.clip(.5+(.019-hy)/.006, 0, 1)*(not up_); N = normals(Q, G2); lz = (Q-an)@f2; lx = (Q-an)@rt; lace = (np.abs(lx) < .026) & (lz > .045) & (lz < .15) & (N[:, 1] > .35)
          Q = Q+N*(np.where(sole > .5, .0028, 0)+np.where(lace, .0022*np.sin(lz*520), 0))[:, None]; seam = np.maximum(np.clip(1-np.abs(lz-.155)/.004, 0, 1)*(hy > .02), np.clip(1-np.abs(hy-top-.10)/.004, 0, 1)); emit('boot', Q, G2, nearW(Q), np.where(lace, .8, 1.), sole, seam)
    return parts, bones, hr, dict(P0=P0, M=M, ix=ix, F0=F0, H=H, nearW=nearW, emit=emit, un=un)

if __name__ == '__main__':
    kw = dict(height=1.80, muscle=.68, weight=.5); kw.update(json.loads(sys.argv[1]) if len(sys.argv) > 1 else {})
    parts, bones, hr, X = driver(**kw)
    import gear; gear.add(parts, bones, X)
    pickle.dump(dict(parts=parts, bones=bones, hands=hr, kw=kw), open(sys.argv[2] if len(sys.argv) > 2 else '/tmp/man.pkl', 'wb'))
    from collections import Counter; c = Counter()
    for p in parts: c[p['k']] += len(p['T'])
    print(sum(c.values()), dict(c))
