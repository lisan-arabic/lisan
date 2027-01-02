"""python3 run_car.py имя [вариант,вариант] : машина + общий набор -> /tmp/car_<имя>.pkl (сырьё) и /tmp/car.pkl (просмотр)"""
import sys, pickle, importlib, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))+'/cars')
from auto import *
nm = sys.argv[1]; show = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else set(); C = importlib.import_module(nm); M, E = C.B.M, C.META; E['sty'] = getattr(C.B, 'meta_styles', [0])
pickle.dump((M.parts, E), open(f'/tmp/car_{nm}.pkl', 'wb')); from collections import Counter; c = Counter(); v = Counter()
for p in M.parts: (v if p['g'][:2] == 'v.' else c)[p['g'] if p['g'][:2] == 'v.' else p['k']] += len(p['T'])*(1 if p.get('one') else 2)
print(nm, 'кузов', sum(c.values()), 'тюнинг', sum(v.values()), dict(c))
def assemble(M, E, show=()):
    sel = {int(x.split('.')[0]): int(x.split('.')[1]) for x in show if x}
    def on(g):
        if g[:2] != 'v.': return True
        g, _, st = g.partition(':'); _, a, b = g.split('.')[:3]; a = int(a); n = sel.get(a, 0); n = 0 if (a, n) == (7, 3) else n
        return n == int(b) and (not st or str(sel.get(5, 0)) in st.split(','))
    out = Mesh(); out.parts = [dict(p) for p in M.parts if on(p['g'])]; out.mirror()
    lib = pickle.load(open('/tmp/lib.pkl', 'rb')); w = E['wheel']; cab = E['cab']
    for p in lib:
        g = p['g']
        if g in ('wheel',): continue
        if p['lib'] == 'w':
            if g not in (f"rim{w['rim']}", 'tyre'+w['tyre'], 'brake', 'calF', 'calR'): continue
            for z, x, wd, e in ([(w['wb'], w['xF'], w['wF'], 'F')]+[(q, w['xR'], w['wR'], 'R') for q in w.get('zs', [-w['wb']])]):
                if g[:3] == 'cal' and g[3] != e: continue
                s = w['r']/.36; x = x+(.032 if sel.get(9) else 0)
                for sd in (1, -1): q = dict(p); q['P'] = p['P']*[sd*wd/.262, s, s]+[sd*x, w['r']+E.get('wy', 0), z]; q['N'] = p['N']*[sd, 1, 1]; q['T'] = p['T'] if sd > 0 else p['T'][:, ::-1]; out.parts.append(q)
        elif p['lib'] == 'engine' and E.get('eng'):
            e = E['eng']; k = np.array([1, 1, 1] if e[3] else [-1, 1, -1]); eb = [x for x in lib if x['lib'] == 'engine']; lo = np.min([x['P'].min(0) for x in eb], 0); hi = np.max([x['P'].max(0) for x in eb], 0); sc = min(1, *(np.array(e[4])/(hi-lo))) if len(e) > 4 else 1; q = dict(p); q['P'] = p['P']*k*sc+np.array(e[:3])-sc*np.array([(lo[0]+hi[0])/2*k[0], lo[1], (lo[2]+hi[2])/2*k[2]]); q['N'] = p['N']*k; out.parts.append(q)
        elif p['lib'] in cab: d = cab[p['lib']]; q = dict(p); q['P'] = p['P']+np.array(d[:3]); out.parts.append(q)
    return out.parts
if __name__ == '__main__': pickle.dump(assemble(M, E, show), open('/tmp/car.pkl', 'wb'))
