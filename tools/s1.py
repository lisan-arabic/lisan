import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# камень: два уровня детализации
p.cut('function graniteScan() {','function f_() {','''const graniteLod = [];
function graniteScan(level) {
  if (!graniteLod.length) {
    const bytes = Uint8Array.from(atob("@@ASSET_03.bin@@"), (v) =>
        v.charCodeAt(0),
      ).buffer,
      [verts, n0, n1] = new Uint32Array(bytes, 0, 3);
    const attr = (at, size) =>
      new De(new Float32Array(bytes, 12 + at * verts * 4, verts * size), size);
    const make = (at, n) => {
      const mesh = new Ce();
      mesh.setAttribute("position", attr(0, 3).clone());
      mesh.setAttribute("normal", attr(3, 3).clone());
      mesh.setAttribute("uv", attr(6, 2).clone());
      mesh.setIndex(new De(new Uint16Array(bytes, at, n).slice(), 1));
      return mesh;
    };
    const base = 12 + verts * 32,
      fine = make(base, n0),
      rough = make(base + n0 * 2, n1);
    fine.computeBoundingBox();
    const mid = fine.boundingBox.getCenter(new D());
    for (const mesh of [fine, rough])
      graniteLod.push(mesh.translate(-mid.x, -mid.y, -mid.z).scale(8, 8, 6));
  }
  return graniteLod[level].clone();
}
''')
p.r('''          this.inst(
            rocks,
            graniteScan(),
            rn(new ye({ map: mountainMaps.stone, roughness: 0.88 })),
            true,
            true,
          );''','''{
          const stoneMat = rn(
            new ye({ map: mountainMaps.stone, roughness: 0.88 }),
          );
          if (be.tier)
            this.inst(rocks, graniteScan(0), stoneMat, true, true, [0, 46], 48);
          this.inst(
            rocks,
            graniteScan(1),
            stoneMat,
            true,
            true,
            be.tier ? [46, 260] : [0, 150],
            48,
          );
        }''')
# экземпляры: видимость по расстоянию
p.r('    inst(t, e, i, s, r) {\n      let o = new Map();','    inst(t, e, i, s, r, far, cell = 144) {\n      let o = new Map();')
p.r('''          Math.floor((c[0] + Be) / 144) * 10 + Math.floor((c[2] + Be) / 144);''','''          Math.floor((c[0] + Be) / cell) * 40 +
          Math.floor((c[2] + Be) / cell);''')
p.r('''          h.computeBoundingSphere(),
          this.group.add(h));
      }
    }''','''          h.computeBoundingSphere(),
          this.group.add(h));
        far &&
          this.lods.push({
            m: h,
            x: h.boundingSphere.center.x,
            z: h.boundingSphere.center.z,
            r: h.boundingSphere.radius,
            n: far[0],
            f: far[1],
          });
      }
    }
    // Мелочь вдали не видна: её не рисуем. Рельеф вдали упрощаем.
    lod(a, b) {
      const k = [0.72, 1, 1.35][be.tier];
      for (const q of this.lods) {
        let d = Math.hypot(q.x - a.x, q.z - a.z);
        b && (d = Math.min(d, Math.hypot(q.x - b.x, q.z - b.z)));
        q.m.visible = d - q.r < q.f * k && (!q.n || d + q.r > q.n * k - q.r);
      }
      for (const q of this.tiles) {
        let d = Math.hypot(q.x - a.x, q.z - a.z);
        b && (d = Math.min(d, Math.hypot(q.x - b.x, q.z - b.z)));
        const v = d < 150 * k ? 0 : d < 300 * k ? 1 : 2;
        q.v !== v && ((q.v = v), (q.m.geometry = q.g[v]));
      }
    }''')
p.r('''        c = this.paint(t),
        h = c_(),''','''        c = this.paint(t),
        h = c_(),
        lodIndex = [1, 2, 4].map((step) => terrainIndex(a, step)),''')
p.r('''        l = An / a,
        c = this.paint(t),''','''        l = An / a;
      this.lods = [];
      this.tiles = [];
      let c = this.paint(t),''')
# сетка рельефа: юбка по краям
p.r('''          let N = a + 1,
            z = new Float32Array(N * N * 3),
            q = new Float32Array(N * N * 3),
            G = new Float32Array(N * N * 2),
            roadDist = new Float32Array(N * N),
            rt = [];''','''          let N = a + 1,
            all = N * N + 4 * N,
            z = new Float32Array(all * 3),
            q = new Float32Array(all * 3),
            G = new Float32Array(all * 2),
            roadDist = new Float32Array(all);''')
p.r('''                (q[st * 3 + 2] = tt / lt),
                ut < a &&
                  it < a &&
                  rt.push(st, st + N, st + 1, st + 1, st + N, st + N + 1));
            }
          let J = new Ce();''','''                (q[st * 3 + 2] = tt / lt));
            }
          for (let side = 0; side < 4; side++)
            for (let e = 0; e < N; e++) {
              const from = skirtFrom(side, e, a),
                to = N * N + side * N + e;
              roadDist[to] = roadDist[from];
              for (let c = 0; c < 3; c++) {
                z[to * 3 + c] = z[from * 3 + c] - (c === 1 ? 7 : 0);
                q[to * 3 + c] = q[from * 3 + c];
              }
              G[to * 2] = G[from * 2];
              G[to * 2 + 1] = G[from * 2 + 1];
            }
          let J = new Ce();''')
p.r('''            J.setIndex(rt));
          let et = new qt(J, u);
          ((et.receiveShadow = !0), r.add(et));''','''            J.setIndex(lodIndex[0]),
            J.computeBoundingSphere());
          const levels = lodIndex.map((index, n) => {
            if (!n) return J;
            const g = new Ce();
            for (const name in J.attributes)
              g.setAttribute(name, J.attributes[name]);
            g.setIndex(index);
            g.boundingSphere = J.boundingSphere;
            return g;
          });
          let et = new qt(J, u);
          ((et.receiveShadow = !0),
            r.add(et),
            this.tiles.push({
              m: et,
              g: levels,
              v: 0,
              x: J.boundingSphere.center.x,
              z: J.boundingSphere.center.z,
            }));''')
p.r('function graniteScan(level) {','''// Клетки рельефа с разной детализацией стыкуются через опущенный край.
const skirtFrom = (side, e, a) => {
  const N = a + 1;
  return side === 0
    ? e
    : side === 1
      ? a * N + e
      : side === 2
        ? e * N
        : e * N + a;
};
function terrainIndex(a, step) {
  const N = a + 1,
    out = [];
  for (let i = 0; i < a; i += step)
    for (let j = 0; j < a; j += step) {
      const s = i * N + j,
        d = step * N;
      out.push(s, s + d, s + step, s + step, s + d, s + d + step);
    }
  for (let side = 0; side < 4; side++)
    for (let e = 0; e < a; e += step) {
      const p = skirtFrom(side, e, a),
        q = skirtFrom(side, e + step, a),
        P = N * N + side * N + e,
        Q = P + step;
      if (side === 0 || side === 3) out.push(p, q, P, q, Q, P);
      else out.push(p, P, q, q, P, Q);
    }
  return new De(new Uint16Array(out), 1);
}
function graniteScan(level) {''')
# вызовы
s=p.t
p.r('''        (this.inst(
          _,
          w ? op() : x_(e.tree == "snowpine"),''','''        const nearTrees = [[0, [70, 105, 140][be.tier]], 60];
        (this.inst(
          _,
          w ? op() : x_(e.tree == "snowpine"),''')
p.r('''            "tree",
          ),
          !1,
        ),
          this.inst(_, ap(w), Sl(rn, w), !1));''','''            "tree",
          ),
          !1,
          !1,
          ...nearTrees,
        ),
          this.inst(_, ap(w), Sl(rn, w), !1, !1, ...nearTrees));''')
p.r('''            false,
            true,
          );
      }
      this.hash = new Map();''','''            false,
            true,
            [0, 130],
            96,
          );
      }
      this.hash = new Map();''')
p.r('''a, lp(i, e, s), !0, !0),
        s.gr''','''a, lp(i, e, s), !0, !0, [0, 62], 60),
        s.gr''')
p.r('''            "gr",
          ),
          !1,
          !0,
        ));''','''            "gr",
          ),
          !1,
          !0,
          [0, 95],
          60,
        ));''')
p.r('''    Y_(fs ? 0 : n),
    fs ||''','''    Y_(fs ? 0 : n),
    en == "race" && ne.lod(Xt.position, Ot ? Bi.position : null),
    fs ||''')
p.save()
