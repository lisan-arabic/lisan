// Рука: ключица помогает, плечо и локоть по цели и полюсу, скручивание делится между костями предплечья. Нога тем же способом.
function ArmIK(T, R) {
  const v = () => new T.V(), q = () => new T.Q(), mid = v(), end = v(), d1 = v(), d2 = v(), n1 = v(), t1 = v(), t2 = v(), Q1 = q(), Q2 = q(), Q3 = q(), Q4 = q(), ID = q();
  const side = (s) => {
    const i = (b) => R.ix[b + "." + s], c = { cl: i("clavicle"), sh: i("shoulder01"), u1: i("upperarm01"), u2: i("upperarm02"), l1: i("lowerarm01"), l2: i("lowerarm02"), wr: i("wrist"), h1: i("upperleg01"), h2: i("upperleg02"), k1: i("lowerleg01"), k2: i("lowerleg02"), ft: i("foot"), toe: i("toe"), s };
    c.ud = R.rest[c.l1].clone().sub(R.rest[c.u1]); c.ld = R.rest[c.wr].clone().sub(R.rest[c.l1]); c.UL = c.ud.length(); c.LL = c.ld.length(); c.ud.normalize(); c.ld.normalize(); c.an = new T.V().crossVectors(c.ud, c.ld).normalize();
    c.td = R.rest[c.k1].clone().sub(R.rest[c.h1]); c.sd = R.rest[c.ft].clone().sub(R.rest[c.k1]); c.TL = c.td.length(); c.SL = c.sd.length(); c.td.normalize(); c.sd.normalize(); c.ln = new T.V(1, 0, 0);
    return c;
  };
  const S = { L: side("L"), R: side("R") };
  const lim = (x, a) => Math.max(-a, Math.min(a, x));
  // P поза, s сторона, wrist цель запястья, hq мировой поворот кисти, pole направление локтя
  function arm(P, s, wrist, hq, pole, reach = 0.16) {
    const c = S[s];
    // ключица тянется к цели не больше 14 градусов
    P.place(c.cl); P.place(c.sh); P.place(c.u1);
    t1.copy(P.p[c.u1]).sub(P.p[c.cl]).normalize(); t2.copy(wrist).sub(P.p[c.cl]).normalize();
    Q1.setFromUnitVectors(t1, t2); const an = 2 * Math.acos(Math.min(1, Math.abs(Q1.w))); const need = lim(Math.max(0, wrist.distanceTo(P.p[c.u1]) / (c.UL + c.LL) - 0.95) * 9, 1); Q1.slerpQuaternions(ID, Q1, an > 1e-4 ? Math.min(reach + need * 0.5, (0.25 + need * 0.25) / an) : 0); // далеко тянуться: плечо идёт вперёд сильнее
    P.set(c.cl, Q2.copy(Q1).multiply(P.q[c.cl])); P.place(c.sh); P.place(c.u1);
    const a = P.p[c.u1], miss = R.bend(a, c.UL, c.LL, wrist, pole, mid, end);
    d1.copy(mid).sub(a).normalize(); d2.copy(end).sub(mid).normalize(); n1.crossVectors(d1, d2);
    n1.lengthSq() < 1e-6 ? n1.crossVectors(d1, pole) : 0; n1.normalize();
    R.between(c.ud, c.an, d1, n1, Q1);
    // первая половина плеча скручена меньше: рукав не перекручивается у плеча
    t1.copy(c.ud).applyQuaternion(P.q[c.sh]); Q2.setFromUnitVectors(t1, d1).multiply(P.q[c.sh]); Q3.slerpQuaternions(Q2, Q1, 0.5);
    P.set(c.u1, Q3); P.set(c.u2, Q1); P.p[c.u2].copy(R.off[c.u2]).applyQuaternion(Q1).add(a);
    R.between(c.ld, c.an, d2, n1, Q1);
    Q2.copy(Q1).invert().multiply(hq); let tw = R.twist(Q2, c.ld); tw = lim(Math.atan2(Math.sin(tw), Math.cos(tw)), 1.75);
    P.p[c.l1].copy(mid); P.q[c.l1].copy(Q1).multiply(Q3.setFromAxisAngle(c.ld, tw * 0.22)); P.l[c.l1].copy(P.q[P.q.length && R.par[c.l1]]).invert().multiply(P.q[c.l1]);
    P.q[c.l2].copy(Q1).multiply(Q3.setFromAxisAngle(c.ld, tw * 0.72)); P.p[c.l2].copy(R.off[c.l2]).applyQuaternion(Q1).add(mid); P.l[c.l2].copy(P.q[c.l1]).invert().multiply(P.q[c.l2]);
    P.p[c.wr].copy(end); P.q[c.wr].copy(hq); P.l[c.wr].copy(P.q[c.l2]).invert().multiply(hq);
    // сгиб запястья относительно предплечья, градусы
    t1.copy(R.hands[s]._f).applyQuaternion(hq); return { miss, wrist: (Math.acos(lim(t1.dot(d2), 1)) * 180) / Math.PI, twist: (tw * 180) / Math.PI, elbow: (Math.acos(lim(-d1.dot(d2), 1)) * 180) / Math.PI };
  }
  function leg(P, s, ankle, fq, pole) {
    const c = S[s]; P.place(c.h1); const a = P.p[c.h1], miss = R.bend(a, c.TL, c.SL, ankle, pole, mid, end);
    d1.copy(mid).sub(a).normalize(); d2.copy(end).sub(mid).normalize(); n1.crossVectors(d1, d2).normalize(); // ось колена влево (+x), как в позе покоя: обратный знак закручивал ногу на 180°
    R.between(c.td, c.ln, d1, n1, Q1); P.set(c.h1, Q1); P.q[c.h2].copy(Q1); P.p[c.h2].copy(R.off[c.h2]).applyQuaternion(Q1).add(a);
    R.between(c.sd, c.ln, d2, n1, Q1); for (const k of [c.k1, c.k2]) P.q[k].copy(Q1); P.p[c.k1].copy(mid); P.p[c.k2].copy(R.off[c.k2]).applyQuaternion(Q1).add(mid);
    P.p[c.ft].copy(end); P.q[c.ft].copy(fq); P.q[c.toe].copy(fq); P.p[c.toe].copy(R.off[c.toe]).applyQuaternion(fq).add(end);
    return { miss, knee: (Math.acos(lim(-d1.dot(d2), 1)) * 180) / Math.PI };
  }
  return { arm, leg, S };
}
