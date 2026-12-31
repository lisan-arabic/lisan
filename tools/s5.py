import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# коробка
p.r('''var Gr = new D(),
  Tu = new D(),''','''// Пять передач: обороты падают при переключении, тяга зависит от оборотов.
const GEARS = [0, 0.17, 0.34, 0.54, 0.76, 1.2];
function gearbox(car, t) {
  const e = Math.min(1.15, Math.abs(car.vf) / car.C.top);
  let g = car.gear || 1;
  car.shift = Math.max(0, (car.shift || 0) - t);
  if (car.vf < -0.6) {
    car.gear = 0;
    car.rpm = Math.min(1, 0.3 + e * 3);
    return 1;
  }
  if (g < 5 && e > GEARS[g] * 1.02) (g++, (car.shift = 0.16));
  else if (g > 1 && e < GEARS[g - 1] * 0.86) g--;
  car.gear = g;
  const r = Lt((e - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]), 0, 1);
  car.rpm = (g > 1 ? 0.52 : 0.25) + r * (g > 1 ? 0.48 : 0.75);
  return car.shift > 0 ? 0.35 : 0.9 + 0.3 * Math.sin(Math.PI * (0.18 + r * 0.72));
}
var Gr = new D(),
  Tu = new D(),''')
p.r('      let T = 0;\n      if (C) {','      const pull = gearbox(this, t);\n      let T = 0;\n      if (C) {')
p.r('(A += i.acc * Math.max(-0.6, 1 - A / et) * t * (A < 8 ? 1.15 : 1)),','(A += i.acc * pull * Math.max(-0.6, 1 - A / et) * t * (A < 8 ? 1.15 : 1)),')
# сцепление: предел и срыв, перенос веса
p.r('''        let bt = i.grip * this.gm * e.gr * traction * (it ? 0.37 : 1),
          Z = S;''','''        const over = un(2.6, 8.5, Math.abs(S)),
          load = 1 + Lt((this.gAcc || 0) * -0.006, -0.06, 0.08);
        let bt =
            i.grip *
            this.gm *
            e.gr *
            traction *
            (it ? 0.37 : 1) *
            (1 - (driver ? 0.36 : 0.16) * over) *
            (s.g && !s.b && A < 13 && Math.abs(this.st) > 0.55 ? 0.86 : 1),
          Z = S;
        // Тормоз грузит перед: руль острее. Задняя ось в заносе помогает доворачивать.
        this.yr *= 1 + (load - 1) * Math.min(1, t * 9);''')
# тряска по неровностям
p.r('''      if (
        ((this.nitro = Math.min(1, this.nitro + t * 0.022)),''','''      if (C && Math.abs(A) > 3) {
        const rough = Math.min(1, Math.abs(A) / 28) * (onTrack > 0.5 ? 0.55 : 1.9);
        this.sv += (Math.random() - 0.5) * rough * 0.17;
        this.pw = (this.pw || 0) + (Math.random() - 0.5) * rough * 0.11;
        this.rw = (this.rw || 0) + (Math.random() - 0.5) * rough * 0.11;
      }
      if (
        ((this.nitro = Math.min(1, this.nitro + t * 0.022)),''')
p.cut('      let o = this.yr * this.vf;\n      this.roll +=','      let l = r.userData;\n      l.shade','''      // Крен и клевки: пружины с амортизаторами, а не плавная подгонка.
      const raw = (this.vf - (this.pv ?? this.vf)) / Math.max(t, 0.004),
        soft = this.C.lift ? 1.5 : this.C.id === 3 ? 0.7 : 1;
      this.pv = this.vf;
      this.gAcc = (this.gAcc || 0) + (Lt(raw, -30, 24) - (this.gAcc || 0)) * Math.min(1, t * 14);
      const rollTo = Lt(this.yr * this.vf * 0.0044 * soft, -0.13, 0.13),
        pitchTo = Lt(-this.gAcc * 0.0043 * soft, -0.06, 0.085),
        kS = 105,
        cS = 9.5;
      this.rw =
        ((this.rw || 0) - (this.roll - rollTo) * kS * t) /
        (1 + cS * t + kS * t * t);
      this.roll = Lt(this.roll + this.rw * t, -0.19, 0.19);
      this.pw =
        ((this.pw || 0) - (this.dive - pitchTo) * kS * t) /
        (1 + cS * t + kS * t * t);
      this.dive = Lt(this.dive + this.pw * t, -0.11, 0.13);
''')
# столкновения капсулами
i=p.t.index('  let i = n.x - t.x,\n    s = n.z - t.z,\n    r = n.y - t.y,\n    o = Math.hypot(i, s),')
j=p.t.index('  let l = i / o,\n    c = s / o,\n    h = a - o,')
p.t=p.t[:i]+'''  if (
    Math.abs(n.y - t.y) > 2 ||
    n.ghost > 0 ||
    t.ghost > 0 ||
    (n.x - t.x) ** 2 + (n.z - t.z) ** 2 > 60
  )
    return;
  // Каждая машина это два круга: перед и зад. Берём самое глубокое касание.
  let i = 0,
    s = 0,
    o = 1,
    a = 0,
    nEnd = 0,
    tEnd = 0,
    deep = 0;
  const R = n.C.w + t.C.w + 0.36;
  for (const p of [1, -1])
    for (const q of [1, -1]) {
      const np = p * n.C.wb * 0.76,
        tq = q * t.C.wb * 0.76,
        X = n.x + Math.sin(n.yaw) * np - t.x - Math.sin(t.yaw) * tq,
        Z = n.z + Math.cos(n.yaw) * np - t.z - Math.cos(t.yaw) * tq,
        dd = Math.hypot(X, Z);
      if (R - dd > deep) {
        deep = R - dd;
        i = X || 0.001;
        s = Z;
        o = Math.max(dd, 0.001);
        a = R;
        nEnd = p;
        tEnd = q;
      }
    }
  if (!deep) return;
'''+p.t[j:]
p.r('''      e && ((t.vx -= l * p * g), (t.vz -= c * p * g)),''','''      e && ((t.vx -= l * p * g), (t.vz -= c * p * g)),
      twist(n, nEnd, l * p * f, c * p * f),
      e && twist(t, tEnd, -l * p * g, -c * p * g),''')
p.r('function _m(n, t, e) {','''// Удар не по центру разворачивает машину.
function twist(car, end, jx, jz) {
  const side = jx * Math.cos(car.yaw) - jz * Math.sin(car.yaw),
    k = car === F || car.hum ? 0.11 : 0.045;
  car.yr += Lt((end * side * k) / Math.sqrt(car.C.m), -1.3, 1.3);
}
function _m(n, t, e) {''')
# звук переключения
p.r('''        [1, 0.88, 1.18, 1.14, 0.72, 0.74][t.id]
      );''','''        [1, 0.88, 1.18, 1.14, 0.72, 0.74][t.id] *
        (t.shift > 0 ? 0.84 : 1)
      );''')
p.r('  W("#reverseMark").hidden = F.vf > -0.6;','  pe("#gear", F.vf < -0.6 ? "R" : String(F.gear || 1));\n  W("#tach").style.transform = `scaleX(${(F.rpm || 0.2).toFixed(2)})`;')
# следы колёс
p.r('function q_(n, t) {\n  if (!(n.hp > 48','''const TRACKS = 1500,
  trackPos = new Float32Array(TRACKS * 12),
  trackCol = new Float32Array(TRACKS * 16),
  trackGeo = new Ce();
let trackAt = 0,
  trackFrom = -1;
trackGeo.setAttribute("position", new De(trackPos, 3));
trackGeo.setAttribute("color", new De(trackCol, 4));
{
  const ix = [];
  for (let k = 0; k < TRACKS; k++) {
    const b = k * 4;
    ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  trackGeo.setIndex(ix);
}
const trackMesh = new qt(
  trackGeo,
  new Mn({
    vertexColors: !0,
    transparent: !0,
    depthWrite: !1,
    polygonOffset: !0,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: Ge,
  }),
);
trackMesh.frustumCulled = !1;
trackMesh.renderOrder = 1;
te.add(trackMesh);
function clearTracks() {
  trackCol.fill(0);
  trackPos.fill(0);
  trackGeo.attributes.color.needsUpdate = !0;
  trackGeo.attributes.position.needsUpdate = !0;
}
function rut(car) {
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  if (!car.gnd || Math.abs(car.vf) < 1.5) {
    car.tk = null;
    return;
  }
  const bx = car.x - s * car.C.wb,
    bz = car.z - c * car.C.wb;
  if (car.tk && Math.hypot(bx - car.tk[0], bz - car.tk[1]) < 0.75) return;
  const half = 0.1 + car.C.wr * 0.13,
    w = car.C.w,
    row = [];
  for (const e of [-1, 1])
    for (const q of [-1, 1]) {
      const o = e * w + q * half,
        X = bx + c * o,
        Z = bz - s * o;
      row.push(X, ne.h(X, Z) + 0.035, Z);
    }
  const strong = Lt(0.13 + (car.slide || 0) * 0.07 + (car.inp?.b ? 0.12 : 0), 0, 0.62),
    old = car.tk;
  car.tk = [bx, bz, row, strong];
  if (!old || Math.hypot(bx - old[0], bz - old[1]) > 4) return;
  const tone = ne.T.snow ? [0.2, 0.23, 0.28] : [0.035, 0.024, 0.016];
  for (const e of [0, 1]) {
    const k = trackAt;
    trackAt = (trackAt + 1) % TRACKS;
    trackPos.set(old[2].slice(e * 6, e * 6 + 6), k * 12);
    trackPos.set(row.slice(e * 6, e * 6 + 6), k * 12 + 6);
    for (let v = 0; v < 4; v++)
      trackCol.set([...tone, v < 2 ? old[3] : strong], k * 16 + v * 4);
    for (const [attr, n] of [
      [trackGeo.attributes.position, 12],
      [trackGeo.attributes.color, 16],
    ]) {
      attr.addUpdateRange(k * n, n);
      attr.needsUpdate = !0;
    }
  }
}
function q_(n, t) {
  if (!(n.hp > 48''')
p.r('  for (let s of Qn.values()) Lp(s.car, n);','''  for (let s of Qn.values()) Lp(s.car, n);
  for (let s of [F, ...Fi]) (Ee || s === F || s.hum) && !s.out && rut(s);''')
p.save()
h=P('src/layout.html')
h.r('<b id="reverseMark" hidden>R</b> <small>км/ч</small>','<small>км/ч</small> <b id="gear" aria-label="Передача">1</b>')
h.r('<div id="nw">','<div id="tw"><div id="tach"></div></div><div id="nw">')
h.save()
c=P('src/style.css')
c.r('#reverseMark {\n  font-size: 17px;\n  margin-left: 6px;\n  color: #ffcb5e;\n}','''#gear {
  display: inline-block;
  min-width: 20px;
  margin-left: 6px;
  font-size: 19px;
  text-align: center;
  color: #ffcb5e;
}
#tw {
  width: 120px;
  height: 3px;
  margin: 4px auto 0;
  background: #ffffff1f;
}
#tach {
  height: 100%;
  background: linear-gradient(90deg, #dfe7ea 70%, #ff6a50);
  transform-origin: 0 0;
}
.touch #tw {
  margin-left: 0;
}''')
c.save()
