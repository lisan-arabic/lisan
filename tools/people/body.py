"""Тело MakeHuman (CC0) и сеточные операции на одном numpy, без scipy.
Скелет 74 кости общий с водителем (assets/21.bin) и навыком human-character-motion."""
import os, sys, json, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); SK = ROOT+'/.claude/skills/human-character-motion/'
sys.path.insert(0, SK+'scripts')
import skeleton_builder as sb, hand_rig
Z = np.load(SK+'data/base.npz')
unit = lambda v: v/np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def figure(sex='male', muscle=.68, weight=.5, height=1.8, race='caucasian'):
    def tri(x): x = np.clip(x, 0, 1); return {'min': max(0, 1-2*x), 'average': 1-abs(2*x-1), 'max': max(0, 2*x-1)}
    P = Z['V'].astype(float)+Z[f'T_{sex}-{race}']; mu, we = tri(muscle), tri(weight)
    for a, x in mu.items():
        for b, y in we.items():
            if x*y > 1e-4: P = P+Z[f'T_{sex}-{a}-{b}']*x*y
    u = np.unique(Z['F']); P /= 10; P *= height/np.ptp(P[u, 1]); P[:, 1] -= P[u, 1].min(); return P
def acc(i, v, n):
    v = np.asarray(v, float); o = np.zeros((n,)+v.shape[1:])
    if v.ndim == 1: return np.bincount(i, v, n)
    for k in range(v.shape[1]): o[:, k] = np.bincount(i, v[:, k], n)
    return o
def normals(P, F):
    a, b, c, d = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]], P[F[:, 3]]; f = np.cross(c-a, d-b); return unit(sum(acc(F[:, k], f, len(P)) for k in range(4)))
def edges(F):
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2); return np.unique(np.sort(e, 1), axis=0)
def smooth(P, F, mask, it=10, k=.5):
    e = edges(F); e = e[e[:, 0] != e[:, 1]]; i = np.r_[e[:, 0], e[:, 1]]; j = np.r_[e[:, 1], e[:, 0]]; d = np.maximum(np.bincount(i, minlength=len(P)), 1); P = P.copy(); has = np.bincount(i, minlength=len(P)) > 0; m = np.broadcast_to(mask, (len(P),))*k*has; one = P.ndim == 1
    for _ in range(it): q = acc(i, P[j], len(P)); q = q/(d if one else d[:, None]); P += (q-P)*(m if one else m[:, None])
    return P
def subdivide(F, *X):
    """Кэтмулл-Кларк один раз для любых величин по вершинам"""
    n = len(X[0]); m = len(F); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); ne = len(u); fi = np.repeat(np.arange(m), 4); cnt = np.bincount(inv, minlength=ne)
    val = np.bincount(F.ravel(), minlength=n); k = np.maximum(val, 1); ve = np.maximum(np.bincount(u.ravel(), minlength=n), 1); bd = np.zeros(n, bool); be = cnt == 1; bd[u[be].ravel()] = True; out = []
    for x in X:
        one = x.ndim == 1; x = np.asarray(x, float).reshape(n, -1); fp = x[F].mean(1); mid = x[u].mean(1); ef = acc(inv, fp[fi], ne)/cnt[:, None]; E = np.where((cnt == 2)[:, None], (mid+ef)/2, mid)
        vf = acc(F.ravel(), fp[fi], n); vm = acc(u.ravel(), np.repeat(mid, 2, 0), n); V = vf/(k*k)[:, None]+2*vm/(k*ve)[:, None]+x*((k-3)/k)[:, None]
        bn = np.maximum(np.bincount(u[be].ravel(), minlength=n), 1); Vb = acc(u[be].ravel(), np.repeat(mid[be], 2, 0), n)*.5/bn[:, None]+x*.5; V = np.where(bd[:, None], Vb, V); V = np.where((val == 0)[:, None], x, V); r = np.vstack([V, E, fp]); out.append(r[:, 0] if one else r)
    ei = inv.reshape(m, 4)+n; f = np.arange(m)+n+ne; G = np.concatenate([np.stack([F[:, q], ei[:, q], f, ei[:, (q-1) % 4]], 1) for q in range(4)]); return (G, *out)
rng = np.random.default_rng(7); _h = rng.random((64, 64, 64))
def noise(p):
    i = np.floor(p).astype(int); f = p-i; f = f*f*(3-2*f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o+_h[(i[:, 0]+a) % 64, (i[:, 1]+b) % 64, (i[:, 2]+c) % 64]*np.where(a, f[:, 0], 1-f[:, 0])*np.where(b, f[:, 1], 1-f[:, 1])*np.where(c, f[:, 2], 1-f[:, 2])
    return o
def hull(q):
    q = q[np.lexsort((q[:, 1], q[:, 0]))]; c = lambda o, a, b: (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    def half(s):
        h = []
        for p in s:
            while len(h) > 1 and c(h[-2], h[-1], p) <= 0: h.pop()
            h.append(p)
        return h[:-1]
    return np.array(half(q)+half(q[::-1]))
def nearest(P, Q, k=4):
    o = np.empty((len(Q), k), int)
    for a in range(0, len(Q), 400): d = ((Q[a:a+400, None]-P[None])**2).sum(-1); o[a:a+400] = np.argpartition(d, k, 1)[:, :k]
    return o
class Body:
    def __init__(s, **kw):
        s.P = figure(**kw); s.F = Z['F']; s.bones, _, _, s.M = sb.build(Z, s.P); s.ix = {b['name']: i for i, b in enumerate(s.bones)}; s.un = np.unique(s.F); s.N = normals(s.P, s.F)
    def H(s, n): return np.array(s.bones[s.ix[n]]['head'])
    def col(s, *n): return sum(s.M[:, s.ix[a]] for a in n)
    def nearW(s, Q, k=4): return s.M[s.un[nearest(s.P[s.un], Q, k)]].mean(1)
