"""bake2.py имя | wheels: тени в вершинах для машины из cars/ или общего набора колёс"""
import sys, pickle, json, numpy as np, bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
nm = sys.argv[1]; rng = np.random.default_rng(1)
if nm == 'wheels': raw = [p for p in pickle.load(open('/tmp/lib.pkl', 'rb')) if p['lib'] == 'w']; raw = [dict(p, one=True, z='') for p in raw]; full = [p for p in raw if p['g'] in ('tyreS', 'brake', 'rim0')]; META = None
else: raw, META = pickle.load(open(f'/tmp/car_{nm}.pkl', 'rb')); full = [p for p in pickle.load(open('/tmp/car.pkl', 'rb'))]
skip = ('glass', 'lens', 'thread', 'mesh')
V, F, o = [], [], 0
for p in full:
    if p['k'] in skip: continue
    V.append(p['P']); F.append(p['T']+o); o += len(p['P'])
V, F = np.vstack(V), np.vstack(F); bvh = BVHTree.FromPolygons(V.tolist(), F.tolist())
K = 20; i = np.arange(K)+.5; ph = np.arccos(1-2*i/K); th = np.pi*(1+5**.5)*i; D = np.c_[np.cos(th)*np.sin(ph), np.sin(th)*np.sin(ph), np.cos(ph)]
def ao(P, N, far):
    r = np.ones(len(P))
    for j, (p, n) in enumerate(zip(P, N)):
        a = Vector(p+n*.003); h = 0; s = 0
        for d in D:
            v = d+n*1.02; L = (v@v)**.5
            if L < .05: continue
            hit = bvh.ray_cast(a, Vector(v/L), far); s += 1; h += 0 if hit[0] is None else max(0, 1-hit[3]/far)
        r[j] = 1-h/s
    return r
out, blob, at = [], [], 0
WXc = {}
for p in raw:
    sides = [1] if p.get('one') or p['g'] in WXc else [1, -1]
    if p['k'] in ('paint', 'glass', 'lens', 'head', 'stop', 'ambient', 'screen', 'dash', 'optic', 'turn', 'hoodp', 'roof', 'piano'): a = np.ones(len(p['P']))
    else:
        P = p['P']+(np.array([WXc[p['g']][0], .36, WXc[p['g']][1]]) if p['g'] in WXc else 0)
        a = ao(P, p['N'], .16 if p.get('z') != 'cab' else .30); a = .30+.70*a
    for s in sides:
        g = p['g'] if s > 0 else {'doorL': 'doorR'}.get(p['g'], p['g']); m = [s, 1, 1]; T = p['T'] if s > 0 else p['T'][:, ::-1]
        A = np.c_[p['P']*m, p['N']*m, np.clip(p['c']*a[:, None], 0, 1)].astype('<f4'); I = T.astype('<u4')
        out.append(dict(g=g, k=p['k'], z=p.get('z', ''), nm=p.get('nm', ''), v=len(A), i=int(I.size), at=at)); b = A.tobytes()+I.tobytes(); blob.append(b); at += len(b)
open(f'/tmp/car_{nm}.bin', 'wb').write(b''.join(blob)); json.dump(out, open(f'/tmp/car_{nm}.json', 'w')); print(len(out), 'деталей', sum(x['i'] for x in out)//3, 'треугольников')

if META:
    if META['plate'][2] is None: w = [p['P'] for p in raw if p['k'] in ('paint', 'paint2', 'soft') and p['g'] == 'body']; w = np.vstack(w); k = (abs(w[:, 1]-META['plate'][1]) < .05) & (w[:, 0] < .22); META['plate'] = (0, META['plate'][1], float(w[k, 2].min()))
    json.dump(META, open(f'/tmp/meta_{nm}.json', 'w'))
