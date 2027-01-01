"""python3 run_car.py имя [вариант,вариант] : машина + общий набор -> /tmp/car_<имя>.pkl (сырьё) и /tmp/car.pkl (просмотр)"""
import sys, pickle, importlib, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))+'/cars')
from auto import *
nm = sys.argv[1]; show = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else set(); C = importlib.import_module(nm); M, E = C.B.M, C.META
pickle.dump((M.parts, E), open(f'/tmp/car_{nm}.pkl', 'wb')); from collections import Counter; c = Counter(); v = Counter()
for p in M.parts: (v if p['g'][:2] == 'v.' else c)[p['g'] if p['g'][:2] == 'v.' else p['k']] += len(p['T'])*(1 if p.get('one') else 2)
print(nm, 'кузов', sum(c.values()), 'тюнинг', sum(v.values()), dict(c))
out = Mesh(); out.parts = [dict(p) for p in M.parts if p['g'][:2] != 'v.' or p['g'] in show or (p['g'].endswith('.0') and not any(s.startswith(p['g'][:-1]) for s in show))]; out.mirror()
lib = pickle.load(open('/tmp/lib.pkl', 'rb')); w = E['wheel']; cab = E['cab']
for p in lib:
    g = p['g']
    if g in ('wheel',): continue
    if p['lib'] == 'w':
        if g not in (f"rim{w['rim']}", 'tyre'+w['tyre'], 'brake', 'calF', 'calR'): continue
        for z, x, wd, e in ((w['wb'], w['xF'], w['wF'], 'F'), (-w['wb'], w['xR'], w['wR'], 'R')):
            if g[:3] == 'cal' and g[3] != e: continue
            s = w['r']/.36
            for sd in (1, -1): q = dict(p); q['P'] = p['P']*[sd*wd/.262, s, s]+[sd*x, w['r']+E.get('wy', 0), z]; q['N'] = p['N']*[sd, 1, 1]; q['T'] = p['T'] if sd > 0 else p['T'][:, ::-1]; out.parts.append(q)
    elif p['lib'] == 'engine' and E.get('eng'): q = dict(p); q['P'] = p['P']*[-1, 1, -1]+np.array(E['eng']); q['N'] = p['N']*[-1, 1, -1]; out.parts.append(q)
    elif p['lib'] in cab: d = cab[p['lib']]; q = dict(p); q['P'] = p['P']+np.array(d[:3]); out.parts.append(q)
pickle.dump(out.parts, open('/tmp/car.pkl', 'wb'))
