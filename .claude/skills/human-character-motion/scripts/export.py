"""python3 export.py /tmp/man.pkl : AO в вершинах и выгрузка /tmp/man.bin, /tmp/man.json"""
import sys, pickle, json, numpy as np, bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
D = pickle.load(open(sys.argv[1], 'rb')); out, blob, at = [], [], 0
P = np.vstack([p['P'] for p in D['parts']]); o = 0; T = []
for p in D['parts']: T.append(p['T']+o); o += len(p['P'])
bv = BVHTree.FromPolygons(P.tolist(), np.vstack(T).tolist()); K = 12; i = np.arange(K)+.5; ph = np.arccos(1-2*i/K); th = np.pi*(1+5**.5)*i; S = np.c_[np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)]
for p in D['parts']:
    a = np.ones(len(p['P']))
    if p['k'] not in ('vis',) and len(a) < 40000:
        for j, (q, n) in enumerate(zip(p['P'], p['N'])):
            h = 0
            for d in S:
                v = d+n*1.05; L = (v@v)**.5
                if L < .08: continue
                r = bv.ray_cast(Vector(q+n*.0025), Vector(v/L), .07); h += 0 if r[0] is None else 1-r[3]/.07
            a[j] = 1-.75*h/K
    C = p['C'].copy(); C[:, 0] *= a; A = np.c_[p['P'], p['N'], np.clip(C, 0, 1)].astype('<f4'); w = np.round(p['W']*255).astype(int); w[:, 0] += 255-w.sum(1); b = A.tobytes()+w.astype('u1').tobytes()+p['I'].astype('u1').tobytes()+p['T'].astype('<u4').tobytes(); b += b'\0'*(-len(b) % 4)
    hd = [j for j, b in enumerate(D['bones']) if b['name'] in ('head', 'neck03', 'neck02')]; out.append(dict(h=int(p['k'] in ('hel', 'vis') or np.isin(p['I'][:, 0], hd).mean() > .6), k=p['k'], v=len(A), i=int(p['T'].size), at=at)); blob.append(b); at += len(b)
r5 = lambda v: [round(float(x), 5) for x in v]
json.dump(dict(parts=out, bones=[dict(name=b['name'], parent=b['parent'], head=r5(b['head']), tail=r5(b['tail'])) for b in D['bones']], hands=D['hands'], sole=.004), open('/tmp/man.json', 'w')); open('/tmp/man.bin', 'wb').write(b''.join(blob)); print(len(out), at)
