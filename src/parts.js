// ---------- Моторы на выбор и картинки деталей (24)
// s: звук из Motor.CARS, w: во сколько раз мощнее заводского на прямой, pk: где пик тяги (доля от красной зоны)
const ENGINES = [
  { s: 6, n: "Четвёрка 2.0", d: "Крутится до 8000", w: 1.08, c: 800, pk: 0.9, kind: "I4", col: "#c62f22" },
  { s: 7, n: "V6 3.5", d: "Мягкий и ровный", w: 1.16, c: 1500, pk: 0.84, kind: "V6", col: "#3a4a58" },
  { s: 0, n: "Рядная шестёрка 3.0", d: "Поёт на верхах", w: 1.24, c: 2400, pk: 0.86, kind: "I6", col: "#20324f" },
  { s: 5, n: "Дизель 6.7", d: "Тянет с самых низов", w: 1.3, c: 3000, pk: 0.68, kind: "I6", col: "#a8842a", turbo: 1 },
  { s: 3, n: "Турбооппозит 2.5", d: "Бурчит и хлопает", w: 1.38, c: 4000, pk: 0.86, kind: "B4", col: "#1f4fae", turbo: 1 },
  { s: 12, n: "Роторный", d: "Без поршней, до 9500", w: 1.46, c: 5400, pk: 0.93, kind: "R2", col: "#c9ccd0", turbo: 1 },
  { s: 8, n: "V8 6.2", d: "Низкий рокот и большая тяга", w: 1.58, c: 7600, pk: 0.8, kind: "V8", col: "#b3251c" },
  { s: 9, n: "Оппозитная шестёрка", d: "Острый, любит обороты", w: 1.7, c: 10000, pk: 0.92, kind: "B6", col: "#8a8f94" },
  { s: 4, n: "V8 с нагнетателем", d: "Рвёт резину со старта", w: 1.84, c: 13000, pk: 0.8, kind: "V8", col: "#e07b18", blower: 1 },
  { s: 13, n: "V8 гоночный", d: "Плоский вал, злой голос", w: 1.98, c: 16500, pk: 0.93, kind: "V8", col: "#d1201c" },
  { s: 10, n: "V10", d: "Кричит до 9200", w: 2.15, c: 21000, pk: 0.93, kind: "V10", col: "#23262a" },
  { s: 11, n: "V12", d: "Самый сильный и плавный", w: 2.4, c: 28000, pk: 0.92, kind: "V12", col: "#c79a2b" },
];
(!H.eng || typeof H.eng != "object") && (H.eng = {});
const engNo = (car) => {
    const e = H.eng[car];
    return e && Number.isInteger(e.on) && e.on > 0 && e.on <= ENGINES.length && e.o?.[e.on] ? e.on : 0;
  },
  // Свой мотор слышен и в горах, но там прибавка небольшая: решает вождение.
  withEngine = (C, no) => {
    if (!no) return C;
    const e = ENGINES[no - 1];
    return { ...C, acc: C.acc * (1 + 0.09 * (e.w - 1)), top: C.top * (1 + 0.035 * (e.w - 1)) };
  },
  mine = (car = H.car, up = to(car)) => withEngine(wu(Qe[car], up), engNo(car)),
  // Лошадиные силы для карточки: понятное число вместо множителя.
  horses = (car, no, up = to(car)) => Math.round((dragPower(wu(Qe[car], up)) * (no ? ENGINES[no - 1].w : 1) * 1.36 * (1.05 + 0.25 * Qe[car].m)) / 5) * 5,
  soundOf = (car, no) => (no ? ENGINES[no - 1].s : Qe[car].snd ?? car);
// Удельная мощность на прямой, Вт на килограмм.
function dragPower(C) {
  return 95 * (C.acc / 13.25) ** 2.7 * (1 + C.tu * 1.9);
}

const metalMat = () => (metalMat.m ||= new ye({ vertexColors: !0, metalness: 0.72, roughness: 0.34 }));
const hexCol = (h) => {
  const c = new Bt(h);
  return [c.r, c.g, c.b];
};
const partKit = () => {
  const list = [],
    put = (g, c) => (list.push(Li(xe(g, () => c))), g);
  return {
    put,
    box: (w, h, d, x, y, z, c, rz = 0) => put(new Ze(w, h, d).rotateZ(rz).translate(x, y, z), c),
    cyl: (r, l, x, y, z, c, ax = "y", r2 = r, seg = 20) => {
      const g = new Jt(r, r2, l, seg);
      ax === "x" && g.rotateZ(Math.PI / 2);
      ax === "z" && g.rotateX(Math.PI / 2);
      return put(g.translate(x, y, z), c);
    },
    ring: (R, r, x, y, z, c, ax = "z", arc = Math.PI * 2) => {
      const g = new Oe(R, r, 8, 26, arc);
      ax === "y" && g.rotateX(Math.PI / 2);
      ax === "x" && g.rotateY(Math.PI / 2);
      return put(g.translate(x, y, z), c);
    },
    // труба по точкам
    tube: (pts, r, c) => {
      for (let i = 1; i < pts.length; i++) put($t(pts[i - 1], pts[i], r), c);
      for (let i = 1; i < pts.length - 1; i++) put(new Xn(r * 1.02, 8, 6).translate(...pts[i]), c);
    },
    done: () => new qt($e(list), metalMat()),
  };
};
const IRON = [0.09, 0.095, 0.1],
  ALU = [0.52, 0.54, 0.56],
  STEEL = [0.32, 0.33, 0.35],
  HOT = [0.34, 0.22, 0.13],
  RUBBER = [0.012, 0.012, 0.013];
function snail(k, x, y, z, s = 1) {
  k.ring(0.13 * s, 0.062 * s, x, y, z, ALU, "x");
  k.cyl(0.075 * s, 0.1 * s, x + 0.07 * s, y, z, STEEL, "x");
  k.ring(0.11 * s, 0.058 * s, x - 0.17 * s, y, z, HOT, "x");
  k.cyl(0.07 * s, 0.12 * s, x - 0.09 * s, y, z, IRON, "x");
  k.cyl(0.055 * s, 0.2 * s, x, y + 0.13 * s, z + 0.12 * s, ALU, "z");
}
// Мотор по устройству: ряд, V, оппозит или ротор.
function engineModel(e) {
  const k = partKit(),
    col = hexCol(e.col),
    kind = e.kind[0],
    n = +e.kind.slice(1);
  if (kind === "R") {
    for (const z of [-0.2, 0.06]) {
      k.put(new Jt(0.34, 0.34, 0.2, 40).rotateX(Math.PI / 2).scale(0.82, 1.08, 1).translate(0, 0.45, z), ALU);
      k.put(new Jt(0.35, 0.35, 0.03, 40).rotateX(Math.PI / 2).scale(0.82, 1.08, 1).translate(0, 0.45, z + 0.13), IRON);
      for (let j = 0; j < 12; j++) k.cyl(0.014, 0.42, Math.cos((j / 12) * 6.283) * 0.255, 0.45 + Math.sin((j / 12) * 6.283) * 0.335, z - 0.02, STEEL, "z", 0.014, 6);
    }
    k.cyl(0.05, 0.2, 0, 0.45, 0.3, STEEL, "z");
    k.cyl(0.13, 0.05, 0, 0.45, 0.36, IRON, "z");
    k.box(0.2, 0.12, 0.44, -0.33, 0.68, -0.06, col);
  } else {
    const rows = kind === "I" ? 1 : 2,
      per = n / rows,
      gap = per > 4 ? 0.145 : 0.165,
      len = per * gap + 0.08,
      lean = kind === "I" ? 0 : kind === "V" ? (n === 6 ? 0.52 : 0.785) : 1.5708,
      deck = kind === "B" ? 0.4 : 0.42,
      mid = kind === "B" ? 0.36 : 0.26;
    k.box(kind === "I" ? 0.3 : 0.36, 0.3, len, 0, mid, 0, IRON);
    k.box(0.27, 0.12, len * 0.86, 0, mid - 0.2, 0, STEEL);
    k.cyl(0.12, 0.05, 0, mid - 0.02, len / 2 + 0.05, IRON, "z");
    k.cyl(0.17, 0.05, 0, mid, -len / 2 - 0.04, STEEL, "z", 0.17, 32);
    const at = (row, along, side = 0) => {
      const s = rows === 1 ? 0 : row ? 1 : -1,
        a = lean * s,
        c = Math.cos(a),
        q = Math.sin(a);
      return [q * along + c * side, mid + c * along - q * side, 0];
    };
    for (let row = 0; row < rows; row++) {
      const s = rows === 1 ? 0 : row ? 1 : -1,
        out = rows === 1 ? 1 : s,
        shift = row * 0.03,
        slab = (w, h, d, along, c, side = 0) => {
          const [x, y] = at(row, along, side);
          k.box(w, h, d, x, y, shift, c, -lean * s);
        };
      slab(0.23, 0.2, len, 0.2, IRON);
      slab(0.25, 0.1, len, 0.34, ALU);
      slab(0.2, 0.09, len * 0.97, deck + 0.02, col);
      for (let j = 0; j < 5; j++) slab(0.206, 0.095, 0.01, deck + 0.02, col.map((v) => v * 0.6 + 0.12), 0);
      for (let j = 0; j < per; j++) {
        const z = (j - (per - 1) / 2) * gap + shift,
          [cx, cy] = at(row, deck + 0.08);
        k.cyl(0.02, 0.05, cx, cy, z, RUBBER, "y", 0.02, 8);
        // выпуск
        const [ax, ay] = at(row, 0.33, 0.13 * (rows === 1 ? 1 : out)),
          bx = ax + 0.14 * (rows === 1 ? 1 : out) * (kind === "B" ? 0.1 : 1);
        k.tube([[ax, ay, z], [bx, ay - 0.05, z * 0.92], [bx + 0.03 * out, ay - 0.24, z * 0.45 - 0.1], [bx, ay - 0.34, -0.16]], 0.024, HOT);
        // впуск
        if (!e.blower) {
          if (rows === 1) k.tube([[-0.13, mid + 0.33, z], [-0.27, mid + 0.36, z], [-0.33, mid + 0.44, z]], 0.026, ALU);
          else if (kind === "V") {
            const [ix, iy] = at(row, 0.35, -0.12 * s);
            k.tube([[ix, iy, z], [ix * 0.6, iy + 0.12, z], [ix * 0.15, mid + 0.5, z]], 0.027, ALU);
          } else k.tube([[s * 0.32, mid + 0.12, z], [s * 0.26, mid + 0.24, z], [s * 0.07, mid + 0.3, z]], 0.024, ALU);
        }
      }
    }
    if (e.blower) {
      k.box(0.24, 0.16, len * 0.8, 0, mid + 0.5, 0, ALU);
      for (let j = -5; j <= 5; j++) k.box(0.255, 0.17, 0.014, 0, mid + 0.5, j * len * 0.07, STEEL);
      k.cyl(0.09, 0.05, 0, mid + 0.5, len / 2 + 0.05, IRON, "z");
      k.box(0.03, 0.55, 0.045, 0.075, mid + 0.25, len / 2 + 0.05, RUBBER);
      k.box(0.03, 0.55, 0.045, -0.075, mid + 0.25, len / 2 + 0.05, RUBBER);
      k.box(0.3, 0.13, 0.3, 0, mid + 0.66, 0.02, col);
      for (const x of [-0.09, 0, 0.09]) k.cyl(0.042, 0.02, x, mid + 0.66, 0.175, STEEL, "z");
    } else if (rows === 1) k.cyl(0.075, len * 0.92, -0.35, mid + 0.48, 0, ALU, "z");
    else k.put(new Ze(0.24, 0.1, len * 0.82, 4, 2, 2).translate(0, mid + (kind === "B" ? 0.33 : 0.54), 0), kind === "B" ? ALU : col);
    for (const [x, y, r] of [[0.15, mid + 0.13, 0.055], [-0.16, mid + 0.05, 0.065], [0, mid + 0.2, 0.05]]) k.cyl(r, 0.05, x, y, len / 2 + 0.06, STEEL, "z");
  }
  e.turbo && snail(k, 0.42, 0.62, 0.12, 1.05);
  return k.done();
}
// Детали мощности в том же порядке, что и улучшения.
const PART_MODELS = [
  (k) => {
    k.cyl(0.24, 0.3, 0, 0.72, 0, ALU, "y", 0.24, 40);
    for (const y of [0.82, 0.77, 0.72]) k.ring(0.24, 0.01, 0, y, 0, IRON, "y");
    k.box(0.09, 0.5, 0.05, 0, 0.36, 0, STEEL);
    k.ring(0.12, 0.045, 0, 0.1, 0, STEEL);
    k.cyl(0.05, 0.36, 0, 0.66, 0, STEEL, "z");
  },
  null,
  (k) => {
    k.cyl(0.05, 0.95, 0, 0.5, 0, STEEL);
    k.cyl(0.085, 0.42, 0, 0.25, 0, [0.62, 0.42, 0.04]);
    for (let i = 0; i < 90; i++) {
      const a = i * 0.42,
        b = (i + 1) * 0.42;
      k.put($t([Math.cos(a) * 0.17, 0.2 + i * 0.0072, Math.sin(a) * 0.17], [Math.cos(b) * 0.17, 0.2 + (i + 1) * 0.0072, Math.sin(b) * 0.17], 0.026), [0.72, 0.07, 0.04]);
    }
    k.cyl(0.19, 0.03, 0, 0.18, 0, ALU);
    k.cyl(0.19, 0.03, 0, 0.87, 0, ALU);
    k.ring(0.06, 0.025, 0, 1.02, 0, STEEL);
    k.ring(0.06, 0.025, 0, 0, 0, STEEL);
  },
  (k) => {
    k.cyl(0.2, 0.62, 0, 0.42, 0, [0.02, 0.13, 0.56], "y", 0.2, 32);
    k.put(new Xn(0.2, 28, 14).scale(1, 0.75, 1).translate(0, 0.73, 0), [0.02, 0.13, 0.56]);
    k.cyl(0.06, 0.12, 0, 0.92, 0, STEEL);
    k.cyl(0.035, 0.16, 0.09, 0.95, 0, [0.6, 0.42, 0.14], "x");
    k.ring(0.06, 0.012, -0.02, 1.02, 0, [0.6, 0.05, 0.04], "y");
    k.cyl(0.203, 0.05, 0, 0.55, 0, [0.85, 0.86, 0.88], "y", 0.203, 32);
    k.cyl(0.21, 0.04, 0, 0.12, 0, IRON);
    k.tube([[0.17, 0.95, 0], [0.34, 0.9, 0.02], [0.38, 0.6, 0.05], [0.34, 0.2, 0.1]], 0.018, STEEL);
  },
  (k) => snail(k, 0.06, 0.5, 0, 2.3),
  (k) => {
    const gear = (R, z, y, x, w) => {
      k.cyl(R, w, x, y, z, STEEL, "z", R, 36);
      const n = Math.round(R * 90);
      for (let i = 0; i < n; i++) k.put(new Ze(0.05, 0.03, w).translate(R + 0.012, 0, 0).rotateZ((i / n) * 6.283).translate(x, y, z), ALU);
      k.cyl(R * 0.45, w + 0.02, x, y, z, IRON, "z");
    };
    k.cyl(0.04, 0.95, -0.12, 0.62, 0, ALU, "z");
    k.cyl(0.04, 0.95, 0.2, 0.34, 0, ALU, "z");
    [0.13, 0.17, 0.21, 0.25].forEach((R, i) => (gear(R, -0.33 + i * 0.22, 0.62, -0.12, 0.09), gear(0.38 - R + 0.03, -0.33 + i * 0.22, 0.34, 0.2, 0.09)));
  },
  (k) => {
    k.put(new Jt(0.42, 0.42, 0.045, 56).rotateX(Math.PI / 2).translate(0, 0.45, 0), STEEL);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 6.283,
        R = 0.3 + 0.08 * (i % 2);
      k.cyl(0.013, 0.05, Math.cos(a) * R, 0.45 + Math.sin(a) * R, 0, RUBBER, "z", 0.013, 8);
    }
    k.cyl(0.19, 0.1, 0, 0.45, 0.04, IRON, "z", 0.19, 30);
    for (let i = 0; i < 5; i++) k.cyl(0.02, 0.09, Math.cos(i * 1.2566) * 0.12, 0.45 + Math.sin(i * 1.2566) * 0.12, 0.12, ALU, "z", 0.02, 8);
    for (let j = 0; j < 5; j++) k.put(new Ze(0.13, 0.17, 0.2).translate(0.36, 0, 0).rotateZ(0.5 + (j - 2) * 0.24).translate(0, 0.45, 0), [0.7, 0.04, 0.03]);
  },
  (k) => {
    // лёгкий гоночный ковш
    const c = [0.02, 0.021, 0.024];
    k.put(new Ze(0.5, 0.08, 0.5, 2, 2, 2).translate(0, 0.2, 0.05), c);
    k.put(new Ze(0.48, 0.75, 0.08).rotateX(-0.25).translate(0, 0.6, -0.27), c);
    for (const s of [-1, 1]) {
      k.put(new Ze(0.07, 0.2, 0.52).rotateZ(s * -0.18).translate(s * 0.26, 0.3, 0.04), c);
      k.put(new Ze(0.08, 0.34, 0.2).rotateX(-0.25).translate(s * 0.26, 0.68, -0.21), c);
      k.put(new Ze(0.07, 0.5, 0.02).rotateX(-0.25).translate(s * 0.1, 0.64, -0.2), [0.65, 0.04, 0.03]);
      k.box(0.03, 0.1, 0.56, s * 0.2, 0.1, 0.03, ALU);
    }
    k.put(new Ze(0.3, 0.2, 0.09).rotateX(-0.25).translate(0, 1.0, -0.36), c);
  },
];
// Снимок детали: рисуем её в угол основного холста и сразу копируем.
const shots = {};
let shotScene = null;
function partShot(name, make, far = 1, w = 168, h = 126) {
  if (shots[name]) return shots[name];
  if (!shotScene) {
    shotScene = { s: new Br(), c: Xt.clone() };
    const { s, c } = shotScene;
    s.environment = showroom.environment;
    s.environmentIntensity = 1.25;
    s.background = new Bt("#1b262d");
    const key = new vl(0xfff1dc, 2.6),
      rim = new vl(0x9fd0ff, 2.2);
    key.position.set(3, 4, 4);
    rim.position.set(-4, 2, -3);
    s.add(key, rim);
    c.clearViewOffset();
    c.near = 0.1;
    c.far = 20;
    c.fov = 28;
  }
  const { s, c } = shotScene,
    mesh = make(),
    pr = he.getPixelRatio(),
    box = new In().setFromObject(mesh),
    mid = box.getCenter(new D()),
    size = box.getSize(new D()).length() * far;
  s.add(mesh);
  c.aspect = w / h;
  c.updateProjectionMatrix();
  c.position.set(mid.x + size * 1.05, mid.y + size * 0.62, mid.z + size * 1.45);
  c.lookAt(mid);
  const k = Math.min(1, fn / w, Ve / h);
  const auto = he.shadowMap.autoUpdate;
  he.shadowMap.autoUpdate = !1;
  he.setRenderTarget(null);
  he.setScissorTest(!0);
  he.setViewport(0, 0, w * k, h * k);
  he.setScissor(0, 0, w * k, h * k);
  he.render(s, c);
  const out = document.createElement("canvas");
  out.width = Math.round(w * k * pr);
  out.height = Math.round(h * k * pr);
  out.getContext("2d").drawImage(he.domElement, 0, he.domElement.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
  he.setScissorTest(!1);
  he.setViewport(0, 0, fn, Ve);
  he.shadowMap.autoUpdate = auto;
  s.remove(mesh);
  mesh.geometry.dispose();
  return (shots[name] = out);
}
const partPic = (k) =>
    partShot("part" + k, () => {
      if (k === 1) {
        const m = new qt(roadWheel(0.42, 0, undefined, 0).clone().rotateY(0.5), metalMat());
        return m;
      }
      const kit = partKit();
      PART_MODELS[k](kit);
      return kit.done();
    }),
  enginePic = (no) => partShot("eng" + no, () => engineModel(ENGINES[no - 1]));
// Карточки деталей: снимок самой детали этой машины. Снимаем по одной, чтобы телефон не замирал.
const PIC51 = new Set([0, 5, 6, 7, 8, 9, 14, 17, 18, 19]), todo51 = [];
const run51 = () => todo51.length === 1 && setTimeout(function next() { const g = todo51[0]; try { g(); } catch (e) { console.warn(e); } todo51.shift(); todo51.length && setTimeout(next, 30); }, 30);
function lookPic(h, f, look) {
  const id = H.car, color = Xr[H.color], key = ["look", id, h, f, h ? color : "", h === 5 ? 0 : look[5] | 0, h === 5 ? look[0] : ""].join("|"), c = document.createElement("canvas");
  c.className = "pic"; c.width = 168; c.height = 126;
  const put = (from) => { c.width = from.width; c.height = from.height; c.getContext("2d").drawImage(from, 0, 0); };
  if (shots[key]) return put(shots[key]), c;
  todo51.push(() => { if (!c.isConnected || H.car !== id) return; let m = Hero.part(id, h, f, look, color); m ? put(partShot(key, () => m, 0.9)) : c.replaceWith(ee("i", "none", "Без детали")); });
  run51();
  return c;
}
const picBox = (canvas) => {
  const c = document.createElement("canvas");
  c.width = canvas.width;
  c.height = canvas.height;
  c.getContext("2d").drawImage(canvas, 0, 0);
  c.className = "pic";
  return c;
};
// Вкладка «Мотор»
function engineRows(box) {
  const own = ys(H.car),
    now = engNo(H.car),
    have = H.eng[H.car]?.o || {};
  box.replaceChildren(
    ee("p", "sub", "Мотор меняет звук машины и сильно решает на прямой. Сейчас " + We(horses(H.car, now)) + " л. с."),
  );
  const grid = ee("div", "engs");
  for (let no = 0; no <= ENGINES.length; no++) {
    const e = ENGINES[no - 1],
      b = ee("button", "eng" + (no === now ? " on" : "")),
      paid = !no || have[no];
    b.append(
      no ? picBox(enginePic(no)) : ee("i", "stock", "Заводской"),
      ee("b", 0, no ? e.n : "Родной мотор"),
      ee("small", 0, no ? e.d : "С ним машина и приехала"),
      ee("em", 0, We(horses(H.car, no)) + " л. с."),
      ee("span", paid ? "have" : H.pts < e.c ? "poor" : "cost", no === now ? "Стоит" : paid ? "Поставить" : rub51(e.c)),
    );
    b.disabled = !own;
    b.onclick = () => {
      const g = (H.eng[H.car] ||= { on: 0, o: {} });
      Tune.on || ms.rev(soundOf(H.car, no));
      if (no === engNo(H.car)) return;
      if (no && !g.o[no]) {
        // первое касание даёт послушать, второе покупает
        if (b.dataset.sure !== "1") {
          for (const q of grid.children) q.dataset.sure = "";
          b.dataset.sure = "1";
          b.lastChild.textContent = H.pts < e.c ? "Не хватает " + rub51(e.c - H.pts) : "Купить за " + rub51(e.c);
          return;
        }
        if (H.pts < e.c) return;
        H.pts -= e.c;
        g.o[no] = 1;
      }
      g.on = no;
      (fe(), no && ys(H.car), Tune.on ? Tune.draw() : ln());
      navigator.vibrate?.(20);
    };
    grid.append(b);
  }
  box.append(grid);
}
window.__spin = (a) => { Lu = a; rotationEnabled = false; };
