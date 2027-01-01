"""Один раз: данные MakeHuman (CC0) -> data/base.npz. python3 import_base.py папка_makehuman"""
import sys, json, numpy as np, os, glob
src = sys.argv[1]+'/makehuman/data/'; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data/base.npz')
V, F, g, grp = [], [], '', []
for l in open(src+'3dobjs/base.obj'):
    if l.startswith('v '): V.append(list(map(float, l.split()[1:4])))
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g == 'body':
        q = [int(x.split('/')[0])-1 for x in l.split()[1:]]; F.append(q if len(q) == 4 else q+[q[2]])
V, F = np.array(V, 'f4'), np.array(F, 'i4')
T = {}
def tgt(name, f):
    d = np.zeros_like(V)
    for l in open(f):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): d[int(p[0])] = list(map(float, p[1:]))
    T[name] = d.astype('f2')
m = src+'targets/macrodetails/'
for sex in ('male', 'female'):
    for mu in ('min', 'average', 'max'):
        for we in ('min', 'average', 'max'): tgt(f'{sex}-{mu}-{we}', f'{m}universal-{sex}-young-{mu}muscle-{we}weight.target')
    for r in ('caucasian', 'asian', 'african'): tgt(f'{sex}-{r}', f'{m}{r}-{sex}-young.target')
S = json.load(open(src+'rigs/default.mhskel')); W = json.load(open(src+'rigs/default_weights.mhw'))['weights']
np.savez_compressed(out, V=V, F=F, skel=json.dumps(dict(bones=S['bones'], joints=S['joints'])), weights=json.dumps(W), **{'T_'+k: v for k, v in T.items()})
print(len(V), len(F), list(T), os.path.getsize(out))
