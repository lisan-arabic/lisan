"""Записи CMU (BVH, Bruce Hahne 2010) -> скелет 74 кости. python3 motion.py папка_cmu /tmp/clips.pkl
mocap.cs.cmu.edu: данные можно использовать в своих продуктах; NSF EIA-0196217."""
import sys, pickle, numpy as np
from body import Body, sb, unit
U = .0254/.45
def qmul(a, b): w = a[..., 3:]*b[..., :3]+b[..., 3:]*a[..., :3]+np.cross(a[..., :3], b[..., :3]); return np.concatenate([w, a[..., 3:]*b[..., 3:]-(a[..., :3]*b[..., :3]).sum(-1, keepdims=True)], -1)
inv = lambda q: q*[-1, -1, -1, 1]
def rot(q, v): t = 2*np.cross(q[..., :3], v); return v+q[..., 3:]*t+np.cross(q[..., :3], t)
def axq(ax, a): a = np.asarray(a, float)[..., None]/2; return np.concatenate([np.asarray(ax, float)*np.sin(a), np.cos(a)], -1)
def slerp(a, b, t):
    d = (a*b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.clip(np.abs(d), 0, 1); th = np.arccos(d); s = np.sin(th); t = np.asarray(t, float); t = t[..., None] if t.ndim else t
    r = np.where(s < 1e-5, a*(1-t)+b*t, (np.sin((1-t)*th)*a+np.sin(t*th)*b)/np.maximum(s, 1e-9)); return r/np.linalg.norm(r, axis=-1, keepdims=True)
def m2q(M):
    t = np.trace(M)
    if t > 0: s = np.sqrt(t+1)*2; q = [(M[2, 1]-M[1, 2])/s, (M[0, 2]-M[2, 0])/s, (M[1, 0]-M[0, 1])/s, s/4]
    else:
        i = np.argmax(np.diag(M)); j, k = (i+1) % 3, (i+2) % 3; s = np.sqrt(1+M[i, i]-M[j, j]-M[k, k])*2; q = [0]*4; q[i] = s/4; q[3] = (M[k, j]-M[j, k])/s; q[j] = (M[j, i]+M[i, j])/s; q[k] = (M[k, i]+M[i, k])/s
    return np.array(q)
def frame(d, n): n = unit(n-d*(n@d)); return np.stack([d, n, np.cross(d, n)], 1)
between = lambda d0, n0, d1, n1: m2q(frame(unit(d1), n1)@frame(unit(d0), n0).T)
def bvh(path):
    L = open(path).read().split('MOTION'); J, st, off = [], [], []
    for l in L[0].split('\n'):
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): J.append([w[1], st[-1] if st else -1, None]); cur = len(J)-1
        elif w[0] == 'End': cur = None
        elif w[0] == '{': st.append(cur if cur is not None else st[-1])
        elif w[0] == '}': st.pop()
        elif w[0] == 'OFFSET' and cur is not None: J[cur][2] = np.array(w[1:], float)*U
    r = L[1].strip().split('\n'); ft = float(r[1].split()[-1]); D = np.array([x.split() for x in r[2:]], float); n = len(D); pos = D[:, :3]*U; G = {}; X = {}; e = np.eye(3); rad = np.radians(D[:, 3:])
    for i, (nm, p, o) in enumerate(J):
        z, y, x = rad[:, 3*i:3*i+3].T; q = qmul(qmul(axq(e[2], z), axq(e[1], y)), axq(e[0], x)); G[i] = q if p < 0 else qmul(G[p], q); X[i] = pos if p < 0 else X[p]+rot(G[p], np.broadcast_to(o, (n, 3)))
    ix = {j[0]: i for i, j in enumerate(J)}; return ix, G, X, ft
B = Body(height=1.74); BN = [b['name'] for b in B.bones]; ix = B.ix; par = np.array([b['parent'] for b in B.bones]); rest = np.array([b['head'] for b in B.bones]); off = rest-np.where(par[:, None] >= 0, rest[par], 0)
ACT = [i for i, n in enumerate(BN) if not n.startswith(('metacarpal', 'finger'))]
def fk(l, root):
    q = np.zeros(l.shape); p = np.zeros(l.shape[:2]+(3,))
    for i in range(74):
        if par[i] < 0: q[:, i] = l[:, i]; p[:, i] = root
        else: q[:, i] = qmul(q[:, par[i]], l[:, i]); p[:, i] = p[:, par[i]]+rot(q[:, par[i]], np.broadcast_to(off[i], (len(l), 3)))
    return q, p
def local(w): l = w.copy(); k = par >= 0; l[:, k] = qmul(inv(w[:, par[k]]), w[:, k]); return l
def retarget(path, f0, f1, step):
    bi, G, X, ft = bvh(path); S = np.arange(f0, min(f1, len(G[0])), step); n = len(S); D = {k: qmul(G[i][S], inv(G[i][:1])) for k, i in bi.items()}; w = np.zeros((n, 74, 4)); w[..., 3] = 1
    def put(name, q): w[:, ix[name]] = q
    H, Lb, Sp, S1 = D['Hips'], D['LowerBack'], D['Spine'], D['Spine1']; put('root', H); put('spine05', slerp(H, Lb, .5)); put('spine04', Lb); put('spine03', slerp(Lb, Sp, .6)); put('spine02', slerp(Sp, S1, .4)); put('spine01', S1)
    put('neck01', slerp(S1, D['Neck'], .7)); put('neck02', D['Neck']); put('neck03', D['Neck1']); put('head', D['Head'])
    for s, nm, sg in (('L', 'Left', 1), ('R', 'Right', -1)):
        r = lambda b: rest[ix[b+'.'+s]]; T = lambda a, b: X[bi[b]][0]-X[bi[a]][0]
        ud, ld = unit(r('lowerarm01')-r('upperarm01')), unit(r('wrist')-r('lowerarm01')); h0 = np.cross(ud, ld); h1 = np.array([0, -1., 0])*sg
        Au = between(ud, h0, T(nm+'Arm', nm+'ForeArm'), h1); Al = between(ld, h0, T(nm+'ForeArm', nm+'Hand'), h1); hd = B.hands[s] if hasattr(B, 'hands') else None
        palm = np.array(HANDS[s]['palm']); fw = np.array(HANDS[s]['fwd']); Aw = between(fw, palm, np.array([sg, 0, 0.]), np.array([0, -1., 0]))
        cl = qmul(S1, qmul(axq(np.array([0, 0, 1.]), np.full(n, np.radians(-7)*sg)), qmul(inv(S1), D[nm+'Shoulder']))); put('clavicle.'+s, cl); a = qmul(D[nm+'Arm'], Au); put('shoulder01.'+s, slerp(cl, a, .5)); put('upperarm01.'+s, a); put('upperarm02.'+s, a); f = qmul(D[nm+'ForeArm'], Al); wr = qmul(D[nm+'Hand'], Aw); put('lowerarm01.'+s, f)
        # скручивание предплечья берём из кисти наполовину
        ax = rot(f, np.broadcast_to(ld, (n, 3))); rel = qmul(wr, inv(f)); tw = 2*np.arctan2((rel[:, :3]*ax).sum(1), rel[:, 3]); tw = (tw+np.pi) % (2*np.pi)-np.pi+PALM*sg; put('lowerarm02.'+s, qmul(axq(ax, tw*.55), f)); put('wrist.'+s, slerp(qmul(axq(ax, tw), f), qmul(axq(ax, np.full(n, PALM*sg)), wr), .6))
        td, sd = unit(r('lowerleg01')-r('upperleg01')), unit(r('foot')-r('lowerleg01')); X_ = np.array([1., 0, 0]); At = between(td, X_, T(nm+'UpLeg', nm+'Leg')*[0, 1, 1]+[0, 0, 0], X_); As = between(sd, X_, T(nm+'Leg', nm+'Foot')*[0, 1, 1], X_)
        # ноги в T-позе записи разведены: своя поза покоя тоже, сводим обе к вертикали
        bt, bs = unit(T(nm+'UpLeg', nm+'Leg')), unit(T(nm+'Leg', nm+'Foot')); At = between(td, X_, bt, X_); As = between(sd, X_, bs, X_)
        put('upperleg01.'+s, slerp(qmul(H, between(td, X_, td, X_)), qmul(D[nm+'UpLeg'], At), 1.)); put('upperleg02.'+s, qmul(D[nm+'UpLeg'], At)); k = qmul(D[nm+'Leg'], As); put('lowerleg01.'+s, k); put('lowerleg02.'+s, k)
        fd = unit((r('toe')-r('foot'))*[1, 0, 1]); bf = unit((X[bi[nm+'ToeBase']][0]-X[bi[nm+'Foot']][0])*[1, 0, 1]); Af = between(fd, np.array([0, 1., 0]), bf, np.array([0, 1., 0])); put('foot.'+s, qmul(D[nm+'Foot'], Af)); put('toe.'+s, qmul(D[nm+'ToeBase'], Af))
    for s in 'LR':
        for f in range(1, 6):
            if f > 1: w[:, ix[f'metacarpal{f-1}.{s}']] = w[:, ix['wrist.'+s]]
            for j in range(1, 4): b = ix[f'finger{f}-{j}.{s}']; an_ = np.radians(((8, 14, 16) if f == 1 else (16+4*f, 24+3*f, 16))[j-1]); w[:, b] = qmul(w[:, par[b]], axq(np.array(HANDS[s]['fingers'][str(f)][j-1]['axis']), np.full(n, an_)))
    leg = lambda a, b: np.linalg.norm(X[bi[b]][0]-X[bi[a]][0]); k = (np.linalg.norm(rest[ix['lowerleg01.L']]-rest[ix['upperleg01.L']])+np.linalg.norm(rest[ix['foot.L']]-rest[ix['lowerleg01.L']]))/(leg('LeftUpLeg', 'LeftLeg')+leg('LeftLeg', 'LeftFoot'))
    return w, X[0][S]*k, ft*step, k
import json
import zlib, struct
_r = zlib.decompress(open(sb.__file__.split('.claude')[0]+'assets/21.bin', 'rb').read()); HANDS = json.loads(_r[4:4+struct.unpack('<I', _r[:4])[0]])['hands']
PALM = np.radians(92)
SOLE = {s: [np.array([0, -rest[ix['foot.'+s]][1]+.0, -.055]), rest[ix['toe.'+s]]-rest[ix['foot.'+s]]-[0, rest[ix['toe.'+s]][1], 0]] for s in 'LR'}
def contacts(q, p):
    """Точки опоры: пятка и подушечка каждой стопы"""
    return {s: [p[:, ix['foot.'+s]]+rot(q[:, ix['foot.'+s]], np.broadcast_to(v, (len(q), 3))) for v in SOLE[s]] for s in 'LR'}
def heading(q):
    f = rot(q[:, 0], np.broadcast_to([0, 0, 1.], (len(q), 3))); return np.arctan2(f[:, 0], f[:, 2])
def turn(w, p, a): q = axq([0, 1., 0], np.full(len(w), a)); return qmul(q[:, None], w), rot(q, p)
def legik(w, l, root, tgt, footq):
    """Ноги по целям стопы. tgt[s] (n,3) место кости foot"""
    q, p = fk(l, root); w = q.copy()
    for s in 'LR':
        h, k, f = (ix[b+'.'+s] for b in ('upperleg01', 'lowerleg01', 'foot')); a = p[:, h]; L1 = np.linalg.norm(rest[k]-rest[h]); L2 = np.linalg.norm(rest[f]-rest[k]); d = tgt[s]-a; D = np.linalg.norm(d, axis=1); dc = np.minimum(D, (L1+L2)*.9985); u = d/D[:, None]
        pole = p[:, k]-(a+p[:, f])/2; pole = pole+rot(q[:, 0], np.broadcast_to([0, 0, .03], pole.shape)); v = unit(pole-u*(pole*u).sum(1, keepdims=True)); c = (dc**2+L1**2-L2**2)/(2*dc); m = a+u*c[:, None]+v*np.sqrt(np.maximum(0, L1**2-c**2))[:, None]; e = a+u*dc[:, None]
        for bones, d0, d1 in (((h, ix['upperleg02.'+s]), p[:, k]-a, m-a), ((k, ix['lowerleg02.'+s]), p[:, f]-p[:, k], e-m)):
            x, y = unit(d0), unit(d1); r = np.concatenate([np.cross(x, y), 1+(x*y).sum(1, keepdims=True)], 1); r /= np.linalg.norm(r, axis=1, keepdims=True)
            for b in bones: w[:, b] = qmul(r, w[:, b])
        w[:, f] = footq[s]; w[:, ix['toe.'+s]] = qmul(footq[s], qmul(inv(q[:, f]), q[:, ix['toe.'+s]]))
    return local(w)
def resample(w, p, t):
    i = np.clip(np.floor(t).astype(int), 0, len(w)-2); f = t-i; return slerp(w[i], w[i+1], np.repeat(f[:, None], 74, 1)), p[i]*(1-f)[:, None]+p[i+1]*f[:, None]
def close(w, p):
    """Концы цикла сходятся: ошибку поворотов и места раскладываем по всей длине"""
    n = len(w); g = np.linspace(0, 1, n); e = qmul(w[:1], inv(w[-1:])); e = np.where(e[..., 3:] < 0, -e, e); I = np.zeros_like(e); I[..., 3] = 1
    w = qmul(slerp(np.repeat(I, n, 0), np.repeat(e, n, 0), np.repeat(g[:, None], 74, 1)), w); p = p-np.outer(g, p[-1]-p[0]); return w[:-1], p[:-1]
def plant(l, root, v, T, thr=.035, hold=False):
    """Опорная точка стопы стоит на земле: правим место стопы, колено решается заново"""
    n = len(l); dt = T/n; q, p = fk(l, root); C = contacts(q, p); go = np.zeros((n, 3)); go[:, 2] = v*np.arange(n)*dt; tgt, fq, st = {}, {}, {}
    for s in 'LR':
        h, b = C[s]; y = np.minimum(h[:, 1], b[:, 1]); lo = np.percentile(y, 12); wb = np.clip(.5+(h[:, 1]-b[:, 1])/.02, 0, 1); sup = h*(1-wb)[:, None]+b*wb[:, None]; on = (y-lo < thr) if not hold else np.ones(n, bool)
        d = np.zeros((n, 3))
        nx = lambda a, i: a[(i+1) % n]+([0, 0, v*T] if i+1 >= n else [0, 0, 0])
        vel = np.array([(1-wb[i])*(nx(h+go, i)-(h+go)[i])+wb[i]*(nx(b+go, i)-(b+go)[i]) for i in range(n)])*[1, 0, 1]
        if not hold: on &= np.linalg.norm(vel, axis=1)/dt < max(1.2, v*.55)
        if on.all(): d = -np.cumsum(np.vstack([[0, 0, 0], vel[:-1]]), 0); d -= d.mean(0); d[:, [0, 2]] -= np.outer(np.linspace(0, 1, n), (d[-1]-vel[-1]-d[0]))[:, [0, 2]] if not hold else 0
        elif on.any():
            i0 = next(i for i in range(n) if on[i] and not on[i-1]); o = [(i0+k) % n for k in range(n)]; runs = []; cur = []
            for i in o:
                if on[i]: cur.append(i)
                elif cur: runs.append(cur); cur = []
            if cur: runs.append(cur)
            runs = [r for r in runs if len(r) > 2]; ends = []
            for r in runs: c = np.zeros((len(r), 3)); c[1:] = -np.cumsum(vel[r[:-1]], 0); c -= c[len(r)//2]; d[r] = c; ends.append((r[0], r[-1], c[0], c[-1]))
            for k, (a, e, c0, c1) in enumerate(ends):
                a2, c2 = ends[(k+1) % len(ends)][0], ends[(k+1) % len(ends)][2]; m = (a2-e) % n or n
                for j in range(1, m): u = j/m; u = u*u*(3-2*u); d[(e+j) % n] = c1*(1-u)+c2*u
        cy = -np.where(on, y, np.minimum(y, 0)+0); k = 3; cy = np.where(on, cy, np.maximum(-lo, -y)); cy = sum(np.roll(cy, j) for j in range(-k, k+1))/(2*k+1); cy = np.maximum(cy, -y)
        d[:, 1] = cy; tgt[s] = p[:, ix['foot.'+s]]+d; fq[s] = q[:, ix['foot.'+s]]; st[s] = (on, np.abs(d[:, [0, 2]]).max())
    return legik(None, l, root, tgt, fq), st
def legmax(l, root):
    return 0
def gait(path, f0, f1, N=32, drop=0.):
    w, p, dt, k = retarget(path, f0, f1, 2); d = p[-1]-p[0]; w, p = turn(w, p, -np.arctan2(d[0], d[2])); A = [ix[b+'.'+s] for s in 'LR' for b in ('upperleg01', 'lowerleg01', 'upperarm01', 'foot')]; V = rot(w[:, A], np.broadcast_to([0, -1., 0], (len(w), len(A), 3))).reshape(len(w), -1); best = (9e9,); ac = {}
    for T in range(int(.5/dt), int(1.4/dt)): ac[T] = np.mean(np.linalg.norm(V[T:]-V[:-T], axis=1)) if len(V)-T > 8 else 9
    T0 = min(ac, key=ac.get)
    for T in range(max(4, T0-4), T0+5):
        for a in range(0, len(w)-T-2): e = np.linalg.norm(V[a]-V[a+T])+np.linalg.norm((V[a+1]-V[a])-(V[a+T+1]-V[a+T])); best = min(best, (e, a, T))
    e, a, T = best; t = a+np.linspace(0, T, N+1); w, p = resample(w, p, t); d = p[-1]-p[0]; w, p = turn(w, p, -np.arctan2(d[0], d[2])); yaw = heading(w).mean(); v = np.hypot(d[0], d[2])/(T*dt)
    w, p = close(w, p); w, p = turn(w, p-p.mean(0)*[1, 0, 1], -yaw*.85); w, p = w, p-p.mean(0)*[1, 0, 1]; l = local(w); p[:, 1] -= drop; q, x = fk(l, p); C = contacts(q, x); m = min(np.percentile(np.minimum(*[c[:, 1] for c in C[s]]), 10) for s in 'LR'); p[:, 1] -= m
    l, st = plant(l, p, v, T*dt); return l, p, v, T*dt, e, st
def still(path, sec, fps=15, lo=0, hi=None, lock=True):
    """Отрезок стоя: концы похожи, стопы почти не ходят"""
    ix0, G, X, ft = bvh(path); n = len(G[0]); sp = max(1, round(1/fps/ft)); w, p, dt, k = retarget(path, lo or 1, hi or n, sp); N = int(sec/dt); A = [ix[b] for b in ('upperarm01.L', 'lowerarm01.L', 'upperarm01.R', 'lowerarm01.R', 'upperleg01.L', 'upperleg01.R', 'lowerleg01.L', 'lowerleg01.R', 'head', 'root')]; V = np.concatenate([rot(w[:, A], np.broadcast_to(v, (len(w), len(A), 3))).reshape(len(w), -1) for v in ([0, -1., 0], [0, 0, 1.])], 1); best = (9e9,); l0 = local(w); q, x = fk(l0, p); f = np.stack([x[:, ix['foot.'+s]] for s in 'LR'], 1)
    for a in range(0, len(w)-N-1, 2): e = np.linalg.norm(V[a]-V[a+N])+8*np.ptp(f[a:a+N], axis=0).max()+.3*np.ptp(p[a:a+N], axis=0).max(); best = min(best, (e, a))
    e, a = best; w, p = w[a:a+N+1], p[a:a+N+1]; yaw = np.arctan2(np.sin(heading(w)).mean(), np.cos(heading(w)).mean()); w, p = turn(w, p, -yaw); w, p = close(w, p); p = p-p.mean(0)*[1, 0, 1]; l = local(w); q, x = fk(l, p); C = contacts(q, x); p[:, 1] -= min(np.percentile(np.minimum(*[c[:, 1] for c in C[s]]), 20) for s in 'LR')
    l, st = plant(l, p, 0, N*dt, hold=True) if lock else (l, None); return l, p, 0., N*dt, e, st
CLIPS = dict(walk=('g', '016/16_15', 30, 400), run=('g', '016/16_35', 10, 999), sprint=('g', '009/09_06', 2, 999), walk2=('g', '007/07_01', 2, 999), walk3=('g', '035/35_01', 2, 999), idle=('s', '077/77_02', 6.), talk=('s', '019/19_08', 8.), talk2=('s', '018/18_08', 8.))
if __name__ == '__main__':
    out = {}
    for k, c in CLIPS.items():
        path = f'{sys.argv[1]}/data/{c[1]}.bvh'; r = gait(path, c[2], c[3], drop=.0) if c[0] == 'g' else still(path, c[2])
        l, p, v, T, e, st = r; q, x = fk(l, p); C = contacts(q, x); n = len(l); dt = T/n; slip = []
        for s in 'LR':
            h, b = C[s]; y = np.minimum(h[:, 1], b[:, 1]); pt = np.where((h[:, 1] < b[:, 1])[:, None], h, b); on = st[s][0]
            for i in range(n-1):
                if on[i] and on[i+1]: u = (h if h[i, 1] < b[i, 1] else b); slip.append(np.hypot(u[i+1, 0]-u[i, 0], u[i+1, 2]-u[i, 2]+v*dt))
        print(k, 'кадров', n, 'скорость %.2f м/с период %.2f с шаг %.2f м' % (v, T, v*T), 'шов %.3f' % e, 'опора', [int(st[s][0].sum()) for s in 'LR'], 'правка стопы', [round(float(st[s][1]), 3) for s in 'LR'], 'скольжение мм/кадр %.1f' % (1000*np.mean(slip) if slip else -1), 'ниже земли %.3f' % min(C[s][j][:, 1].min() for s in 'LR' for j in (0, 1)), 'таз %.3f' % p[:, 1].mean(), 'наклон головы %.1f' % np.degrees(np.arcsin(rot(q[:, 9], np.broadcast_to([0, 0, 1.], (n, 3)))[:, 1].mean())))
        out[k] = dict(l=l, p=p, v=v, T=T)
    pickle.dump(out, open(sys.argv[2], 'wb'))
