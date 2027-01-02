"""python3 pack.py папка_cmu : люди игры -> assets/people56.bin (одежда, патрульный, движения)
Нужны только numpy и gcc; упрощение сетки общее с машинами: tools/cars/studio/native/build.sh"""
import sys, json, zlib, struct, ctypes as ct, subprocess, numpy as np, os
from clothes import *; import motion
sys.path.insert(0, ROOT+'/tools/cars/studio'); HERE = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists('/tmp/st_simp.so'): subprocess.call(['bash', ROOT+'/tools/cars/studio/native/build.sh'])
L = ct.CDLL('/tmp/st_simp.so'); pt = lambda a: a.ctypes.data_as(ct.c_void_p)
def simp(P, A, T, n, err, wa):
    _, vp = np.unique(np.round(P*2e4).astype(np.int64), axis=0, return_inverse=True); vp = vp.ravel().astype(np.int32); m = vp.max()+1; Q = np.zeros((m, 3)); Q[vp] = P; T = T[(vp[T[:, 0]] != vp[T[:, 1]]) & (vp[T[:, 1]] != vp[T[:, 2]]) & (vp[T[:, 0]] != vp[T[:, 2]])]; t = np.ascontiguousarray(T, np.int32).copy(); f = np.ascontiguousarray(A*.3, np.float32)
    if len(t) <= n: return t
    return t[:L.simplify(pt(Q), int(m), pt(f), A.shape[1], pt(vp), len(P), pt(t), len(t), int(n), ct.c_double(err), ct.c_double(wa))]
def weld(p):
    k = np.round(np.c_[p['P']*2e4, p['N']*24]).astype(np.int64); _, i, inv_ = np.unique(k, axis=0, return_index=True, return_inverse=True); T = inv_.ravel()[p['T']]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; return {**{a: p[a][i] for a in ('P', 'N', 'C', 'W', 'I')}, 'T': T, 'k': p['k'], 'm': p['m']}
# сколько треугольников оставить: по виду и части, три подробности
N = {('jacket', 'jacket', 1): (6400, 1500, 330), ('top', 'tee', 1): (5200, 1300, 300), ('top', 'long', 1): (1900, 440, 110), ('pants', 'all', 1): (4800, 1150, 260), ('skin', 'short', 1): (1100, 260, 70), ('skin', 'hand', 1): (1500, 190, 36), ('skin', 'head', 1): (1900, 420, 120), ('skin', 'ear', 1): (420, 80, 0), ('skin', 'neck', 1): (620, 160, 40), ('hair', 'hair', 1): (1250, 300, 70), ('cap', 'beanie', 1): (900, 260, 70), ('cap', 'cap', 1): (700, 220, 70), ('belt', 'all', 1): (160, 40, 0), ('sole', 'all', 1): (420, 110, 30), ('shoe', 'all', 1): (620, 130, 36)}
DBG = os.environ.get('DBG')
ERR = (.0025, .012, .05)
def civil():
    parts, B = build(); m = MASK; A = lambda hid: [p for p in parts if p['m'] not in [m[h] for h in hid]]
    ao([(A(['tee', 'short', 'long', 'beanie', 'cap', 'hood', 'pack', 'nojacket']), [m['all'], m['hair'], m['jacket']]), (A(['jacket', 'long', 'hair', 'hood', 'pack', 'beanie']), [m['tee'], m['short'], m['cap'], m['nojacket']]), (A(['jacket', 'short', 'cap', 'hair', 'hood', 'pack']), [m['long'], m['beanie']]), (A(['tee', 'short', 'long', 'beanie', 'cap', 'pack', 'nojacket']), [m['hood']])])
    kn = {v: k for k, v in K.items()}; mn = {v: k for k, v in m.items()}; out = [[], [], []]
    for p in parts:
        p['C'] = p['C'].copy(); p['C'][:, 0] *= np.clip(.30+.78*p['ao'], 0, 1); k, mm = kn[p['k']], mn[p['m']]; n0 = len(p['T'])
        if k == 'skin' and mm == 'all': mm = {2000: 'head', 628: 'ear'}.get(n0, 'hand' if n0 > 3000 else 'neck')
        q = weld(p); q['m'] = MASK['head'] if mm in ('head', 'ear') else p['m']; lim = N.get((k, mm, 1)) or (n0, max(24, n0//3), max(0, n0//9))
        for l in range(3):
            if not lim[l]: continue
            T = simp(q['P'], np.c_[q['N'], q['C'][:, [1, 2]]*.5, q['C'][:, 0]*.5], q['T'], lim[l], .02 if l == 1 and mm in ('hand', 'long') else ERR[l], (6., 0. if mm == 'hand' else 2., 0.)[l]); out[l].append({**q, 'T': T}); DBG and print(l, k, mm, n0, lim[l], len(T))
    return out
def cop():
    import pickle; r = zlib.decompress(open(HERE+'/patrol50.bin', 'rb').read()); n, c, f, s = struct.unpack('4I', r[:16]); o = 16
    def t(d, k): nonlocal o; a = np.frombuffer(r, d, k, o); o += a.nbytes; return a
    X = t('<u2', c).reshape(-1, 3).astype(int); P = t('<i2', n*3).reshape(-1, 3)/1e4/[1.05, 1.05, 1.06]; Nn = t('i1', n*3).reshape(-1, 3)/127.; C = t('u1', n*3).reshape(-1, 3)/255.; J = t('u1', n*4).reshape(-1, 4).astype(int); W = t('u1', n*4).reshape(-1, 4)/255.
    # пятно у скулы: цвет воротника затёк на голову
    face = (P[:, 1] > 1.53) & (np.abs(P[:, 0]) < .083) & (C[:, 0] > C[:, 2]); q = weld(dict(P=P, N=unit(Nn), C=C, W=W, I=J, T=X, k=9, m=0)); return [[{**q, 'T': simp(q['P'], np.c_[q['N'], q['C']*1.4], q['T'], lim, e, w)}] for lim, e, w in ((19000, .0015, 8.), (4600, .010, 3.), (1300, .05, 0.))]
zz = lambda x: np.where(x >= 0, 2*x, -2*x-1)
def encode(ps):
    o = 0; cols = {k: [] for k in 'PNCWI'}; T = []; kd = []
    for p in ps:
        u, t = np.unique(p['T'], return_inverse=True); t = t.reshape(-1, 3)
        # порядок вершин по треугольникам: разности меньше
        first = np.full(len(u), 10**9); np.minimum.at(first, t.ravel(), np.arange(t.size)); od = np.argsort(first); rk = np.empty_like(od); rk[od] = np.arange(len(od)); u = u[od]; t = rk[t]
        for k in 'PNCWI': cols[k].append(p[k][u])
        kd.append(np.full(len(u), p['k']+16*p['m'])); T.append(t+o); o += len(u)
    P, N_, C, W, I = (np.vstack(cols[k]) for k in 'PNCWI'); kd = np.concatenate(kd); T = np.vstack(T).ravel(); W = np.where(W < .05, 0, W); W /= W.sum(1, keepdims=True); w = np.round(W*32).astype(int)*8; w = np.minimum(w, 255); w[:, 0] += 255-w.sum(1); b = []
    def ch(a, two):
        for q in range(a.shape[1]):
            d = np.diff(np.r_[0, a[:, q]])
            if two: z = zz(((d+32768) % 65536)-32768) & 65535; b.extend([(z & 255).astype('u1').tobytes(), (z >> 8).astype('u1').tobytes()])
            else: b.append((d & 255).astype('u1').tobytes())
    ch(np.round(P*16000).astype(int), 1); ch(np.round(unit(N_)*127).astype(int), 0); ch(np.round(np.clip(C, 0, 1)*255).astype(int), 0); ch(kd[:, None].astype(int), 0); ch(w, 0); ch(I.astype(int), 0)
    d = zz(np.diff(np.r_[0, T])); b += [(d >> s & 255).astype('u1').tobytes() for s in (0, 8, 16)]; return b''.join(b), len(P), len(T)
if __name__ == '__main__':
    civ = civil(); pol = cop(); head = dict(act=motion.ACT, civil=[], cop=[], clips={}); blob = []
    for nm, l in (('civil', civ), ('cop', pol)):
        for ps in l: b, v, i = encode(ps); head[nm].append([v, i]); blob.append(b); print(nm, v, i//3)
    for k, c in motion.CLIPS.items():
        path = f'{sys.argv[1]}/data/{c[1]}.bvh'; l, p, v, T, e, st = motion.gait(path, c[2], c[3]) if c[0] == 'g' else motion.still(path, c[2]); 
        if c[0] == 'g': on = st['L'][0]; i0 = next(i for i in range(len(on)) if on[i] and not on[i-1]); l, p = np.roll(l, -i0, 0), np.roll(p, -i0, 0) # все шаги начинаются с левой пятки
        q = l[:, motion.ACT].copy()
        for i in range(1, len(q)): s = np.sign((q[i]*q[i-1]).sum(-1, keepdims=True)); q[i] *= np.where(s == 0, 1, s)
        a = np.c_[np.round(p*16000), np.round(q.reshape(len(q), -1)*32000)].astype(int); d = np.diff(np.vstack([a[:1]*0, a]), axis=0); z = zz(((d+32768) % 65536)-32768) & 65535; z = z.T.ravel(); blob.append((z & 255).astype('u1').tobytes()+(z >> 8).astype('u1').tobytes()); head['clips'][k] = [len(q), round(T, 4), round(v, 4)]
    l0 = l[0]; head['relax'] = [[round(float(x), 4) for x in l0[i]] for i in range(74) if i not in motion.ACT]
    h = json.dumps(head, separators=(',', ':')).encode(); raw = struct.pack('<I', len(h))+h+b''.join(blob); z = zlib.compress(raw, 9); open(ROOT+'/assets/people56.bin', 'wb').write(z); print(head['clips'], len(raw), len(z))
