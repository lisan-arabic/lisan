import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('pad(side * 0.349, belt + 0.37, -0.475, 0.25, 0.15, 0.1, -0.1);','pad(side * 0.349, Math.min(belt + 0.37, roof - 0.17), -0.475, 0.25, Math.min(0.15, (roof - belt) * 0.3), 0.1, -0.1);')
p.r('pad(side * 0.349, belt + 0.02, -0.42, 0.44, 0.6, 0.15, -0.15);','pad(side * 0.349, belt + 0.02 - Math.max(0, 0.5 - roof + belt) * 0.5, -0.42, 0.44, Math.min(0.6, (roof - belt) * 1.15), 0.15, -0.15);')
p.r('pad(side * 0.349 + e * 0.19, belt + 0.02, -0.375, 0.08, 0.5, 0.15, -0.15);','pad(side * 0.349 + e * 0.19, belt - Math.max(0, 0.5 - roof + belt) * 0.5, -0.375, 0.08, Math.min(0.5, (roof - belt) * 0.95), 0.15, -0.15);')
# лица
p.r('''  box(
    f,
    0,
    head,
    nose + 0.014,
    width(nose) * 1.86,
    open ? 0.142 : sports ? 0.151 : 0.222,
    0.069,
  );''','''  // У каждой дорожной машины своё лицо.
  const slim = n === 9 || n === 10;
  if (slim) {
    const W = width(nose);
    for (const side of [-1, 1]) {
      box(K, side * lampX, head + 0.03, nose + 0.012, 0.42, 0.075, 0.06);
      box(K, side * W * 0.66, lowY + 0.05, nose + 0.06, W * 0.5, 0.17, 0.09);
      for (let j = 0; j < 3; j++)
        box(p, side * W * 0.66, lowY + 0.005 + j * 0.045, nose + 0.108, W * 0.46, 0.007, 0.012);
    }
    box(K, 0, lowY + (n === 10 ? 0.02 : 0.06), nose + 0.05, W * (n === 10 ? 0.62 : 0.72), n === 10 ? 0.1 : 0.17, 0.09);
  } else
    box(
      f,
      0,
      head,
      nose + 0.014,
      width(nose) * 1.86,
      open ? 0.142 : n === 8 ? 0.2 : sports ? 0.151 : 0.222,
      0.069,
    );''')
p.r('    if (n === 0 || open) {\n      const R = open ? 0.077 : 0.131;','''    if (slim) {
      // Узкая фара: линия света и две линзы.
      for (let j = 0; j < 5; j++)
        box(y, X + side * (j - 2) * 0.075, head + 0.047 + j * 0.005, nose + 0.046 - 0.002 * j, 0.077, 0.013, 0.014);
      for (const j of [-0.5, 0.5]) {
        v.push(new Oe(0.024, 0.006, 6, 16).translate(X + j * 0.13, head + 0.012, nose + 0.045));
        y.push(new Xn(0.018, 10, 8).scale(1, 1, 0.5).translate(X + j * 0.13, head + 0.012, nose + 0.043));
      }
    } else if (n === 8) {
      for (const j of [-0.5, 0.5]) {
        v.push(new Oe(0.066, 0.011, 8, s ? 14 : 26).translate(X + j * 0.17, head, nose + 0.06));
        y.push(new Xn(0.052, 16, 10).scale(1, 1, 0.35).translate(X + j * 0.17, head, nose + 0.05));
      }
    } else if (n === 0 || open || n === 6) {
      const R = open ? 0.077 : n === 6 ? 0.088 : 0.131;''')
p.r('  for (let j = -2; j <= 2; j++)\n    box(p, 0, head + j * 0.036, nose + 0.059, lampX * 1.13, 0.009, 0.019);\n  box(f, 0, head, nose + 0.075, 0.153, 0.103, 0.023);','  for (let j = -2; j <= 2 && !slim; j++)\n    n === 8\n      ? box(p, 0, head + j * 0.034, nose + 0.055, lampX * 1.25, 0.005, 0.012)\n      : box(p, 0, head + j * 0.036, nose + 0.059, lampX * 1.13, 0.009, 0.019);\n  slim || box(f, 0, head, nose + 0.075, 0.153, 0.103, 0.023);')
p.r('    box(x, X, head - 0.087, nose + 0.061, open ? 0.068 : 0.144, 0.026, 0.02);','    slim || box(x, X, head - 0.087, nose + 0.061, open ? 0.068 : 0.144, 0.026, 0.02);')
p.r('    box(f, 0, sports ? lowY + 0.141 : 0.794, nose + 0.029, 0.736, 0.114, 0.068);\n    for (let k = -5; k <= 5; k++)','    slim || box(f, 0, sports ? lowY + 0.141 : 0.794, nose + 0.029, 0.736, 0.114, 0.068);\n    for (let k = -5; k <= 5 && !slim; k++)')
# соперники собирают разные машины
p.r('ne?.T.night || e(3) == 0 ? 1 + e(5) : 0, e(3)];','ne?.T.night || e(3) == 0 ? 1 + e(5) : 0, e(3), e(3) ? 0 : 1 + e(6), e(4), e(4), e(4), e(2), 0, e(3), 0, e(5), e(3), e(3)];')

# ================= характеристики
i=p.t.index('  Tp = [\n'); j=p.t.index('  Au = [\n',i)
p.t=p.t[:i]+'''  // Ступени прокачки: название, что даёт, множитель цены.
  Tp = [
    ["Мотор", "Скорость и разгон", 1],
    ["Шины", "Держит в поворотах", 0.9],
    ["Подвеска", "Бездорожье и мягкие прыжки", 0.8],
    ["Нитро", "Сильнее и дольше", 0.9],
    ["Турбо", "Тяга на высоких оборотах, нужен мотор 2", 1.15],
    ["Коробка", "Быстрее переключает передачи", 0.7],
    ["Тормоза", "Короче тормозной путь", 0.6],
    ["Облегчение", "Разгон, руль и тормоза", 1],
  ],
  $r = [300, 600, 1e3, 1600, 2400],
  upCost = (kind, level) =>
    Math.round(($r[level] * Tp[kind][2]) / 10) * 10,
  STAGES = ["Заводская", "Уличная", "Спортивная", "Гоночная", "Чемпионская", "Предельная"],
  wu = (n, t) => {
    let e = [...(t || []), 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8);
    return {
      ...n,
      pk: n.id,
      // 1.045 и 1.06 возвращают прежнее время круга после правки поворотов
      top: n.top * 1.045 * (1 + 0.016 * e[0] + 0.007 * e[4]),
      acc: n.acc * 1.06 * (1 + 0.034 * e[0]) * (1 + 0.013 * e[7]),
      grip: n.grip * (1 + 0.037 * e[1]) * (1 + 0.006 * e[7]),
      off: Math.min(0.98, n.off + 0.026 * e[2] + 0.004 * e[1]),
      steer: n.steer * (1 + 0.01 * e[7]),
      land: 1 - 0.12 * e[2],
      stiff: 1 - 0.06 * e[2],
      nd: 0.3 * (1 - 0.09 * e[3]),
      np: 8 * (1 + 0.09 * e[3]),
      tu: 0.026 * e[4],
      shiftT: 0.17 - 0.022 * e[5],
      brk: 1 + 0.06 * e[6] + 0.012 * e[7],
      m: n.m * (1 - 0.025 * e[7]),
    };
  },
  // Равные машины: одинаковые мощность, сцепление и вес, без особых умений.
  evenSpec = (C) => ({
    ...C,
    pk: -1,
    top: 45,
    acc: 17,
    grip: 8.8,
    steer: 1.06,
    off: 0.84,
    land: 0.7,
    stiff: 0.85,
    nd: 0.25,
    np: 9.5,
    tu: 0.05,
    shiftT: 0.12,
    brk: 1.15,
    m: 1,
  }),
  // Сила машины одним числом: по нему подбираются соперники.
  rating = (C) =>
    Math.round(
      (C.top - 34) * 14 +
        (C.acc * (1 + C.tu * 0.7) - 11) * 22 +
        (C.grip - 6) * 36 +
        C.off * 110 +
        (C.brk - 1) * 120 +
        (0.17 - C.shiftT) * 260 +
        (0.3 - C.nd) * 160,
    ),
  classOf = (r) => (r < 330 ? "D" : r < 450 ? "C" : r < 590 ? "B" : r < 750 ? "A" : "S"),
'''+p.t[j:]
p.r('''    return Array.isArray(t) && t.length == 4
      ? t.map((e) => Lt(e | 0, 0, 5))
      : [0, 0, 0, 0];
  },''','''    return cleanUp(t);
  },
  // Старые сохранения хранили четыре ступени, новые восемь.
  cleanUp = (t) =>
    Array.from({ length: 8 }, (_, k) =>
      Array.isArray(t) ? Lt(t[k] | 0, 0, 5) : 0,
    ),''')
# физика
p.r('(car.shift = 0.16)','(car.shift = car.C.shiftT)')
p.r('  return car.shift > 0 ? 0.35 : 0.9 + 0.3 * Math.sin(Math.PI * (0.18 + r * 0.72));','''  // Турбина раскручивается под газом и быстро сдувается без него.
  const gas = car.inp.g && !car.inp.b;
  car.tb = Lt((car.tb || 0) + t * (gas ? 0.5 + 1.5 * car.rpm : -2.6), 0, 1);
  const boost = 1 + car.C.tu * car.tb * Math.min(1, car.rpm * 1.3);
  return (
    boost *
    (car.shift > 0 ? 0.35 : 0.9 + 0.3 * Math.sin(Math.PI * (0.18 + r * 0.72)))
  );''')
p.r('A - 21 * e.gr * traction * t)','A - 21 * i.brk * e.gr * traction * t)')
p.r('(A += i.acc * pull *','(A += i.acc * pull * (i.pk === 8 && A < 14 ? 1.25 : 1) * (1 + (this.draft || 0) * (i.pk === 9 ? 0.2 : 0.1)) *')
p.r('          i.top *\n','          i.top * (1 + (this.draft || 0) * (i.pk === 9 ? 0.06 : 0.03)) *\n')
p.r('            i.grip *\n            this.gm *','            i.grip * (i.pk === 10 ? 1 + 0.14 * Math.min(1, Math.abs(A) / i.top) : 1) *\n            this.gm *')
for a in ['(i.id == 5 ? 0.5 : 1)','(i.id === 1 ? 0.05','(i.id == 3 ? 0.27','(i.id == 2 ? 0.48','(i.id == 1 ? 0.6','(i.id == 1 ? 4','i.id == 4 ? 0.55']:
    p.r(a,a.replace('i.id','i.pk'))
p.r('soft = this.C.lift ? 1.5 : this.C.id === 3 ? 0.7 : 1;','soft = (this.C.lift ? 1.5 : this.C.id === 3 || this.C.road ? 0.7 : 1) * this.C.stiff;')
p.r('this.hp - Math.min(13, (i - 4) * 1.05) / Math.sqrt(this.C.m),','this.hp - (Math.min(13, (i - 4) * 1.05) / Math.sqrt(this.C.m)) * (this.C.pk === 7 ? 0.5 : 1),')
p.r('[1, 0.88, 1.18, 1.14, 0.72, 0.74][t.id]','[1, 0.88, 1.18, 1.14, 0.72, 0.74, 1.1, 1, 0.8, 1.2, 1.28][t.id]')
# поток за соперником
p.r('    for (let o of e) o.soft = I.t < 5;','''    for (let o of e) o.soft = I.t < 5;
    for (const car of e) {
      let best = 0;
      const s0 = Math.sin(car.yaw),
        c0 = Math.cos(car.yaw);
      for (const q of e) {
        if (q === car || q.out || q.left) continue;
        const dx = q.x - car.x,
          dz = q.z - car.z,
          ahead = dx * s0 + dz * c0,
          off = Math.abs(dx * c0 - dz * s0);
        if (ahead > 3 && ahead < 19 && off < 2.3 && q.vf > 14)
          best = Math.max(best, (1 - ahead / 19) * 1.5);
      }
      car.draft = (car.draft || 0) + (Math.min(1, best) - (car.draft || 0)) * Math.min(1, n * 3);
    }''')
# звук турбины
p.r('    hit(t) {\n      if (!this.ready || !this.vol','''    turbo(level, spin) {
      const c = this.c;
      if (!this.tw) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = "sine";
        g.gain.value = 0;
        o.connect(g);
        g.connect(this.m);
        o.start();
        this.tw = { o, g, was: 0 };
      }
      const w = this.tw;
      w.o.frequency.setTargetAtTime(1500 + spin * 4300, c.currentTime, 0.05);
      w.g.gain.setTargetAtTime(level * spin * spin * 0.016, c.currentTime, 0.06);
      if (level && w.was > 0.7 && spin < w.was - 0.05 && c.currentTime - (w.at || 0) > 0.9) {
        // Сброс давления: короткое «пшш».
        w.at = c.currentTime;
        const src = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain();
        src.buffer = this.b.wind;
        src.playbackRate.value = 2.2;
        f.type = "highpass";
        f.frequency.value = 2400;
        g.gain.setValueAtTime(0.1 + level * 0.16, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.32);
        src.connect(f);
        f.connect(g);
        g.connect(this.m);
        src.start(0, 1 + Math.random() * 4, 0.35);
      }
      w.was = spin;
    }
    hit(t) {
      if (!this.ready || !this.vol''')
p.r('        (l ? 1500 : 650) + a * 2600,\n      );','        (l ? 1500 : 650) + a * 2600,\n      );\n      this.turbo((e.C.tu || 0) / 0.13, e.tb || 0);')
# ================= соперники по силе
p.r('    c = Math.round((to(H.car).reduce((f, g) => f + g) / 4) * [0.4, 0.8, 1][i]),\n','    rivals = pickRivals(rating(wu(Qe[H.car], to(H.car))) * [0.9, 0.97, 1.03][i], n.day),\n')
p.r('up: [c, c, c, c],','up: rivals[f].up,')
p.r('car: (f + 1) % Math.min(Qe.length, Math.max(3, Math.max(...H.own) + 2)),','car: rivals[f].car,')
p.r('      day: n.day,\n    }));','      day: n.day,\n      fair: n.day ? 1 : 0,\n    }));')
p.r('function Qs(n) {\n','''// Берём машины, которые какой-то ступенью прокачки дотягиваются до силы игрока.
function pickRivals(target, day) {
  const list = Qe.map((car, id) => {
    let best = null;
    for (let L = 0; L < 6; L++) {
      const up = Array(8).fill(L),
        d = Math.abs(rating(wu(car, up)) - target);
      if (!best || d < best.d) best = { car: id, up, d };
    }
    best.k = Math.max(0, best.d - 14) + Math.random() * 30;
    return best;
  }).sort((a, b) => a.k - b.k);
  return list.slice(0, 5).sort(() => Math.random() - 0.5);
}
function Qs(n) {
''')
# честные машины в заезде
p.r('  for (let l of Oi()) (r == 2 && (l.gm = 0.5), (l.onDrop = (c) => Z_(l, c)));','  for (let l of Oi())\n    (a.fair && (l.C = evenSpec(l.C)),\n      r == 2 && (l.gm = 0.5),\n      (l.onDrop = (c) => Z_(l, c)));')
p.r('    online: s,\n    lapT: 0,','    online: s,\n    fair: a.fair ? 1 : 0,\n    lapT: 0,')
p.r('/ 10) * 10),\n    i = W("#rep");','/ 10) * 10 * (Qe[H.car].id === 6 ? 0.5 : 1)),\n    i = W("#rep");')
# ================= сеть v5
p.t=p.t.replace('perevalgo/v4/','perevalgo/v5/')
p.r('  lk: eo(H.car),\n  b: Dt?.busy','  lk: eo(H.car),\n  u: to(H.car),\n  b: Dt?.busy')
p.r('l: Dt.laps, m: Dt.gm, w: Dt.wx } : {}),','l: Dt.laps, m: Dt.gm, w: Dt.wx, f: Dt.fair } : {}),')
p.r('      wx: H.wx,\n      lt: 0,','      wx: H.wx,\n      fair: H.fair === 0 ? 0 : 1,\n      lt: 0,')
p.r('        lk: Go(e.lk),\n        w: Jn(e.w, 4) ? e.w : 0,','        lk: Go(e.lk),\n        u: cleanUp(e.u),\n        f: e.f === 0 ? 0 : 1,\n        w: Jn(e.w, 4) ? e.w : 0,')
p.r('        ee("em", 0, Qe[a.c]?.name || ""),','        ee("em", 0, (Qe[a.c]?.name || "") + (even ? "" : ", " + powerText(wu(Qe[a.c], a.u)))),')
p.r('  let i = (a, l) => {\n    let c = ee("li"','  const host = t ? Dt : io().find(([c]) => c === Ju())?.[1],\n    even = Dt.pub || (t ? Dt.fair : host?.f) !== 0;\n  let i = (a, l) => {\n    let c = ee("li"')
p.r('      (W("#lch").hidden = !!Dt.pub || !t));','''      (W("#lfn").textContent = even
        ? "Равные машины: у всех одинаковая мощность, решает только вождение."
        : "Свои машины: прокачка и умения действуют."),
      (W("#lf").textContent = even ? "Машины: равные" : "Машины: свои"),
      (W("#lch").hidden = !!Dt.pub || !t));''')
p.r('W("#lw").onclick = () => {','W("#lf").onclick = () => {\n  ((Dt.fair = H.fair = Dt.fair ? 0 : 1), fe(), ce.send("hi", $i()), vs());\n};\nW("#lw").onclick = () => {')
p.r('function Hm(n, t, e = 0, i = 0) {\n  if (!Dt || Dt.busy) return;','function Hm(n, t, e = 0, i = 0) {\n  if (!Dt || Dt.busy) return;\n  const f = Dt.pub ? 1 : Dt.fair;')
p.r('        w: i,\n        pl: s,','        w: i,\n        f,\n        pl: s,')
p.r('          w: i,\n          pl: s,','          w: i,\n          f,\n          pl: s,')
p.r('        n.m || 0,\n        n.w || 0,\n      );','        n.m || 0,\n        n.w || 0,\n        { fair: n.f === 0 ? 0 : 1 },\n      );')
# ================= витрина
p.r('  let t = [(n.top - 32) / 14.5, (n.acc - 10) / 9.5, (n.off - 0.5) / 0.5];','  let t = [\n    (n.top - 34) / 22,\n    (n.acc * (1 + n.tu * 0.7) - 10) / 18,\n    (n.grip - 6) / 5.4,\n    (n.off - 0.5) / 0.5,\n  ];')
p.r('''        "\\u041C\\u0430\\u0448\\u0438\\u043D\\u0430 " +
          (H.car + 1) +''','''        powerText(n) +
          " · машина " +
          (H.car + 1) +''')
p.r('function ln() {\n','const powerText = (C) => {\n  const r = rating(C);\n  return "класс " + classOf(r) + " " + r;\n};\nfunction ln() {\n')
# ================= мастерская
a=p.t.index('function PM() {'); b=p.t.index('for (let [n, t] of [\n  ["#two", "two"],',a)
p.t=p.t[:a]+'''function PM() {
  const box = W("#gl"),
    own = ys(H.car),
    now = to(H.car),
    base = wu(Qe[H.car], now);
  box.replaceChildren();
  box.append(ee("p", "sub pw", "Сейчас: " + powerText(base)));
  Tp.forEach(([name, about], k) => {
    const lv = now[k],
      full = lv > 4,
      cost = full ? 0 : upCost(k, lv),
      locked = k === 4 && now[0] < 2,
      row = ee("div", "up"),
      mid = ee("div", "mid"),
      pips = ee("div", "pip");
    let gain = "";
    if (!full) {
      const next = now.slice();
      next[k]++;
      gain = " · +" + (rating(wu(Qe[H.car], next)) - rating(base));
    }
    mid.append(
      ee("div", "d", name),
      ee("p", 0, about),
      ee("p", "stg", STAGES[lv] + gain),
      pips,
    );
    for (let c = 0; c < 5; c++) pips.append(ee("i", c < lv ? "f" : ""));
    const b = ee("button", "buy", full ? "Макс" : locked ? "Мотор 2" : We(cost));
    b.disabled = !own || full || locked || H.pts < cost;
    b.setAttribute(
      "aria-label",
      full ? name + ": максимум" : "Улучшить: " + name + " за " + cost,
    );
    b.onclick = () => {
      const c = to(H.car);
      if (c[k] > 4 || H.pts < upCost(k, c[k])) return;
      H.pts -= upCost(k, c[k]);
      c[k]++;
      H.up[H.car] = c;
      (fe(), no(20), ln());
    };
    row.append(mid, b);
    box.append(row);
  });
}
// Примерка: деталь видно на машине до покупки.
let trying = null;
const wornLook = () => {
  const v = eo(H.car);
  trying && (v[trying.h] = trying.f);
  return v;
};
function dropTrying() {
  if (!trying) return;
  trying = null;
  Gi();
}
const LOOK_TABS = [
  [5, 6, 7, 8, 9, 10, 15, 14, 2],
  [4, 1, 0, 13, 11, 12, 3],
];
function shopRows(box, tab) {
  const own = ys(H.car),
    v = eo(H.car),
    bought = H.lk[H.car]?.o || {};
  box.replaceChildren();
  for (const h of LOOK_TABS[tab]) {
    const [name, items, cost] = Au[h];
    if (H.car === 2 && h > 4 && ![11, 12, 13].includes(h) && h !== 10) continue;
    if (h === 5 && !bodyFits(H.car, 1)) continue;
    box.append(ee("h3", 0, name));
    const seg = ee("div", "seg");
    items.forEach((label, f) => {
      const has = !f || bought[h + "_" + f],
        b = ee("button", 0, label);
      has || b.append(ee("small", 0, We(cost)));
      h == 3 && f && (b.style.boxShadow = "inset 0 -4px " + Ru[f]);
      const shown = trying?.h === h ? trying.f === f : v[h] === f;
      b.setAttribute("aria-pressed", String(shown));
      b.disabled = !own;
      b.onclick = () => {
        if (has) {
          v[h] = f;
          H.lk[H.car] = { v, o: bought };
          trying = null;
          fe();
        } else trying = { h, f };
        const angle = Lu;
        (Gi(), (Lu = angle), ln());
      };
      seg.append(b);
    });
    box.append(seg);
    if (trying?.h === h) {
      const b = ee(
        "button",
        "big y",
        H.pts >= cost
          ? "Купить «" + items[trying.f] + "» за " + We(cost)
          : "Не хватает очков: " + We(cost - H.pts),
      );
      b.style.flex = "none";
      b.disabled = H.pts < cost;
      b.onclick = () => {
        const t = trying;
        if (!t || H.pts < cost) return;
        H.pts -= cost;
        const look = eo(H.car);
        look[t.h] = t.f;
        H.lk[H.car] = { v: look, o: { ...bought, [t.h + "_" + t.f]: 1 } };
        trying = null;
        (fe(), no(30), ln());
      };
      box.append(b);
    }
  }
}
'''+p.t[b:]
p.r('''    (W("#gl").hidden = kl != 0),
    (W("#vl").hidden = kl != 1),''','''    (W("#gl").hidden = kl != 0),
    (W("#vl").hidden = kl == 0),''')
i=p.t.index('  let s = W("#vl");\n  s.replaceChildren();'); j=p.t.index('W("#menu").addEventListener(\n  "scroll"',i)
p.t=p.t[:i]+'  kl && shopRows(W("#vl"), kl - 1);\n}\n'+p.t[j:]
p.r('      ((kl = t), Tm());','      ((kl = t), dropTrying(), Tm());')
p.r('  Nn = Cu(H.car, Xr[H.color], H.track, eo(H.car), 0);','  Nn = Cu(H.car, Xr[H.color], H.track, wornLook(), 0);')
p.r('var Rm = (n) => () => {\n  (','var Rm = (n) => () => {\n  trying = null;\n  (')
p.r('      (ce.leave(), (Dt = null), En("menu"), ln());','      (ce.leave(), (Dt = null), dropTrying(), En("menu"), ln());')
p.save()
h=P('src/layout.html')
h.r('<div>Разгон<s><u></u></s></div>','<div>Разгон<s><u></u></s></div><div>Повороты<s><u></u></s></div>')
h.r('<div class="seg" id="gtb"><button>Улучшения</button><button>Внешний вид</button></div>','<div class="seg" id="gtb"><button>Мощность</button><button>Кузов</button><button>Стиль</button></div>')
h.r('<button id="lw">Сменить погоду</button></div>','<button id="lw">Сменить погоду</button><button id="lf">Машины: равные</button></div><p class="sub" id="lfn"></p>')
h.save()
c=P('src/style.css')
c.t+='''
#stats {
  grid-template-columns: repeat(4, 1fr);
  font-size: 12px;
}
#menu #stats {
  gap: 9px;
}
.stg {
  color: #ffd38b !important;
  font-size: 12px !important;
}
.pw::first-letter {
  text-transform: uppercase;
}
#vl .seg button {
  flex: 1 1 29%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
#vl .seg small {
  font: 500 11px system-ui;
  opacity: 0.75;
}
#cols {
  flex-wrap: wrap;
}
@media (max-width: 900px) {
  #quickPaint button:nth-child(n + 7) {
    display: none;
  }
}
'''
c.save()
import json
open('release.json','w',encoding='utf8').write(json.dumps({"v":19,"notes":["Пять новых машин: дорожные, спорткар и суперкар","Восемь ступенчатых улучшений: мотор, турбо, коробка, тормоза и другие","Мастерская: кузова, бампера, капоты, антикрылья, крылья, крыша, с примеркой","С друзьями: равные машины или свои, выбирает хозяин заезда","Соперники подбираются по силе твоей машины"]},ensure_ascii=False,indent=1))
