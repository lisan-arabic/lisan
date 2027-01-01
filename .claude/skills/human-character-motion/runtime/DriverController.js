// Водитель: посадка, руки на руле с перехватом, кнопки, рычаг, педали. Координаты кузова: x влево, y вверх, z вперёд.
// seat: {hip:[x,y,z], back: наклон спины рад, hub, axis (от руля к водителю), rim(угол)->{r}, tube, gas, brake, rest: {c:[x,y,z], tilt}, lever, start, nitro: точки, eye}
function DriverController(T, R, seat) {
  const V = (a) => new T.V(...a), v = () => new T.V(), q = () => new T.Q(), IK = ArmIK(T, R), FG = FingerGrip(T, R), BD = BodyDynamics(), P = R.pose(), I = R.ix, X = new T.V(1, 0, 0), Y = new T.V(0, 1, 0), Zv = new T.V(0, 0, 1);
  const hub = V(seat.hub), ax = V(seat.axis).normalize(), U = new T.V(1, 0, 0), W2 = new T.V().crossVectors(U, ax).normalize(); W2.y < 0 && W2.negate();
  const e = v(), tg = v(), ac = v(), nrm = v(), fd = v(), c0 = v(), t1 = v(), t2 = v(), Qa = q(), Qb = q(), smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * x * (x * (6 * x - 15) + 10)), lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const MID = ["spine05", "spine04", "spine03", "spine02", "spine01"].map((n) => I[n]), NK = ["neck01", "neck02", "neck03", "head"].map((n) => I[n]), info = {};
  const H = {}, bases = {};
  for (const s of ["L", "R"]) {
    const h = R.hands[s], w = I["wrist." + s], m = R.rest[I["finger3-1." + s]];
    H[s] = { s, h, w, side: s === "L" ? 1 : -1, home: s === "L" ? seat.grip : Math.PI - seat.grip, phi: null, at: 0, mode: "grip", k: 1, pos: v(), rot: q(), A: null, from: { pos: v(), rot: q() }, open: 0 };
    // где в покое проходит обод через кисть
    H[s].hold = m.clone().addScaledVector(h._f, -0.016).addScaledVector(h._p, 0.0135 + seat.tube).sub(R.rest[w]);
  }
  // положение кисти на ободе под мировым углом th
  function onRim(hh, th, pos, rot, lift = 0) {
    const r = seat.rim(th - wheel), b = seat.palm ?? -0.12;
    e.copy(U).multiplyScalar(Math.cos(th)).addScaledVector(W2, Math.sin(th)); tg.copy(U).multiplyScalar(-Math.sin(th)).addScaledVector(W2, Math.cos(th));
    // обод не круглый: касательная с учётом изменения радиуса
    const dr = (seat.rim(th - wheel + 0.11) - seat.rim(th - wheel - 0.11)) / 0.22; tg.multiplyScalar(r).addScaledVector(e, dr).normalize(); t2.copy(ax).cross(tg); t2.dot(e) < 0 && t2.negate(); const en = t2.clone(); ac.copy(tg).multiplyScalar(hh.side);
    nrm.copy(en).multiplyScalar(-Math.cos(b)).addScaledVector(ax, -Math.sin(b)); fd.copy(ax).multiplyScalar(-Math.cos(b)).addScaledVector(en, Math.sin(b));
    // наклон кисти вдоль обода: мизинец ближе к водителю
    Qb.setFromAxisAngle(nrm, hh.side * (seat.cant ?? 0.28)); fd.applyQuaternion(Qb); ac.applyQuaternion(Qb);
    basis(hh, fd, ac, nrm, rot); c0.copy(hh.hold).applyQuaternion(rot); pos.copy(hub).addScaledVector(e, r + lift * 0.5).addScaledVector(ax, lift).sub(c0);
  }
  const M = new T.M4(), M2 = new T.M4(), b3 = new T.V();
  // третья ось считается заново: у правой кисти тройка (пальцы, поперёк, ладонь) зеркальная, в кватернион её переводить нельзя
  function basis(hh, f, a, n, out) { const h = hh.h; M.makeBasis(f, a, b3.crossVectors(f, a)); Qa.setFromRotationMatrix(M); M2.makeBasis(h._f, h._a, b3.crossVectors(h._f, h._a)); out.setFromRotationMatrix(M2).invert().premultiply(Qa); }
  let wheel = 0, lean = 0;
  const torus = (p) => { t1.copy(p).sub(hub); const z = t1.dot(ax); t2.copy(t1).addScaledVector(ax, -z); const rr = t2.length(), th = Math.atan2(t2.dot(W2), t2.dot(U)); return Math.hypot(rr - seat.rim(th - wheel), z) - seat.tube; };
  // кисть у кнопки: указательный палец упирается в точку; у рычага: ладонь сверху на ручке
  function atPoint(hh, tgt, n, pos, rot, kind, press) {
    if (kind === "lever") { fd.set(0.10 * hh.side, -0.34, 1).normalize(); nrm.set(0, -1, -0.34).addScaledVector(fd, -t1.set(0, -1, -0.34).dot(fd)).normalize(); ac.crossVectors(nrm, fd).multiplyScalar(hh.s === "L" ? 1 : -1); basis(hh, fd, ac, nrm, rot); c0.copy(R.rest[I["finger3-1." + hh.s]]).sub(R.rest[hh.w]).addScaledVector(hh.h._f, -0.012).addScaledVector(hh.h._p, 0.012 + 0.021).applyQuaternion(rot); pos.copy(tgt).sub(c0); return; }
    fd.copy(tgt).sub(P.p[I["upperarm01." + hh.s]]).normalize().multiplyScalar(0.75).addScaledVector(n, -0.55).normalize(); // и вдоль руки, и в кнопку nrm.set(0.25 * -hh.side, -1, 0).addScaledVector(fd, -t1.set(0.25 * -hh.side, -1, 0).dot(fd)).normalize(); ac.crossVectors(nrm, fd).multiplyScalar(hh.s === "L" ? 1 : -1); basis(hh, fd, ac, nrm, rot);
    // кончик указательного при вытянутом пальце
    c0.copy(hh.tip).applyQuaternion(rot); pos.copy(tgt).addScaledVector(n, 0.006 + (1 - press) * 0.045).sub(c0);
  }
  // готовим хваты один раз
  (function prep() {
    P.fk(); body({ pitch: 0, roll: 0, heave: 0, headPitch: 0, headRoll: 0, look: 0, tense: 0.4, breath: 0, sway: 0 });
    for (const s of ["L", "R"]) {
      const hh = H[s]; onRim(hh, hh.home, hh.pos, hh.rot); P.q[hh.w].copy(hh.rot); P.p[hh.w].copy(hh.pos);
      hh.A = FG.close(P, s, torus, {}); hh.gaps = [1, 2, 3, 4, 5].map((f) => [0, 1, 2].map((j) => +(FG.gap(P, s, f, j, torus, j ? 0.2 : 0.55) * 1000).toFixed(1)));
      FG.apply(P, s, FG.POINT); const b = I["finger2-3." + s]; hh.tip = R.tail[b].clone().sub(R.rest[b]).applyQuaternion(P.q[b]).add(P.p[b]).sub(P.p[hh.w]).applyQuaternion(hh.rot.clone().invert());
      const k = I["finger3-1." + s], ball = R.rest[k].clone().sub(R.rest[hh.w]).addScaledVector(hh.h._f, -0.012).addScaledVector(hh.h._p, 0.033).applyQuaternion(hh.rot).add(hh.pos); hh.K = FG.close(P, s, (p) => p.distanceTo(ball) - 0.021, {});
      hh.phi = hh.home; FG.apply(P, s, hh.A); hh.cur = hh.A;
    }
  })();
  // корпус: таз на сиденье, спина откинута, шея возвращает взгляд на дорогу
  function body(d) {
    const back = -seat.back + d.pitch, l = P.l;
    P.p[0].set(...seat.hip).sub(t1.copy(R.rest[I["upperleg01.L"]]).add(R.rest[I["upperleg01.R"]]).multiplyScalar(0.5).sub(R.rest[0]).applyQuaternion(Qa.setFromAxisAngle(X, back * 0.8))); P.p[0].y += d.heave * 0.6; l[0].setFromAxisAngle(X, back * 0.8);
    MID.forEach((b, i) => l[b].setFromAxisAngle(X, seat.curl[i] + d.pitch * 0.12 - d.heave * (i < 3 ? 1.4 : 0.6) + d.breath * (i === 3 ? -0.006 : i === 4 ? -0.004 : 0)).multiply(Qb.setFromAxisAngle(Zv, d.roll * 0.3 + d.sway * 0.0012)).multiply(Qb.setFromAxisAngle(Y, d.look * 0.05)));
    P.fk(0, 6); // таз и позвоночник
    t1.copy(Zv).applyQuaternion(P.q[I.spine01]); const up = Math.atan2(-t1.y, t1.z) + 0.04; // насколько откинута грудь
    NK.forEach((b, i) => l[b].setFromAxisAngle(X, -up * [0.22, 0.24, 0.26, 0.28][i] + d.headPitch * 0.25).multiply(Qb.setFromAxisAngle(Y, d.look * 0.25)).multiply(Qb.setFromAxisAngle(Zv, d.headRoll * 0.25 - d.roll * 0.22)));
    P.fk(6, 10);
    for (const s of ["L", "R"]) { l[I["clavicle." + s]].setFromAxisAngle(Zv, (s === "L" ? 1 : -1) * (d.tense * 0.05 + d.breath * 0.006 - 0.04)); l[I["shoulder01." + s]].set(0, 0, 0, 1); }
  }
  // браться там, где обод ровный: на углах среза ладонь не ложится
  function smoothSpot(th) { let best = 9, out = th; for (let d = -0.42; d <= 0.42; d += 0.06) { const a = th + d - wheel, k = Math.abs(seat.rim(a + 0.16) - seat.rim(a - 0.16)) * 9 + Math.abs(seat.rim(a + 0.16) + seat.rim(a - 0.16) - 2 * seat.rim(a)) * 14 + Math.abs(d) * 0.35; k < best && ((best = k), (out = th + d)); } return out; }
  const act = { q: [], cur: null, t: 0 }, foot = { gas: 0, brake: 0, side: 0, clutch: 0 };
  // событие: start | gear | nitro | paddle
  function event(kind, dir = 1) { if (act.cur?.kind === kind || act.q.some((a) => a.kind === kind) || !(seat[kind] || kind === "paddle")) return; act.q.push({ kind, dir }); act.q.length > 2 && act.q.shift(); }
  const pole = v(), pa = v(), DUR = { start: [0.16, 0.3, 0.22, 0.34], nitro: [0.09, 0.2, 0.16, 0.27], gear: [0.1, 0.2, 0.16, 0.26] };
  function hands(dt, s0) {
    const L = H.L, Rr = H.R;
    for (const hh of [L, Rr]) {
      const o = hh === L ? Rr : L; let th = hh.phi + wheel, rel = th - hh.home;
      if (hh.mode === "grip") {
        // перехват: угол неудобен, вторая рука держит
        const far = hh.side * rel; // + вверх, - вниз
        hh.calm = Math.abs(s0.rate) < 0.35 && Math.abs(wheel) < 0.3 ? (hh.calm || 0) + dt : 0;
        const settle = hh.calm > 0.45 && Math.abs(rel) > 0.3 && !act.cur; // руль стоит ровно: рука возвращается на своё место
        if ((far > seat.up || far < -seat.down || settle) && o.mode === "grip") { hh.mode = "move"; hh.k = 0; hh.dur = seat.regrip ?? 0.3; hh.calm = 0; hh.to = smoothSpot(settle ? hh.home : hh.home - Math.sign(rel) * 0.52); hh.from.pos.copy(hh.pos); hh.from.rot.copy(hh.rot); hh.from.th = th; info.regrips = (info.regrips || 0) + 1; }
      }
      if (hh.mode === "grip") {
        // вторая рука ещё в пути: ослабленная кисть пропускает обод через себя
        const r2 = hh.side * (hh.phi + wheel - hh.home), c = lim(r2, -seat.down - 0.1, seat.up + 0.08); hh.slide = c !== r2;
        if (hh.slide) ((th = hh.home + hh.side * c), (hh.phi = th - wheel), (hh.open = Math.min(0.4, hh.open + dt * 9)));
        else { if (hh.slid) (hh.A = FG.close(P, hh.s, torus, { keep: hh.A[0] })); hh.open = Math.max(0, hh.open - dt * 7); }
        hh.slid = hh.slide; onRim(hh, th, hh.pos, hh.rot);
      }
      else if (hh.mode === "move") {
        hh.k = Math.min(1, hh.k + dt / hh.dur); const k = smooth(hh.k); onRim(hh, hh.from.th + (hh.to - hh.from.th) * k, hh.pos, hh.rot, Math.sin(Math.PI * k) * 0.075); hh.open = Math.sin(Math.PI * Math.min(1, hh.k * 1.02)) ** 0.5;
        if (hh.k >= 1) ((hh.phi = hh.to - wheel), (hh.mode = "grip"), (P.q[hh.w].copy(hh.rot)), P.p[hh.w].copy(hh.pos), (hh.A = FG.close(P, hh.s, torus, { keep: hh.A[0] })));
      }
    }
    // действие правой рукой: отпустить, донести, нажать, вернуться и взяться
    if (!act.cur && act.q.length && Rr.mode === "grip" && L.mode === "grip") { act.cur = act.q.shift(); act.t = 0; if (act.cur.kind !== "paddle") { Rr.mode = "act"; Rr.from.pos.copy(Rr.pos); Rr.from.rot.copy(Rr.rot); } }
    let fing = null; info.press = 0; info.lever = 0;
    if (act.cur) {
      const c = act.cur; act.t += dt;
      if (c.kind === "paddle") { const k = act.t / 0.2; info.paddle = k < 1 ? Math.sin(Math.PI * k) * c.dir : 0; if (k >= 1) act.cur = null; }
      else {
        const [a, b, d, r] = DUR[c.kind], t = act.t, hh = Rr, pt = V(seat[c.kind].p), n = V(seat[c.kind].n || [0, 0, -1]), lever = c.kind === "gear", hp = v(), hr = q();
        const near = smooth(Math.min(1, t / (a + b))), pr = t < a + b ? 0 : t < a + b + d ? Math.sin((Math.PI * (t - a - b)) / d) : 0, away = smooth((t - a - b - d) / r);
        if (lever) { info.lever = pr * c.dir; pt.z += pr * c.dir * 0.035; }
        info.press = lever ? 0 : pr; info.what = c.kind; atPoint(hh, pt, n, hp, hr, lever ? "lever" : "btn", Math.max(pr, 0));
        if (away <= 0) { hh.pos.lerpVectors(hh.from.pos, hp, near); hh.pos.y += Math.sin(Math.PI * near) * 0.035; hh.pos.addScaledVector(ax, Math.sin(Math.PI * near) * 0.05); hh.rot.slerpQuaternions(hh.from.rot, hr, near); hh.last = { p: hp, r: hr }; fing = FG.mix(FG.mix(hh.A, FG.OPEN, smooth(t / a)), lever ? hh.K : FG.POINT, smooth((t - a) / b)); }
        else { const p2 = v(), r2 = q(); hh.back ??= lim(hh.home - wheel, -9, 9) + 0; const th = hh.home; onRim(hh, th, p2, r2); hh.pos.lerpVectors(hh.last.p, p2, away); hh.pos.addScaledVector(ax, Math.sin(Math.PI * away) * 0.05); hh.rot.slerpQuaternions(hh.last.r, r2, away); fing = FG.mix(FG.mix(lever ? hh.K : FG.POINT, FG.OPEN, smooth(away * 2)), hh.A, smooth(away * 2.4 - 1.4)); if (away >= 1) { hh.phi = hh.home - wheel; hh.mode = "grip"; act.cur = null; } }
      }
    }
    for (const hh of [L, Rr]) {
      pole.set(hh.side * 0.62, -1, -0.22); if (hh.mode === "act") pole.set(hh.side * 0.9, -0.9, -0.3);
      const r = IK.arm(P, hh.s, hh.pos, hh.rot, pole); info[hh.s] = r;
      let A = hh === Rr && fing ? fing : hh.open > 0.001 ? FG.mix(hh.A, FG.OPEN, hh.open) : hh.A;
      if (info.paddle && (info.paddle > 0 ? "R" : "L") === hh.s) { A = A.map((x) => x.slice()); const k = Math.abs(info.paddle); A[1][0] += (30 - A[1][0]) * 0.6 * k; A[1][1] += (26 - A[1][1]) * 0.7 * k; A[1][2] += (12 - A[1][2]) * 0.7 * k; }
      FG.apply(P, hh.s, A); hh.cur = A;
    }
  }
  const fq = q(), ank = v(), kp = v();
  function legs(dt, s) {
    const ap = (x, t, r) => x + (t - x) * (1 - Math.exp(-dt * r)); foot.gas = ap(foot.gas, s.gas || 0, 15); foot.brake = ap(foot.brake, s.brake || 0, 17); foot.side = ap(foot.side, (s.brake || 0) > 0.03 ? 1 : 0, 13);
    const G = seat.gas, B = seat.brake, k = smooth(foot.side), lift = Math.sin(Math.PI * k) * 0.018;
    const put = (name, c, tilt, press, up) => { const c2 = IK.S[name], a = -(Math.PI / 2 - tilt) + press * 0.30; // подошва вдоль педали, носок уходит вперёд
      fq.setFromAxisAngle(X, a).multiply(Qb.setFromAxisAngle(Y, name === "L" ? 0.10 : -0.06)); t1.copy(R.rest[c2.toe]); t1.y = R.sole; t1.sub(R.rest[c2.ft]).applyQuaternion(fq); // точка опоры: подушечка стопы на педали
      if (!press) { ank.set(...c).sub(t1); return ank; }
      // пятка стоит, стопа вращается вокруг неё
      const q0 = Qa.setFromAxisAngle(X, a - press * 0.30).multiply(Qb), h0 = t2.copy(R.rest[c2.toe]).setY(R.sole).sub(R.rest[c2.ft]).applyQuaternion(q0); ank.set(...c).sub(h0); const heel = v().set(R.rest[c2.ft].x, R.sole, R.rest[c2.ft].z - 0.045).sub(R.rest[c2.ft]), hp = heel.clone().applyQuaternion(q0).add(ank); ank.copy(hp).sub(heel.applyQuaternion(fq)); return ank; };
    const c = [G.c[0] + (B.c[0] - G.c[0]) * k, G.c[1] + (B.c[1] - G.c[1]) * k, G.c[2] + (B.c[2] - G.c[2]) * k - lift]; put("R", c, G.tilt + (B.tilt - G.tilt) * k, Math.max(foot.gas * (1 - k), foot.brake * k)); ank.z -= lift; kp.set(-0.20, 1, -0.1); info.legR = IK.leg(P, "R", ank, fq, kp);
    put("L", seat.rest.c, seat.rest.tilt, 0); kp.set(0.24, 1, -0.1); info.legL = IK.leg(P, "L", ank, fq, kp); info.gas = foot.gas * (1 - k); info.brake = foot.brake * k;
  }
  // главный шаг. s: {wheel рад, gas, brake 0..1, long, lat, vert м/с2, speed, back}
  function update(dt, s) { dt = Math.min(dt, 0.05); s.rate = dt > 0 ? ((s.wheel || 0) - wheel) / dt : 0; wheel = s.wheel || 0; const d = BD.step(dt, { ...s, steer: lim((s.wheel || 0) / 1.6, -1, 1) }); info.d = d;
    // тянется далеко: корпус подаётся за рукой
    const nd = Math.max(0, ...["L", "R"].map((k) => (info[k] ? (info[k].elbow - 138) / 22 + info[k].miss * 40 : 0))); lean += (Math.min(1.3, nd) - lean) * (1 - Math.exp(-dt * 11)); d.pitch += lean * 0.085; body(d); hands(dt, s); legs(dt, s); P.write(); return info; }
  function reset() { BD.zero(); act.q.length = 0; act.cur = null; for (const s of ["L", "R"]) { H[s].mode = "grip"; H[s].phi = H[s].home; H[s].open = 0; } }
  return { P, H, update, event, hit: BD.hit, reset, info, torus, FG, IK, get busy() { return act.cur?.kind; } };
}
