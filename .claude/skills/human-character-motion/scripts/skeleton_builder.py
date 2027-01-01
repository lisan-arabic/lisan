"""Скелет: 74 рабочие кости из 163, суставы по вершинам-меткам, веса лишних костей уходят родителю."""
import json, numpy as np
SIDE = ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist']+[f'metacarpal{i}' for i in range(1, 5)]+[f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)]
LEG = ['upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe']
MID = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head']
BONES = MID+[f'{b}.{s}' for s in 'LR' for b in SIDE+LEG]
def build(npz, P):
    """P: вершины после изменения фигуры. Возвращает bones[], веса (n,4), индексы (n,4)."""
    sk = json.loads(str(npz['skel'])); wt = json.loads(str(npz['weights'])); J = {k: P[v].mean(0) for k, v in sk['joints'].items()}; B = sk['bones']
    def up(b): # ближайшая оставленная кость
        if b.startswith('toe'): return 'toe.'+b[-1]
        while b not in BONES:
            b = B[b]['parent']
            if b is None: return 'root'
        return b
    out = []
    for b in BONES:
        if b.startswith('toe'): h = np.mean([J[f'toe{i}-1.{b[-1]}____head'] for i in range(1, 6)], 0); t = np.mean([J[f'toe{i}-{2 if i == 1 else 3}.{b[-1]}____tail'] for i in range(1, 6)], 0); par = 'foot.'+b[-1]
        else: h, t = J[B[b]['head']], J[B[b]['tail']]; par = B[b]['parent']; par = up(par) if par else None
        out.append(dict(name=b, parent=BONES.index(par) if par else -1, head=h, tail=t))
    M = np.zeros((len(P), len(BONES)), 'f4')
    for b, l in wt.items():
        k = BONES.index(up(b))
        for v, w in l: M[v, k] += w
    i = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, i, 1); s = w.sum(1, keepdims=True); w = np.where(s > 0, w/np.maximum(s, 1e-9), [1, 0, 0, 0])
    return out, w, i, M
