import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
# ---------- новые машины
i=p.t.index('  Tp = [\n'); k=p.t.rindex('  ],\n',0,i)
def car(id,name,perk,note,cost,top,acc,grip,steer,off,wr,wb,w,m):
    return f'''    {{
      id: {id},
      k: 3,
      name: "{name}",
      perk: "{perk}",
      note: "{note}",
      cost: {cost},
      top: {top},
      acc: {acc},
      grip: {grip},
      steer: {steer},
      off: {off},
      wr: {wr},
      wb: {wb},
      w: {w},
      m: {m},
      road: 1,
    }},
'''
p.t=p.t[:k]+car(6,"Искра","Простая: починка вдвое дешевле","Дорожный хэтчбек, лёгкий и юркий",1500,38,13.2,7.9,1.12,0.68,0.35,1.28,0.79,0.85)+car(7,"Путник","Крепкий кузов: повреждений вдвое меньше","Дорожный седан, спокойный и надёжный",3000,39.5,13.4,8.1,1.02,0.7,0.355,1.38,0.81,1.1)+car(8,"Гром","Рывок: с места до 50 км/ч разгон на четверть сильнее","Мощное купе, любит прямые",5500,42,16,7.2,1,0.64,0.37,1.42,0.85,1.15)+car(9,"Вихрь","Охотник: в потоке за соперником разгоняется вдвое лучше","Спорткар, цепкий и острый",10000,44,16.2,9,1.12,0.62,0.355,1.32,0.84,0.85)+car(10,"Комета","Прижим: чем выше скорость, тем лучше держит дорогу","Суперкар с мотором посередине",20000,47,18,9.2,1.08,0.6,0.36,1.36,0.89,0.85)+p.t[k:]
# ---------- детали внешнего вида
a=p.t.index('  Ru = ["#000", "#19d3ff"'); q=p.t.rindex('  ],\n',0,a)
p.t=p.t[:q]+'''    ["Кузов", ["Заводской", "Хэтчбек", "Седан", "Универсал", "Купе", "Пикап", "Кабриолет"], 1500],
    ["Передний бампер", ["Заводской", "Спорт", "Силовой", "Гоночный"], 500],
    ["Капот", ["Гладкий", "С ноздрями", "С горбом", "Карбоновый"], 450],
    ["Антикрыло", ["Заводское", "Губа", "Спортивное", "Гоночное"], 600],
    ["Крылья", ["Обычные", "Широкие"], 800],
    ["Посадка", ["Обычная", "Низкая", "Высокая"], 300],
    ["Стёкла", ["Светлые", "Тонированные", "Чёрные"], 200],
    ["Свет фар", ["Тёплый", "Белый", "Жёлтый", "Голубой"], 200],
    ["Цвет дисков", ["Заводской", "Чёрный", "Белый", "Красный", "Золотой", "В цвет кузова"], 250],
    ["Выхлоп", ["Заводской", "Двойной", "По центру"], 300],
    ["Крыша", ["В цвет кузова", "Чёрная", "Белая"], 350],
'''+p.t[q:]
p.r('Xr = ["#d8421c", "#e9a90f", "#1f6b52", "#2a5f9e", "#e8e6df", "#23282c"],','Xr = ["#d8421c", "#e9a90f", "#1f6b52", "#2a5f9e", "#e8e6df", "#23282c", "#8c1220", "#e2661a", "#6b7f2a", "#1a9aa8", "#5b3a9c", "#9aa3aa"],')
p.r('H.color = Lt(H.color | 0, 0, 5);','H.color = Lt(H.color | 0, 0, Xr.length - 1);')
p.t=p.t.replace('Jn(e.k, 5)','Jn(e.k, Xr.length - 1)').replace('Jn(i.k, 5)','Jn(i.k, Xr.length - 1)')
p.r('"Белый", "Графитовый"][idx]','"Белый", "Графитовый", "Вишнёвый", "Оранжевый", "Оливковый", "Бирюзовый", "Фиолетовый", "Серебристый"][idx]')
# ---------- колёса: цвет дисков и дорожная резина
p.r('function H_(n, t = 0) {\n  let e = n + "_" + t;','function H_(n, t = 0, col, road) {\n  if (road) return roadWheel(n, t, col, 0);\n  let e = n + "_" + t + (col || "");')
p.r('a = t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57];','a = col || (t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57]);')
p.r('function k_(n, t) {\n  let e = n + "_" + t;','function k_(n, t, col, road) {\n  if (road) return roadWheel(n, t, col, 1);\n  let e = n + "_" + t + (col || "");')
p.r('o = t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57],','o = col || (t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57]),')
p.r('function H_(n, t = 0, col, road) {','''// Дорожное колесо: низкий профиль, три канавки, крупный диск с тормозом внутри.
const roadCache = {};
function roadWheel(n, t, col, lite) {
  const key = "road" + [n, t, col, lite];
  if (bu[key]) return bu[key];
  const w = 0.25,
    parts = [],
    rubber = [0.017, 0.017, 0.019],
    metal = col || (t === 3 ? [0.72, 0.42, 0.17] : [0.52, 0.55, 0.59]),
    dark = metal.map((v) => (col ? v * 0.7 : v * 0.45)),
    lathe = (pts, c, seg) =>
      parts.push(xe(new Do(pts.map(([r, y]) => new pt(r * n, y * w)), seg), () => c));
  const seg = lite ? 22 : 48;
  lathe(
    lite
      ? [[0.72, -0.44], [0.86, -0.5], [0.98, -0.4], [1, 0], [0.98, 0.4], [0.86, 0.5], [0.72, 0.44]]
      : [
          [0.72, -0.44], [0.77, -0.5], [0.87, -0.52], [0.95, -0.47], [0.985, -0.39],
          [1, -0.28], [1, -0.22], [0.978, -0.21], [0.978, -0.16], [1, -0.15],
          [1, -0.03], [0.978, -0.025], [0.978, 0.025], [1, 0.03],
          [1, 0.15], [0.978, 0.16], [0.978, 0.21], [1, 0.22], [1, 0.28],
          [0.985, 0.39], [0.95, 0.47], [0.87, 0.52], [0.77, 0.5], [0.72, 0.44],
        ],
    rubber,
    seg,
  );
  lathe([[0.71, 0.45], [0.66, 0.3], [0.64, 0], [0.66, -0.3], [0.71, -0.45]], dark, seg);
  for (const e of [-1, 1]) {
    const y = e * w;
    parts.push(
      xe(
        new Oe(n * 0.705, 0.0105, lite ? 5 : 8, seg).rotateX(Math.PI / 2).translate(0, y * 0.46, 0),
        () => metal,
      ),
      xe(new Jt(n * 0.5, n * 0.5, 0.022, lite ? 14 : 28).translate(0, y * 0.12, 0), () => [0.3, 0.3, 0.31]),
      xe(new Jt(n * 0.13, n * 0.15, 0.03, 16).translate(0, y * 0.4, 0), () => metal),
    );
    const count = [5, 11, 9, 6][t],
      wide = [0.075, 0.034, 0.15, 0.1][t] * (n / 0.36);
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2;
      for (const twin of t === 0 && !lite ? [-0.13, 0.13] : [0]) {
        const g = new Ze(n * 0.6, 0.03, t === 0 && !lite ? wide * 0.55 : wide, 3, 1, 1),
          P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const q = P.getX(i) / (n * 0.6) + 0.5;
          P.setZ(i, P.getZ(i) * (0.75 + 0.5 * q));
          P.setY(i, P.getY(i) - e * 0.05 * (1 - q) * q * 2 + e * 0.018 * q);
        }
        g.computeVertexNormals();
        parts.push(
          xe(g.translate(n * 0.39, y * 0.38, 0).rotateY(a + twin), () => metal),
        );
      }
      if (!lite && j < 5)
        parts.push(
          xe(
            new Jt(0.009, 0.009, 0.02, 6).translate(
              Math.cos((j / 5) * 6.283) * n * 0.2,
              y * 0.45,
              Math.sin((j / 5) * 6.283) * n * 0.2,
            ),
            () => [0.35, 0.35, 0.36],
          ),
        );
    }
  }
  return (bu[key] = $e(parts.map(Li)).rotateZ(Math.PI / 2));
}
function H_(n, t = 0, col, road) {''')
# ---------- форма кузова
p.r('''    o = Qe[n].k,
    a = Qe[o],
    l = Qe[n],
    c = new qe(),''','''    o = Qe[n].k,
    l = Qe[n],
    a = l.road ? l : Qe[o],
    c = new qe(),''')
p.r('''    T = [],
    b = (B) =>''','''    T = [],
    K = [],
    WH = [],
    b = (B) =>''')
p.r('''    ] = [
      [2.19, 2.18,''','''    ] = bodyShape(n, r[5], [
      [2.19, 2.18,''')
p.r('''0.28, 1.08, 1.15],
    ][n],
    tail = -rear,''','''0.28, 1.08, 1.15],
      [1.98, 2.02, 0.9, 0.27, 0.97, 1.49, -1.72, -1.4, 0.2, 1.0, 0.755],
      [2.36, 2.28, 0.92, 0.27, 0.96, 1.45, -1.4, -0.88, 0.2, 1.05, 0.75],
      [2.3, 2.44, 0.96, 0.27, 0.98, 1.37, -1.62, -0.72, 0.04, 0.8, 0.765],
      [2.14, 2.22, 0.95, 0.22, 0.87, 1.25, -1.6, -0.62, 0.05, 0.96, 0.67],
      [2.14, 2.24, 1.0, 0.19, 0.8, 1.13, -1.42, -0.5, 0.26, 1.28, 0.605],
    ][n]),
    road = !!l.road,
    style = bodyFits(n, r[5]) ? r[5] : 0,
    bare = style === 6,
    wide = r[9] ? 0.07 : 0,
    tail = -rear,''')
p.r('radius = l.wr + (n === 2 ? 0.119 : 0.165),','radius = l.wr + (road ? 0.085 : n === 2 ? 0.119 : 0.165),')
p.r('''    sports = n === 3,
    open = n === 2,
    truck = o === 1;''','''    sports = n === 3 || road,
    open = n === 2,
    truck = o === 1,
    bed = (truck && !style) || style === 5,
    lowY = sports ? sill + 0.118 : open ? 0.56 : 0.627;''')
p.r('const outer = l.w + (n === 4 ? 0.301 : 0.218),','const outer = (road ? beam + 0.014 : l.w + (n === 4 ? 0.301 : 0.218)) + wide,')
p.r('open ? f : n === 3 ? d : f,','open ? f : sports ? d : f,')
p.r('''        open ? d : f,
        s ? 18 : 38,''','''        open || road ? d : f,
        s ? 18 : 38,''')
# стёкла и проёмы
p.r('    if (!open) {\n      patch(g, 14, 6,','    if (!open) {\n      bare || patch(g, 14, 6,')
p.r('''          (truck && n === 4) || sports ? [0, 0.38, 1] : [0, 0.28, 0.57, 1],''','''          !style && n < 6
            ? n === 4 || sports
              ? [0, 0.38, 1]
              : [0, 0.28, 0.57, 1]
            : style === 5
              ? [0, 0.3, 1]
              : n === 8 || n === 9 || n === 10 || style === 4 || style === 6
                ? [0, 0.4, 1]
                : style === 3 || style === 1
                  ? [0, 0.3, 0.6, 1]
                  : [0, 0.22, 0.56, 1],''')
p.r('for (let k = 0; k + 1 < posts.length; k++) {','for (let k = 0; k + 1 < posts.length && !bare; k++) {')
p.r('        if (U > 0 && U < 1)\n          patch(','        if (U > 0 && U < 1 && !bare)\n          patch(')
p.r('''      if (n === 0 || n === 3)
        pad(side * 0.33, belt - 0.02, back + 0.5, 0.62, 0.5, 0.14, -0.2);''','''      if (back < -1.3)
        pad(side * 0.33, belt - 0.06, Math.max(back + 0.5, -1.2), 0.62, 0.46, 0.14, -0.2);''')
p.r('''    if (!open)
      patch(
        g,
        16,
        8,''','''    if (!open && (sign > 0 || !bare))
      patch(
        g,
        16,
        8,''')
p.r('const height = sports ? 0.428 : open ? 0.56 : 0.627;','const height = lowY;')
p.cut('''      for (let a of [-1, 1])
        p.push(
          new Jt(0.063, 0.067, 0.19, 18)''','''  patch(
    d,
    s ? 10 : 16,
    s ? 7 : 12,''','''      const pipes =
        r[14] === 1
          ? [-0.76, -0.62, 0.62, 0.76]
          : r[14] === 2
            ? [-0.1, 0.1]
            : [-0.714, 0.714];
      for (const a of pipes)
        v.push(
          new Jt(0.052, 0.056, 0.2, 18, 1, true)
            .rotateX(Math.PI / 2)
            .translate(a * W, height - 0.105, Z - 0.07),
          new Oe(0.054, 0.008, 6, 18).translate(a * W, height - 0.105, Z - 0.17),
        );
    }
  }
''')
# крыша своим цветом, кабриолет без крыши
i=p.t.index('  patch(\n    d,\n    s ? 10 : 16,\n    s ? 7 : 12,'); j=p.t.index('  if (!open) {\n    // Потолок',i)
blk=p.t[i:j].replace('    d,\n    s ? 10','    roofBin,\n    s ? 10').replace('rod(\n      d,','rod(\n      roofBin,').replace('rod(d,','rod(z === rfront ? d : roofBin,')
blk=blk.replace('  for (let z of [rfront, rback]) {','  for (let z of bare ? [rfront] : [rfront, rback]) {')
blk='  const roofBin = [d, K, WH][r[15]];\n  if (!bare)\n'+blk.replace('  for (let side of [-1, 1])\n    rod(','  if (!bare)\n  for (let side of [-1, 1])\n    rod(',1)
p.t=p.t[:i]+blk+p.t[j:]
p.r('    box(_, 0, roof - 0.005, (rback + rfront) / 2,','    bare || box(_, 0, roof - 0.005, (rback + rfront) / 2,')
p.r('    for (const sign of [1, -1]) {\n      const strip =','    for (const sign of bare ? [1] : [1, -1]) {\n      const strip =')
p.t=p.t.replace('sports ? 0.54 : 0.789,','sports ? lowY + 0.112 : 0.789,').replace('sports ? 0.569 : 0.794','sports ? lowY + 0.141 : 0.794')
p.r('      for (const U of [0, 1])\n        for (let j = 0; j < 5; j++)','      for (const U of bare ? [1] : [0, 1])\n        for (let j = 0; j < 5; j++)')
p.r('    box(m, 0, roof - 0.041, rback - 0.054, 0.48, 0.032, 0.025);','''    if (!bare) box(m, 0, roof - 0.041, rback - 0.054, 0.48, 0.032, 0.025);
    else {
      box(_, 0, belt - 0.02, (back - 0.72) / 2, cabW * 1.94, 0.05, Math.max(0.1, -0.72 - back));
      for (const side of [-1, 1]) {
        const x = side * 0.349;
        for (const e of [-0.15, 0.15])
          rod(v, [x + e, belt - 0.05, -0.68], [x + e, belt + 0.4, -0.66], 0.022);
        rod(v, [x - 0.15, belt + 0.4, -0.66], [x + 0.15, belt + 0.4, -0.66], 0.022);
      }
    }''')
# снаряжение только для своего кузова
p.r('''  if (n === 0) {
    for (const side of [-1, 1]) {
      box(T, side * 0.582, roof + 0.113, -0.696, 0.059, 0.083, 1.896);''','''  const rack = n === 0 && (!style || style === 3);
  if (n === 0) {
    for (const side of [-1, 1]) {
      if (rack) box(T, side * 0.582, roof + 0.113, -0.696, 0.059, 0.083, 1.896);''')
p.r('''    box(f, 0, roof + 0.167, 0.158, 1.132, 0.135, 0.142);
    for (let j = -5; j <= 5; j++)''','''    if (rack) box(f, 0, roof + 0.167, 0.158, 1.132, 0.135, 0.142);
    for (let j = -5; j <= 5 && rack; j++)''')
p.r('  if (n === 0) {\n    for (let side of [-1, 1])\n      rod(\n        f,\n        [side * 0.599,','  if (rack) {\n    for (let side of [-1, 1])\n      rod(\n        f,\n        [side * 0.599,')
p.r('  if (n === 1) {\n    box(T, 0, belt + 0.223','  if (n === 1 && bed && !style) {\n    box(T, 0, belt + 0.223')
p.r('  if (sports) {\n    box(f, 0, 0.327, nose + 0.066, 1.73, 0.056, 0.28);','  if (n === 3) {\n    box(f, 0, 0.327, nose + 0.066, 1.73, 0.056, 0.28);')
p.r('backY = sports ? 0.883 : belt - 0.131;','backY = sports ? belt - (n === 10 ? 0.14 : 0.162) : belt - 0.131;')
p.r('  if (truck) {\n    const end = back - 0.08,','  if (bed) {\n    const end = back - 0.08,')
p.r('roof - 0.02, end - 0.089],\n        [side * 0.77, belt + 0.204, end - 0.81],','roof - 0.02, end - 0.089],\n        [side * 0.77, belt + 0.204, Math.max(tail + 0.12, end - 0.81)],')
p.r('  if (sports) {\n    box(f, 0, 1.365, -1.878, 1.835, 0.056, 0.335);\n    for (let side of [-1, 1]) {\n      box(f, side * 0.537, 1.198, -1.851, 0.044, 0.333, 0.125);\n      box(d, side * 0.918, 1.37, -1.874, 0.036, 0.183, 0.374);\n      box(f, side * 0.83, 0.327, 0, 0.156, 0.093, 1.398);','''  if (sports) {
    if (n === 3 && !r[8] && !bed) {
      box(f, 0, 1.365, -1.878, 1.835, 0.056, 0.335);
      for (let side of [-1, 1]) {
        box(f, side * 0.537, 1.198, -1.851, 0.044, 0.333, 0.125);
        box(d, side * 0.918, 1.37, -1.874, 0.036, 0.183, 0.374);
      }
    }
    for (let side of [-1, 1]) {
      box(f, side * (beam - 0.122), sill + 0.017, 0, 0.156, 0.093, l.wb * 1.075);
      if (n !== 3) continue;''')
p.r('  if (n === 4) {\n    for (let side of [-1, 1])\n      rod(\n        f,\n        [side * 0.73,','''  // ---------- детали из мастерской
  const hoodY = (X, z) => {
    const q = Math.min(1, Math.abs(X) / edgeX(z));
    return crest(z) + (0.047 + 0.027 * Math.exp(-sq((q - 0.68) * 10))) * (1 - q ** 4);
  };
  const overHood = (bin, x0, x1, z0, z1, up) =>
    patch(
      bin,
      s ? 6 : 12,
      s ? 6 : 14,
      (u, t) => {
        const z = lerp(z0, z1, t),
          X = lerp(x0, x1, u) * edgeX(z);
        return [X, hoodY(X, z) + up(u, t), z];
      },
      true,
    );
  if (!open) {
    const front = nose - 0.12,
      mid = (screen + nose) / 2;
    if (r[7] === 1)
      for (const side of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const z = mid + 0.22 - k * 0.13,
            X = side * 0.3;
          K.push(new Ze(0.24, 0.018, 0.07).rotateX(-0.35).translate(X, hoodY(X, z) + 0.012, z));
        }
    if (r[7] === 2) {
      overHood(d, -0.36, 0.36, screen + 0.12, front - 0.05, (u, t) => 0.075 * Math.sin(u * Math.PI) ** 0.6 * Math.sin(Math.min(1, t * 1.5 + 0.02) * Math.PI * 0.5) * (1 - ease((t - 0.72) / 0.28)));
      box(K, 0, hoodY(0, front - 0.3) + 0.045, front - 0.27, 0.34, 0.034, 0.05);
    }
    if (r[7] === 3) overHood(K, -0.61, 0.61, screen + 0.07, front, () => 0.005);
    const bY = lowY,
      W = width(nose);
    if (r[6] === 1 || r[6] === 3) {
      const out = r[6] === 3 ? 0.17 : 0.09;
      patch(
        K,
        s ? 10 : 24,
        3,
        (u, t) => {
          const e = u * 2 - 1;
          return [e * W * 1.03, bY - 0.115 - (t > 0.5 ? 0.022 : 0), nose - 0.1 + (t > 0.2 && t < 0.8 ? out + 0.12 : 0) * (1 - 0.35 * e ** 6)];
        },
        true,
      );
      for (const side of [-1, 1]) {
        box(K, side * W * 0.7, bY + 0.02, nose + 0.1, W * 0.36, 0.12, 0.05);
        for (let k = -1; k <= 1; k++) box(p, side * W * 0.7, bY + 0.02 + k * 0.035, nose + 0.127, W * 0.33, 0.007, 0.012);
        if (r[6] === 3)
          for (const k of [0, 1])
            K.push(new Ze(0.17, 0.012, 0.16).rotateZ(side * 0.3).rotateX(0.25).translate(side * W * 0.97, bY + 0.1 + k * 0.11, nose + 0.02 - k * 0.03));
        box(K, side * (beam + 0.01), sill - 0.005, 0, 0.09, 0.05, l.wb * 1.05);
      }
    }
    if (r[6] === 2) {
      const top = head - 0.02,
        z = nose + 0.2;
      rod(f, [-W * 0.62, bY + 0.02, z], [W * 0.62, bY + 0.02, z], 0.036);
      rod(f, [-W * 0.42, top, z - 0.03], [W * 0.42, top, z - 0.03], 0.033);
      for (const side of [-1, 1]) {
        rod(f, [side * W * 0.62, bY + 0.02, z], [side * W * 0.42, top, z - 0.03], 0.033);
        rod(f, [side * W * 0.3, bY - 0.06, z - 0.02], [side * W * 0.3, top, z - 0.03], 0.028);
        rod(f, [side * W * 0.5, bY, z], [side * W * 0.5, bY, nose - 0.05], 0.03);
      }
    }
    if (r[8]) {
      const high = rback < tail * 0.6 && !bare && !bed,
        z = high ? rback - 0.1 : tail + 0.2,
        base = high ? roof + 0.02 : bed ? belt + 0.2 : hoodY(0, z),
        span = r[8] === 3 ? beam * 0.99 : high ? capW : W * 0.84,
        up = r[8] === 1 ? 0.03 : r[8] === 2 ? 0.17 : 0.33,
        depth = r[8] === 1 ? 0.13 : r[8] === 2 ? 0.2 : 0.3,
        blade = r[8] === 1 ? d : K;
      patch(
        blade,
        s ? 8 : 16,
        s ? 6 : 10,
        (u, t) => {
          const e = u * 2 - 1,
            q = t * Math.PI * 2;
          return [
            e * span,
            base + up + 0.018 * Math.sin(q) - 0.022 * Math.cos(q) * (r[8] > 1 ? 1 : 0.7) - 0.02 * e * e,
            z - 0.05 + (depth / 2) * Math.cos(q),
          ];
        },
        true,
      );
      if (r[8] > 1)
        for (const side of [-1, 1]) {
          box(K, side * span * 0.55, base + up / 2, z - 0.03, 0.028, up, 0.12);
          if (r[8] === 3) box(K, side * span, base + up, z - 0.05, 0.02, 0.17, depth * 1.12);
        }
    }
  }
  if (n === 4 && !bare) {
    for (let side of [-1, 1])
      rod(
        f,
        [side * 0.73,''')
p.r('(sq((q - 0.68)' if False else 'uTop.w;','uTop.w * uTint;')
p.r('uniform vec4 uTop;','uniform vec4 uTop;uniform float uTint;')
p.r('          (B.uniforms.uTop = {','          (B.uniforms.uTint = { value: [1, 0.5, 0.14][r[11]] }),\n          (B.uniforms.uTop = {')
# материалы и корзины
p.r('([f, T, x, p, _, A].forEach((P, Q) => {','([f, T, x, p, _, A, v, K, WH].forEach((P, Q) => {')
p.r('      [v, u.chrome],\n      [g, q],','      [g, q],')
p.r('    [0.5, 0.28, 0.06],\n  ],','    [0.5, 0.28, 0.06],\n    [0.6, 0.62, 0.64],\n    [0.008, 0.008, 0.01],\n    [0.78, 0.79, 0.78],\n  ],')
p.r('''      [v, u.chrome],
      [A, u.brass],''','''      [v, u.chrome],
      [K, u.gloss],
      [WH, u.white],
      [A, u.brass],''')
p.t=p.t.replace('[y, u.light],','[y, lampMat],')
p.r('P === G || P === q || P === rt || P === u.light ||','P === G || P === q || P === rt || P === lampMat ||')
p.r('(V.castShadow = P !== u.light)','(V.castShadow = P !== lampMat)')
p.r('  let rt = Fn(\n','''  const lampMat = r[12] ? u["light" + r[12]] : u.light,
    lampCol = ["#fff0cc", "#e6f0ff", "#ffc53a", "#7fb8ff"][r[12]],
    linear = new Bt(t),
    rimCol = [
      undefined,
      [0.05, 0.05, 0.055],
      [0.82, 0.83, 0.84],
      [0.55, 0.03, 0.025],
      [0.78, 0.5, 0.16],
      [linear.r, linear.g, linear.b],
    ][r[13]];
  let rt = Fn(
''')
p.r('new Ls(_p("#fff0cc"))','new Ls(_p(lampCol))')
p.r('    (Rn.steel = n(','''    (Rn.gloss = Fn(
      new dl({ color: "#07080a", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
    )),
    (Rn.white = Fn(
      new dl({ color: "#e8eae8", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }),
    )),
    [
      ["#f2f7ff", "#dfeaff"],
      ["#ffe9a8", "#ffb826"],
      ["#d9e9ff", "#6fb0ff"],
    ].forEach(([color, emissive], i) => {
      Rn["light" + (i + 1)] = Fn(
        new ye({ color, emissive, emissiveIntensity: 0.8, roughness: 0.2 }),
      );
    }),
    (Rn.steel = n(''')
# колёса
p.r('k_(l.wr, r[0]) : H_(l.wr, r[0]), u.wheel);\n    spare','k_(l.wr, r[0], rimCol) : H_(l.wr, r[0], rimCol), u.wheel);\n    spare')
p.r('Y = new qt(s ? k_(l.wr, r[0]) : H_(l.wr, r[0]), u.wheel);','Y = new qt(\n          s ? k_(l.wr, r[0], rimCol, road) : H_(l.wr, r[0], rimCol, road),\n          u.wheel,\n        );')
p.r('(Q.position.set(P * l.w, l.wr, B),','(Q.position.set(P * (l.w + wide * 0.7), l.wr, B),')
p.r('  if (n === 0) {\n    const spare','  if (n === 0 && !bed) {\n    const spare')
p.r('      modelIndex: n,','      modelIndex: n,\n      ride,')
p.r('  const pilot = new qe();','  const ride = [0, road ? -0.045 : -0.07, road ? 0.09 : 0.11][r[10]];\n  h.position.y = (l.lift || 0) + ride;\n  const pilot = new qe();')
p.r('    h.position.y = l.lift;\n','')
p.r('(this.C.lift || 0) + this.sus','(this.C.lift || 0) + (l.ride || 0) + this.sus')
p.r('function Cu(n, t, e = 0, i, s = 0) {','''// Какие кузова встают на какую базу. Багги и шестиколёсный остаются собой.
const bodyFits = (n, style) => !style || (n !== 2 && !Qe[n].six);
function bodyShape(n, style, row) {
  if (!style || !bodyFits(n, style)) return row;
  const q = row.slice(),
    L = q[0],
    tall = q[5] - q[4];
  const [back, top, low, front] = [
    0,
    [0.86, 0.7, 0, 0],
    [0.62, 0.39, 0, 0],
    [0.93, 0.83, 0, 0],
    [0.84, 0.3, 0.13, -0.06],
    [0.42, 0.33, 0, 0],
    [0.6, 0.4, 0.06, 0],
  ][style];
  q[6] = -L * back;
  q[7] = -L * top;
  q[5] -= tall * low;
  q[8] += front;
  return q;
}
function Cu(n, t, e = 0, i, s = 0) {''')
p.r('  const zoom = [1.025, 1.17, 0.98, 0.99, 1.34, 1.43][model];','  const zoom = [1.025, 1.17, 0.98, 0.99, 1.34, 1.43, 0.92, 0.98, 1, 0.92, 0.92][model];')
p.save()
