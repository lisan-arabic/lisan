"""python3 check.py имя ... : замена деталей не портит машину. Все сочетания мест на готовом файле assets/c-<имя>.bin"""
import sys, json, zlib, itertools, numpy as np, time
import rt, mesh3
from asm import load
def decode(nm, l):
    h = mesh3.decode(open(f'../../../assets/c-{nm}.bin', 'rb').read(), l); out = []
    for o in h['out']:
        g, k, z, m = o['head']; k = k if isinstance(k, str) else k[l]
        if not k or not len(o['T']): continue
        w, _, on = g.partition(':'); f = w.split('.') if w[:2] == 'v.' else None; it = dict(s=int(f[1]) if f else 0, n=int(f[2]) if f else 0, on=[int(a) for a in on.split(',')] if on else None, k=k, z=z, P=o['P'], T=o['T'], N=o['N']); out.append(it)
        if m: out.append({**it, 'P': o['P']*[-1, 1, 1], 'N': o['N']*[-1, 1, 1], 'T': o['T'][:, ::-1]})
    return h, out
def rays(h, step=.016):
    O, D = [], []; B = 3.2
    for d in [(0, 0, -1), (0, 0, 1), (-1, 0, 0), (1, 0, 0), (0, -1, 0), (-1, -.25, -1), (-1, -.25, 1), (1, -.25, -1), (1, -.25, 1), (-.4, -.15, -1), (-.4, -.15, 1), (-1, -.8, -.3), (0, -.5, -1), (0, -.5, 1), (-1, -.05, -.5), (-1, -.05, .5)]:
        d = np.array(d, float); d /= np.linalg.norm(d); u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(u, d); a, b = np.meshgrid(np.arange(-3.4, 3.4, step), np.arange(-1.7, 1.7, step)); p = np.array([0, .8, 0])-d*6+a.reshape(-1, 1)*u+b.reshape(-1, 1)*v; O.append(p); D.append(np.broadcast_to(d, p.shape))
    return np.vstack(O), np.vstack(D)
SKIN = ('paint', 'hoodp', 'roof', 'paint2')
def cast(items, O, D):
    o = 0; P, T, sk = [], [], []
    for i in items: P.append(i['P']); T.append(i['T']+o); o += len(i['P']); sk.append(np.full(len(i['T']), i['k'] in SKIN))
    P, T, sk = np.vstack(P), np.vstack(T), np.concatenate(sk); t, i = rt.BVH(P, T).cast(O, D, 50.); n = np.cross(P[T[:, 1]]-P[T[:, 0]], P[T[:, 2]]-P[T[:, 0]]); hit = i >= 0; back = np.zeros(len(t), bool); back[hit] = (np.einsum('ij,ij->i', n[i[hit]], D[hit]) > 0) & sk[i[hit]]; t = np.where(hit, t, 99.); return t.astype(np.float32), back
def comps(P, T):
    """куски детали: вершины сварены, номера кусков"""
    _, inv = np.unique(np.round(P*2000).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); T = inv[T]; lab = np.arange(inv.max()+1)
    while True:
        m = lab[T].min(1); new = lab.copy(); np.minimum.at(new, T.ravel(), np.repeat(m, 3)); new = new[new]
        if (new == lab).all(): break
        lab = new
    return lab[inv]
def cross(b, P, T):
    """рёбра куска протыкают опору: он в неё вставлен"""
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); d = P[e[:, 1]]-P[e[:, 0]]; l = np.linalg.norm(d, axis=1); k = l > 1e-4
    if not k.any(): return False
    t, i = b.cast(P[e[k, 0]], d[k]/l[k, None], 50.); return bool(((i >= 0) & (t < l[k])).any())
def check(nm, lods=(0, 1)):
    t0 = time.time(); bad = []; h = None
    for l in lods:
        h, it = decode(nm, l); W = h['meta']['wheel']; sty = h['meta']['sty']; O, D = rays(h, .016 if l == 0 else .02); inside = (np.abs(O+D*6)[:, 0] < 3)
        keys = sorted({(i['s'], i['n'], tuple(i['on'] or ())) for i in it}); res = {}
        for k in keys: res[k] = cast([i for i in it if (i['s'], i['n'], tuple(i['on'] or ())) == k and i['k'] not in ('glass', 'lens')], O, D)
        base = res[(0, 0, ())]; use = np.minimum.reduce([r[0] for r in res.values()]) < 90; use &= True; res = {k: (a[use], b[use]) for k, (a, b) in res.items()}; base = res[(0, 0, ())]
        slots = sorted({k[0] for k in keys}-{0, 5}); opts = {s: sorted({k[1] for k in keys if k[0] == s} | ({0} if s in (8, 9, 19) else set())) for s in slots}; total = 0; worst = (0, None); ref = {}
        for st in sty:
            def lay(s, n):
                ls = [res[k] for k in keys if k[0] == s and k[1] == n and (not k[2] or st in k[2])]
                if not ls: return None
                a, b = ls[0]
                for c, d in ls[1:]: m = c < a; a = np.where(m, c, a); b = np.where(m, d, b)
                return a, b
            L0 = [x for x in (base, lay(5, st)) if x]; a0, b0 = L0[0]
            for c, d in L0[1:]: m = c < a0; a0 = np.where(m, c, a0); b0 = np.where(m, d, b0)
            # дырка: первым виден изнанкой кузов. Видна только там, где её не закрывает другая деталь, поэтому считаем по всем сочетаниям рекурсией с общим началом
            lays = {s: [(n, lay(s, n)) for n in opts[s]] for s in slots}; order = sorted(slots, key=lambda s: len(opts[s])); act = None
            cand = b0.copy()
            for s in slots:
                for n, x in lays[s]:
                    if x is not None: cand |= x[1]
            idx = np.where(cand)[0]; A0, B0 = a0[idx], b0[idx]; lc = {s: [(n, None if x is None else (x[0][idx], x[1][idx])) for n, x in lays[s]] for s in slots}
            def go(i, a, b, sel):
                nonlocal total, worst
                if i == len(order):
                    c = int((b & (a < 90)).sum()); total += 1; ref.setdefault(st, c) if not any(sel) else None
                    if c > worst[0]: worst = (c, (st, dict(zip(order, sel))))
                    return
                for n, x in lc[order[i]]:
                    if x is None: go(i+1, a, b, sel+(n,))
                    else: m = x[0] < a; go(i+1, np.where(m, x[0], a), np.where(m, x[1], b), sel+(n,))
            go(0, A0, B0, ())
        nr = int(use.sum()); print(f'{nm} подробность {l}: сочетаний {total}, лучей по машине {nr}, изнанка видна: заводская {max(ref.values())}, худшее {worst[0]} ({worst[0]/nr*1e4:.1f} на 10 000) {worst[1]}')
        if (worst[0]-max(ref.values()))/nr > .0004 or worst[0]/nr > .006: bad.append(('дырка', l, worst))
    # крепление, колёса, дорога: по подробности 0
    h, it = decode(nm, 0); W = h['meta']['wheel']
    def grp(s, n, st): return [i for i in it if i['s'] == s and i['n'] == n and (i['on'] is None or st in i['on'])]
    for st in sty:
        fixed = [i for i in it if i['s'] == 0 and i['z'] != 'cab']+grp(5, st, st); S0 = {s: grp(s, 0, st) for s in (6, 7, 17, 18)}
        for s in slots:
            for n in opts[s]:
                g = grp(s, n, st)
                if not g: continue
                P = np.vstack([i['P'] for i in g]); T = np.vstack([i['T']+sum(len(j['P']) for j in g[:a]) for a, i in enumerate(g)]); sup = fixed+[i for q, x in S0.items() if q != s for i in x]; o = 0; SP, ST = [], []
                for i in sup: SP.append(i['P']); ST.append(i['T']+o); o += len(i['P'])
                SP = np.vstack(SP); b = rt.BVH(SP, np.vstack(ST)); lab = comps(P, T); ds = b.dist(P, .05); near = lambda c: ds[lab == c].min() < .008 or (lambda lo, hi, Tk: (lambda q: len(q) and rt.BVH(P, Tk).dist(q, .05).min() < .008)(SP[((SP > lo) & (SP < hi)).all(1)]))(P[lab == c].min(0)-.01, P[lab == c].max(0)+.01, T[lab[T[:, 0]] == c]); ok = {c for c in np.unique(lab) if near(c) or cross(b, P, T[lab[T[:, 0]] == c])}; todo = [c for c in np.unique(lab) if c not in ok]
                while todo and ok: # держится за соседний кусок
                    m = np.isin(lab, list(ok)); tk = m[T].all(1); bb = rt.BVH(P, T[tk]); d2 = bb.dist(P, .05); add = [c for c in todo if d2[lab == c].min() < .008 or rt.BVH(P, T[lab[T[:, 0]] == c]).dist(P[m], .05).min() < .008 or cross(bb, P, T[lab[T[:, 0]] == c])]
                    if not add: break
                    ok |= set(add); todo = [c for c in todo if c not in add]
                if todo: bad.append(('висит', st, f'{s}.{n}', [np.round(P[lab == c].mean(0), 2).tolist() for c in todo][:3], len(todo)))
                # колёса с поворотом и ходом подвески
                for wide in (0, .032):
                    for ax, x, w, z0 in [(1, W['xF'], W['wF'], W['wb'])]+[(-1, W['xR'], W['wR'], q) for q in W.get('zs', [-W['wb']])]:
                        for an in ((-24, 0, 24) if ax > 0 else (0,)):
                            for up in (0, .035):
                                c, q = np.cos(np.radians(an)), np.sin(np.radians(an)); dx, dz = P[:, 0]-x-wide, P[:, 2]-z0; lx, lz = dx*c-dz*q, dx*q+dz*c; r = np.hypot(lz, P[:, 1]-W['r']-up); k = (np.abs(lx) < w/2-.006) & (r < W['r']-.006)
                                if k.any() and s != 9 and not (wide == 0 and False): bad.append(('задевает колесо', st, f'{s}.{n}', an, up, wide, int(k.sum()), np.round(P[k].mean(0), 2).tolist()))
                if s in (6, 17, 18, 14) and P[:, 1].min() < .05: bad.append(('ниже дороги', f'{s}.{n}', float(P[:, 1].min())))
    import door # открытая дверь: в проёме пусто, у всех кузовов, подробностей и с обеих сторон
    for st in sorted({a for i in door.load(nm, 0)[1] for a in (i['on'] or ([int(i['g'].split('.')[2])] if i['g'][:4] == 'v.5.' else [0]))}):
        for l in (0, 1, 2): f = door.bar(nm, l, st); bad += [('вдоль подоконника', st, l, f)] if f[0] > .4 else []; bad += [('балка в проёме двери', st, l, d, b, L[0]) for d, n, b, L in door.check(nm, l, st) if b > 60]
    print(f'  {nm}: замечаний {len(bad)}, {time.time()-t0:.0f} с'); [print('   ', b) for b in bad[:14]]; return bad
if __name__ == '__main__': sys.exit(1 if any([check(n) for n in sys.argv[1:]]) else 0)
