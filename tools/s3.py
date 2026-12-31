import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
# --- форма кузова
p.r('''  const box = (bin, X, Y, Z, w, h, len) => bin.push(mt(w, h, len, X, Y, Z)),''','''  const cuts = (len) => Math.max(1, Math.ceil(len / (s ? 0.6 : 0.24))),
    box = (bin, X, Y, Z, w, h, len) =>
      bin.push(
        new Ze(w, h, len, cuts(w), 1, w > 0.5 ? 1 : cuts(len)).translate(
          X,
          Y,
          Z,
        ),
      ),''')
p.cut('  const width = (z) =>\n    beam *','  const floorAt = (z) =>','''  const arcDrop = (q) => 1 - Math.sqrt(1 - Math.min(1, Math.max(0, q)) ** 2),
    lipR = open ? 0.03 : 0.05,
    noseR = open ? 0.03 : 0.045,
    endOf = (z) => (z > 0 ? nose : rear);
  const width = (z) =>
    beam *
      (1 -
        (open ? 0.34 : sports ? 0.134 : 0.078) *
          ease((Math.abs(z) - endOf(z) + 0.63) / 0.63)) +
    (open ? 0 : 0.034) * Math.exp(-sq((Math.abs(z) - l.wb) / 0.5)) -
    0.05 * arcDrop((Math.abs(z) - endOf(z) + 0.09) / 0.09);
  const crest = (z) =>
    belt -
    (sports ? 0.145 : open ? 0.15 : 0.089) *
      ease((z - screen) / (nose - screen)) -
    (sports ? 0.076 : 0.026) * ease((back - z) / (back + rear)) -
    noseR * arcDrop((Math.abs(z) - endOf(z) + noseR) / noseR);
  // Нос и корма выгнуты в плане и наклонены: всё навесное гнётся вместе с ними.
  const bow = open ? 0.05 : sports ? 0.2 : truck ? 0.105 : 0.12,
    lean = open ? 0.03 : sports ? 0.13 : 0.07;
  const bendAt = (x, y, z) => {
    const L = endOf(z),
      t = ease((Math.abs(z) - L + 0.8) / 0.8);
    if (!t) return z;
    const k = Math.min(1.12, Math.abs(x) / (beam * 0.93)),
      front = z > 0 ? 1 : 0.62;
    return (
      z -
      Math.sign(z) *
        t *
        (front * bow * (k * k * 0.7 + k ** 6 * 0.62) +
          front * lean * clamp((y - 0.62) / Math.max(0.3, belt - 0.62)) ** 1.6 +
          (open ? 0 : 0.11) * clamp((0.6 - y) / 0.28) ** 1.5)
    );
  };
  const bend = (geo) => {
    const P = geo.attributes.position,
      N = geo.attributes.normal,
      e = 0.004;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      if (Math.abs(z) < endOf(z) - 0.82) continue;
      const Z = bendAt(x, y, z),
        a = (bendAt(x + e, y, z) - Z) / e,
        b = (bendAt(x, y + e, z) - Z) / e,
        c = Math.max(0.3, (bendAt(x, y, z + e) - Z) / e);
      let nz = N.getZ(i) / c,
        nx = N.getX(i) - a * nz,
        ny = N.getY(i) - b * nz;
      const len = Math.hypot(nx, ny, nz) || 1;
      N.setXYZ(i, nx / len, ny / len, nz / len);
      P.setZ(i, Z);
    }
    return geo;
  };
''')
p.cut('  const sideAt = (z, t) =>','  const cabW =','''  const sideAt = (z, t) => {
    const lo = floorAt(z),
      hi = crest(z),
      y = lerp(lo, hi, t),
      q = (y - sill) / (hi - sill);
    return (
      width(z) *
        (0.915 +
          0.085 * ease(q / 0.52) -
          0.034 * ease((q - 0.76) / 0.24) +
          (s || open
            ? 0
            : 0.013 * Math.exp(-sq((q - 0.735) / 0.045)) -
              0.012 * Math.exp(-sq((q - 0.4) / 0.13)))) -
      lipR * arcDrop((y - hi + lipR) / lipR)
    );
  };
  const edgeX = (z) => sideAt(z, 1);
  // Сгущаем сетку там, где кузов закругляется.
  const upSide = (z, v) => {
      const r = Math.min(0.4, lipR / Math.max(0.05, crest(z) - floorAt(z)));
      return v < 0.8
        ? (v / 0.8) * (1 - r)
        : 1 - r + r * Math.sin(((v - 0.8) / 0.2) * Math.PI * 0.5);
    },
    toEnds = (v, L, a, b) => {
      const ra = a ? 0.1 / L : 0,
        rb = b ? 0.1 / L : 0,
        k = 0.13;
      if (a && v < k) return ra * (1 - Math.cos((v / k) * Math.PI * 0.5));
      if (b && v > 1 - k)
        return 1 - rb * (1 - Math.cos(((1 - v) / k) * Math.PI * 0.5));
      const v0 = a ? k : 0,
        v1 = b ? 1 - k : 1;
      return ra + ((v - v0) / (v1 - v0)) * (1 - ra - rb);
    };
''')
p.r('''      steps,
      s ? 7 : 11,
      (u, t) => {
        let z = lerp(tail, nose, u);
        return [side * sideAt(z, t), lerp(floorAt(z), crest(z), t), z];
      },''','''      steps,
      s ? 9 : 24,
      (u, v) => {
        let z = lerp(tail, nose, toEnds(u, nose + rear, 1, 1)),
          t = upSide(z, v);
        return [side * sideAt(z, t), lerp(floorAt(z), crest(z), t), z];
      },''')
p.r('const steps = s ? 54 : 112;','const steps = s ? 60 : 128;')
p.r('''      s ? 12 : 22,
      s ? 10 : 16,
      (u, t) => {
        let z = lerp(z0, z1, t),''','''      s ? 12 : 26,
      s ? 12 : 26,
      (u, t) => {
        let z = lerp(z0, z1, toEnds(t, z1 - z0, z0 === tail, z1 === nose)),''')
p.r('width(z) * 0.955','edgeX(z)',3).r('r * W * 0.955','r * edgeX(Z)')
p.r('''      (u, t) => [(2 * u - 1) * sideAt(Z, t), lerp(floorAt(Z), H, t), Z],''','''      (u, v) => {
        const t = upSide(Z, v);
        return [(2 * u - 1) * sideAt(Z, t), lerp(floorAt(Z), H, t), Z];
      },''')
# бампер
p.r('''    box(f, 0, height, Z + sign * 0.031, W * 1.91, 0.171, 0.133);''','''    patch(
      f,
      s ? 12 : 28,
      s ? 6 : 12,
      (u, t) => {
        const r = 2 * u - 1,
          a = t * Math.PI,
          fat = 1 - r ** 12;
        return [
          r * W * 1.012,
          height + 0.098 * Math.cos(a),
          Z + sign * (0.118 * Math.pow(Math.sin(a), 0.55) * fat - 0.012),
        ];
      },
      sign > 0,
    );
    if (!open && !s)
      patch(
        p,
        20,
        4,
        (u, t) => [
          (2 * u - 1) * W * 0.46,
          lerp(height - 0.09, height - 0.215, t),
          Z + sign * (0.085 - 0.13 * t * t),
        ],
        sign > 0,
      );''')
# прожекторы в фарах
p.r('''      for (let j = -1; j <= 1; j++)
        box(y, X + j * 0.084, head - 0.018, nose + 0.06, 0.052, 0.043, 0.02);''','''      for (let j = -1; j <= 1; j++) {
        if (s) {
          box(y, X + j * 0.084, head - 0.018, nose + 0.06, 0.052, 0.043, 0.02);
          continue;
        }
        v.push(
          new Oe(0.031, 0.008, 8, 20).translate(
            X + j * 0.09,
            head - 0.018,
            nose + 0.062,
          ),
        );
        y.push(
          new Xn(0.024, 12, 8)
            .scale(1, 1, 0.5)
            .translate(X + j * 0.09, head - 0.018, nose + 0.058),
        );
      }''')
# изгиб навесного
p.r('B[E].push(Li(xe(Y, () => F_[Q])));','B[E].push(Li(xe(bend(Y), () => F_[Q])));')
p.r('let Y = new qt($e(P.map(Li)), Q);\n        ((Y.castShadow = Q === G), h.add(Y));','let Y = new qt($e(P.map((g) => Li(bend(g)))), Q);\n        ((Y.castShadow = Q === G), h.add(Y));')
p.r('for (let Y of B) Q[st(Y, P)].push(Li(Y));','for (let Y of B) Q[st(Y, P)].push(Li(bend(Y)));')
p.r('P.position.set(B * tt, Gt, Ut + 0.1),','P.position.set(B * tt, Gt, bendAt(tt, Gt, Ut) + 0.1),')
p.r('Q.position.set(B * backX, backY, lt),','Q.position.set(B * backX, backY, bendAt(backX, backY, lt)),')
p.r('(Y.position.set(B * tt, Gt, Ut), h.add(Y));','(Y.position.set(B * tt, Gt, bendAt(tt, Gt, Ut)), h.add(Y));')
# --- водитель в шлеме с глухим визором
p.r('''  let wt = [];
  for (let B of l.six''','''  const pilot = new qe();
  {
    const [X, Y, Z] = xt,
      suit = [],
      hand = [];
    suit.push(
      new Xn(0.2, s ? 8 : 18, s ? 6 : 12)
        .scale(1.06, 1.35, 0.72)
        .translate(X, Y - 0.42, Z - 0.08),
    );
    for (const side of [-1, 1]) {
      const elbow = [X + side * 0.27, Y - 0.46, Z + 0.13];
      suit.push(
        $t([X + side * 0.19, Y - 0.26, Z - 0.07], elbow, 0.05),
        $t(elbow, [X + side * 0.15, Y - 0.29, Z + 0.32], 0.04),
        new Xn(0.05, 8, 6).translate(...elbow),
        new Xn(0.062, 8, 6).translate(X + side * 0.19, Y - 0.26, Z - 0.07),
      );
      hand.push(
        new Xn(0.047, 8, 6).translate(X + side * 0.15, Y - 0.28, Z + 0.33),
      );
    }
    const shell = new Xn(0.142, s ? 12 : 26, s ? 8 : 18)
        .scale(0.94, 1, 1.08)
        .translate(X, Y - 0.02, Z - 0.03),
      visor = new Xn(0.146, s ? 10 : 22, 8, Math.PI * 0.18, Math.PI * 0.64, 1.18, 0.62)
        .rotateY(0)
        .scale(0.94, 1, 1.08)
        .translate(X, Y - 0.02, Z - 0.03);
    for (const [list, mat] of [
      [suit, u.suit],
      [hand, u.rub],
      [[shell], u.helmet],
      [[visor], u.glass],
    ])
      pilot.add(new qt($e(list.map(Li)), mat));
    h.add(pilot);
  }
  let wt = [];
  for (let B of l.six''')
p.r('      cab: dt,\n','      cab: dt,\n      pilot,\n')
p.r('''    (Rn.wheel = Fn(
      new ye({ vertexColors: !0, roughness: 0.8, metalness: 0.15 }),
    )),''','''    (Rn.suit = Fn(new ye({ color: "#2f3b46", roughness: 0.92 }))),
    (Rn.helmet = Fn(
      new dl({
        color: "#e9e6dd",
        roughness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
    )),
    // Диски из металла, резина матовая: различаем по светлоте вершин.
    (Rn.wheel = Fn(
      new ye({ vertexColors: !0, roughness: 0.86, metalness: 0 }),
      (r) => {
        r.vertexShader = r.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\\nvarying vec3 vO;",
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\\nvO=position;",
          );
        r.fragmentShader = r.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\\nvarying vec3 vO;float rimK;" + Or,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
{float lum=dot(vColor,vec3(.33));rimK=smoothstep(.1,.16,lum);float a=vN(vO*11.),b=vN(vO*47.);
 float dust=(1.-rimK)*smoothstep(.35,.8,a*.6+b*.4);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.09,.066),dust*.42);
 diffuseColor.rgb*=mix(1.,.72+.36*a,rimK);}`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\\nroughnessFactor=mix(.88,.27+.2*vN(vO*23.),rimK);",
          )
          .replace(
            "#include <metalnessmap_fragment>",
            "#include <metalnessmap_fragment>\\nmetalnessFactor=rimK*.95;",
          );
      },
      "wheel18",
    )),''')
p.r('a = t == 3 ? [0.42, 0.23, 0.087] : [0.145, 0.17, 0.206];','a = t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57];')
p.r('o = t == 3 ? [0.36, 0.2, 0.07] : [0.42, 0.44, 0.45],','o = t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57],')
# вид из кабины: свой водитель не нужен
p.r('''    (I.fly && ((I.fly = 0), ta(), Xt.updateProjectionMatrix()),
    H.view && !F.fin)
  ) {''','''    (I.fly && ((I.fly = 0), ta(), Xt.updateProjectionMatrix()),
    (F.mesh.userData.pilot.visible = !(H.view && !F.fin)),
    H.view && !F.fin)
  ) {''')
# --- студийный свет гаража
p.r('''const skyFill = new ml(0xe7f2ff, 0xb8a79a, 1.87);''','''{
  const studio = new Br(),
    glow = (w, h, x, y, z, power, col = "#ffffff") => {
      const m = new qt(
        new Ke(w, h),
        new Mn({ color: new Bt(col).multiplyScalar(power), side: Ge }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0.6, 0);
      studio.add(m);
    };
  studio.add(
    new qt(
      new Xn(30, 24, 16),
      new hn({
        side: gn,
        vertexShader:
          "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 v;void main(){float y=normalize(v).y;vec3 c=mix(vec3(.17,.2,.23),vec3(.035,.05,.07),smoothstep(-.05,.5,y));c=mix(c,vec3(.2,.22,.24),smoothstep(0.,-.35,y));gl_FragColor=vec4(c,1.);}",
      }),
    ),
  );
  glow(3.2, 13, 0, 9, 0, 7, "#fff8ee");
  glow(1.5, 11, -7.4, 6, 0, 5, "#dcecff");
  glow(1.5, 11, 7.4, 6, 0, 5, "#fff1dc");
  glow(9, 2.4, 0, 3.4, 13, 3.2, "#fff4e2");
  glow(7, 3.4, 1.5, 4, -13, 4.2, "#c9e2ff");
  glow(1, 4.6, -11, 2.4, 8, 5);
  glow(1, 4.6, 11, 2.4, 8, 5);
  showroom.environment = Kp.fromScene(studio, 0.012).texture;
  showroom.environmentIntensity = 0.92;
}
const skyFill = new ml(0xe7f2ff, 0xb8a79a, 0.32);''')
p.r('[4, 7, 5, 2.35, 0xfff4df],','[4, 7, 5, 1.5, 0xfff4df],').r('[-4, 3, -5, 3.15, 0xc4e3ff],','[-4, 3, -5, 1.7, 0xc4e3ff],').r('[1, 3, -6, 0.95, 0xfff2dd],','[1, 3, -6, 0.6, 0xfff2dd],')
p.save()
