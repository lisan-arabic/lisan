"""Дальняя шина «M»: оставить протектор только по плечам (132 шашки -> крайние). python3 wheels_far.py"""
import json, zlib, numpy as np
from check import comps
f = '../../../assets/c-wheels.bin'; raw = np.frombuffer(zlib.decompress(open(f, 'rb').read()), np.uint8); n = int.from_bytes(raw[:4].tobytes(), 'little'); H = json.loads(raw[4:4+n].tobytes()); at = 4+n; out = []; back = lambda x: (x >> 1) ^ -(x & 1)
for li, lst in enumerate(H['lods']):
    for it in lst:
        g, k, z, V, I, col = it[:6]; L = V*(12 if col else 9)+I*3; b = raw[at:at+L]; at += L
        if li != 2 or g != 'tyreM' or I//3 < 900: out.append(b.tobytes()); continue
        x = b[:3*V].astype(int) | b[3*V:6*V].astype(int) << 8; P = np.cumsum(back(x).reshape(3, V), 1); P = (((P+32768) & 65535)-32768).T; N = np.cumsum(b[6*V:9*V].reshape(3, V).astype(int), 1).T & 255; C = np.cumsum(b[9*V:12*V].reshape(3, V).astype(int), 1).T & 255 if col else None; q = (12 if col else 9)*V
        X = np.cumsum(back(b[q:q+I].astype(int) | b[q+I:q+2*I].astype(int) << 8 | b[q+2*I:q+3*I].astype(int) << 16)).reshape(-1, 3); lab = comps(P/12000, X); keep = [c for c in np.unique(lab) if (lab[X[:, 0]] == c).sum() > 20 or abs(P[lab == c][:, 0]).max() > .130*12000]
        X = X[np.isin(lab[X[:, 0]], keep)]; u, inv = np.unique(X.ravel(), return_inverse=True); X = inv.ravel(); P, N = P[u], N[u]; C = C[u] if col else None; V, I = len(P), len(X); d = lambda a: np.diff(a.astype(np.int64), axis=0, prepend=0); zz = lambda a: (a << 1) ^ (a >> 63)
        p = zz(((d(P)+32768) & 65535)-32768) & 65535; ix = zz(d(X)); by = [p.T & 255, p.T >> 8, d(N).T & 255]+([d(C).T & 255] if col else [])+[(ix >> s) & 255 for s in (0, 8, 16)]; out.append(b''.join(a.astype(np.uint8).tobytes() for a in by)); it[3], it[4] = V, I; print('tyreM', I//3)
h = json.dumps(H, separators=(',', ':')).encode(); open(f, 'wb').write(zlib.compress(len(h).to_bytes(4, 'little')+h+b''.join(out), 9))
