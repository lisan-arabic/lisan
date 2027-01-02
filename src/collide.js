// ---------- Столкновения 47. Невидимая физическая форма отдельно от картинки.
// Кузов: прямоугольник настоящей длины и ширины. Преграды: круги (стволы, столбы) и повёрнутые прямоугольники (стены, отбойники).
// Удар: импульс в точке касания с трением и вращением. Быстрая машина проверяется кусочками не длиннее 22 см.
const Solid = (() => {
  // половина ширины, нос, корма по настоящим моделям (test/size47.mjs)
  const SHELL = [[1, 2.38, 2.42], [1.06, 2.68, 2.72], [0.99, 2.18, 2.22], [0.99, 2.24, 2.22], [1.3, 2.96, 2.92], [1.22, 2.75, 3.48], [0.95, 2.06, 2.02], [0.98, 2.33, 2.4], [0.98, 2.38, 2.38], [0.99, 2.25, 2.19], [0.97, 2.35, 2.32]],
    // упругость, трение, урон
    MAT = { wall: [0.1, 0.42, 1], rail: [0.16, 0.1, 0.55], tree: [0.1, 0.35, 1], tyre: [0.3, 0.3, 0.35], rock: [0.08, 0.4, 1], post: [0.1, 0.25, 0.8] };
  const shell = (c) => SHELL[c.id] || [c.C.w + 0.14, c.C.wb + 0.95, c.C.wb + 0.95], cell = (v) => Math.floor(v / 12);
  function put(w, c) {
    const g = (w.solids ||= new Map()), r = c.r || Math.hypot(c.hx, c.hz);
    for (let i = cell(c.x - r); i <= cell(c.x + r); i++) for (let j = cell(c.z - r); j <= cell(c.z + r); j++) { const k = i * 1e3 + j; (g.get(k) || g.set(k, []).get(k)).push(c); }
    return c;
  }
  // a: поворот, ось z прямоугольника смотрит в (sin a, cos a)
  const box = (w, x, z, hx, hz, a, mat = "wall", y0 = -1e9, y1 = 1e9) => put(w, { x, z, hx, hz, s: Math.sin(a), c: Math.cos(a), m: MAT[mat], y0, y1 });
  const round = (w, x, z, r, mat = "tree", y0 = -1e9, y1 = 1e9) => put(w, { x, z, r, m: MAT[mat], y0, y1 });
  const bush = (w, x, z, r) => put(w, { x, z, r, soft: 1, y0: -1e9, y1: 1e9 });
  const wall = (w, ax, az, bx, bz, t, mat, y0, y1) => box(w, (ax + bx) / 2, (az + bz) / 2, t, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az), mat, y0, y1);

  // касание: n от преграды к машине, d глубина, p точка
  const hit = { x: 0, z: 0, d: 0, px: 0, pz: 0 };
  function versus(car, o) {
    const [hw, f, b] = shell(car), s = Math.sin(car.yaw), c = Math.cos(car.yaw), hl = (f + b) / 2, m = (f - b) / 2, cx = car.x + s * m, cz = car.z + c * m, dx = o.x - cx, dz = o.z - cz;
    if (o.r) {
      const lx = dx * c - dz * s, lz = dx * s + dz * c, qx = Lt(lx, -hw, hw), qz = Lt(lz, -hl, hl);
      let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), deep;
      if (d >= o.r) return 0;
      if (d > 1e-5) ((ex /= d), (ez /= d), (deep = o.r - d));
      else { const a = hw - Math.abs(lx), e = hl - Math.abs(lz); a < e ? ((ex = Math.sign(lx) || 1), (ez = 0), (deep = a + o.r)) : ((ex = 0), (ez = Math.sign(lz) || 1), (deep = e + o.r)); }
      hit.x = -(ex * c + ez * s); hit.z = -(-ex * s + ez * c); hit.d = deep;
      hit.px = cx + qx * c + qz * s; hit.pz = cz - qx * s + qz * c;
      return 1;
    }
    // два повёрнутых прямоугольника: четыре разделяющие оси
    let best = 1e9, nx = 0, nz = 0;
    const axes = [[c, -s, 0], [s, c, 0], [o.c, -o.s, 1], [o.s, o.c, 1]];
    for (const [ax, az] of axes) {
      const ra = hw * Math.abs(ax * c - az * s) + hl * Math.abs(ax * s + az * c), rb = o.hx * Math.abs(ax * o.c - az * o.s) + o.hz * Math.abs(ax * o.s + az * o.c), q = dx * ax + dz * az, d = ra + rb - Math.abs(q);
      if (d <= 0) return 0;
      if (d < best - 1e-4) { const k = q > 0 ? -1 : 1; best = d; nx = ax * k; nz = az * k; }
    }
    // точка удара: углы одного внутри другого
    let sx = 0, sz = 0, n = 0;
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const x = cx + c * hw * i + s * hl * j, z = cz - s * hw * i + c * hl * j, ux = x - o.x, uz = z - o.z;
      if (Math.abs(ux * o.c - uz * o.s) <= o.hx + 0.03 && Math.abs(ux * o.s + uz * o.c) <= o.hz + 0.03) ((sx += x), (sz += z), n++);
      const X = o.x + o.c * o.hx * i + o.s * o.hz * j, Z = o.z - o.s * o.hx * i + o.c * o.hz * j, vx = X - cx, vz = Z - cz;
      if (Math.abs(vx * c - vz * s) <= hw + 0.03 && Math.abs(vx * s + vz * c) <= hl + 0.03) ((sx += X), (sz += Z), n++);
    }
    hit.x = nx; hit.z = nz; hit.d = best;
    if (n) ((hit.px = sx / n), (hit.pz = sz / n));
    else { const a = Math.sign(-(nx * c - nz * s)) * (Math.abs(nx * c - nz * s) > 0.3 ? hw : 0), e = Math.sign(-(nx * s + nz * c)) * (Math.abs(nx * s + nz * c) > 0.3 ? hl : 0); hit.px = cx + c * a + s * e; hit.pz = cz - s * a + c * e; }
    return 1;
  }
  const mass = (c) => c.C.m * 1300, spin = (c) => { const [w, f, b] = shell(c); return (mass(c) * (4 * w * w + (f + b) ** 2)) / 12; };
  // импульс в точке касания. o: {vx, vz} скорость преграды, other: вторая машина
  function bump(car, e, mu, ox = 0, oz = 0, other = null, both = 0) {
    const rx = hit.px - car.x, rz = hit.pz - car.z, im = 1 / mass(car), ii = 1 / spin(car);
    let vx = car.vx + car.yr * rz - ox, vz = car.vz - car.yr * rx - oz, qx = 0, qz = 0, jm = 0, ji = 0;
    if (other) { qx = hit.px - other.x; qz = hit.pz - other.z; jm = 1 / mass(other); ji = 1 / spin(other); vx -= other.vx + other.yr * qz; vz -= other.vz - other.yr * qx; }
    const vn = vx * hit.x + vz * hit.z;
    if (vn >= 0) return 0;
    const arm = rz * hit.x - rx * hit.z, arm2 = qz * hit.x - qx * hit.z, J = (-(1 + (vn < -1.5 ? e : 0)) * vn) / (im + jm + arm * arm * ii + arm2 * arm2 * ji);
    const tx = -hit.z, tz = hit.x, vt = vx * tx + vz * tz, at = rz * tx - rx * tz, at2 = qz * tx - qx * tz, T = Lt(-vt / (im + jm + at * at * ii + at2 * at2 * ji), -mu * J, mu * J), jx = J * hit.x + T * tx, jz = J * hit.z + T * tz;
    ((car.vx += jx * im), (car.vz += jz * im), (car.yr = Lt(car.yr + (rz * jx - rx * jz) * ii, -5, 5)));
    if (both) ((other.vx -= jx * jm), (other.vz -= jz * jm), (other.yr = Lt(other.yr - (qz * jx - qx * jz) * ji, -5, 5)));
    return -vn;
  }
  const near = [];
  let stamp = 0;
  function gather(w, car, reach) {
    near.length = 0;
    stamp++;
    const R = 3.6 + reach, g = w.solids;
    if (g) for (let i = cell(car.x - R); i <= cell(car.x + R); i++) for (let j = cell(car.z - R); j <= cell(car.z + R); j++) {
      const l = g.get(i * 1e3 + j);
      if (l) for (const o of l) if (o.q !== stamp && !o.gone) ((o.q = stamp), car.y < o.y1 - 0.12 && car.y + 1.25 > o.y0 && near.push(o));
    }
    // старый список кругов: деревья, валуны, покрышки
    for (let i = cell(car.x) - 1; i <= cell(car.x) + 1; i++) for (let j = cell(car.z) - 1; j <= cell(car.z) + 1; j++) for (const t of w.hash.get(i * 1e3 + j) || []) {
      const o = (t.o ||= { x: t[0], z: t[1], r: t[2], m: t[2] === 0.5 ? MAT.tyre : MAT.tree, y0: w.gh(t[0], t[1]) - 1 });
      car.y < o.y0 + (t[2] === 0.5 ? 1.7 : 5) && near.push(o);
    }
    if (w.cellAt) for (let i = cell(car.x) - 1; i <= cell(car.x) + 1; i++) for (let j = cell(car.z) - 1; j <= cell(car.z) + 1; j++) w.cellAt(i, j, near);
    if (w.movers) for (const o of w.movers) o.on && Math.hypot(o.x - car.x, o.z - car.z) < 9 && near.push(o);
  }
  function touch(car, v) {
    if (v > (car.hitNow || 0)) car.hitNow = v;
  }
  // движение за шаг вместе со всеми преградами
  function move(car, t) {
    const w = car.world, dist = Math.hypot(car.vx, car.vz) * t, n = Math.max(1, Math.ceil(dist / 0.22)), h = t / n;
    gather(w, car, dist);
    for (let k = 0; k < n; k++) {
      ((car.yaw += car.yr * h), (car.x += car.vx * h), (car.z += car.vz * h));
      for (let pass = 0; pass < 3; pass++) {
        let any = 0;
        for (const o of near) {
          if (o.gone || !versus(car, o)) continue;
          if (o.soft) { const q = Math.exp(-2.4 * h); pass || ((car.vx *= q), (car.vz *= q), (car.pw = (car.pw || 0) + (Math.random() - 0.5) * 0.05)); continue; }
          if (o.prop) { Props.kick(o, car, hit); continue; }
          any = 1;
          const deep = Math.min(hit.d, 0.6);
          ((car.x += hit.x * deep), (car.z += hit.z * deep));
          const ram = car.C.pk === 4, v = bump(car, o.m[0], o.m[1], o.vx || 0, o.vz || 0);
          if (v > 0.6) {
            v > 2.5 && car.dent(-hit.x, -hit.z, v * o.m[2] * (ram ? 0.6 : 1));
            touch(car, v * (0.5 + o.m[2] / 2));
          }
        }
        if (!any) break;
      }
    }
    if (car.hitNow) ((car.hit = Math.max(car.hit || 0, car.hitNow)), (car.vf = car.vx * Math.sin(car.yaw) + car.vz * Math.cos(car.yaw)), (car.hitNow = 0));
  }
  // машина о машину. both: обе считаем мы
  const as = (c) => { const [w, f, b] = shell(c), s = Math.sin(c.yaw), q = Math.cos(c.yaw), m = (f - b) / 2; return { x: c.x + s * m, z: c.z + q * m, hx: w, hz: (f + b) / 2, s, c: q }; };
  function pair(a, b, both) {
    if (Math.abs(a.y - b.y) > 1.7 || a.ghost > 0 || b.ghost > 0 || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 49 || !versus(a, as(b))) return;
    const ma = mass(a), mb = mass(b), k = both ? mb / (ma + mb) : 1, d = hit.d;
    ((a.x += hit.x * d * k), (a.z += hit.z * d * k));
    both && ((b.x -= hit.x * d * (1 - k)), (b.z -= hit.z * d * (1 - k)));
    const v = bump(a, 0.18, 0.22, 0, 0, b, both);
    if (v > 1.5) (a.dent(-hit.x, -hit.z, v * 0.9 + 1), b.dent(hit.x, hit.z, v * 0.9 + 1));
    v > 0.5 && (touch(a, v), a === F && ((F.hit = Math.max(F.hit || 0, v)), (F.hitNow = 0)), (b.hitNow = 0));
  }
  // точка внутри стены (с запасом)
  function inside(w, x, z, pad) {
    for (const o of w.solids?.get(cell(x) * 1e3 + cell(z)) || []) {
      if (o.soft || o.prop || o.y1 < 1e8 && o.y1 < w.h(x, z) + 1) continue;
      const dx = x - o.x, dz = z - o.z;
      if (o.r ? Math.hypot(dx, dz) < o.r + pad : Math.abs(dx * o.c - dz * o.s) < o.hx + pad && Math.abs(dx * o.s + dz * o.c) < o.hz + pad) return o;
    }
    for (const o of w.movers || []) if (o.on) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hx + pad && Math.abs(dx * o.s + dz * o.c) < o.hz + pad) return o; }
    return null;
  }
  // камера не уходит в стену дома
  function sight(w, x, z, yaw, far) {
    for (let d = 2.6; d < far; d += 0.5) { const o = inside(w, x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, 0.35); if (o && !o.on && (o.hx > 1 || o.r > 1)) return Math.max(3, d - 0.5); }
    return far;
  }
  // есть ли преграда в этом месте (для проверок: въезды должны быть свободны)
  function blocked(w, x, z, yaw, id = 10) {
    const car = { world: w, x, z, yaw, y: w.h(x, z) + 0.03, id, C: Qe[id] };
    gather(w, car, 0);
    return near.filter((o) => !o.soft && !o.prop && versus(car, o)).map((o) => ({ x: o.x, z: o.z, r: o.r, hx: o.hx, hz: o.hz, d: +hit.d.toFixed(2) }));
  }
  return { gather: (w, c, r) => (gather(w, c, r), near), inside, sight, box, round, bush, wall, move, pair, blocked, MAT, shell, versus, hit };
})();

// ---------- Подвижные предметы: столбики, секции забора, урны, конусы. Лёгкие, отлетают и падают.
const Props = (() => {
  const sets = [], live = new Set(), m = new ve(), q = new (new ze().quaternion.constructor)(), e = new ze(), one = new D(1, 1, 1);
  // list: [{x, y, z, a, tilt}], size: [полуширина, полудлина, высота], kg
  function add(w, geo, mat, list, size, kg, far = 130) {
    if (!list.length) return;
    const cells = new Map();
    for (const p of list) { const k = Math.floor(p.x / 96) * 40 + Math.floor(p.z / 96); (cells.get(k) || cells.set(k, []).get(k)).push(p); }
    for (const l of cells.values()) {
      const mesh = new Fr(geo, mat, l.length);
      mesh.castShadow = mesh.receiveShadow = !0;
      l.forEach((p, i) => {
        const o = Solid.box(w, p.x, p.z, size[0], size[1], p.a || 0, "post", p.y - 1, p.y + size[2]);
        o.prop = { mesh, i, p, kg, h: size[2], w, x: p.x, y: p.y, z: p.z, a: p.a || 0, r: p.tilt || 0, k: 0, vx: 0, vy: 0, vz: 0, wa: 0, wr: 0, t: 0 };
        set(o.prop);
      });
      mesh.computeBoundingSphere();
      w.group.add(mesh);
      const b = mesh.boundingSphere;
      w.lods.push({ m: mesh, x: b.center.x, z: b.center.z, r: b.radius + 12, n: 0, f: far });
      mesh.frustumCulled = !1;
    }
  }
  function set(p) {
    e.position.set(p.x, p.y, p.z);
    e.rotation.set(p.r, p.a, p.k, "YXZ");
    e.updateMatrix();
    p.mesh.setMatrixAt(p.i, e.matrix);
    p.mesh.instanceMatrix.needsUpdate = !0;
  }
  function kick(o, car, h) {
    const p = o.prop, v = Math.hypot(car.vx, car.vz);
    if (v < 0.35) return;
    const im = p.kg / (p.kg + car.C.m * 1300);
    o.gone = 1;
    ((p.vx = car.vx * 1.15 - h.x * v * 0.25), (p.vz = car.vz * 1.15 - h.z * v * 0.25), (p.vy = Math.min(5, 0.8 + v * 0.13)), (p.wa = (Math.random() - 0.5) * v * 0.7), (p.wr = Math.min(9, v * 0.55) * (Math.cos(car.yaw - p.a) < 0 ? -1 : 1)), (p.t = 0), (p.o = o));
    ((car.vx *= 1 - im * 1.6), (car.vz *= 1 - im * 1.6));
    car.hitNow = Math.max(car.hitNow || 0, Math.min(3.4, v * 0.05 + p.kg * 0.03));
    p.kg > 15 && v > 14 && car.dent(-h.x, -h.z, 2.6);
    live.add(p);
  }
  function step(dt) {
    for (const p of live) {
      p.t += dt;
      if ((p.w.big || p.w) !== ne) { live.delete(p); continue; }
      if (p.t < 6 && !p.still) {
        ((p.vy -= 12 * dt), (p.x += p.vx * dt), (p.y += p.vy * dt), (p.z += p.vz * dt), (p.a += p.wa * dt));
        const g = p.w.h(p.x, p.z) + 0.06, flat = Math.PI / 2;
        p.r = Lt(p.r + p.wr * dt, -flat * 1.02, flat * 1.02);
        if (p.y < g) { p.y = g; p.vy = p.vy < -2 ? -p.vy * 0.3 : 0; const s = Math.exp(-4.5 * dt); ((p.vx *= s), (p.vz *= s), (p.wa *= s)); if (Math.hypot(p.vx, p.vz) < 0.12 && Math.abs(p.r) >= flat * 0.98) p.still = 1; }
        set(p);
      } else if (p.t > 45 && F && Math.hypot(F.x - p.p.x, F.z - p.p.z) > 120) {
        // уехали далеко: предмет снова стоит на месте
        ((p.x = p.p.x), (p.y = p.p.y), (p.z = p.p.z), (p.a = p.p.a || 0), (p.r = p.p.tilt || 0), (p.still = 0), (p.o.gone = 0));
        set(p);
        live.delete(p);
      }
    }
  }
  return { add, kick, step, live };
})();
window.__solid = Solid; window.__props = Props;
