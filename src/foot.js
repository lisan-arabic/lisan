// ---------- Игрок пешком в «Большом крае»: вышел из машины, ходит, бежит, подходит к двери, садится и ведёт.
// Тело и движения: src/human.js. За рулём тот же человек, руки и ноги ведёт DriverController.
const Foot = (() => {
  const man = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, vf: 0, yr: 0, st: 0, foot: 1, hp: 100 };
  const S = { st: "car", t: 0, sp: 0, g: 0, m: 0, tm: 0, lean: 0, run: 0, cy: 0, cp: 0.16, idle: 9, cam: 0 };
  let world = null, crowd = null, asked = 0, mesh = null, pose = null, seat = null, HP = null, IK = null, FG = null, G = null, hint = "", masked = 0;
  const smooth = (x) => { x = Lt(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }, at = (t, a, b) => smooth((t - a) / (b - a)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), P3 = (x, y, z) => new D(x, y, z);
  const CHILD = /finger|metacarpal/;

  // ---------- кнопки и палец
  const box = document.createElement("div"); box.id = "foot56"; box.hidden = !0;
  box.innerHTML = '<div id="f56s"><i></i></div><button id="f56r" aria-pressed="false">Бег</button>';
  const go = document.createElement("button"); go.id = "f56go"; go.hidden = !0;
  W("#pad").after(box, go);
  const stick = W("#f56s"), knob = W("#f56s i"), runB = W("#f56r"), key = new Set();
  let sid = null, sx = 0, sy = 0, jx = 0, jy = 0, lid = null, lx = 0, ly = 0;
  const XY = (e) => (Di ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);
  const show = () => { knob.style.transform = `translate(${jx * 46}px,${-jy * 46}px)`; stick.classList.toggle("on", sid !== null); };
  // Не полагаемся на синтетический click после мультитача: Chromium может
  // его подавить после touchcancel. Клавиатурный/доступный click остаётся.
  const press = (b, f) => {
    let pointer=null;
    b.addEventListener("pointerdown",e=>{
      if(e.button!==0||pointer!==null)return;
      pointer=e.pointerId;e.preventDefault();e.stopPropagation();
      try{b.setPointerCapture(pointer)}catch{}
    });
    b.addEventListener("pointerup",e=>{
      if(e.pointerId!==pointer)return;
      pointer=null;e.preventDefault();e.stopPropagation();
      const r=b.getBoundingClientRect();
      if(!b.hidden&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)f();
    });
    for(const type of ["pointercancel","lostpointercapture"])b.addEventListener(type,e=>{if(e.pointerId===pointer)pointer=null});
    b.addEventListener("click",e=>{e.stopPropagation();if(e.detail===0)f()});
  };
  press(go, () => act()); press(runB, () => { S.run = S.run ? 0 : 1; runB.setAttribute("aria-pressed", String(!!S.run)); });
  box.addEventListener("pointerdown", (e) => {
    if(e.target.closest?.("button") || driveModal59() || box.hidden || (e.pointerType==='mouse'&&e.button!==0))return;
    e.preventDefault();const [x,y]=XY(e),wide=Di?innerHeight:innerWidth,high=Di?innerWidth:innerHeight,moveSide=Zt.hd===1?x>wide*.52:x<wide*.48;
    // Один палец для движения, другой для камеры. Второй палец в зоне джойстика не меняет ракурс.
    if(moveSide&&e.pointerType!=="mouse"){
      if(sid!==null)return;sid=e.pointerId;sx=x;sy=y;jx=jy=0;
      stick.style.left=Lt(x,60,wide-60)+"px";stick.style.top=Lt(y,60,high-60)+"px";show();
    }else if(lid===null){lid=e.pointerId;lx=x;ly=y;}
    else return;
    try{box.setPointerCapture(e.pointerId);}catch{}
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerId === sid) { const [x, y] = XY(e), d = Math.hypot(x - sx, y - sy), k = d > 58 ? 58 / d : 1; jx = ((x - sx) * k) / 58; jy = (-(y - sy) * k) / 58; show(); }
    else if (e.pointerId === lid) { const [x, y] = XY(e), q = [0.0045, 0.0075, 0.012][Zt.cs] ?? 0.0075; S.cy = ang(S.cy - (x - lx) * q); S.cp = Lt(S.cp + (y - ly) * q * 0.7, -0.35, 0.95); lx = x; ly = y; S.idle = 0; }
  });
  function release(id){if(id===sid){sid=null;jx=jy=0;stick.style.left=stick.style.top="";show();}if(id===lid)lid=null;}
  for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) addEventListener(k,e=>release(e.pointerId));
  const MOVE = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", ShiftLeft: "s", ShiftRight: "s" },keyCodes=new Set();
  addEventListener("keydown", (e) => { if (en !== "race" || !I?.tour || !ne?.big || driveModal59() || e.target.closest?.("input,textarea,select,[contenteditable=true]")) return; if (e.code === "KeyE" && !e.repeat && !go.hidden) return act(); if (S.st !== "car" && MOVE[e.code]) { keyCodes.add(e.code);key.add(MOVE[e.code]); e.preventDefault(); } });
  addEventListener("keyup", (e) => {keyCodes.delete(e.code);if(![...keyCodes].some(k=>MOVE[k]===MOVE[e.code]))key.delete(MOVE[e.code]);});
  function cancelInput(){const ids=[sid,lid].filter(v=>v!==null);key.clear();keyCodes.clear();sid=lid=null;jx=jy=0;stick.style.left=stick.style.top="";show();for(const id of ids)try{if(box.hasPointerCapture?.(id))box.releasePointerCapture(id);}catch{}}
  addEventListener("blur",cancelInput);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelInput();});

  // ---------- место и двери. Всё в осях водителя (u.pilot): x влево, z вперёд
  const U = () => F.mesh.userData, ready = () => !!(crowd && U().man?.C && U().door);
  function measure() {
    const u = U(), d = u.door, o = u.pilot.position, b = d.box, lo = b.min.clone().sub(o), hi = b.max.clone().sub(o), piv = P3(...d.at).sub(o), h = P3(0, lo.y + (hi.y - lo.y) * 0.66, lo.z + 0.13);
    // наружная поверхность двери у ручки
    let x = -9; d.g.traverse((q) => { const a = q.geometry?.attributes.position; if (!a) return; for (let i = 0; i < a.count; i++) { const Y = a.getY(i) + piv.y, Z = a.getZ(i) + piv.z; if (Math.abs(Y - h.y) < 0.07 && Math.abs(Z - h.z) < 0.1) x = Math.max(x, a.getX(i) + piv.x); } });
    h.x = x > 0 ? x : hi.x - 0.03;
    F.mesh.updateMatrixWorld(!0);
    const inv = u.pilot.matrixWorld.clone().invert(), w = P3(hi.x + 0.5, 0, h.z).applyMatrix4(u.pilot.matrixWorld), gy = P3(w.x, ne.h(w.x, w.z, F.y + 1), w.z).applyMatrix4(inv).y, C = u.man.C.P, wing = (d.swing.x || 0) > 0.5;
    return { wing, u, lo, hi, piv, h, gy, seat: C.p[0].clone(), fL: C.p[R().ix["foot.L"]].clone(), fR: C.p[R().ix["foot.R"]].clone(), qL: C.q[R().ix["foot.L"]].clone(), qR: C.q[R().ix["foot.R"]].clone(),
      O: [h.x + 0.5, h.z - 0.26, -1.12], E: wing ? [hi.x + 0.46, C.p[0].z - 0.02, -0.5] : [hi.x + 0.21, Math.min(C.p[0].z + 0.2, piv.z - (piv.z - lo.z) * 0.5 - 0.2), -0.32], inn: P3(lo.x - 0.005, lo.y + (hi.y - lo.y) * 0.72, lo.z + (hi.z - lo.z) * 0.4) };
  }
  const R = () => Human.R, eu = new ze();
  const doorQ = (a) => { const s = G.u.door.swing; eu.rotation.set((s.x || 0) * a, (s.y || 0) * a, (s.z || 0) * a); return eu.quaternion; };
  const onDoor = (p, a) => p.clone().sub(G.piv).applyQuaternion(doorQ(a)).add(G.piv);
  const swing = (a) => { const q = G.u.door.g.rotation, s = G.u.door.swing; q.set((s.x || 0) * a, (s.y || 0) * a, (s.z || 0) * a); };
  const SEC = 3.5;
  // угол двери по времени посадки
  const doorA = (t) => at(t, 0.36, 1.0) * (1 - at(t, 2.5, 3.05));
  const yawQ = (y) => new wn().setFromAxisAngle(P3(0, 1, 0), y);

  // поза в момент t посадки; выход идёт по тем же точкам назад
  let RI = null; const ZERO = P3(0, 0, 0);
  function ride(t, dt) {
    const g = G, r = R(), ix = r.ix, C = g.u.man.C.P;
    C.q.length && seat.from(C).local();
    pose.rest().begin().add("idle", S.tm / Human.clips.idle.T, 1).end();
    const go1 = at(t, 0.72, 1.42), W1 = g.wing, sit = at(t, 1.62, 2.52), low = at(t, 1.34, 2.12), yaw = Wt(Wt(g.O[2], g.E[2], go1), 0, at(t, 1.6, 2.35)), stand = g.gy + pose.r[1];
    const px = Wt(Wt(g.O[0], g.E[0], go1), g.seat.x, sit), pz = Wt(Wt(g.O[1], g.E[1], go1), g.seat.z, at(t, 1.5, 2.35)), climb = Math.max(0, g.seat.y - stand), py = Wt(stand, g.seat.y, climb > 0.05 ? at(t, 1.46, 2.1) : low) + 0.03 * Math.sin(Math.PI * at(t, 1.5, 2.3));
    // стоячая поза повёрнута к машине, сидячая берётся у водителя
    const q0 = new wn(pose.l[0], pose.l[1], pose.l[2], pose.l[3]).premultiply(yawQ(yaw)); q0.toArray(pose.l, 0);
    const legs = at(t, 1.55, 2.4), body = at(t, 1.9, 2.6), arms = at(t, 1.75, 2.7);
    pose.mix(seat, (i) => { const n = r.B[i].name; return /leg|foot|toe|root/.test(n) ? legs : /spine|neck|head/.test(n) ? body : arms; });
    const duck = Math.sin(Math.PI * (W1 ? Lt((t - 1.2) / 1.4, 0, 1) : Lt((t - 1.4) / 1.25, 0, 1))) ** (W1 ? 0.9 : 1.3) * (W1 ? 1.4 : g.seat.y - g.gy < 0.36 ? 1.2 : 1), reach = Math.sin(Math.PI * Lt(t / 1.1, 0, 1));
    // наклон идёт от таза, спина почти прямая, голова смотрит в машину
    if (S.ri) { RI ||= new MotionKit.Inertia(Array.from({ length: r.n }, (_, i) => i).slice(1), r.n); if (S.ri === 1) { RI.p0.set(S.rl); RI.p1.set(S.rl); RI.seen = 2; RI.start(pose, dt || 1 / 60); S.ri = 2; } RI.r.fill(0); RI.apply(pose, 0.1, dt); RI.r.fill(0); }
    const q1 = new wn(pose.l[0], pose.l[1], pose.l[2], pose.l[3]).premultiply(new wn().setFromEuler(new ze().rotation.set(duck * 0.44 + reach * 0.04, 0, duck * 0.13))); q1.toArray(pose.l, 0);
    for (const b of [2, 3, 4, 5]) pose.turn(b, duck * 0.062 + reach * 0.012, 0, duck * 0.035);
    pose.turn(8, duck * 0.03 - 0.02, duck * -0.06, duck * 0.03); pose.turn(9, duck * 0.03, duck * -0.1, duck * 0.02);
    // руки идут вперёд, к рулю и порогу, а не висят за спиной
    for (const k of ["L", "R"]) { const a = (1 - arms) * duck; pose.turn(ix["upperarm01." + k], -a * (k === "R" || W1 ? 1.15 : 0.6), 0, a * (k === "L" ? (W1 ? 0.12 : -0.1) : -0.12)); pose.turn(ix["lowerarm01." + k], -a * (k === "R" || W1 ? 0.5 : 0.15), 0, 0); }
    pose.r[0] = px + duck * 0.02; pose.r[1] = py; pose.r[2] = pz - duck * 0.05;
    pose.fk().to(HP);
    // стопы: два шага к проёму, правая внутрь, левая внутрь
    const plant = (c, side, lat) => { const y = c[2]; return P3(c[0] + Math.cos(y) * lat * side, g.gy + 0.073, c[1] - Math.sin(y) * lat * side + 0.02); }, sill = Math.max(g.lo.y + 0.03, g.fL.y - 0.02);
    const foot = (side, a0, a1, b0, b1, end, qe1) => {
      const A = plant(g.O, side, 0.1).add(S.sh ? S.sh[side > 0 ? 0 : 1] : ZERO), B = plant(g.E, side, 0.095), u1 = at(t, a0, a1), u2 = at(t, b0, b1), p = A.lerp(B, u1); p.y += Math.sin(Math.PI * u1) * 0.07;
      // высокая машина: левая нога сначала на подножку
      if (side > 0 && climb > 0.3) { const v = at(t, 1.16, 1.5); B.set(g.hi.x - 0.02, Math.min(g.lo.y - 0.2, g.gy + 0.6) + 0.073, B.z - 0.04); p.lerp(B, v); p.y += Math.sin(Math.PI * v) * 0.1; }
      if (u2 > 0) { const m = P3((g.lo.x + g.hi.x) / 2 + 0.04, sill + 0.17, Wt(B.z, end.z, 0.45)), k = 1 - u2; p.set(k * k * p.x + 2 * k * u2 * m.x + u2 * u2 * end.x, 0, k * k * p.z + 2 * k * u2 * m.z + u2 * u2 * end.z); p.y = k * k * k * B.y + 3 * k * k * u2 * (m.y + 0.08) + 3 * k * u2 * u2 * (m.y + 0.02) + u2 * u2 * u2 * end.y; }
      const q = yawQ(Wt(g.O[2], g.E[2], u1) + side * 0.12 + (S.sh ? S.sh[side > 0 ? 2 : 3] * (1 - u1) : 0)).multiply(new wn().setFromAxisAngle(P3(1, 0, 0), Math.sin(Math.PI * u2) * 0.35)); q.slerp(qe1, smooth(u2 * 1.3 - 0.3)); return [p, q];
    };
    const [pR, qR] = foot(-1, 1.02, 1.4, 1.5, 2.1, g.fR, g.qR), [pL, qL] = foot(1, 0.74, 1.1, climb > 0.3 ? 2.12 : 2.0, climb > 0.3 ? 2.66 : 2.6, g.fL, g.qL), f = yawQ(Wt(yaw, 0, legs));
    IK.leg(HP, "R", pR, qR, P3(-0.18, 0.12 + legs * 0.9, 1 - legs * 0.9).applyQuaternion(f)); IK.leg(HP, "L", pL, qL, P3(0.18, 0.12 + legs * 0.9, 1 - legs * 0.9).applyQuaternion(f));
    // левая рука: ручка снаружи, потом ручка изнутри
    if (t < 0.75) { const Q = g.u.pilot.matrixWorld, o = (p, y) => { const w = p.clone().applyMatrix4(Q); return [w.x, w.z, F.yaw + y]; }; const tl = P3(0, 0, 1).applyQuaternion(qL).setY(0).multiplyScalar(0.13), tr = P3(0, 0, 1).applyQuaternion(qR).setY(0).multiplyScalar(0.13); S.rf = { L: o(pL.clone().add(tl), g.O[2] + 0.12), R: o(pR.clone().add(tr), g.O[2] - 0.12) }; }
    // правая рука находит руль, как только он в досягаемости
    { const w = at(t, 1.8, 2.25); if (w > 0.001) { const b = ix["wrist.R"]; IK.arm(HP, "R", HP.p[b].clone().lerp(P3(seat.p[b * 3], seat.p[b * 3 + 1], seat.p[b * 3 + 2]), w), HP.q[b].clone().slerp(new wn().fromArray(seat.q, b * 4), w), P3(-0.5, -1, -0.35).applyQuaternion(f)); } }
    const a = doorA(t), w1 = at(t, 0.02, 0.36) * (1 - (W1 ? at(t, 0.9, 1.15) : at(t, 1.75, 2.05))), w2 = at(t, 2.25, 2.55) * (1 - at(t, 3.0, 3.3));
    if (w1 > 0.001 || w2 > 0.001) {
      const out = w1 > w2, dq = doorQ(a).clone(), H = r.hands.L, fw = (out ? P3(-0.25, 0.18, 0.95) : P3(0.45, 0.05, 0.9)).normalize().applyQuaternion(dq), pn = (out ? P3(-0.9, -0.3, -0.2) : P3(0.9, -0.2, -0.4)).applyQuaternion(dq); pn.addScaledVector(fw, -pn.dot(fw)).normalize();
      // распашная дверь: рука переходит с ручки на её край и держится за него, пока человек садится
      // ладонь ложится на дверь изнутри, пальцы к краю, большой палец вверх
      const ed = out && !W1 ? at(t, 0.9, 1.3) : 0, hq = r.between(H._f, H._p, fw, pn, new wn()), tip = onDoor(out ? g.h : g.inn, a), WR = ix["wrist.L"], w = out ? w1 : w2;
      if (ed > 0) { const e1 = P3(0.12, -0.3, -1).normalize().applyQuaternion(dq), e2 = P3(1, 0, 0).applyQuaternion(dq); e2.addScaledVector(e1, -e2.dot(e1)).normalize(); hq.slerp(r.between(H._f, H._p, e1, e2, new wn()), ed); fw.lerp(e1, ed).normalize(); pn.lerp(e2, ed); tip.lerp(onDoor(P3(g.inn.x, g.h.y + 0.02, g.lo.z), a), ed).addScaledVector(P3(0, 0, -1).applyQuaternion(dq), 0.1 * Math.sin(Math.PI * ed)); }
      const wrist = tip.clone().addScaledVector(fw, -0.115).addScaledVector(pn, -0.032);
      wrist.lerpVectors(HP.p[WR], wrist, w); hq.slerp(HP.q[WR], 1 - w);
      IK.arm(HP, "L", wrist, hq, P3(0.5, -1, -0.35).applyQuaternion(f));
      FG.apply(HP, "L", FG.mix(Human.HAND, [[20, 22, 20, 0], [38, 48, 30, 0], [40, 50, 30, 0], [42, 50, 30, 0], [44, 50, 30, 0]], w));
    }
    pose.from(HP);
    // последние мгновения: полностью поза водителя
    const e = at(t, 3.05, SEC); e > 0 && pose.blend(seat, e);
    swing(a);
    g.u.ajar(a > 0.02 || t < SEC);
    // где человек в мире: для камеры и жителей
    const wp = P3(pose.p[0], g.gy, pose.p[2]).applyMatrix4(g.u.pilot.matrixWorld); man.x = wp.x; man.z = wp.z; man.y = Wt(ne.h(wp.x, wp.z, F.y + 1), F.y, sit); man.yaw = F.yaw + yaw; man.vx = man.vz = man.vf = 0;
  }

  // ---------- ходьба
  const near = [];
  function clear(dt) {
    const r = 0.3, fake = { x: man.x, z: man.z, y: man.y, C: F.C };
    for (let n = 0; n < 3; n++) {
      let any = 0;
      const list = Solid.gather(ne, fake, 0), test = (o, hx, hz, R0) => {
        const dx = man.x - o.x, dz = man.z - o.z;
        if (R0) { const d = Math.hypot(dx, dz), k = R0 + r - d; if (k > 0) { const l = d || 1; man.x += (dx / l) * k; man.z += (dz / l) * k; any = 1; } return; }
        const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = Lt(lx, -hx, hx), qz = Lt(lz, -hz, hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d >= r) return; any = 1; let k;
        if (d > 1e-5) { ex /= d; ez /= d; k = r - d; } else { const a = hx - Math.abs(lx), b = hz - Math.abs(lz); a < b ? ((ex = Math.sign(lx) || 1), (ez = 0), (k = a + r)) : ((ex = 0), (ez = Math.sign(lz) || 1), (k = b + r)); }
        man.x += (ex * o.c + ez * o.s) * k; man.z += (-ex * o.s + ez * o.c) * k;
      };
      for (const o of list) if (!o.gone && !o.soft) test(o, o.hx, o.hz, o.r);
      for (const c of [F, ...Array.from(Qn.values(), (q) => q.car)]) { if (!Number.isFinite(c.x) || Math.hypot(c.x - man.x, c.z - man.z) > 6) continue; const [w, f, b] = Solid.shell(c), s = Math.sin(c.yaw), q = Math.cos(c.yaw), m = (f - b) / 2; test({ x: c.x + s * m, z: c.z + q * m, s, c: q }, w - 0.04, (f + b) / 2, 0); }
      if (!any) break;
    }
  }
  // точка у двери и обход машины с её стороны
  function goal() {
    const s = Math.sin(F.yaw), c = Math.cos(F.yaw), L = (x, z) => [F.x + x * c + z * s, F.z - x * s + z * c], dx = man.x - F.x, dz = man.z - F.z, lx = dx * c - dz * s, lz = dx * s + dz * c, [w, f, b] = Solid.shell(F), p = U().pilot.position, O = L(G.O[0] + p.x, G.O[1] + p.z);
    if (lx > w + 0.1) return [O, 1];
    const front = lz + 0.4 > (f - b) / 2, ez = front ? f + 0.55 : -b - 0.55; if (Math.abs(lz) < Math.abs(ez) - 0.3 && lx < w) return [L(Math.min(lx, -w - 0.6), ez + (front ? 0.1 : -0.1)), 0];
    return [L(w + 0.62, ez), 0];
  }
  function walk(dt) {
    const modal=driveModal59();if(modal){cancelInput();if(S.st==="go")S.st="walk";}
    if(Police58.locked(ne)&&S.st==="go"){S.st="walk";S.sp=0;}
    let mx = jx + (key.has("r") ? 1 : 0) - (key.has("l") ? 1 : 0), my = jy + (key.has("f") ? 1 : 0) - (key.has("b") ? 1 : 0), pad = $u();
    if (pad) { const [a, b] = pad.axes; Math.hypot(a, b) > 0.16 && ((mx += a), (my -= b)); const c = pad.axes[2] || 0, d = pad.axes[3] || 0; if (Math.hypot(c, d) > 0.16) { S.cy = ang(S.cy - c * dt * 2.6); S.cp = Lt(S.cp + d * dt * 1.6, -0.35, 0.95); S.idle = 0; } }
    let k = Math.min(1, Math.hypot(mx, my)), want = null, top = k < 0.12 ? 0 : key.size ? (key.has("s") || S.run ? 4.3 : 1.55) : S.run ? Wt(1.6, 4.3, k) : Wt(0.9, 2.9, smooth((k - 0.25) / 0.75));
    if(modal)top=0;
    if (S.st === "go") {
      if (top > 0) S.st = "walk"; // сам пошёл: посадку отменил
      else {
        const [p, last] = goal(), d = Math.hypot(p[0] - man.x, p[1] - man.z); S.t += dt; want = Math.atan2(p[0] - man.x, p[1] - man.z); top = Math.min(last ? 2.1 : 3.1, 0.5 + d * 2.2);
        if (last && (d < 0.13 || S.t > 9)) { const a = F.yaw + G.O[2]; S.fix = (S.fix || 0) + dt; want = a; top = 0; man.x += (p[0] - man.x) * Math.min(1, dt * 7); man.z += (p[1] - man.z) * Math.min(1, dt * 7); if (Math.abs(ang(a - man.yaw)) < 0.12 || S.fix > 0.8) { G = measure(); S.st = "in"; S.t = 0; S.fix = 0; enter(); S.from = [man.x, man.z, man.yaw]; return; } }
      }
    } else if (top > 0) want = S.cy + Math.atan2(-mx, my);
    if(Police58.locked(ne)){top=0;want=null;if(S.st==="go")S.st="walk";}
    S.want = want;
    if (want !== null) { const t = ang(want - man.yaw), rate = S.sp > 2.2 ? 7 : S.sp < 0.9 && Math.abs(t) > 1.2 ? 7.5 : 9, y = Lt(t * 9, -rate, rate) * dt; man.yaw = ang(man.yaw + (Math.abs(y) > Math.abs(t) ? t : y)); man.yr = y / (dt || 1); if (Math.abs(S.pivot ? ang(want - (S.vy ?? man.yaw)) : t) > (S.pivot ? 0.8 : 1.9)) { S.pivot = 1; top = 0; } else { S.pivot = 0; if (S.sp < 1.6) top *= Math.max(0.3, Math.cos(t)) ** 2; } } else man.yr = S.pivot = 0;
    S.sp += Lt(top - S.sp, -11 * dt, 6.5 * dt); if (!top && S.sp < 0.06) S.sp = 0;
    const x0 = man.x, z0 = man.z; man.x += Math.sin(man.yaw) * S.sp * dt; man.z += Math.cos(man.yaw) * S.sp * dt;
    clear(dt);
    // вода и обрыв: дальше не идёт
    const y = ne.h(man.x, man.z, man.y + 0.6); if ((ne.waterAt(man.x, man.z) ?? -1e9) > y + 0.55 || y - man.y > 0.75) { man.x = x0; man.z = z0; }
    const g = ne.h(man.x, man.z, man.y + 0.6); man.y += g < man.y - 0.5 ? -Math.min(man.y - g, 7 * dt) : (g - man.y) * (1 - Math.exp(-dt * 16));
    const v = Math.hypot(man.x - x0, man.z - z0) / (dt || 1); man.vx = (man.x - x0) / (dt || 1); man.vz = (man.z - z0) / (dt || 1); man.vf = Math.min(v, S.sp);
    S.sp = Math.min(S.sp, v * 1.5 + 0.35);
  }
  // ---------- тело пешком: src/walker.js
  let me = null;
  function body(dt) {
    me ||= new Walker(0.5, { who: { arm: 1.02, chest: 0.02, head: 0.02, wait: 5.5, calm: 1, toe: 0.07 } });
    if (S.fresh) { S.fresh = 0; me.fresh = 1; if (S.rf) { me.plant(S.rf); me.from(pose); } pose.rest(); }
    const cam = ang(S.cy - man.yaw), still = man.vf < 0.1;
    me.step(pose, dt, { x: man.x, y: man.y, z: man.z, yaw: man.yaw, v: man.vf, want: S.want, look: S.st !== "walk" ? null : Math.abs(cam) > 2.1 ? 0 : cam, nod: still ? (S.cp - 0.16) * 0.5 : 0, full: 1, ground: (X, Z) => ne.h(X, Z, man.y + 0.6) });
    S.vy = me.vy;
  }

  // ---------- камера за спиной
  const cp = new D(), ct = new D();
  // камера не влезает в свою машину: проходит над крышей
  const over = (x, z) => { const [w, f, b] = Solid.shell(F), s = Math.sin(F.yaw), c = Math.cos(F.yaw), X = x - F.x, Z = z - F.z, l = X * s + Z * c; return G && Math.abs(X * c - Z * s) < w + 0.5 && l < f + 0.5 && l > -b - 0.5 ? F.y + G.hi.y + G.u.pilot.position.y + 1.05 : -1e9; };
  function cam(dt) {
    if (S.st === "car" && S.cam <= 0) return !1;
    if (S.st === "car") { S.cam = 0; return !1; }
    const first = !S.cam; S.cam = 1; S.idle += dt;
    if (S.st === "walk" && lid===null && S.idle > 1.4 && man.vf > 0.5) S.cy = ang(S.cy + ang(man.yaw - S.cy) * (1 - Math.exp(-dt * 0.9)));
    const tall = zl() < 0.8, rideNow = S.st === "in" || S.st === "out", far = (rideNow ? 4.2 : 2.9 + man.vf * 0.17) * (tall ? 1.3 : 1), h = 1.42, fx = man.x, fz = man.z, R0 = Solid.sight(ne, fx, fz, S.cy, far + 0.4), d = Math.min(far, Math.max(1.1, R0 - 0.3)), c = Math.cos(S.cp), k = 1 - Math.exp(-dt * (rideNow ? 5 : 14));
    const off = rideNow ? 0 : 0.28, X = fx - Math.sin(S.cy) * d * c - Math.cos(S.cy) * off, Z = fz - Math.cos(S.cy) * d * c + Math.sin(S.cy) * off, Y = Math.max(man.y + h + Math.sin(S.cp) * d, ne.h(X, Z, man.y + 2) + 0.35, over(X, Z));
    if (first) { cp.copy(Xt.position); ct.set(fx, man.y + h, fz); }
    const kk = first ? 0 : S.blend > 0 ? 1 - Math.exp(-dt * 4) : k; S.blend = Math.max(0, (S.blend || 0) - dt);
    cp.x += (X - cp.x) * kk; cp.y += (Y - cp.y) * kk; cp.z += (Z - cp.z) * kk; ct.x += (fx - Math.cos(S.cy) * off - ct.x) * Math.max(k, kk); ct.y += (man.y + h - ct.y) * k; ct.z += (fz + Math.sin(S.cy) * off - ct.z) * Math.max(k, kk);
    Xt.position.copy(cp); Xt.up.set(0, 1, 0); Xt.lookAt(ct); Xt.near = 0.12; Wr += ((tall ? 70 : 55) - Wr) * Math.min(1, dt * 5); Xt.fov = Wr + H.pvview; Xt.updateProjectionMatrix();
    return !0;
  }

  // ---------- главное
  function act() {
    if (!ready() || Police58.locked(ne) || driveModal59()) return;
    if (S.st === "car") { if (Math.abs(F.vf) > 0.8 || F.air > 0.1) return; G = measure(); if (blocked()) return jn("Дверь не открыть: рядом стена", 1.6); cancelDrive59();S.st = "out"; S.ri = 0; S.sh = null; S.t = SEC; S.cy = F.yaw - 0.75; S.cp = 0.2; S.cam = 0; S.blend = 1.2; S.sp = 0; S.idle = 0; F.vx = F.vz = 0; document.documentElement.classList.add("onfoot"); mark(); }
    else if (S.st === "walk" && hint === "in") { G = measure(); S.st = "go"; S.t = S.fix = 0; }
    else if (S.st === "go") S.st = "walk";
  }
  // встал у двери: поза и стопы продолжаются, а не переставляются
  function enter() {
    S.rl = pose.l.slice(); S.ri = 1; S.sh = null; if (!me) return; const M = G.u.pilot.matrixWorld.clone().invert(), o = [];
    for (const [k, side] of [["L", 1], ["R", -1]]) { const f = me.feet.f[k], w = P3(f.x, man.y, f.z).applyMatrix4(M), y = ang(f.yaw - F.yaw), t = G.O[2] + side * 0.12, x = G.O[0] + Math.cos(G.O[2]) * 0.1 * side, z = G.O[1] - Math.sin(G.O[2]) * 0.1 * side + 0.02; const d = P3(w.x - Math.sin(y) * 0.13 - x, 0, w.z - Math.cos(y) * 0.13 - z), dy = ang(y - t); o.push(d.length() < 0.35 ? d : ZERO, Math.abs(dy) < 1 ? dy : 0); }
    S.sh = [o[0], o[2], o[1], o[3]];
  }
  const spot = () => P3(G.O[0], G.gy, G.O[1]).applyMatrix4(G.u.pilot.matrixWorld);
  function blocked() { const p = spot(), o = Solid.inside(ne, p.x, p.z, 0.18); return !!o && !o.on; }
  function mark() { const m = S.st !== "car" ? 1 : 0; box.hidden = S.st !== "walk" && S.st !== "go"; if (box.hidden&&(sid!==null||lid!==null||key.size))cancelInput(); S.on = m; }
  function back() { cancelInput(); S.run=0;runB.setAttribute("aria-pressed","false");S.st = "car"; S.cam = 0; G && (swing(0), G.u.ajar(!1)); document.documentElement.classList.remove("onfoot"); mark(); if (en === "race" && F) { Yn.copy(Xt.position); as.set(F.x, F.y + 1.35, F.z); Wr = Xt.fov - H.pvview; } Pilot.reset(1); }
  function reset() { if (S.st !== "car") back(); go.hidden = !0; if (crowd && world !== ne) { crowd.dispose(); crowd = mesh = null; asked = 0; world = null; } }
  function step(dt) {
    if (!I?.tour || !ne?.big || Ot || F.fin) return reset();
    if (world !== ne) { reset(); world = ne; }
    if (!crowd) { if (!asked && typeof DecompressionStream !== "undefined") { asked = 1; const w = ne; Human.load().then(() => { if (w !== ne || crowd) return; pose = new Human.Pose(); seat = new Human.Pose(); const r = Human.R; HP = r.pose(); IK = ArmIK(Man.T, r); FG = FingerGrip(Man.T, r); crowd = new Human.Crowd(w.group, 1, { near: !0 }); crowd.dress(0, Human.OWN()); mesh = crowd.sets.civil[0].m; }).catch((e) => console.warn("Персонаж", e)); } return; }
    if (S.st !== "car") { Object.assign(F.inp, { s: 0, g: 0, b: 0, n: 0, rv: 0, hb: 1, hold: 1, nu: 1, rev: 0 }); if (S.mesh !== F.mesh) back(); }
    S.mesh = F.mesh;
    if (S.st === "out") { S.t -= dt * 1.08; if (S.t <= 0) { const p = spot(); man.x = p.x; man.z = p.z; man.yaw = ang(F.yaw + G.O[2]); man.y = ne.h(p.x, p.z, F.y + 1); swing(0); G.u.ajar(!1); S.st = "walk"; S.fresh = 1; S.mv = 0; S.m = 0; S.sp = 0; S.idle = 0; mark(); } }
    else if (S.st === "in") { S.t += dt; if (S.t >= SEC) back(); }
    else if (S.st === "walk" || S.st === "go") { walk(dt); mark(); }
    // кнопка: выйти или сесть
    const p = U().pilot?.position, far = Math.hypot(man.x - F.x, man.z - F.z); hint = S.st === "car" ? (ready() && Math.abs(F.vf) < 0.6 && !I.service43 && !I.wash49 && I.t > 0.6 && !Tune.on ? "out" : "") : S.st === "walk" && far < 4.6 && Math.abs(man.y - F.y) < 1.6 ? "in" : S.st === "go" ? "stop" : "";
    const busy=driveModal59(); go.hidden = !hint || busy; const label = { out: "Выйти", in: "Сесть в машину", stop: "Отмена", "": "" }[hint]; if (go.textContent !== label) go.textContent = label;
  }
  // после камеры: собрать позу и поставить модель
  function draw(dt) {
    if (!crowd || world !== ne) return;
    const u = U(), m = u.man; if (!m?.C) { mesh.visible = !1; return; }
    for (const o of m.g.children) o.visible = !1;
    const inside = S.st === "car" || S.st === "in" || S.st === "out", first = S.st === "car" && H.view === 1 && !F.fin && !Pilot.back(), hide = first ? 1 : 0;
    if (hide !== masked) { masked = hide; const f = Human.OWN(); hide && f.hide.push("head", "hair"); crowd.dress(0, f); }
    crowd.begin();
    if (inside) {
      mesh.parent !== u.pilot && u.pilot.add(mesh); u.pilot.visible = !0;
      if (S.st === "car") pose.from(m.C.P); else { S.tm += dt; u.pilot.updateWorldMatrix(!0, !1); ride(Lt(S.t, 0, SEC), dt); }
      pose.write(crowd.a, 0); crowd.put("civil", 0, 0, 0, 0, 0, 0, 1, 1);
    } else { mesh.parent !== ne.group && ne.group.add(mesh); body(dt); pose.write(crowd.a, 0); crowd.put("civil", 0, 0, man.x, man.y, man.z, S.vy ?? man.yaw, 1); }
    crowd.end();
  }
  return { man, step, draw, cam, act, reset,cancelInput,S,get input(){return {move:sid,look:lid,x:jx,y:jy};}, get on() { return S.st !== "car" ? 1 : 0; }, get cab() { return S.st === "in" || S.st === "out" ? 1 : 0; }, get pose() { return pose; }, get walker() { return me; }, get mesh() { return mesh; }, get G() { return G; }, SEC };
})();
// кто сейчас игрок: машина или человек
const Me = () => (Foot.on ? Foot.man : F);
window.__foot = Foot;
