// Хват: каждая фаланга сгибается, пока кожа не коснётся предмета. Предмет задан функцией расстояния до поверхности.
function FingerGrip(T, R) {
  const rad = Math.PI / 180, v = new T.V(), ax = new T.V(), Q = new T.Q();
  for (const s of ["L", "R"]) { const h = R.hands[s]; h._f = new T.V(...h.fwd); h._a = new T.V(...h.across); h._p = new T.V(...h.palm); }
  const chain = (s, f) => [1, 2, 3].map((j) => R.ix[`finger${f}-${j}.${s}`]), meta = (s) => [1, 2, 3, 4].map((j) => R.ix[`metacarpal${j}.${s}`]);
  // поставить пальцы по углам a[палец][сустав] (градусы), sp развод пальцев
  function apply(P, s, a, sp = 0) {
    const h = R.hands[s];
    for (const m of meta(s)) (P.l[m].set(0, 0, 0, 1), P.place(m));
    for (let f = 1; f < 6; f++) chain(s, f).forEach((b, j) => {
      P.l[b].setFromAxisAngle(ax.set(...h.fingers[f][j].axis), a[f - 1][j] * rad);
      if (!j && a[f - 1][3]) P.l[b].premultiply(Q.setFromAxisAngle(f === 1 ? h._f : h._p, a[f - 1][3] * rad));
      if (!j && a[f - 1][4]) P.l[b].premultiply(Q.setFromAxisAngle(h._p, a[f - 1][4] * rad));
      if (!j && sp && f > 1) P.l[b].premultiply(Q.setFromAxisAngle(h._p, (f - 3.5) * sp * rad * (s === "L" ? 1 : -1)));
      P.place(b);
    });
  }
  // зазор фаланги до предмета: минимум по точкам вдоль кости
  function gap(P, s, f, j, dist, from = 0.15) {
    const b = chain(s, f)[j], r = R.hands[s].fingers[f][j].r;
    let m = 9;
    for (const t of [from, 0.45, 0.72, 1]) { v.copy(R.tail[b]).sub(R.rest[b]).multiplyScalar(t).applyQuaternion(P.q[b]).add(P.p[b]); m = Math.min(m, dist(v) - r * (t === 1 ? 0.92 : 1)); }
    return m;
  }
  // P: кисть уже стоит; dist(v) расстояние до поверхности предмета; start: начальные углы
  function close(P, s, dist, { press = 0.0012, thumb = [0, 0, 0, 0], max = 1, keep = null } = {}) {
    const a = [thumb.slice(), [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], h = R.hands[s];
    apply(P, s, a);
    for (const f of [2, 3, 4, 5]) for (let j = 0; j < 3; j++) {
      const [lo, hi] = h.fingers[f][j].lim, c = chain(s, f); let x = f === 1 ? a[0][j] : j ? 8 : 0;
      const go = (d) => { a[f - 1][j] = d; for (let k = j; k < 3; k++) (P.l[c[k]].setFromAxisAngle(ax.set(...h.fingers[f][k].axis), a[f - 1][k] * rad), k || !a[f - 1][3] || P.l[c[k]].premultiply(Q.setFromAxisAngle(f === 1 ? h._f : h._p, a[f - 1][3] * rad)), P.place(c[k])); };
      go(x);
      for (; x < hi * max; x += 1.5) { go(x); if (gap(P, s, f, j, dist, j ? 0.2 : 0.55) < -press) { go(x - 1.5); break; } }
    }
    // большой палец: перебор отведения и сгиба, лучший охват без прохода сквозь предмет
    let best = 1e9, pick = a[0];
    const c = chain(s, 1), h1 = h.fingers[1];
    const test = (t) => {
      P.l[c[0]].setFromAxisAngle(ax.set(...h1[0].axis), t[0] * rad).premultiply(Q.setFromAxisAngle(h._f, t[3] * rad)).premultiply(Q.setFromAxisAngle(h._p, t[4] * rad)); P.l[c[1]].setFromAxisAngle(ax.set(...h1[1].axis), t[1] * rad); P.l[c[2]].setFromAxisAngle(ax.set(...h1[2].axis), t[2] * rad);
      let k = 0;
      for (let j = 0; j < 3; j++) { P.place(c[j]); const g = gap(P, s, 1, j, dist, j ? 0.2 : 0.7) * 1000 + press * 1000; k += g < 0 ? g * g * 6 : j ? g * g * 0.25 : 0; }
      k += (t[3] * t[3] + t[4] * t[4]) * 0.006 + t[0] * t[0] * 0.004 + (t[1] - 15) ** 2 * 0.003 + (t[2] - 20) ** 2 * 0.003; // ближе к естественной позе
      if (k < best) ((best = k), (pick = t));
    };
    if (keep) test((pick = keep.length > 4 ? keep : [...keep, 0]));
    else for (let r = -60; r <= 60; r += 10) for (let w = -45; w <= 45; w += 9) for (let x = -20; x <= 45; x += 13) for (const y of [0, 20, 40]) test([x, y, y, r, w]);
    for (let n = 0, st = keep ? 12 : 6; n < (keep ? 5 : 4); n++, st /= 2) { const b = pick; for (let i = 0; i < 5; i++) for (const d of [-st, st]) { const t = b.slice(); t[i] += d; t[1] = Math.max(0, Math.min(55, t[1])); t[2] = Math.max(0, Math.min(80, t[2])); test(t); } }
    a[0] = pick; apply(P, s, a);
    return a;
  }
  const mix = (a, b, t) => a.map((r, i) => (i || r.length > 4 ? r : [...r, 0]).map((x, j) => x + ((b[i][j] ?? 0) - x) * t));
  // расслабленная кисть, указательный палец
  const OPEN = [[4, 8, 6, 0], [14, 16, 9, 0], [16, 18, 10, 0], [18, 20, 11, 0], [20, 22, 12, 0]], POINT = [[16, 26, 18, 0], [4, 6, 4, 0], [62, 78, 42, 0], [68, 82, 44, 0], [70, 82, 44, 0]];
  return { apply, close, gap, mix, OPEN, POINT, chain };
}
