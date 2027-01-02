"""python3 door.py имя ... : открытый проём двери. Луч сбоку: где была дверь, там у самой обшивки не должно остаться ничего, кроме порога.
Дверь это все детали с петлёй doorL/doorR. Остальное не глубже near от двери считается балкой. Смотрим середину проёма от порога до подоконника: по краям честно стоят стойки и уплотнитель."""
import sys, numpy as np, collections
import rt, mesh3
FILES = {'kometa': '20'}
def load(nm, l):
    h = mesh3.decode(open(f'../../../assets/{FILES.get(nm, "c-"+nm)}.bin', 'rb').read(), l); out = []
    for o in h['out']:
        g, k, z, m = o['head']; k = k if isinstance(k, str) else k[l]
        if not k or not len(o['T']) or g[:5] in ('wheel', 'calF', 'calR', 'tyreS') or g in ('calF', 'calR'): continue
        w, _, on = g.partition(':'); it = dict(g=w, on=[int(a) for a in on.split(',')] if on else None, k=k, z=z, P=np.asarray(o['P'], float), T=np.asarray(o['T'])); out.append(it)
        if m: out.append({**it, 'g': w.replace('doorL', 'doorR'), 'P': it['P']*[-1, 1, 1], 'T': it['T'][:, ::-1]})
    return h, out
def bvh(L):
    o = 0; P, T, w = [], [], []
    for i, p in enumerate(L): P.append(p['P']); T.append(p['T']+o); o += len(p['P']); w.append(np.full(len(p['T']), i))
    return rt.BVH(np.vstack(P), np.vstack(T)), np.concatenate(w)
def erode(m, r):
    for _ in range(r): n = m.copy(); n[1:] &= m[:-1]; n[:-1] &= m[1:]; n[:, 1:] &= m[:, :-1]; n[:, :-1] &= m[:, 1:]; m = n
    return m
def fill(a):
    """глубина двери в пустотах: между соседями по столбцу"""
    a = a.copy()
    for r in a:
        k = np.isfinite(r)
        if k.sum() > 1: q = np.arange(len(r)); n = ~k & (q > np.where(k)[0][0]) & (q < np.where(k)[0][-1]); r[n] = np.interp(q[n], q[k], r[k])
    return a
def check(nm, l=0, st=0, near=.16, edge=.032, step=.008, sides=(1, -1), dirs=((1, 0), (1, -.5), (1, -1.2)), pick=lambda g: True):
    h, it = load(nm, l); res = []
    for s in sides:
        d = 'doorL' if s > 0 else 'doorR'; on = lambda p: (p['on'] is None or st in p['on']) and (p['g'][:4] != 'v.5.' or p['g'].split('.')[2] == str(st))
        D = [p for p in it if d in p['g'] and on(p)]; R = [p for p in it if 'door' not in p['g'] and on(p) and pick(p['g'])]
        A = np.vstack([p['P'] for p in D if p['z'] != 'cab']); bd, _ = bvh([p for p in D if p['z'] != 'cab' and p['k'] in ('paint', 'glass', 'paint2', 'soft', 'piano')]); br, w = bvh(R); c = collections.Counter(); ex = collections.defaultdict(list); mm = bb = 0; C = (A.min(0)+A.max(0))/2; Q = np.vstack([p['P'] for p in D if p['k'] == 'paint' and p['z'] != 'cab']); za, zb = Q[:, 2].min(), Q[:, 2].max(); belt = np.percentile(Q[:, 1], 98)
        for dx, dy in dirs: # сбоку и сверху: плоская полоса у подоконника сбоку видна ребром
            v = np.array([-dx*s, dy, 0.]); v /= np.linalg.norm(v); u = np.cross(v, [0, 0, 1.]); u *= np.sign(u[1]+1e-9); q = (A-C)@u; a = np.arange(q.min(), q.max(), step); z = np.arange(A[:, 2].min(), A[:, 2].max(), step); Z, Y = np.meshgrid(z, a, indexing='ij'); O = C*[1, 1, 0]-v*3+Y.ravel()[:, None]*u+np.c_[np.zeros(Z.size), np.zeros(Z.size), Z.ravel()]; V = np.tile(v, (Z.size, 1))
            td, i = bd.cast(O, V, 9.); r = int(round(.10/step)); h = np.pad((i >= 0).reshape(Z.shape), r); h = erode(~erode(~h, r), r)[r:-r, r:-r] # полоса между дверью и её стеклом тоже проём
            td = fill(np.where(i >= 0, td, np.nan).reshape(Z.shape)).ravel(); m = erode(h, int(round(edge/step))).ravel() & np.isfinite(td); tr, j = br.cast(O, V, 9.); bad = m & (j >= 0) & (tr < td+near); H = O+V*tr[:, None]; zn = np.array([p['z'] == 'cab' for p in R])[w[np.maximum(j, 0)]]; bad &= ~zn & (H[:, 1] < belt+.03) & (H[:, 1] > A[:, 1].min()+.07) & (H[:, 2] > za+.12*(zb-za)) & (H[:, 2] < zb-.12*(zb-za)); mm += int(m.sum()); bb += int(bad.sum())
            for q in np.where(bad)[0]: p = R[w[j[q]]]; k = (p['g'], p['k'], p['z']); c[k] += 1; ex[k].append([*(O[q]+V[q]*tr[q]), tr[q]-td[q]])
        res.append((d, mm, bb, [(k, n, np.round(np.min(ex[k], 0), 2).tolist(), np.round(np.max(ex[k], 0), 2).tolist()) for k, n in c.most_common(7)]))
    return res
def pts(t): return np.concatenate([t[:, a]+(t[:, b]-t[:, a])*u for a, b in ((0, 1), (1, 2), (2, 0)) for u in np.linspace(0, 1, 9)])
def bar(nm, l=0, st=0, step=.03, r=.045):
    """доля длины двери, вдоль которой у внутренней кромки полки тянется чужое: ловит тонкие трубки, мимо которых лучи проходят по краю"""
    h, it = load(nm, l); on = lambda p: (p['on'] is None or st in p['on']) and (p['g'][:4] != 'v.5.' or p['g'].split('.')[2] == str(st)); D = pts(np.concatenate([p['P'][p['T']] for p in it if 'doorL' in p['g'] and on(p) and p['k'] == 'paint' and p['z'] != 'cab'])); za, zb = D[:, 2].min(), D[:, 2].max(); za, zb = za+.12*(zb-za), zb-.12*(zb-za); hi = D[:, 1] > np.median(D[:, 1]); D = D[hi]; lip = {}
    for b in range(int(za/step), int(zb/step)+1):
        q = D[(D[:, 2]/step).astype(int) == b]
        if len(q): lip[b] = q[q[:, 0].argmin(), :2]
    worst = (0, None)
    for p in it:
        if 'door' in p['g'] or p['z'] == 'cab' or not on(p): continue
        e = pts(p['P'][p['T']]); e = e[(e[:, 0] > .4) & (e[:, 2] > za) & (e[:, 2] < zb)]; b = (e[:, 2]/step).astype(int); f = sum(bool((np.hypot(*(e[b == k, :2]-c).T) < r).any()) for k, c in lip.items())/max(1, len(lip))
        if f > worst[0]: worst = (round(float(f), 2), (p['g'], p['k'], p['z']))
    return worst
if __name__ == '__main__': # «Комета» старая, в check.py её нет: проверять здесь
    bad = 0
    for nm in sys.argv[1:]:
        for st in sorted({a for i in load(nm, 0)[1] for a in (i['on'] or ([int(i['g'].split('.')[2])] if i['g'][:4] == 'v.5.' else [0]))}):
            for l in (0, 1, 2):
                f = bar(nm, l, st); bad += f[0] > .4; print(nm, 'кузов', st, 'подробность', l, 'чужое вдоль подоконника', f, 'БАЛКА' if f[0] > .4 else '')
                for d, n, b, L in check(nm, l, st): bad += b > 60; print(nm, 'кузов', st, 'подробность', l, d, 'проём', n, 'занято', b, 'БАЛКА' if b > 60 else ''); b > 60 and [print('   ', *x) for x in L]
    sys.exit(bad > 0)
