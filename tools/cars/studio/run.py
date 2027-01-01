import sys, pickle
from exterior import *
from body import _q, _L
if len(sys.argv) > 1 and sys.argv[1] not in ('', '-'):
    for m_ in sys.argv[1].split(','): exec(open(m_+'.py').read())
if 'SECT' in globals():
    S_ = SECT+[('end', len(M.parts))]
    for (n_, a_), (_, b_) in zip(S_, S_[1:]):
        for p in M.parts[a_:b_]:
            if p['g'] != 'body': continue
            if n_ in ('console', 'dash', 'seat', 'nitro', 'lever', 'pedals', 'steer'): p['g'] = 'cab'
            if n_ == 'mirror': p['g'] = 'cabm'
            if n_ == 'engine' and p['P'][:, 2].min() > -1.9: p['g'] = 'eng'
RAW = [dict(p) for p in M.parts]
pickle.dump(RAW, open('/tmp/raw.pkl', 'wb'))
M.mirror(skip=('wheelF', 'wheelR', 'calF', 'calR'))
new = []
for p in M.parts:
    if p['g'] in ('wheelF', 'wheelR', 'calF', 'calR'):
        for s_ in (1, -1):
            q = dict(p); q['P'] = p['P']*[s_, 1, 1]+[s_*WX[p['g']], WR, ZF if p['g'][-1] == 'F' else ZR]; q['N'] = p['N']*[s_, 1, 1]; q['T'] = p['T'] if s_ > 0 else p['T'][:, ::-1]; new.append(q)
    else: new.append(p)
M.parts = new; pickle.dump(M.parts, open('/tmp/car.pkl', 'wb'))
from collections import Counter
c = Counter()
for p in M.parts: c[p['k']] += len(p['T'])
print(M.tris(), dict(c))
