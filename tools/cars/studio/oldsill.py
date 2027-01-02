"""python3 oldsill.py вход.bin выход.bin : у «Кометы» полка под стеклом осталась кузову (линии двери в exterior.py не доходили до фонаря).
Точно разрезаем полку по продолжению линий двери и отдаём её двери. Края реза подгибаем, снизу кладём чёрную изнанку."""
import sys, zlib, json, numpy as np
import mesh3
from core import curve
def ext(p, q): c = np.array(curve(p, .02)); return np.vstack([c, q]) # линия ровно та, что уже прорезана, дальше продолжение до фонаря
F = ext([(.86, .99), (.835, .90), (.79, .80), (.76, .70), (.74, .62)], [(.722, .54), (.70, .44)]) # (z, x) передняя линия двери
R = ext([(-.33, 1.0), (-.335, .9), (-.345, .80), (-.37, .70)], [(-.40, .62), (-.43, .54), (-.47, .44)])
YLO, DEP = .60, .016
line = lambda L, x: np.interp(x, [q[1] for q in L][::-1], [q[0] for q in L][::-1])
def comp(P, T):
    _, v = np.unique(np.round(P*6000).astype(int), axis=0, return_inverse=True); t = v.ravel()[T]; c = np.arange(t.max()+1)
    while 1:
        d = c.copy(); m = c[t].min(1); [np.minimum.at(d, t[:, k], m) for k in range(3)]; d = d[d]
        if (d == c).all(): return c[t[:, 0]]
        c = d
def cut(A, T, f):
    """делит треугольники по f=0: возвращает точки, те что f<0, те что f>0, рёбра реза"""
    A = list(A); d = [f(a) for a in A]; neg, pos, ed, mk = [], [], [], {}
    def mid(i, j):
        k = (min(i, j), max(i, j))
        if k not in mk:
            a, b = A[k[0]], A[k[1]]; lo, hi = 0., 1.
            for _ in range(30): t = (lo+hi)/2; (lo, hi) = (t, hi) if (f(a+(b-a)*t) < 0) == (d[k[0]] < 0) else (lo, t)
            mk[k] = len(A); A.append(a+(b-a)*lo); d.append(0.)
        return mk[k]
    for t in T.tolist():
        s = [d[i] < 0 for i in t]
        if all(s): neg.append(t); continue
        if not any(s): pos.append(t); continue
        k = s.index(True) if sum(s) == 1 else s.index(False); a, b, c = t[k], t[(k+1) % 3], t[(k+2) % 3]; p, q = mid(a, b), mid(a, c); (one, two) = (neg, pos) if sum(s) == 1 else (pos, neg); one.append([a, p, q]); two += [[p, b, c], [p, c, q]]; ed.append((p, q))
    return np.array(A), np.array(neg, int).reshape(-1, 3), np.array(pos, int).reshape(-1, 3), ed
def sub(A, T): u = np.unique(T); m = np.zeros(len(A), int); m[u] = np.arange(len(u)); return A[u], m[T]
def hem(A, ed):
    """подгиб края реза внутрь, виден с обеих сторон"""
    V, T = [], []
    for p, q in ed:
        a, b = A[p], A[q]; n = np.cross(b[:3]-a[:3], a[3:6]); n /= np.linalg.norm(n)+1e-12
        for s in (1, -1):
            k = len(V); w = [a.copy(), b.copy(), b.copy(), a.copy()]; w[2][:3] -= b[3:6]*DEP; w[3][:3] -= a[3:6]*DEP
            for x in w: x[3:6] = n*s
            V += w; f = np.cross(w[1][:3]-w[0][:3], w[2][:3]-w[0][:3])@(n*s) > 0; T += [[k, k+1, k+2], [k, k+2, k+3]] if f else [[k, k+2, k+1], [k, k+3, k+2]]
    return np.array(V).reshape(-1, A.shape[1]), np.array(T, int).reshape(-1, 3)
def main(src, dst):
    z = open(src, 'rb').read(); H = [mesh3.decode(z, l) for l in range(3)]; nl = 3; raw = zlib.decompress(z); hd = json.loads(raw[4:4+int.from_bytes(raw[:4], 'little')]); parts = []
    def put(head, l, A, T, fine):
        if not len(T): return
        A, T = sub(A, T); ls = [T[:0]]*nl; ls[l] = T; parts.append(dict(head=[head[0], [head[1] if i == l else '' for i in range(nl)], *head[2:]], fine=fine, A=A, lods=ls))
    for gi, g in enumerate(hd['parts']):
        for l in range(3):
            o = H[l]['out'][gi]; k = g[1] if isinstance(g[1], str) else g[1][l]
            if not k or not len(o['T']): continue
            A = np.c_[o['P'], o['N'], o['C'] if o['C'] is not None else np.full((len(o['P']), 3), np.nan)]; T = o['T']; h = [g[0], k, *g[2:-2]]; fine = g[-2] & 1
            if g[0] == 'body' and k in ('paint', 'soft') and not g[2]:
                c = comp(A[:, :3], T); m = A[T][:, :, :3].mean(1); x = np.abs(m[:, 0]); ins = (m[:, 2] < line(F, x)) & (m[:, 2] > line(R, x)) & (m[:, 1] > YLO) & (x > .45)
                if k == 'paint': sill = c == c[np.argmax(ins & (x > .78))]
                else: sill = np.zeros(len(T), bool) # чёрное под зазором остаётся кузову
                if sill.any():
                    low = A[T][:, :, 1].max(1) < YLO; w = sill & ~low & (A[T][:, :, 2].min(1) < .95) & (A[T][:, :, 2].max(1) > -.60); rest = T[~w]
                    for s, d in ((1, 'doorL'), (-1, 'doorR')):
                        W = T[w & (m[:, 0]*s > 0)]; B, mid, fr, e1 = cut(A, W, lambda a: a[2]-line(F, abs(a[0]))); B, back, mid, e2 = cut(B, mid, lambda a: a[2]-line(R, abs(a[0])))
                        put(h, l, B, fr, fine); put(h, l, B, back, fine); put([d, *h[1:]], l, B, mid, fine); print(l, d, 'полка', len(mid), 'рез', len(e1), len(e2))
                        if l < 2:
                            for e in (e1, e2): V, t = hem(B, e); put(h, l, V, t, fine); put([d, *h[1:]], l, V, t, fine)
                        if len(mid): D = B.copy(); D[:, :3] -= D[:, 3:6]*.004; D[:, 3:6] *= -1; D[:, 6:9] = .012; put([d, 'soft', *h[2:]], l, D, mid[:, ::-1], 0)
                    T = rest
            put(h, l, A, T, fine)
    # одинаковые куски вместе
    by = {}
    for p in parts: by.setdefault(json.dumps([p['head'], p['fine'], bool(np.isnan(p['A'][0, 6]))]), []).append(p)
    out = []
    for L in by.values():
        n = 0; A = []; ls = [[] for _ in range(nl)]
        for p in L: [ls[i].append(t+n) for i, t in enumerate(p['lods']) if len(t)]; A.append(p['A']); n += len(p['A'])
        out.append(dict(head=L[0]['head'], fine=L[0]['fine'], A=np.vstack(A), lods=[np.vstack(t) if t else np.zeros((0, 3), int) for t in ls]))
    r = mesh3.encode({k: v for k, v in hd.items() if k not in ('f', 'parts')}, out); open(dst, 'wb').write(r); print(len(z), '->', len(r), 'кусков', len(out))
if __name__ == '__main__': main(*sys.argv[1:])
