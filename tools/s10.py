import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# обивка стоек изнутри
p.r('    // Чёрный уплотнитель: откос проёма и тонкий кант.','''    if (!s)
      patch(
        _,
        N,
        1,
        (u, t) => {
          const [i, o] = rows[Math.round(u * N)];
          return at(lerp(i[0], o[0], t), lerp(i[1], o[1], t), -0.015);
        },
        !flip,
      );
    // Чёрный уплотнитель: откос проёма и тонкий кант.''')
p.r('        anchor[2] - 0.058,','        anchor[2] - 0.074,')
# торпедо скруглённое
p.r('  const pad = (X, Y, Z, w, h, len, tilt = 0) => {','  const pad = (X, Y, Z, w, h, len, tilt = 0, bin = _) => {')
p.r('    _.push(g.rotateX(tilt).translate(X, Y, Z));','    bin.push(g.rotateX(tilt).translate(X, Y, Z));')
p.r('''      E = [
        mt(Y, 0.19, 0.27, 0, P - 0.404, Q + 0.59, 0.12),
        mt(Y, 0.045, 0.29, 0, P - 0.298, Q + 0.6, 0.12),
        mt(0.39, 0.156, 0.06, B, P - 0.239, Q + 0.534, -0.35),
        mt(0.3, 0.2, 0.04, 0, P - 0.5, Q + 0.56, -0.2),
        $t([B, P - 0.5, Q + 0.7], [B, P - 0.34, Q + 0.4], 0.025),
      ],''','''      E = [$t([B, P - 0.5, Q + 0.7], [B, P - 0.34, Q + 0.4], 0.025)];
    pad(0, P - 0.4, Q + 0.6, Y, 0.24, 0.32, 0.12, E);
    pad(B, P - 0.26, Q + 0.57, 0.4, 0.13, 0.17, -0.1, E);
    pad(0, P - 0.5, Q + 0.55, 0.32, 0.26, 0.1, -0.2, E);
    let''')
p.r('Lt(0.13 + (car.slide || 0) * 0.07','Lt(0.085 + (car.slide || 0) * 0.07')
p.r('''    for (const [list, mat] of [
      [suit, u.suit],''','''    if (s === 2)
      for (const [list, col] of [
        [suit, [0.03, 0.045, 0.06]],
        [hand, [0.01, 0.01, 0.011]],
        [[shell], [0.7, 0.68, 0.62]],
        [[visor], [0.008, 0.01, 0.012]],
      ])
        for (const g of list) crew.push(Li(xe(g, () => col)));
    else for (const [list, mat] of [
      [suit, u.suit],''')
a=p.t.index('  const pilot = new qe();\n  {\n'); b=p.t.index('    h.add(pilot);\n  }\n',a)+len('    h.add(pilot);\n  }\n')
blk=p.t[a:b]; p.t=p.t[:a]+p.t[b:]
xs='  let xt = [\n      open ? 0.27 : 0.34,\n      roof - (sports ? 0.197 : 0.237),\n      sports ? -0.125 : -0.153,\n    ],\n    dt = new qe();\n'
p.r(xs,'  let dt = new qe();\n')
p.r('  if (s) {\n    let B = [[], [], [], [], []];','  const xt = [\n      open ? 0.27 : 0.34,\n      roof - (sports ? 0.197 : 0.237),\n      sports ? -0.125 : -0.153,\n    ],\n    crew = [];\n'+blk+'  if (s) {\n    let B = [crew, [], [], [], []];')
i=p.t.index('      let u = new Os(\n        ne,\n        l.car,'); j=p.t.index(');',i); print(p.t[i:j+3])
p.r('new Os(t, e, i, s, 0, r, 1)','new Os(t, e, i, s, 0, r, 2)')
p.save()
