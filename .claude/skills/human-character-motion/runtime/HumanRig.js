// Скелет без дерева объектов: массивы поворотов и позиций, прямая кинематика, матрицы для видеокарты.
// T: {V: Vector3, Q: Quaternion, Mesh, Geometry, Attr(array,size,normalized), DataTex(array,w,h), M4: Matrix4}
function HumanRig(T, data) {
  const B = data.bones, n = B.length, ix = {};
  B.forEach((b, i) => (ix[b.name] = i));
  const rest = B.map((b) => new T.V(...b.head)), tail = B.map((b) => new T.V(...b.tail)), par = B.map((b) => b.parent),
    off = B.map((b, i) => (b.parent < 0 ? rest[i].clone() : rest[i].clone().sub(rest[b.parent]))), dir = B.map((b, i) => tail[i].clone().sub(rest[i]).normalize());
  function pose() {
    const q = B.map(() => new T.Q()), l = B.map(() => new T.Q()), p = rest.map((v) => v.clone()), W = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4), a = new Float32Array(W * W * 4);
    return {
      q, l, p, a, W, tex: null,
      // локальные повороты -> мировые, начиная с кости i0
      fk(i0 = 0, i1 = n) {
        for (let i = i0; i < i1; i++) {
          const r = par[i];
          if (r < 0) q[i].copy(l[i]);
          else (q[i].copy(q[r]).multiply(l[i]), p[i].copy(off[i]).applyQuaternion(q[r]).add(p[r]));
        }
      },
      // кость поставлена в мировых осях: локальный поворот и положение пересчитаны
      set(i, w) { (q[i].copy(w), l[i].copy(q[par[i]]).invert().multiply(w)); const r = par[i]; p[i].copy(off[i]).applyQuaternion(q[r]).add(p[r]); },
      place(i) { const r = par[i]; (q[i].copy(q[r]).multiply(l[i]), p[i].copy(off[i]).applyQuaternion(q[r]).add(p[r])); },
      write() {
        for (let i = 0; i < n; i++) {
          const { x, y, z, w } = q[i], h = rest[i], o = i * 16, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
          ((a[o] = 1 - yy - zz), (a[o + 1] = xy + wz), (a[o + 2] = xz - wy), (a[o + 3] = 0), (a[o + 4] = xy - wz), (a[o + 5] = 1 - xx - zz), (a[o + 6] = yz + wx), (a[o + 7] = 0), (a[o + 8] = xz + wy), (a[o + 9] = yz - wx), (a[o + 10] = 1 - xx - yy), (a[o + 11] = 0));
          ((a[o + 12] = p[i].x - a[o] * h.x - a[o + 4] * h.y - a[o + 8] * h.z), (a[o + 13] = p[i].y - a[o + 1] * h.x - a[o + 5] * h.y - a[o + 9] * h.z), (a[o + 14] = p[i].z - a[o + 2] * h.x - a[o + 6] * h.y - a[o + 10] * h.z), (a[o + 15] = 1));
        }
        this.tex && (this.tex.needsUpdate = !0);
      },
    };
  }
  // базис из направления и оси сустава
  const m4 = T.M4 && new T.M4(), e3 = new T.V(), e2 = new T.V(), qa = new T.Q(), qb = new T.Q();
  const frame = (d, nrm, out) => (e2.copy(nrm).addScaledVector(d, -nrm.dot(d)).normalize(), e3.crossVectors(d, e2), m4.makeBasis(d, e2, e3), out.setFromRotationMatrix(m4));
  const between = (d0, n0, d1, n1, out) => (frame(d1, n1, qa), frame(d0, n0, qb), out.copy(qa).multiply(qb.invert()));
  // угол скручивания поворота q вокруг оси a
  const twist = (q, a) => 2 * Math.atan2(q.x * a.x + q.y * a.y + q.z * a.z, q.w);
  // двухкостная цепь: a, длины, цель, куда смотрит локоть/колено -> положение среднего сустава
  const u1 = new T.V(), u2 = new T.V();
  function bend(a, L1, L2, t, pole, mid, end) {
    u1.copy(t).sub(a);
    let d = u1.length();
    const D = Math.min(d, (L1 + L2) * 0.9985), c = (D * D + L1 * L1 - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - c * c));
    u1.divideScalar(d || 1);
    u2.copy(pole).addScaledVector(u1, -pole.dot(u1)).normalize();
    mid.copy(a).addScaledVector(u1, c).addScaledVector(u2, h);
    end.copy(a).addScaledVector(u1, D);
    return d - D; // сколько не дотянулись
  }
  return { B, n, ix, rest, tail, par, off, dir, pose, between, twist, bend, frame, hands: data.hands };
}
