"""Сжатие моделей, формат 3. Точки общие для трёх подробностей: дальняя берёт первые, ближняя добавляет свои.
Новая точка угадывается по соседнему треугольнику (параллелограмм), пишется только ошибка. Нормаль двумя числами (октаэдр).
кусок: dict(head=[...], fine=0/1, A=(n,9) точки, нормали, цвет или None в [:,6:], lods=[T ближняя, T средняя, T дальняя])"""
import json, zlib, ctypes as ct, numpy as np
L = ct.CDLL('/tmp/st_simp.so'); _p = lambda a: a.ctypes.data_as(ct.c_void_p)
NQ = (63, 600) # шагов на ось: обычная поверхность, лак
def oct_(N, q):
    N = N/np.maximum(np.abs(N).sum(1), 1e-12)[:, None]; s = lambda a: np.where(a >= 0, 1, -1); x, y = N[:, 0], N[:, 1]; n = N[:, 2] < 0; u = np.where(n, (1-np.abs(y))*s(x), x); v = np.where(n, (1-np.abs(x))*s(y), y); return np.round(np.c_[u, v]*q).astype(np.int64)
def unoct(o, q):
    u, v = o[:, 0]/q, o[:, 1]/q; z = 1-np.abs(u)-np.abs(v); t = np.maximum(-z, 0); n = np.c_[u-np.where(u >= 0, t, -t), v-np.where(v >= 0, t, -t), z]; return n/np.linalg.norm(n, axis=1)[:, None]
zz = lambda x: (x << 1) ^ (x >> 63)
def strip(T, nv): t = np.ascontiguousarray(T, np.int32); o = np.zeros_like(t); L.strip(_p(t), len(t), int(nv), _p(o)); return o
def encode(head, parts):
    nl = head['nl']; st = [dict(sy=[], ax=[], po=[], no=[], co=[]) for _ in range(nl)]; lst = []
    for g in parts:
        A = g['A']; P = np.round(A[:, :3]*head['q']).astype(np.int64); N = oct_(A[:, 3:6], NQ[g['fine']]); col = not np.isnan(A[0, 6]); C = np.round(np.sqrt(np.clip(A[:, 6:9], 0, 1))*63).astype(np.int64) if col else np.zeros((len(A), 0), np.int64); F = np.c_[P, N, C]; nf = F.shape[1]; assert np.abs(P).max() < 32768; W = F.tolist(); new = {}; own = 0; cnt = []
        for l in range(nl-1, -1, -1):
            T = g['lods'][l]; n0 = own; sy, ax, rs = [], [], []
            if len(T):
                rank = {}; S = strip(T, len(A)).tolist(); prev = None; last = None; lo = 0; r_ = 0
                for t in S:
                    k = [v in rank for v in t]; c = sum(k)
                    if c == 2: i = k.index(False); t = t[i+1:]+t[:i+1]
                    elif c == 1: i = k.index(True); t = t[i:]+t[:i]
                    for j, v in enumerate(t):
                        if v in rank: sy.append(r_-rank[v]+1); continue
                        rank[v] = r_; r_ += 1
                        if v in new: sy.append(1); ax.append(new[v]-lo); lo = new[v]; continue
                        sy.append(0); f = W[v]
                        if j == 2:
                            a, b = t[0], t[1]; fa, fb = W[a], W[b]; p = None
                            if prev and a in prev and b in prev: o = W[[x for x in prev if x != a and x != b][0]]; p = [fa[i]+fb[i]-o[i] for i in range(3)]
                            p = (p or [(fa[i]+fb[i]) >> 1 for i in range(3)])+[(fa[i]+fb[i]) >> 1 for i in range(3, nf)]
                        elif j == 1: p = W[t[0]]
                        else: p = W[last] if last is not None else [0]*nf
                        rs.append([f[i]-p[i] for i in range(nf)]); new[v] = own; own += 1; last = v
                    prev = t
            R = np.array(rs, np.int64).reshape(-1, nf); R[:, :3] = (R[:, :3]+32768 & 65535)-32768; s = st[l]; assert max(sy, default=0) < 65536 and max(map(abs, ax), default=0) < 32768; s['sy'].append(np.array(sy, np.int64)); s['ax'].append(zz(np.array(ax, np.int64))); s['po'].append(zz(R[:, :3]).T.ravel()); s['no'].append((g['fine'], zz(R[:, 3:5]).T.ravel())); s['co'].append(zz(R[:, 5:]).T.ravel()); cnt += [own-n0, len(sy), len(ax)]
        lst.append([*g['head'], g['fine'] | (2 if col else 0), cnt])
    b8 = lambda x: (x & 255).astype(np.uint8).tobytes(); out = []
    for l in range(nl-1, -1, -1):
        s = st[l]
        for nm in ('sy', 'ax', 'po'):
            for h in (0, 8): out += [b8(x >> h) for x in s[nm]]
        out += [b8(x) for f, x in s['no']]+[b8(x >> 8) for f, x in s['no'] if f]+[b8(x) for x in s['co']]
    H = json.dumps({**head, 'f': 3, 'parts': lst}, separators=(',', ':'), ensure_ascii=False).encode(); return zlib.compress(len(H).to_bytes(4, 'little')+H+b''.join(out), 9)
def decode(z, want=0):
    raw = zlib.decompress(z); n = int.from_bytes(raw[:4], 'little'); h = json.loads(raw[4:4+n]); at = 4+n; raw = np.frombuffer(raw, np.uint8).astype(np.int64); nl = h['nl']; G = h['parts']; out = [dict(W=[], last=None, T=[]) for _ in G]; bk = lambda x: (x >> 1) ^ -(x & 1)
    for s, l in enumerate(range(nl-1, want-1, -1)):
        c = [g[-1][s*3:s*3+3] for g in G]; fine = [g[-2] & 1 for g in G]; col = [g[-2] >> 1 for g in G]; sz = dict(sy=[x[1] for x in c], ax=[x[2] for x in c], po=[x[0]*3 for x in c], no=[x[0]*2 for x in c], co=[x[0]*3*k for x, k in zip(c, col)]); D = {}
        def take(ns):
            nonlocal at; r = []
            for k in ns: r.append(raw[at:at+k]); at += k
            return r
        for nm in ('sy', 'ax', 'po'): lo, hi = take(sz[nm]), take(sz[nm]); D[nm] = [a | b << 8 for a, b in zip(lo, hi)]
        lo = take(sz['no']); hi = take([k*f for k, f in zip(sz['no'], fine)]); D['no'] = [a | b << 8 if f else a for a, b, f in zip(lo, hi, fine)]; D['co'] = take(sz['co'])
        for i, o in enumerate(out):
            V = c[i][0]; R = np.c_[bk(D['po'][i]).reshape(3, V).T, bk(D['no'][i]).reshape(2, V).T, bk(D['co'][i]).reshape(3 if col[i] else 0, V).T].tolist(); ax = bk(D['ax'][i]).tolist(); W = o['W']; A = []; T = []; prev = t = None; lo = k = r = 0; nf = 8 if col[i] else 5
            for q, y in enumerate(D['sy'][i].tolist()):
                j = q % 3; t = [] if j == 0 else t
                if y > 1: v = A[len(A)-y+1]
                elif y == 1: lo += ax[k]; k += 1; v = lo; A.append(v)
                else:
                    v = len(W)
                    if j == 2:
                        fa, fb = W[t[0]], W[t[1]]; p = [(x+y_) >> 1 for x, y_ in zip(fa, fb)]
                        if prev and t[0] in prev and t[1] in prev: f = W[[x for x in prev if x != t[0] and x != t[1]][0]]; p[:3] = [fa[e]+fb[e]-f[e] for e in range(3)]
                    elif j == 1: p = W[t[0]]
                    else: p = W[o['last']] if r else [0]*nf
                    w = [x+y_ for x, y_ in zip(p, R[r])]; w[:3] = [(x+32768 & 65535)-32768 for x in w[:3]]; W.append(w); o['last'] = v; r += 1; A.append(v)
                t.append(v)
                if j == 2: T.append(t); prev = t
            o['T'] = T
    h['out'] = []
    for g, o in zip(G, out):
        c = g[-2] >> 1; W = np.array(o['W'], float).reshape(-1, 8 if c else 5)
        h['out'].append(dict(head=g[:-2], P=W[:, :3]/h['q'], N=unoct(W[:, 3:5], NQ[g[-2] & 1]), C=(W[:, 5:]/63)**2 if c else None, T=np.array(o['T'], int).reshape(-1, 3)))
    return h
