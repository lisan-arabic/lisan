import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('new Jt(0.075, 0.09, 1.35, 7).translate(0, 0.5, 0),','new Jt(0.075, 0.09, 1.35, 7).scale(1, 1, 0.25).translate(0, 0.5, 0),')
p.cut('          mat = Sl(rn, !1, e.snow),','          o3 = new ze();','          mat = rn(\n            new ye({\n              color: e.snow ? "#a39a90" : "#a08463",\n              map: mountainMaps.bark,\n              roughness: 0.95,\n            }),\n          ),\n')
p.save()
