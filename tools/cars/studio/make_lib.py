"""общий набор: салон «Кометы» по разделам + колёса -> /tmp/lib.pkl"""
import pickle
from exterior import *
from body import _q, _L
n0 = len(M.parts); exec(open('details.py').read()); n0 = len(M.parts); exec(open('interior.py').read())
import wheels; out = []; S = SECT+[('end', len(M.parts))]; MAP = dict(console='console', dash='dash', seat='seat', steer='steer', pedals='steer', lever='console', nitro='dash', mirror='mirror', engine='engine')
for (n, a), (_, b) in zip(S, S[1:]):
    if n not in MAP: continue
    m = Mesh(); m.parts = [dict(p) for p in M.parts[a:b] if n != 'engine' or p['P'][:, 2].min() > -1.9]; m.mirror()
    for p in m.parts: p['lib'] = MAP[n]; out.append(p)
for p in wheels.build().parts: p['lib'] = 'w'; out.append(p)
pickle.dump(out, open('/tmp/lib.pkl', 'wb')); from collections import Counter; c = Counter()
for p in out: c[p['lib']+(':'+p['g'] if p['lib'] == 'w' else '')] += len(p['T'])
print(dict(c))
