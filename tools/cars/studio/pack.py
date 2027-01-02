"""python3 pack.py имя : тени в вершинах, три подробности, сжатие -> assets/c-<имя>.bin. Половина машины хранится один раз (знак m)."""
import sys, json, zlib, re, ctypes as ct, numpy as np, time
from asm import load, assemble
import rt, mesh3
L = ct.CDLL('/tmp/st_simp.so'); _p = lambda a: a.ctypes.data_as(ct.c_void_p)
SAME = set('hoodp roof paint paint2 glass lens head stop turn tyre rim disc caliper mesh screen dash ambient chrome alu metal optic'.split())
def kind(k, l):
    k = 'dash' if k == 'piano' else k
    if l == 0: return k if k in SAME or k in ('alc', 'leather') else 'soft'
    if l == 1: return {'alc': 'soft', 'leather': 'soft', 'alu': 'chrome', 'optic': 'chrome'}.get(k, k if k in SAME else 'soft')
    return {'alc': 'soft', 'leather': 'soft', 'alu': 'metal', 'chrome': 'metal', 'optic': 'metal', 'mesh': 'soft', 'ambient': '', 'lens': '', 'disc': 'metal'}.get(k, k if k in SAME else 'soft')
# доля треугольников и допустимая ошибка, м
R = [dict(paint=(.50, .00022), hoodp=(.50, .00022), roof=(.5, .0003), soft=(.25, .0015), paint2=(.50, .0006), leather=(.5, .001), alc=(.5, .001), glass=(.5, .0005), **{'def': (.70, .0004)}),
     dict(paint=(.20, .0018), hoodp=(.20, .0018), roof=(.2, .002), paint2=(.22, .003), soft=(.07, .006), alc=(.2, .004), leather=(.2, .004), alu=(.25, .002), metal=(.15, .004), head=(.4, .0015), stop=(.35, .0015), chrome=(.35, .0018), optic=(.2, .002), ambient=(.15, .003), caliper=(.25, .003), glass=(.3, .002), **{'def': (.35, .002)}),
     dict(paint=(.045, .012), hoodp=(.045, .012), roof=(.05, .012), paint2=(.05, .018), soft=(.02, .03), leather=(.05, .02), alc=(.03, .03), alu=(.03, .02), metal=(.03, .03), head=(.12, .006), stop=(.10, .006), turn=(.10, .006), chrome=(.06, .012), caliper=(.04, .02), glass=(.15, .008), dash=(.1, .01), **{'def': (.08, .02)})]
def simp(A, T, ratio, err, wa=2.):
    """A: (n,9) позиция, нормаль, цвет"""
    if ratio >= 1 or len(T) < 12: return T
    key = np.round(A[:, :3]*2e4).astype(np.int64); _, vp = np.unique(key, axis=0, return_inverse=True); vp = vp.ravel().astype(np.int32); n = vp.max()+1; P = np.zeros((n, 3)); P[vp] = A[:, :3]; f = np.ascontiguousarray(np.c_[A[:, 3:6], A[:, 6:9]*.7], np.float32); T = T[(vp[T[:, 0]] != vp[T[:, 1]]) & (vp[T[:, 1]] != vp[T[:, 2]]) & (vp[T[:, 0]] != vp[T[:, 2]])]; t = np.ascontiguousarray(T, np.int32).copy()
    m = L.simplify(_p(P), int(n), _p(f), 6, _p(vp), len(A), _p(t), len(t), max(4, int(len(t)*ratio)), ct.c_double(err), ct.c_double(wa)); return t[:m]
def weld(ps, lean):
    o = 0; A, T = [], []
    for p in ps: A.append(np.c_[p['P'], p['N'], np.clip(p['c']*p['ao'][:, None], 0, 1)]); T.append(p['T']+o); o += len(p['P'])
    A, T = np.vstack(A), np.vstack(T); k = np.round(np.c_[A[:, :3]*2e4, A[:, 3:6]*(20 if lean else 50)]).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); T = inv.ravel()[T]; return A[i], T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
FLAT = re.compile(r'^(paint|hoodp|roof|glass|lens|head|stop|turn|screen|dash|mesh)$')
FINE = re.compile('paint$|hoodp|roof|glass|chrome') # лак и стёкла: точная нормаль, иначе блик идёт зубцами

LAK = ('paint', 'hoodp', 'roof')
def walls(M):
    """Отбортовку панелей отделяем от фаски: внутри щели она станет чёрной, а фаска мягкой, иначе по стыку бежит светлый пунктир."""
    out = []
    for p in M.parts:
        n = len(p['P'])//4; out.append(p)
        if p['k'] in LAK and n > 2 and len(p['P']) == 4*n and np.array_equal(p['P'][n:2*n], p['P'][2*n:3*n]):
            T = p['T']; w = T.min(1) >= 2*n
            if w.any() and not w.all() and (T[~w].max(1) < 2*n).all(): p.update(T=T[~w], N=p['N'].copy()); q = {**p, 'k': 'wall', 'was': p['k'], 'T': T[w], 'of': p, 'n': n}; out.append(q)
    M.parts = out
def gaps(M):
    out = []; d = t = 0
    for p in M.parts:
        if p['k'] != 'wall': out.append(p); continue
        n = p['n']; a = (p['ao']-.3)/.7; v = (a[2*n:3*n]+a[3*n:])/2; dark = v[p['T'] % n].mean(1) < .42; f = p['of']; i = np.where(v < .5)[0]; f['N'][n+i] = (lambda x: x/np.linalg.norm(x, axis=1)[:, None])(f["N"][i]+.1*p['N'][2*n+i]); d += dark.sum(); t += len(dark)
        if dark.any(): out.append({**p, 'k': 'soft', 'nm': 'wall', 'T': p['T'][dark], 'c': np.full_like(p['c'], .01)})
        if (~dark).any(): out.append({**p, 'k': p['was'], 'T': p['T'][~dark], 'ao': np.ones(len(p['P']))})
    M.parts = out; return d, t

def pack(nm, log=True):
    t0 = time.time(); M, E = load(nm); walls(M); base = [p for p in assemble(M, E, set()) if p['k'] not in ('glass', 'lens', 'mesh')]
    def bvh(parts): o = 0; P, T = [], []; [(P.append(p['P']), T.append(p['T']+sum(map(len, P[:-1])))) for p in parts]; return rt.BVH(np.vstack(P), np.vstack(T))
    # кто закрывает свет: машина с этим вариантом
    scenes = {}
    for p in M.parts:
        g = p['g'].split(':')[0] if p['g'][:2] == 'v.' else ''; st = p['g'].split(':')[1] if ':' in p['g'] else ''
        sel = '' if not g else '.'.join(g.split('.')[1:3]); sel = ','.join([x for x in (sel, '5.'+st.split(',')[0] if st and st.split(',')[0] != '0' else '') if x]); key = sel if not sel.endswith('.0') else ''
        if p['k'] in ('paint', 'glass', 'lens', 'head', 'stop', 'ambient', 'screen', 'dash', 'optic', 'turn', 'hoodp', 'roof', 'piano'): p['ao'] = np.ones(len(p['P'])); continue
        scenes.setdefault(key, []).append(p)
    for key, ps in scenes.items():
        b = bvh([q for q in assemble(M, E, set(key.split(',')) if key else set()) if q['k'] not in ('glass', 'lens', 'mesh')])
        for cab in (0, 1):
            l = [p for p in ps if (p.get('z') == 'cab') == bool(cab)]
            if not l: continue
            a = b.ao(np.vstack([p['P'] for p in l]), np.vstack([p['N'] for p in l]), .30 if cab else .16, 24); o = 0
            for p in l: p['ao'] = .30+.70*a[o:o+len(p['P'])]; o += len(p['P'])
    piv = {k: list(v) for k, v in E['piv'].items()}; META = {k: v for k, v in E.items() if k not in ('piv', 'cab')}
    if META['plate'][2] is None: w = np.vstack([p['P'] for p in M.parts if p['k'] in ('paint', 'paint2', 'soft') and p['g'] in ('body', 'v.18.0')]); k = (abs(w[:, 1]-META['plate'][1]) < .05) & (w[:, 0] < .22) & (w[:, 2] < 0); META['plate'] = (0, META['plate'][1], float(w[k, 2].min()))
    gp = gaps(M); G = {}
    for p in M.parts:
        k = kind(p['k'], 0)
        if k: G.setdefault((p['g'], p['k'], p.get('z', ''), 0 if p.get('one') else 1, p.get('nm') if p.get('nm') in ('pocket', 'seal', 'wall') else 0, p.get('nm') == 'frit'), []).append(p)
    out = {}; stat = np.zeros((3, 2), int)
    for (g, ok, z, m, pk, fr), src in G.items():
        A, T0 = weld(src, 0); T, n0 = T0, len(T0); ls = []
        for l in range(3):
            k = kind(ok, l)
            if not k or l == 2 and (z == 'deep' or pk and src[0].get('nm') == 'seal' or fr): ls.append(T0[:0]); continue
            r, e = ((.5, .0008) if l == 0 else (.25, .004) if l == 1 else (.03, .05) if src[0].get('nm') == 'wall' else (.08, .02)) if pk else R[l].get(ok, R[l]['def'])
            T = simp(A, T, min(1, r*n0/max(1, len(T))), e, (18., 8., 1.)[l] if ok in ('paint', 'hoodp', 'roof') else (3., 1., .0)[l]); ls.append(T)
            stat[l, int(g[:2] == 'v.' and '.0' not in g[:6])] += len(T)*(2 if m else 1)
        ks = [kind(ok, l) for l in range(3)]; o = out.setdefault((g, ks[0], ks[1], ks[2], z, m), []); o.append((A, ls))
    parts = []
    for (g, *ks, z, m), L_ in out.items():
        of = np.cumsum([0]+[len(a) for a, _ in L_]); A = np.vstack([a for a, _ in L_]).copy(); lods = [np.vstack([t[l]+o for (_, t), o in zip(L_, of)]) for l in range(3)]; u = np.unique(np.concatenate([t.ravel() for t in lods]))
        if not len(u): continue
        mp = np.zeros(len(A), int); mp[u] = np.arange(len(u)); A = A[u]; lods = [mp[t] for t in lods]; flat = all(FLAT.match(k) for k in ks if k)
        if flat: A[:, 6:] = np.nan
        parts.append(dict(head=[g, ks[0] if ks[0] == ks[1] == ks[2] else ks, z, m], fine=1 if FINE.match(ks[0]) else 0, A=A, lods=lods))
    z = mesh3.encode(dict(nl=3, q=8000, piv=piv, meta=META), parts); open(f'../../../assets/c-{nm}.bin', 'wb').write(z); log and print(nm, 'щели', *gp, 'заводская/тюнинг по подробностям', [(int(a), int(b)) for a, b in stat], 'байт', len(z), f'{time.time()-t0:.1f} с')
if __name__ == '__main__': [pack(n) for n in sys.argv[1:]]
