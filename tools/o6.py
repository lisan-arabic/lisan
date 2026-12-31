import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
i=p.t.index('          ? 0\n          : ti\n            ? 1\n            : 2,'); p.t=p.t[:i]+p.t[i:].replace('ti\n            ? 1\n','ti\n            ? 0\n',1)
p.r(': !H.gq && Ee > 0 && Bm(Ee - 1, !0);',': !H.gq && Ee > 0 && ((H.nq = 1), (H.aq = Ee - 1), fe(), Yr < 30 && Bm(Ee - 1));')
p.r('''        Yr > 57 &&
          ++Nu > 16 &&''','''        Yr > 57 && ++Nu > 60 && !H.gq && !Ee && !H.aq && !H.nq && ui > so() - 0.05 &&
          ((H.aq = 1), fe()),
        Yr > 57 &&
          Nu > 16 &&''')
p.r('''    Nn && (releaseVehicle(Nn), (Nn = null)),
    oo(n),''','''    Nn && (releaseVehicle(Nn), (Nn = null)),
    // Качество меняется между заездами: посреди гонки это дало бы рывок.
    !H.gq && !window.__noadapt && Qp() !== Ee && Bm(Qp()),
    oo(n),''')
p.save()
