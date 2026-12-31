import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('[0, 46], 48);','[0, 62, 1], 48);').r('be.tier ? [46, 260] : [0, 150],','be.tier ? [62, 260, 1] : [0, 150],')
p.r('            r: h.boundingSphere.radius,\n            n: far[0],','            r: far[2] ? 0 : h.boundingSphere.radius,\n            n: far[0],')
p.r('(!q.n || d + q.r > q.n * k - q.r);','(!q.n || d >= q.n * k);')
p.r('q.m.visible = d - q.r < q.f * k &&','q.m.visible = d - q.r < q.f * k &&')
p.r('''        T = new Fr(
          U,
          rn(new ye({ vertexColors: !0, roughness: 0.7 })),
          S.length,
        ),
        b = new ze();
      (S.forEach((w, k) => {
        (b.position.set(w[0], w[1], w[2]),
          b.rotation.set(0, 0, 0),
          b.updateMatrix(),
          T.setMatrixAt(k, b.matrix));
      }),
        r.add(T));''','''        b = new ze();
      {
        const postMat = rn(new ye({ vertexColors: !0, roughness: 0.7 })),
          cells = new Map();
        for (const w of S) {
          const key =
            Math.floor((w[0] + Be) / 96) * 40 + Math.floor((w[2] + Be) / 96);
          (cells.get(key) || cells.set(key, []).get(key)).push(w);
        }
        for (const list of cells.values()) {
          const T = new Fr(U, postMat, list.length);
          list.forEach((w, k) => {
            b.position.set(w[0], w[1], w[2]);
            b.updateMatrix();
            T.setMatrixAt(k, b.matrix);
          });
          T.computeBoundingSphere();
          r.add(T);
          const c = T.boundingSphere;
          this.lods.push({
            m: T,
            x: c.center.x,
            z: c.center.z,
            r: c.radius,
            n: 0,
            f: 190,
          });
        }
      }''')
p.r('new Jt(0.074, 0.092, 1.36, 8, 18)','new Jt(0.074, 0.092, 1.36, 7, 9)')
p.save()
