"""Кисть: оси сгибания, нормаль ладони, толщина фаланг, пределы суставов."""
import numpy as np
unit = lambda v: v/np.linalg.norm(v)
LIM = {1: [(-25, 45), (0, 55), (0, 80)], 2: [(-10, 90), (0, 110), (0, 75)], 3: [(-10, 90), (0, 110), (0, 75)], 4: [(-10, 90), (0, 115), (0, 75)], 5: [(-10, 95), (0, 110), (0, 75)]}
def rig(bones, P, W):
    """-> dict на сторону: palm (нормаль ладони), across (мизинец->указательный), пальцы с осями и радиусами"""
    ix = {b['name']: i for i, b in enumerate(bones)}; out = {}
    for s in 'LR':
        H = lambda n: bones[ix[f'{n}.{s}']]['head']; w = H('wrist'); m2, m5 = H('finger2-1'), H('finger5-1'); mid = H('finger3-1'); across = unit(m2-m5); fwd = unit(mid-w); palm = unit(np.cross(fwd, across))
        # ладонь смотрит туда, куда сгибаются пальцы: кончики в покое уже чуть согнуты
        bend = sum((bones[ix[f'finger{f}-3.{s}']]['tail']-H(f'finger{f}-1'))@palm-np.linalg.norm(bones[ix[f'finger{f}-3.{s}']]['tail']-H(f'finger{f}-1'))*(unit(H(f'finger{f}-2')-H(f'finger{f}-1'))@palm) for f in (2, 3, 4, 5))
        if bend < 0: palm = -palm
        across = unit(across-fwd*(across@fwd)); fin = {}
        for f in range(1, 6):
            js = []
            for j in range(1, 4):
                b = bones[ix[f'finger{f}-{j}.{s}']]; d = unit(b['tail']-b['head']); L = np.linalg.norm(b['tail']-b['head'])
                v = np.where(W[:, ix[b['name']]] > .6)[0]; r = P[v]-b['head']; t = r@d; k = (t > .2*L) & (t < .8*L); rad = np.linalg.norm(r-np.outer(t, d), axis=1)[k]
                ax = unit(np.cross(d, palm)) if f > 1 else unit(np.cross(d, unit(palm*.35+across*-.94))) # большой палец сгибается поперёк ладони
                js.append(dict(axis=ax.tolist(), r=float(np.median(rad)) if len(rad) else .008, lim=LIM[f][j-1]))
            fin[f] = js
        out[s] = dict(palm=palm.tolist(), across=across.tolist(), fwd=fwd.tolist(), fingers=fin)
    return out
