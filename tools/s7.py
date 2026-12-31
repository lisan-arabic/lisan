import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# ряды сетки борта на постоянной высоте: блик не ломается над арками
p.r('''        let z = lerp(tail, nose, toEnds(u, nose + rear, 1, 1)),
          t = upSide(z, v);''','''        const z = lerp(tail, nose, toEnds(u, nose + rear, 1, 1)),
          lo = floorAt(z),
          hi = crest(z),
          y = Math.max(lo, lerp(sill, hi, upSide(z, v, sill))),
          t = (y - lo) / (hi - lo);''')
p.r('  const upSide = (z, v) => {\n      const r = Math.min(0.4, lipR / Math.max(0.05, crest(z) - floorAt(z)));','  const upSide = (z, v, low = floorAt(z)) => {\n      const r = Math.min(0.4, lipR / Math.max(0.05, crest(z) - low));')
# рама окна: скруглённый проём в цельной панели
p.r('  function cab(side, u, t) {','''  // outer и inner по четыре угла (против часовой), at переводит точку в объём.
  function windowFrame(outer, inner, radius, at, flip, lift, paintBin) {
    const m = s ? 3 : 7,
      n = s ? 4 : 10,
      rows = [];
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let i = 0; i < 4; i++) {
      const P = inner[i],
        A = inner[(i + 3) % 4],
        B = inner[(i + 1) % 4],
        ra = Math.min(radius, dist(P, A) * 0.42),
        rb = Math.min(radius, dist(P, B) * 0.42),
        a = P.map((v, k) => v + ((A[k] - v) / (dist(P, A) || 1)) * ra),
        b = P.map((v, k) => v + ((B[k] - v) / (dist(P, B) || 1)) * rb);
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        rows.push([
          [0, 1].map(
            (k) =>
              (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * P[k] + t * t * b[k],
          ),
          outer[i],
        ]);
      }
      const O = outer[(i + 1) % 4],
        rn = Math.min(radius, dist(B, inner[(i + 2) % 4]) * 0.42),
        rr = Math.min(radius, dist(P, B) * 0.42),
        next = B.map((v, k) => v + ((P[k] - v) / (dist(P, B) || 1)) * rr);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        rows.push([
          [0, 1].map((k) => lerp(b[k], next[k], t)),
          [0, 1].map((k) => lerp(outer[i][k], O[k], t)),
        ]);
      }
    }
    rows.push(rows[0]);
    const N = rows.length - 1;
    patch(
      paintBin,
      N,
      2,
      (u, t) => {
        const [i, o] = rows[Math.round(u * N)];
        return at(lerp(i[0], o[0], t), lerp(i[1], o[1], t), lift);
      },
      flip,
    );
    // Чёрный уплотнитель: откос проёма и тонкий кант.
    patch(
      T,
      N,
      3,
      (u, t) => {
        const [i, o] = rows[Math.round(u * N)],
          L = dist(i, o) || 1,
          k = t < 0.34 ? 0.016 / L : 0,
          d = t < 0.34 ? lift + 0.004 : t < 0.7 ? lift + 0.004 : -0.014;
        return at(lerp(i[0], o[0], k), lerp(i[1], o[1], k), d);
      },
      !flip,
    );
  }
  function cab(side, u, t) {''')
i=p.t.index('      for (const U of (truck && n === 4) || sports'); j=p.t.index('        if (U > 0 && U < 1) {',i)
p.t=p.t[:i]+'''      const posts =
          (truck && n === 4) || sports ? [0, 0.38, 1] : [0, 0.28, 0.57, 1],
        low = belt + 0.018,
        zAt = (U, y) => cab(1, U, (y - low) / (roof - low))[2],
        onSide = (z, y, off) => {
          const t = clamp((y - low) / (roof - low));
          return [
            side *
              (lerp(cabW, capW, t) + 0.019 * Math.sin(t * Math.PI) + off),
            y,
            z,
          ];
        };
      for (let k = 0; k + 1 < posts.length; k++) {
        const U0 = posts[k],
          U1 = posts[k + 1],
          y0 = belt + 0.05,
          y1 = roof - 0.062;
        const grow = (U) =>
            Math.min(
              1.7,
              Math.hypot(1, (zAt(U, roof) - zAt(U, low)) / (roof - low)),
            ),
          w0 = (U0 === 0 ? 0.085 : 0.036) * grow(U0),
          w1 = (U1 === 1 ? 0.07 : 0.036) * grow(U1);
        const q = [
          [zAt(U0, y0) + w0, y0],
          [zAt(U1, y0) - w1, y0],
          [zAt(U1, y1) - w1, y1],
          [zAt(U0, y1) + w0, y1],
        ];
        for (const [a, b] of [
          [0, 1],
          [3, 2],
        ])
          if (q[b][0] - q[a][0] < 0.06) {
            const mid = (q[a][0] + q[b][0]) / 2;
            q[a][0] = mid - 0.03;
            q[b][0] = mid + 0.03;
          }
        windowFrame(
          [
            [zAt(U0, low), low - 0.02],
            [zAt(U1, low), low - 0.02],
            [zAt(U1, roof), roof],
            [zAt(U0, roof), roof],
          ],
          q,
          0.075,
          onSide,
          side < 0,
          0.02,
          d,
        );
      }
      for (const U of posts) {
        if (U > 0 && U < 1)
          patch(
            f,
            1,
            6,
            (u, t) => {
              const y = lerp(belt + 0.045, roof - 0.058, t);
              return onSide(zAt(U, y) + (u - 0.5) * 0.066, y, 0.0245);
            },
            side > 0,
          );
'''+p.t[j:]
# стойки по углам кузова
p.cut('''      for (const U of [0, 1]) {
        let lo = cab(side, U, 0.012),''','      const a = cab(side, 0, 0),','''      for (const U of [0, 1])
        for (let j = 0; j < 5; j++)
          rod(d, cab(side, U, j / 5), cab(side, U, (j + 1) / 5), 0.03);
''')
p.cut('      strip(T, 0, 0.055);','      if (sign < 0 && !s)','''      {
        const U = sign > 0 ? 1 : 0,
          H = Math.hypot(roof - belt, cab(1, U, 1)[2] - cab(1, U, 0)[2]),
          half = (v) => cab(1, U, clamp(v / H))[0],
          a = 0.07,
          b = H - 0.075;
        windowFrame(
          [
            [-half(0), 0],
            [half(0), 0],
            [half(H), H],
            [-half(H), H],
          ],
          [
            [-half(a) + 0.075, a],
            [half(a) - 0.075, a],
            [half(b) - 0.075, b],
            [-half(b) + 0.075, b],
          ],
          0.11,
          (X, v, off) => {
            const t = clamp(v / H),
              q = cab(1, U, t),
              r = X / q[0];
            return [
              X,
              q[1] + off * 0.5,
              q[2] +
                sign *
                  (off + 0.056 * (1 - r * r) * Math.sin(t * Math.PI)),
            ];
          },
          sign > 0,
          0.006,
          T,
        );
      }
''')
p.r('0.1 + k * 0.088, 0.106 + k * 0.088, 0.9)','0.12 + k * 0.085, 0.125 + k * 0.085, 0.88)')
# крыша
p.r('''        r * (capW + 0.049),
        roof + 0.029 + 0.068 * (1 - r ** 4) * Math.sin(t * Math.PI),
        lerp(rback - 0.073, rfront + 0.066, t),''','''        r * (capW + 0.02),
        roof +
          0.012 +
          (open ? 0.05 : 0.078) *
            (1 - Math.abs(r) ** 2.6) *
            (1 - Math.abs(2 * t - 1) ** 3.2),
        lerp(rback - 0.012, rfront + 0.012, t),''')
p.r('''      [side * capW, roof, rback - 0.06],
      [side * capW, roof, rfront + 0.05],
      0.051,''','''      [side * capW, roof, rback],
      [side * capW, roof, rfront],
      0.032,''')
p.r('for (let z of [rfront + 0.05, rback - 0.06])\n    rod(d, [-capW, roof, z], [capW, roof, z], 0.045);','''for (let z of [rfront, rback]) {
    rod(d, [-capW, roof, z], [capW, roof, z], 0.032);
    for (const e of [-1, 1])
      d.push(new Xn(0.032, 10, 8).translate(e * capW, roof, z));
  }''')
p.r('mir=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*1.6;','mir=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*2.1;')
p.r('mix(.45,1.,smoothstep(.1,.75,l))','mix(.62,1.,smoothstep(.1,.7,l))')
p.r('vec3 c=mix(vec3(.17,.2,.23),','vec3 c=mix(vec3(.36,.41,.46),')
p.save()
