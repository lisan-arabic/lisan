// Пеший человек поверх готовых записей ходьбы: вес, опора, взгляд, переходы. Не зависит от движка: только числа и массивы.
// Источники приёмов: references/game-animation.md. Единицы: метры, секунды, радианы; y вверх, z вперёд, x влево.
const MotionKit = (() => {
  const LN2 = 0.6931472, lim = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (x) => ((x = lim(x, 0, 1)), x * x * x * (x * (6 * x - 15) + 10));
  // доля пути за dt при времени половины пути h: одинаково при 30 и 60 кадрах, в отличие от x += (цель - x) * k * dt
  const part = (h, dt) => 1 - Math.pow(2, -dt / Math.max(h, 1e-5));
  // пружина без перелёта; h время половины пути
  class Spring { constructor(x = 0) { this.x = x; this.v = 0; } to(g, h, dt) { const y = (2 * LN2) / Math.max(h, 1e-5), a = this.x - g, b = this.v + a * y, e = Math.exp(-y * dt); this.x = e * (a + b * dt) + g; this.v = e * (this.v - b * y * dt); return this.x; } set(x) { this.x = x; this.v = 0; } }
  // пружина с перелётом для мягкого догоняния: f Гц, z затухание
  class Soft { constructor() { this.x = this.v = 0; } to(g, f, z, dt) { const w = 6.2832 * f, n = Math.ceil(dt / 0.008) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += (w * w * (g - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; } return this.x; } }

  // ---------- переход без смешивания: новая запись включается сразу, разница со старой позой гаснет
  class Inertia {
    constructor(bones, n) { this.b = bones; this.o = new Float32Array(bones.length * 3); this.w = new Float32Array(bones.length * 3); this.r = new Float32Array(6); this.p1 = new Float32Array(n * 4); this.p0 = new Float32Array(n * 4); this.r1 = new Float32Array(3); this.r0 = new Float32Array(3); this.on = 0; this.seen = 0; }
    static log(a, b, i, out, k) { // log(a * b^-1) кости i
      const x = -b[i], y = -b[i + 1], z = -b[i + 2], w = b[i + 3], X = a[i], Y = a[i + 1], Z = a[i + 2], W = a[i + 3];
      let qx = W * x + X * w + Y * z - Z * y, qy = W * y - X * z + Y * w + Z * x, qz = W * z + X * y - Y * x + Z * w, qw = W * w - X * x - Y * y - Z * z;
      if (qw < 0) ((qx = -qx), (qy = -qy), (qz = -qz), (qw = -qw));
      const s = Math.hypot(qx, qy, qz), f = s > 1e-6 ? (2 * Math.atan2(s, qw)) / s : 2; ((out[k] = qx * f), (out[k + 1] = qy * f), (out[k + 2] = qz * f));
    }
    // вызвать в кадре, где сменилась запись: P уже держит новую позу
    start(P, dt) {
      if (this.seen < 2) return; const t = [0, 0, 0];
      this.b.forEach((b, n) => { Inertia.log(this.p1, P.l, b * 4, this.o, n * 3); Inertia.log(this.p1, this.p0, b * 4, t, 0); for (let k = 0; k < 3; k++) this.w[n * 3 + k] = lim(t[k] / dt, -9, 9); });
      for (let k = 0; k < 3; k++) ((this.r[k] = this.r1[k] - P.r[k]), (this.r[k + 3] = lim((this.r1[k] - this.r0[k]) / dt, -1.5, 1.5)));
      this.on = 1;
    }
    apply(P, h, dt) {
      if (this.on) {
        const y = (2 * LN2) / h, e = Math.exp(-y * dt), o = this.o, w = this.w, r = this.r; let m = 0;
        for (let i = 0; i < o.length; i++) { const j = w[i] + o[i] * y; o[i] = e * (o[i] + j * dt); w[i] = e * (w[i] - j * y * dt); m = Math.max(m, Math.abs(o[i])); }
        for (let i = 0; i < 3; i++) { const j = r[i + 3] + r[i] * y; r[i] = e * (r[i] + j * dt); r[i + 3] = e * (r[i + 3] - j * y * dt); P.r[i] += r[i]; }
        const l = P.l;
        this.b.forEach((b, n) => { const x = o[n * 3], yy = o[n * 3 + 1], z = o[n * 3 + 2], a = Math.hypot(x, yy, z); if (a < 1e-5) return; const s = Math.sin(a / 2) / a, ax = x * s, ay = yy * s, az = z * s, aw = Math.cos(a / 2), i = b * 4, X = l[i], Y = l[i + 1], Z = l[i + 2], W = l[i + 3]; ((l[i] = aw * X + ax * W + ay * Z - az * Y), (l[i + 1] = aw * Y - ax * Z + ay * W + az * X), (l[i + 2] = aw * Z + ax * Y - ay * X + az * W), (l[i + 3] = aw * W - ax * X - ay * Y - az * Z)); });
        if (m < 0.002) this.on = 0;
      }
      this.p0.set(this.p1); this.p1.set(P.l); for (let k = 0; k < 3; k++) ((this.r0[k] = this.r1[k]), (this.r1[k] = P.r[k])); this.seen++;
    }
  }

  // ---------- когда стопа стоит: считается один раз на запись
  // at(u) ставит позу записи в долю цикла u и возвращает [носок L, пятка L, носок R, пятка R] = [x,y,z]
  function contacts(at, v, T, n = 32) {
    const A = Array.from({ length: n }, (_, i) => at(i / n).map((a) => a.slice())), out = { L: new Uint8Array(n), R: new Uint8Array(n), off: {} }, dt = T / n;
    for (const [s, k] of [["L", 0], ["R", 2]]) {
      const low = Math.min(...A.map((a) => a[k][1])), lowH = Math.min(...A.map((a) => a[k + 1][1]));
      for (let i = 0; i < n; i++) { const a = A[i], b = A[(i + 1) % n], toe = a[k][1] - low < 0.03 && Math.hypot(b[k][0] - a[k][0], b[k][2] - a[k][2] + v * dt) / dt < 0.35 * v + 0.15, heel = a[k + 1][1] - lowH < 0.03 && Math.hypot(b[k + 1][0] - a[k + 1][0], b[k + 1][2] - a[k + 1][2] + v * dt) / dt < 0.35 * v + 0.15; out[s][i] = toe || heel ? 1 : 0; }
      for (let i = 0; i < n; i++) if (out[s][i] && !out[s][(i + 1) % n] && !out[s][(i + 2) % n]) out.off[s] = ((i + 1) % n) / n;
    }
    return out;
  }

  // ---------- стопы: стоящая не едет, стоя на месте человек переступает
  // W(x,z) из осей человека в мир и обратно задаёт yaw; ground(x,z) высота земли относительно ног
  class Feet {
    constructor() { this.f = { L: this.one(), R: this.one() }; this.drop = new Spring(); this.step = null; }
    one() { return { lock: 0, x: 0, z: 0, yaw: 0, dx: 0, dz: 0, dy: 0, u: 1, h: 0, sx: 0, sz: 0, sy: 0, lift: 0, g: new Spring() }; }
    free() { for (const s of ["L", "R"]) { const f = this.f[s]; ((f.lock = 0), (f.dx = f.dz = f.dy = 0), (f.u = 1)); } this.step = null; }
    // toe, ank точки записи в осях человека; down стоит ли стопа в записи; still стоит ли человек
    solve(M, yaw, toe, ank, down, still, ground, dt, rate = 0) {
      // быстро крутится на месте: шаги чаще, и стопа встаёт с опережением, туда, где тело будет
      const turn = Math.min(1, Math.abs(rate) / 5), dur = 0.3 - 0.14 * turn, ahead = lim(rate * 0.16, -0.85, 0.85), ca = Math.cos(ahead), sa = Math.sin(ahead);
      const s = Math.sin(yaw), c = Math.cos(yaw), out = {}; if (!still) this.rest = 0; this.mv = still ? 0 : (this.mv || 0) + dt; const far = 0.13 + 0.12 * Math.max(0, 1 - this.mv / 0.4); // на первом шаге опорной стопе можно отстать сильнее
      for (const k of ["L", "R"]) {
        const f = this.f[k], t = toe[k], X = M.x + t[0] * c + t[2] * s, Z = M.z - t[0] * s + t[2] * c, was = f.lock; f.lift = 0;
        if (still) {
          if (!was && f.u >= 1) { f.x = X + f.dx; f.z = Z + f.dz; f.yaw = yaw + f.dy; f.lock = 1; if (f.up > 0.02) this.go(k, f); }
        } else { f.u = 1; this.step = null; if (down[k] && !was) { f.x = X + f.dx; f.z = Z + f.dz; f.yaw = yaw + f.dy; f.lock = 1; } if (!down[k]) f.lock = 0; }
        if (Math.hypot(f.x - X, f.z - Z) > 0.7 && (f.lock || f.u < 1)) { f.lock = 0; f.u = 1; f.dx = f.dz = f.dy = 0; this.step = null; } // человека перенесли: стопы с ним
        if (f.lock) { ((f.dx = f.x - X), (f.dz = f.z - Z), (f.dy = wrap(f.yaw - yaw))); if (!still && (Math.hypot(f.dx, f.dz) > far || Math.abs(f.dy) > 0.7 + (far - 0.13) * 3)) f.lock = 0; }
        else if (f.u >= 1) { const p = 1 - part(still ? 0.08 : 0.055, dt); ((f.dx *= p), (f.dz *= p), (f.dy *= p)); }
        if (f.u < 1) { // переступание: 0,3 с, стопа поднимается на 5 см и летит к месту под телом
          f.u = Math.min(1, f.u + dt / dur); const e = ease(f.u), q = 1 - e, rx = X - M.x, rz = Z - M.z, X2 = M.x + rx * ca + rz * sa, Z2 = M.z - rx * sa + rz * ca; ((f.dx = f.sx * q + X2 * e - X), (f.dz = f.sz * q + Z2 * e - Z), (f.dy = wrap(wrap(f.sy - yaw) * q + ahead * e)), (f.lift = 0.05 * Math.sin(Math.PI * f.u) + f.h * q));
          if (f.u >= 1) { ((f.x = X2), (f.z = Z2), (f.yaw = yaw + ahead), (f.lock = 1), (this.step = null)); }
        }
        { const rx = X - M.x, rz = Z - M.z; f.far = Math.hypot(f.dx + rx - rx * ca - rz * sa, f.dz + rz + rx * sa - rz * ca) / 0.075 + Math.abs(wrap(f.dy - ahead)) / 0.5; } // сколько до места, где стопа нужна
        f.up = t[1];
      }
      if (still && !this.step) { // одна стопа за раз, первой та, что дальше от своего места
        const k = this.f.L.far * (this.last === "L" ? 0.5 : 1) > this.f.R.far * (this.last === "R" ? 0.5 : 1) ? "L" : "R"; this.rest = (this.rest || 0) + dt; if (this.f[k].far > (this.rest > 0.45 ? 0.45 : 1)) this.go(k, this.f[k]); // постоял: маленьким шагом поправить и то, что терпел на ходу
      }
      for (const k of ["L", "R"]) {
        const f = this.f[k], t = toe[k], a = ank[k], X = M.x + t[0] * c + t[2] * s + f.dx, Z = M.z - t[0] * s + t[2] * c + f.dz, lx = (X - M.x) * c - (Z - M.z) * s, lz = (X - M.x) * s + (Z - M.z) * c, rx = a[0] - t[0], rz = a[2] - t[2], C = Math.cos(f.dy), S = Math.sin(f.dy), h = f.g.to(ground(X, Z), 0.045, dt);
        out[k] = { x: lx + rx * C + rz * S, y: a[1] + h + f.lift, z: lz - rx * S + rz * C, turn: f.dy, ground: h, moved: Math.abs(f.dx) + Math.abs(f.dz) + Math.abs(f.dy) + Math.abs(h) + f.lift };
      }
      return out;
    }
    go(k, f) { ((f.lock = 0), (f.u = 0), (f.sx = f.x), (f.sz = f.z), (f.sy = f.yaw), (f.h = Math.max(0, (f.up || 0) - 0.03)), (this.step = this.last = k)); }
    // таз вниз, если нога не достаёт (колено не выпрямлять до конца)
    hips(need, dt, most = 0.16) { return this.drop.to(Math.min(most, Math.max(0, need)), need > this.drop.x ? 0.03 : 0.1, dt); }
  }

  // ---------- характер человека: зерно 0..1 -> походка и осанка. Разброс небольшой, силуэт уже другой
  function persona(seed) { const r = (k) => { const v = Math.sin(seed * 91.7 + k * 47.3) * 9137.13; return (v - Math.floor(v)) * 2 - 1; }; return { arm: 1 + 0.28 * r(1), chest: 0.022 + 0.035 * r(2), head: -0.01 + 0.06 * r(3), sway: 1 + 0.35 * r(4), toe: 0.06 + 0.07 * r(5), pace: 1 + 0.07 * r(6), side: r(7) > 0 ? 1 : -1, wait: 5.5 + 2.5 * r(8), calm: 1 + 0.25 * r(9) }; }

  // ---------- тело: наклон от разгона, поворот волной, взгляд, стойка
  class Body {
    constructor(who = persona(0.5)) { this.who = who; this.yaw = new Spring(); this.pitch = new Soft(); this.roll = new Soft(); this.head = new Spring(); this.nod = new Spring(); this.chest = new Spring(); this.hip = new Spring(); this.acc = new Spring(); this.side = who.side; this.next = 3; this.t = 0; this.tired = 0; this.v0 = 0; this.ok = 0; }
    reset(yaw) { this.yaw.set(yaw); this.v0 = 0; this.ok = 1; }
    // v скорость вперёд, yaw поворот тела в игре, want куда хочет идти или смотреть (null нет), look угол взгляда или null
    step(dt, { v, yaw, want = null, look = null, still, nod = 0 }) {
      if (!this.ok) this.reset(yaw);
      this.t += dt; const Y = this.yaw; Y.x = yaw + wrap(Y.x - yaw); Y.to(yaw, still ? 0.1 - 0.05 * Math.min(1, Math.abs(wrap(yaw - Y.x)) / 0.5) : 0.055 + 0.02 * Math.min(1, v / 3), dt); const rate = Y.v, lag = wrap(yaw - Y.x);
      const a = this.acc.to(lim((v - this.v0) / (dt || 1), -12, 12), 0.05, dt); this.v0 = v;
      // разгон: тело вперёд, торможение: назад и колени мягче; поворот на ходу: внутрь
      const pitch = this.pitch.to(lim(a * 0.022, -0.13, 0.17), 2.2, 0.72, dt), roll = this.roll.to(lim((v * rate) / 9.81 * 0.62, -0.24, 0.24), 2.4, 0.8, dt);
      // голова раньше тела, грудь между ними
      const aim = look !== null ? look : want !== null ? wrap(want - Y.x) : 0, h = this.head.to(lim(aim, -1.15, 1.15), look !== null ? 0.11 : 0.05, dt), ch = this.chest.to(lim(aim * 0.38 + lag * 0.3, -0.5, 0.5), 0.085, dt);
      const nd = this.nod.to(lim(nod, -0.35, 0.3), 0.1, dt);
      // усталость после бега: дыхание чаще и глубже, проходит секунд за двадцать
      this.tired += ((v > 3 ? 1 : 0) - this.tired) * part(v > 3 ? 4 : 7, dt);
      // стоя вес переходит с ноги на ногу раз в 4-8 с, неровно
      if (still) { this.next -= dt; if (this.next < 0) { this.side = -this.side; const r = Math.sin(this.t * 12.9898) * 43758.5; this.next = this.who.wait * (0.6 + 0.8 * (r - Math.floor(r))); } } else this.next = 1.2;
      const hip = this.hip.to(still ? this.side : 0, still ? 0.28 : 0.1, dt), f = 0.24 + 0.3 * this.tired; this.ph = (this.ph || 0) + dt * f;
      return { yaw: Y.x, pitch, roll, head: h, chest: ch, nod: nd, hip, breath: Math.sin(6.2832 * this.ph) * (0.35 + this.tired), still: still ? 1 : 0, acc: a };
    }
    // наложить на позу P (turn: добавка в осях родителя). b номера костей. legs высота таза
    apply(P, o, b, legs = 0.92) {
      const w = this.who, k = o.hip * w.calm, br = o.breath;
      // наклон идёт от ступней: таз едет вместе с телом; стопы потом вернёт IK
      P.turn(b.root, o.pitch * 0.55, 0, -o.roll + k * 0.06); P.r[2] += Math.sin(o.pitch) * legs * 0.32; P.r[0] += Math.sin(o.roll) * legs * 0.5 + k * 0.034; P.r[1] -= Math.abs(k) * 0.008 + Math.max(0, -o.acc) * 0.0035 + Math.max(0, o.acc) * 0.002;
      const sp = b.spine, n = sp.length; // снизу вверх
      for (let i = 0; i < n; i++) P.turn(sp[i], (o.pitch * 0.45 + w.chest) / n + (i > 1 ? br * 0.006 : 0), o.chest / n, (-k * 0.1) / n + o.roll * 0.35 / n);
      const nk = b.neck, hd = o.head - o.chest; P.turn(nk, -o.pitch * 0.35 + o.nod * 0.4 - w.chest * 0.5, hd * 0.4, k * 0.02 + o.roll * 0.3); P.turn(b.head, -o.pitch * 0.4 + o.nod * 0.6 - w.chest * 0.5 + w.head, hd * 0.6, o.roll * 0.3);
      for (const s of [0, 1]) P.turn(b.clav[s], 0, 0, (s ? -1 : 1) * br * 0.012);
    }
  }
  return { Spring, Soft, Inertia, Feet, Body, contacts, persona, part, ease, wrap };
})();
