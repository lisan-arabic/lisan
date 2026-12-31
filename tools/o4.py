import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('const AMB = 1.7;','const AMB = 2,\n  ambGrey = new Bt();')
p.r('''      .multiplyScalar(te.environmentIntensity * AMB),''','''      .lerp(
        ambGrey.setScalar((s.a.value.g + s.b.value.g + s.b.value.b) / 3),
        0.3,
      )
      .multiplyScalar(te.environmentIntensity * AMB),''')
p.r('    MM());','    (!ti || mapSkip++ % 3 == 0) && MM());')
p.r('function MM() {','let mapSkip = 0;\nfunction MM() {')
p.save()
import re
f='release.json';print(open(f).read()[:900])
