// ---------- Ходок: тело человека пешком по правилам навыка human-character-motion (runtime/Locomotion.js).
// Один код для игрока и жителей. full: стоящие стопы держатся за землю (IK), иначе только осанка и взгляд.
const Walker = (() => {
  let K = null;
  const P3 = (x, y, z) => new D(x, y, z), ang = MotionKit.wrap, up = new D(0, 1, 0), yawQ = (y) => new wn().setFromAxisAngle(up, y);
  const ARM = ["shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02"];
  function kit() {
    const R = Human.R, ix = R.ix, c = Human.clips, p = new Human.Pose(), at = (b) => Array.from(p.p.subarray(b * 3, b * 3 + 3)), marks = {}, mean = {};
    const arms = ARM.flatMap((n) => [ix[n + ".L"], ix[n + ".R"]]);
    for (const n of ["walk", "walk2", "walk3", "run", "sprint"]) {
      marks[n] = MotionKit.contacts((u) => { p.begin().add(n, u, 1).end().fk(); return [at(ix["toe.L"]), at(ix["foot.L"]), at(ix["toe.R"]), at(ix["foot.R"])]; }, c[n].v, c[n].T);
      const a = (mean[n] = new Float32Array(arms.length * 4)); let f = null;
      for (let i = 0; i < 16; i++) { p.begin().add(n, i / 16, 1).end(); arms.forEach((b, j) => { let d = 0; if (f) for (let k = 0; k < 4; k++) d += f[j * 4 + k] * p.l[b * 4 + k]; for (let k = 0; k < 4; k++) a[j * 4 + k] += (d < 0 ? -1 : 1) * p.l[b * 4 + k]; }); f ||= a.slice(); }
      for (let j = 0; j < arms.length; j++) { const o = j * 4, m = Math.hypot(a[o], a[o + 1], a[o + 2], a[o + 3]); for (let k = 0; k < 4; k++) a[o + k] /= m; }
    }
    const act = []; for (let i = 0; i < R.n; i++) /finger|metacarpal/.test(R.B[i].name) || act.push(i);
    return { R, ix, act, arms, marks, mean, IK: ArmIK(Man.T, R), HP: R.pose(), b: { root: 0, spine: ["spine05", "spine04", "spine03", "spine02", "spine01"].map((n) => ix[n]), neck: ix.neck02, head: ix.head, clav: [ix["clavicle.L"], ix["clavicle.R"]] }, up: [ix["upperarm01.L"], ix["upperarm01.R"]], low: [ix["lowerarm01.L"], ix["lowerarm01.R"]], leg: [ix["upperleg01.L"], ix["upperleg01.R"]] };
  }
  class W {
    constructor(seed = 0.5, { clip = "walk", who = null } = {}) { K ||= kit(); this.who = { ...MotionKit.persona(seed), ...who }; this.clip = clip; this.g = seed * 7.3; this.t = seed * 9; this.v = 0; this.mv = 0; this.fresh = 1; this.go = new MotionKit.Inertia(K.act, K.R.n); this.feet = new MotionKit.Feet(); this.me = new MotionKit.Body(this.who); this.lift = { L: 0, R: 0 }; this.vy = 0; this.was = 0; }
    // стопы стоят здесь (мир): вход из другой позы без рывка
    plant(f) { this.feet.free(); for (const k of ["L", "R"]) { const o = this.feet.f[k]; Object.assign(o, { x: f[k][0], z: f[k][1], yaw: f[k][2], lock: 1, u: 1 }); } this.kept = 1; }
    from(P) { this.go.p0.set(P.l); this.go.p1.set(P.l); this.go.seen = 2; this.soft = 1; }
    // m: x y z yaw v | want куда идёт | look угол взгляда | nod кивок | size | talk [клип, доля, вес] | ground(x,z) | full
    step(P, dt, m) {
      const c = Human.clips, z = m.size || 1, v = m.v / z, ix = K.ix, b = K.b;
      if (this.fresh) { this.fresh = 0; this.kept || this.feet.free(); this.kept = 0; this.me.reset(m.yaw); this.go.on = 0; this.mv = 0; this.v = v; this.vy = m.yaw; }
      const moving = this.mv ? v > 0.05 : v > 0.1, flip = moving !== !!this.mv; this.v += (v - this.v) * MotionKit.part(0.045, dt);
      const run = Lt((this.v - 1.75) / 0.9, 0, 1), fast = m.slow ? 0 : Lt((this.v - 3) / 0.9, 0, 1), w = c[this.clip], st = Wt(w.v * w.T, Wt(c.run.v * c.run.T, c.sprint.v * c.sprint.T, fast), run), mk = run < 0.5 ? this.clip : fast < 0.5 ? "run" : "sprint";
      // первый шаг делает свободная нога, на повороте та, что внутри
      if (flip) { this.mv = moving; if (moving) { const t = m.want == null ? 0 : ang(m.want - m.yaw); this.g = K.marks[this.clip].off[Math.abs(t) > 0.3 ? (t > 0 ? "L" : "R") : this.me.side > 0 ? "R" : "L"] ?? 0; } }
      this.g += (v * dt) / st; this.t += dt; P.begin();
      if (moving) P.add(this.clip, this.g, 1 - run).add("run", this.g, run * (1 - fast)).add("sprint", this.g, run * fast);
      else { const k = m.talk ? m.talk[2] : 0; P.add("idle", this.t / c.idle.T, 1 - k); k > 0 && P.add(m.talk[0], m.talk[1], k); }
      P.end();
      if (moving) { // размах рук по характеру; плечо чуть назад: кисти идут мимо бедра, а не перед ним
        const s = this.who.arm, a = K.mean[mk], l = P.l; if (Math.abs(s - 1) > 0.02) K.arms.forEach((e, j) => { const o = e * 4, i = j * 4, g = l[o] * a[i] + l[o + 1] * a[i + 1] + l[o + 2] * a[i + 2] + l[o + 3] * a[i + 3] < 0 ? -1 : 1; let n = 0; for (let k = 0; k < 4; k++) { l[o + k] = a[i + k] * g * (1 - s) + l[o + k] * s; n += l[o + k] ** 2; } n = 1 / Math.sqrt(n); for (let k = 0; k < 4; k++) l[o + k] *= n; });
        const q = 0.1 * (1 - run); for (const e of K.up) P.turn(e, q, 0, 0);
      }
      // стойка ровнее записи: грудь над тазом, а не впереди него
      if (!moving) for (const e of b.spine) P.turn(e, -0.02, 0, 0);
      const toe = this.who.toe * 0.8; P.turn(K.leg[0], 0, toe, 0); P.turn(K.leg[1], 0, -toe, 0);
      if (this.soft) { this.soft = 0; for (const a of [this.go.p0, this.go.p1]) a.set(P.l.subarray(0, 4)); this.go.r0.set(P.r); this.go.r1.set(P.r); this.go.start(P, dt); }
      flip && this.go.start(P, dt); this.go.apply(P, moving ? 0.07 : 0.11, dt);
      const o = this.me.step(dt, { v, yaw: m.yaw, want: moving ? m.want ?? null : null, look: moving && !m.glance ? null : m.look ?? null, still: !moving, nod: m.nod || 0 });
      this.me.apply(P, o, b, 0.92); this.vy = o.yaw; P.fk();
      if (!m.full) { this.was = 0; return o; }
      if (!this.was) { this.was = 1; this.kept || this.feet.free(); }
      const pt = (e) => { const i = ix[e] * 3; return [P.p[i], P.p[i + 1], P.p[i + 2]]; }, nw = (this.nw = (this.nw ?? 1) + ((moving ? 1 : 0.74) - (this.nw ?? 1)) * MotionKit.part(0.1, dt)), ft = (e) => { const q = pt(e), r = P.r[0]; q[0] = r + (q[0] - r) * nw; return q; }, u = Math.floor((this.g - Math.floor(this.g)) * 32) % 32, M = K.marks[mk], HP = K.HP, IK = K.IK;
      const F2 = this.feet.solve({ x: m.x / z, z: m.z / z }, this.vy, { L: ft("toe.L"), R: ft("toe.R") }, { L: ft("foot.L"), R: ft("foot.R") }, { L: M.L[u], R: M.R[u] }, !moving, (X, Z) => Lt(m.ground(X * z, Z * z) - m.y, -0.22, 0.22) / z, dt, this.me.yaw.v);
      let need = 0, slack = 1; this.back = (this.back || 0) + ((moving ? 0 : 0.085) - (this.back || 0)) * MotionKit.part(0.12, dt); // стоя вес над серединой стопы, а не на носках
      const lift = { L: 0, R: 0 }, LG = IK.S.L.TL + IK.S.L.SL - (moving ? 0.006 : 0.003);
      // сзади сначала поднимается пятка, и только потом опускается таз
      for (const k of ["L", "R"]) { const h = pt("upperleg01." + k), a = F2[k]; h[2] -= this.back; let w2 = h[1] - a.y - Math.sqrt(Math.max(0.05, LG * LG - (a.x - h[0]) ** 2 - (a.z - h[2]) ** 2)); if (w2 > 0 && a.z < h[2] + 0.02) w2 -= lift[k] = Math.min(0.08, w2); need = Math.max(need, w2); slack = Math.min(slack, -w2); }
      const drop = this.feet.hips(need, dt, moving ? 0.07 : 0.14), T = {}; for (const k of ["L", "R"]) T[k] = { th: new wn().fromArray(P.q, ix["upperleg01." + k] * 4), toe: Array.from(P.q.subarray(ix["toe." + k] * 4, ix["toe." + k] * 4 + 4)) };
      this.rise = (this.rise || 0) + ((moving ? 0 : Lt(slack - 0.002, 0, 0.06)) - (this.rise || 0)) * MotionKit.part(0.1, dt); // стоя колени почти прямые
      P.r[1] += this.rise - drop; P.r[2] -= this.back; P.fk().to(HP);
      for (const k of ["L", "R"]) {
        const a = F2[k], t = T[k], h = (this.lift[k] += (lift[k] - this.lift[k]) * MotionKit.part(0.025, dt)), y = yawQ(a.turn), e = ix["foot." + k];
        // колено смотрит туда же, куда бедро в записи: его ось z. Направление по самому колену у прямой ноги прыгает
        const kn = P3(0, 0, 1).applyQuaternion(t.th).applyQuaternion(yawQ(a.turn * 0.6)), tip = HP.q[e].clone().premultiply(y), d = P3(0, 0, 1).applyQuaternion(tip);
        tip.premultiply(new wn().setFromAxisAngle(P3(d.z, 0, -d.x).normalize(), Math.asin(Lt(h / 0.14, 0, 0.7)))); IK.leg(HP, k, P3(a.x + d.x * h * 0.3, a.y + h, a.z + d.z * h * 0.3), tip, kn); HP.q[ix["toe." + k]].fromArray(t.toe).premultiply(y);
      }
      P.from(HP); return o;
    }
  }
  return W;
})();
