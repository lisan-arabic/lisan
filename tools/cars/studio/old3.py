"""python3 old3.py файл.bin ... : перевести старые модели (Комета с салоном, колёса) в формат 3 без потерь формы."""
import sys, json, zlib, numpy as np
import mesh3
bk = lambda x: (x >> 1) ^ -(x & 1)
for f in sys.argv[1:]:
    z = open(f, 'rb').read(); raw = np.frombuffer(zlib.decompress(z), np.uint8); n = int.from_bytes(raw[:4].tobytes(), 'little'); H = json.loads(raw[4:4+n].tobytes()); at = 4+n
    if H.get('f'): print(f, 'уже переведён'); continue
    parts = []; nl = len(H['lods'])
    for l, lst in enumerate(H['lods']):
        for it in lst:
            g, k, zn, V, I, col = it[:6]; m = it[6] if len(it) > 6 else 0; b = raw[at:at+V*(12 if col else 9)+I*3]; at += len(b); u = lambda o: (np.cumsum(b[o:o+3*V].reshape(3, V).astype(int), 1) & 255).T
            x = b[:3*V].astype(int) | b[3*V:6*V].astype(int) << 8; P = np.cumsum(bk(x).reshape(3, V), 1); P = (((P+32768) & 65535)-32768).T/12000; N = ((u(6*V)+128) & 255)-128.; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; C = (u(9*V)/255.)**2 if col else np.full((V, 3), np.nan); q = (12 if col else 9)*V
            X = np.cumsum(bk(b[q:q+I].astype(int) | b[q+I:q+2*I].astype(int) << 8 | b[q+2*I:q+3*I].astype(int) << 16)).reshape(-1, 3)
            us = np.unique(X); mp = np.zeros(V, int); mp[us] = np.arange(len(us)); ls = [X[:0]]*nl; ls[l] = mp[X]; A = np.c_[P, N, C][us]
            if len(us): parts.append(dict(head=[g, [k if i == l else '' for i in range(nl)], zn, m & 1], fine=1 if k in ('paint', 'glass', 'roof', 'chrome', 'rim') else 0, A=A, lods=ls))
    assert at == len(raw); r = mesh3.encode(dict(nl=nl, q=12000, old=1, **{k: v for k, v in H.items() if k != 'lods'}), parts); open(f, 'wb').write(r); print(f, len(z), '->', len(r), 'заготовок', len(parts))
