// ---------- Открытый мир: посёлки, заправки, мастерские, большая карта, GPS по дорогам, память места.
// Виды мест: f заправка, g мастерская с мойкой, v посёлок, o смотровая площадка.
const KINDS = {
  f: { n: "Заправка", s: "З", c: "#ffb52e", r: 10, off: 21 },
  g: { n: "Мастерская", s: "М", c: "#6bd0ff", r: 10, off: 21 },
  v: { n: "Посёлок", s: "П", c: "#ffe2a8", r: 24, off: 37 },
  o: { n: "Смотровая", s: "О", c: "#b6ff9c", r: 9, off: 20 },
};
const TOWNS = ["Сосновка", "Красный Яр", "Снежная", "Кленовка", "Тихий Бор", "Пепельная"];

// Места выбираются до расчёта рельефа: земля под ними потом выравнивается.
function sites33(w) {
  const all = [],
    M = w.M;
  for (let i = 0; i < M; i++) all.push([w.px[i], w.pz[i]]);
  for (const a of w.alts) for (let i = 0; i <= a.n; i++) all.push([a.px[i], a.pz[i]]);
  w.sites = [];
  for (const kind of ["v", "f", "g", "o"]) {
    const K = KINDS[kind];
    let best = null;
    for (let i = 0; i < M; i += 2) {
      if (Math.abs(w.curv[i]) > 0.012 || Math.abs(i - w.br.i) < 24 || w.jumps.some((j) => Math.abs(j - i) < 12)) continue;
      if (Math.min(i, M - i) < 14) continue;
      for (const side of [1, -1]) {
        const x = w.px[i] - w.tz[i] * side * K.off,
          z = w.pz[i] + w.tx[i] * side * K.off;
        if (Math.abs(x) > 350 || Math.abs(z) > 420) continue;
        let near = 1e9;
        for (const p of all) near = Math.min(near, Math.hypot(p[0] - x, p[1] - z));
        if (near < K.off - 1.5) continue;
        let apart = 1e9;
        for (const s of w.sites) apart = Math.min(apart, Math.hypot(s.x - x, s.z - z));
        if (apart < 95) continue;
        const grade = Math.abs(w.ph[(i + 5) % M] - w.ph[(i + M - 5) % M]),
          score = (kind === "o" ? w.ph[i] * 0.5 : 0) - grade * 2.2 + Math.min(apart, 320) * 0.02 + (Math.abs(((i * 7919) % 97) / 97) * 1.5);
        if (!best || score > best.score) best = { score, kind, i, x, z, y: w.ph[i], r: K.r, a: Math.atan2(w.px[i] - x, w.pz[i] - z) };
      }
    }
    best && w.sites.push(best);
  }
  for (const s of w.sites) w.stops.push({ x: s.x, z: s.z, n: s.kind === "v" ? "Посёлок " + TOWNS[w.T.id] : KINDS[s.kind].n, kind: s.kind, site: s });
}
const atSite33 = (w, x, z, pad = 0) => !!w.sites?.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + pad);

const sign33 = (text, bg, fg, w = 512, h = 128) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const q = c.getContext("2d");
  q.fillStyle = bg;
  q.fillRect(0, 0, w, h);
  q.strokeStyle = fg;
  q.lineWidth = 6;
  q.strokeRect(7, 7, w - 14, h - 14);
  q.fillStyle = fg;
  q.font = `bold ${Math.round(h * 0.52)}px sans-serif`;
  q.textAlign = "center";
  q.textBaseline = "middle";
  q.fillText(text, w / 2, h / 2 + 4, w - 40);
  const t = new Ln(c);
  t.colorSpace = Ye;
  return t;
};
// Постройки: всё одного места сливается в две сетки, стены и светящиеся окна.
function places33(w) {
  const mat = rn(new ye({ vertexColors: !0, roughness: 0.84 })),
    glow = (w.glow33 = new Mn({ vertexColors: !0 })),
    rnd = Bn(w.T.seed * 31 + 5),
    snow = !!w.T.snow,
    hit = (x, z, r) => {
      const k = Math.floor(x / 12) * 1e3 + Math.floor(z / 12);
      (w.hash.get(k) || w.hash.set(k, []).get(k)).push([x, z, r]);
    };
  for (const s of w.sites) {
    const walls = [], lit = [], signs = [],
      ca = Math.cos(s.a), sa = Math.sin(s.a),
      // место смотрит на дорогу осью z
      out = (x, z) => [s.x + ca * x + sa * z, s.z - sa * x + ca * z],
      ground = (x, z) => w.h(...out(x, z)) - s.base;
    s.base = w.h(s.x, s.z);
    const col = (hex) => new Bt(hex).toArray(),
      add = (g, hex, list = walls) => {
        const c = col(hex);
        list.push(xe(g.index ? g.toNonIndexed() : g, () => c));
      },
      box = (x, y, z, a, b, c, hex, list) => add(new Ze(a, b, c).translate(x, y, z), hex, list),
      solid = (x, z, a, b) => {
        const nx = Math.max(1, Math.ceil(a / 1.8)), nz = Math.max(1, Math.ceil(b / 1.8));
        for (let i = 0; i <= nx; i++)
          for (let j = 0; j <= nz; j++)
            (i % nx && j % nz) || hit(...out(x - a / 2 + 0.5 + ((a - 1) * i) / nx, z - b / 2 + 0.5 + ((b - 1) * j) / nz), 0.75);
      },
      sign = (text, bg, fg, x, y, z, W, H) => {
        const m = new qt(new Ke(W, H), new Mn({ map: sign33(text, bg, fg, 512, Math.round((512 * H) / W)) }));
        m.position.set(x, y, z);
        signs.push(m);
      },
      house = (x, z, W, D, H, tone, roof, turn) => {
        const y = ground(x, z), g = [], l = [], keep = walls.length, keepL = lit.length;
        box(0, H / 2 - 0.6, 0, W, H + 1.2, D, tone);
        box(0, 0.1, 0, W + 0.24, 0.7, D + 0.24, "#6d6a64");
        // двускатная крыша со свесами
        const rh = W * 0.36, L = Math.hypot(W / 2 + 0.45, rh), an = Math.atan2(rh, W / 2 + 0.45);
        for (const q of [-1, 1]) add(new Ze(L + 0.12, 0.16, D + 0.9).rotateZ(-q * an).translate((q * (W / 2 + 0.45)) / 2, H + rh / 2 - 0.02, 0), snow ? "#e6ebf0" : roof);
        for (const q of [-1, 1]) {
          const t = new Ce();
          t.setAttribute("position", new se([-W / 2, H, (q * D) / 2, W / 2, H, (q * D) / 2, 0, H + rh * 0.9, (q * D) / 2], 3));
          t.setAttribute("normal", new se([0, 0, q, 0, 0, q, 0, 0, q], 3));
          q < 0 && t.setIndex([0, 2, 1]);
          add(t, tone);
        }
        box(W * 0.24, H + rh * 0.8, -D * 0.2, 0.55, 1.5, 0.55, "#7a4a3b");
        // дверь, крыльцо, окна с рамами
        box(0, 1.05, D / 2 + 0.03, 0.95, 2.1, 0.08, "#4a3324");
        box(0, 0.12, D / 2 + 0.6, 1.5, 0.3, 1.2, "#8a8378");
        const win = (a, b, c, side) => {
          const [fw, fd] = side ? [0.07, 1.25] : [1.25, 0.07];
          box(a, b, c, fw, 1.25, fd, "#ece7da");
          box(a + (side ? Math.sign(a) * 0.03 : 0), b, c + (side ? 0 : Math.sign(c) * 0.03), side ? 0.06 : 1.05, 1.05, side ? 1.05 : 0.06, rnd() > 0.3 ? "#ffd791" : "#33414a", lit);
          box(a + (side ? Math.sign(a) * 0.05 : 0), b, c + (side ? 0 : Math.sign(c) * 0.05), side ? 0.06 : 0.06, 1.05, side ? 0.06 : 0.06, "#ece7da");
        };
        for (const q of [-1, 1]) {
          win(q * W * 0.3, 1.6, D / 2 + 0.03);
          win(q * W * 0.3, 1.6, -D / 2 - 0.03);
          win(q * (W / 2 + 0.03), 1.6, 0, 1);
        }
        const cs = Math.cos(turn), sn = Math.sin(turn);
        for (const q of walls.slice(keep).concat(lit.slice(keepL))) q.rotateY(turn).translate(x, y, z);
        solid(x, z, Math.abs(W * cs) + Math.abs(D * sn), Math.abs(D * cs) + Math.abs(W * sn));
      },
      lamp = (x, z, h = 5.4) => {
        const y = ground(x, z);
        add(new Jt(0.06, 0.1, h, 8).translate(x, y + h / 2, z), "#4a5259");
        box(x, y + h, z + 0.5, 0.16, 0.1, 1.1, "#4a5259");
        box(x, y + h - 0.07, z + 0.85, 0.26, 0.05, 0.5, "#fff0c4", lit);
        hit(...out(x, z), 0.25);
      },
      fence = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2);
        for (let i = 0; i < n; i++) {
          const a = i / n, b = (i + 1) / n, ax = Wt(x0, x1, a), az = Wt(z0, z1, a), bx = Wt(x0, x1, b), bz = Wt(z0, z1, b), ya = ground(ax, az), yb = ground(bx, bz);
          box(ax, ya + 0.5, az, 0.1, 1.15, 0.1, "#8d7657");
          for (const q of [0.45, 0.85]) add($t([ax, ya + q, az], [bx, yb + q, bz], 0.035), "#a58c69");
        }
      },
      car = (x, z, turn, hex) => {
        const y = ground(x, z), k = walls.length;
        box(0, 0.62, 0, 1.7, 0.5, 4, hex);
        box(0, 1.08, -0.25, 1.48, 0.52, 2.1, "#1c2429");
        box(0, 1.36, -0.25, 1.4, 0.07, 1.8, hex);
        for (const a of [-1, 1]) for (const b of [-1, 1]) add(new Jt(0.33, 0.33, 0.22, 12).rotateZ(Math.PI / 2).translate(a * 0.78, 0.33, b * 1.25), "#15171a");
        for (const q of walls.slice(k)) q.rotateY(turn).translate(x, y, z);
        solid(x, z, 2 + Math.abs(Math.sin(turn)) * 2, 2 + Math.abs(Math.cos(turn)) * 2);
      };
    // площадка с заездом
    const pad = (W, z0, z1) => {
      const nx = 10, nz = Math.round((z1 - z0) / 2), pos = [], uv = [], ix = [];
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const t = j / nz,
            x = ((i / nx) * 2 - 1) * (W / 2) * (1 + 0.25 * un(0.7, 1, t)), z = Wt(z0, z1, t);
          const [X, Z] = out(x, z);
          pos.push(X, w.h(X, Z) + 0.045, Z);
          uv.push(x * 0.2, z * 0.2);
          if (i && j) {
            const a = (j - 1) * (nx + 1) + i - 1, b = a + nx + 1;
            ix.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      const g = new Ce();
      g.setAttribute("position", new se(pos, 3));
      g.setAttribute("uv", new se(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      const m = new qt(g, rn(new ye({ color: snow ? 0x9aa0a6 : 0x8a8a88, map: mountainMaps.gravelTex, roughness: 0.95, polygonOffset: !0, polygonOffsetFactor: -1, polygonOffsetUnits: -6, side: Ge })));
      m.receiveShadow = !0;
      m.renderOrder = 1;
      w.group.add(m);
      return m;
    };
    const parts = [];
    if (s.kind === "f") {
      parts.push(pad(17, -7, 14.5));
      // навес на четырёх опорах и две колонки
      const top = 4.7;
      for (const x of [-4.6, 4.6]) for (const z of [-0.5, 5]) {
        const y = ground(x, z);
        add(new Jt(0.17, 0.17, top - y + 0.2, 12).translate(x, (top + y) / 2, z), "#dfe4e6");
        hit(...out(x, z), 0.35);
      }
      box(0, top + 0.3, 2.3, 12, 0.55, 8.4, "#f2f4f3");
      for (const z of [-1.93, 6.53]) box(0, top + 0.3, z, 12.06, 0.3, 0.06, "#e0701f");
      for (const x of [-6.03, 6.03]) box(x, top + 0.3, 2.3, 0.06, 0.3, 8.46, "#e0701f");
      for (const x of [-3.2, 0, 3.2]) box(x, top + 0.01, 2.3, 1.3, 0.05, 0.5, "#fff6dd", lit);
      for (const x of [-2.5, 2.5]) {
        const y = ground(x, 2.3);
        box(x, y + 0.1, 2.3, 1.5, 0.24, 3, "#b6b8b6");
        box(x, y + 0.95, 2.3, 0.62, 1.6, 0.95, "#e0701f");
        box(x, y + 1.45, 2.3, 0.66, 0.42, 0.7, "#cfe9ff", lit);
        add($t([x + 0.36, y + 1.2, 2.1], [x + 0.5, y + 0.55, 2.5], 0.03), "#15181a");
        hit(...out(x, 2.3), 0.7);
      }
      // магазин
      const y = ground(0, -5);
      box(0, y + 1.5, -5.2, 10, 3.6, 4.2, "#ded8cb");
      box(0, y + 3.35, -5.2, 10.5, 0.22, 4.7, snow ? "#e6ebf0" : "#56616a");
      for (const x of [-3.1, 3.1]) box(x, y + 1.5, -3.08, 3, 1.8, 0.05, "#ffe9bd", lit);
      box(0, y + 1.15, -3.07, 1.4, 2.3, 0.06, "#bcd8e4", lit);
      solid(0, -5.2, 10, 4.2);
      sign("ЗАПРАВКА", "#e0701f", "#ffffff", 0, y + 2.92, -3.0, 4, 0.72);
      // стела у дороги
      const ty = ground(8.3, 9.5);
      box(8.3, ty + 2.1, 9.5, 0.22, 4.4, 1.5, "#e0701f");
      hit(...out(8.3, 9.5), 0.7);
    } else if (s.kind === "g") {
      parts.push(pad(17, -6, 14.5));
      const y = ground(0, -4);
      box(0, y + 2, -4.2, 15, 4.8, 6, "#8fa0aa");
      box(0, y + 4.5, -4.2, 15.5, 0.25, 6.5, snow ? "#e6ebf0" : "#37434b");
      // двое ворот: открытый бокс и мойка
      for (const [x, tone] of [[-4.4, "#1b2126"], [0.6, "#22313b"]]) {
        box(x, y + 1.65, -1.17, 3.9, 3.3, 0.06, "#e4e7e6");
        box(x, y + 1.6, -1.13, 3.4, 3.1, 0.06, tone);
        box(x, y + 3, -1.09, 2.6, 0.08, 0.06, "#fff3cf", lit);
      }
      for (const q of [-1, 1]) add(new Jt(0.28, 0.28, 2.7, 14).translate(0.6 + q * 1.3, y + 1.4, -0.8), q > 0 ? "#2f7fc4" : "#d34a35");
      box(5.2, y + 1.7, -1.15, 2.8, 1.5, 0.06, "#ffe1a6", lit);
      solid(0, -4.2, 15, 6);
      sign("МАСТЕРСКАЯ", "#22313b", "#ffc24d", -4.4, y + 3.86, -1.05, 4.2, 0.72);
      sign("МОЙКА", "#2f7fc4", "#ffffff", 0.9, y + 3.86, -1.05, 3.2, 0.72);
      // шины и бочки
      for (let i = 0; i < 4; i++) add(new Oe(0.34, 0.14, 7, 14).rotateX(Math.PI / 2).translate(7.9, y + 0.14 + i * 0.25, 0.4), "#17191b");
      for (const x of [-8, -7.3]) add(new Jt(0.29, 0.29, 0.9, 14).translate(x, y + 0.45, 0.2), x < -7.5 ? "#a33a2b" : "#3b6c92");
      hit(...out(7.9, 0.4), 0.6);
      hit(...out(-7.7, 0.2), 0.7);
      lamp(8.4, 8);
    } else if (s.kind === "v") {
      parts.push(pad(6, -20, 31));
      const tones = ["#d9c9a6", "#b9c7c4", "#c98f6c", "#e5e0d3", "#9fb08c", "#c9a24f"], roofs = ["#7c3327", "#4b5a63", "#5c4634", "#3f5a46"];
      let n = 0;
      for (const z of [-14, -2, 10]) for (const q of [-1, 1]) {
        const x = q * (10.5 + rnd() * 2.5), zz = z + rnd() * 2;
        if (Math.hypot(x, zz) > 21) continue;
        house(x, zz, 5.6 + rnd() * 1.6, 6.5 + rnd() * 2, 2.9 + rnd() * 0.5, tones[(n * 5 + w.T.id) % 6], roofs[(n + w.T.id) % 4], (-q * Math.PI) / 2);
        fence(q * 5.2, zz - 4.6, q * 5.2, zz - 1.2);
        fence(q * 5.2, zz + 1.2, q * 5.2, zz + 4.6);
        n++;
      }
      house(0, -20, 8.5, 7, 3.6, "#e8e2d2", "#7c3327", 0);
      for (const z of [-8, 4, 17]) lamp(z === 4 ? -4.1 : 4.1, z);
      car(-3.9, -10.5, 0.06, "#7a8f9d");
      car(3.8, 8.6, 3.2, "#9a3b2c");
      // колодец
      add(new Jt(0.8, 0.85, 0.9, 14).translate(-4.4, ground(-4.4, -3) + 0.35, -3), "#8b867c");
      for (const q of [-1, 1]) box(-4.4 + q * 0.7, ground(-4.4, -3) + 1.3, -3, 0.1, 1.6, 0.1, "#6b5238");
      add(new Bs(1.15, 0.7, 4).rotateY(Math.PI / 4).translate(-4.4, ground(-4.4, -3) + 2.35, -3), snow ? "#e6ebf0" : "#5c4634");
      hit(...out(-4.4, -3), 1);
      const y = ground(-4.6, 21);
      box(-4.6, y + 1.2, 21, 0.1, 2.6, 0.1, "#dfe4e6");
      sign(TOWNS[w.T.id], "#f4f4ee", "#15181a", -4.6, y + 2.5, 21.08, 3, 0.75);
      hit(...out(-4.6, 21), 0.3);
    } else {
      parts.push(pad(15, -6, 13.5));
      for (let i = -3; i < 3; i++) {
        const y0 = ground(i * 2.3, -6.4), y1 = ground((i + 1) * 2.3, -6.4);
        box(i * 2.3, y0 + 0.5, -6.4, 0.14, 1.2, 0.14, "#8d7657");
        for (const q of [0.55, 1]) add($t([i * 2.3, y0 + q, -6.4], [(i + 1) * 2.3, y1 + q, -6.4], 0.05), "#a58c69");
        hit(...out(i * 2.3 + 1.1, -6.4), 0.9);
      }
      // беседка и подзорная труба
      const y = ground(-4, -2.5);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(-4 + a * 1.5, y + 1.2, -2.5 + b * 1.5, 0.16, 2.6, 0.16, "#7a5b3b");
      add(new Bs(2.9, 1.3, 4).rotateY(Math.PI / 4).translate(-4, y + 3.05, -2.5), snow ? "#e6ebf0" : "#7c3327");
      box(-4, y + 0.45, -2.5, 1.9, 0.1, 0.9, "#a58c69");
      box(-4, y + 0.2, -2.5, 0.2, 0.5, 0.5, "#7a5b3b");
      solid(-4, -2.5, 3.4, 3.4);
      const ty = ground(2.5, -5.2);
      add(new Jt(0.06, 0.11, 1.25, 10).translate(2.5, ty + 0.6, -5.2), "#4a5259");
      add(new Jt(0.13, 0.17, 0.75, 14).rotateX(1.35).translate(2.5, ty + 1.35, -5.3), "#c9a24f");
      hit(...out(2.5, -5.2), 0.4);
      lamp(6.6, 3);
    }
    const g = new qe();
    g.position.set(s.x, s.base, s.z);
    g.rotation.y = s.a;
    const a = new qt($e(walls.map(Li)), mat);
    a.castShadow = a.receiveShadow = !0;
    g.add(a, ...signs);
    lit.length && g.add(new qt($e(lit.map(Li)), glow));
    w.group.add(g);
    for (const m of [g, ...parts]) w.lods.push({ m, x: s.x, z: s.z, r: s.r, n: 0, f: m === g ? 300 : 220 });
  }
}

const Roam = (() => {
  const maps = new Map();
  let route = null, // {n: узлы [x,z], d: расстояния до конца, far: сколько регионов дальше}
    near = 0,
    redo = 0,
    saveT = 0,
    drawT = 0,
    show = 0,
    stopT = 0;
  // ---------- граф дорог
  function net(w) {
    if (w.net33) return w.net33;
    const X = [], Z = [], E = [], owner = [];
    const line = (px, pz, loop, id) => {
      const s = X.length;
      for (let i = 0; i < px.length; i++) (X.push(px[i]), Z.push(pz[i]), E.push([]), owner.push(id));
      for (let i = 0; i < px.length - (loop ? 0 : 1); i++) join(s + i, s + ((i + 1) % px.length));
    };
    const join = (a, b) => {
      const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]);
      E[a].push([b, d]);
      E[b].push([a, d]);
    };
    line(w.px, w.pz, 1, 0);
    w.alts.forEach((a, i) => line(Array.from(a.px), Array.from(a.pz), 0, i + 1));
    const grid = new Map(), key = (x, z) => Math.floor(x / 8) * 1e4 + Math.floor(z / 8);
    X.forEach((x, i) => (grid.get(key(x, Z[i])) || grid.set(key(x, Z[i]), []).get(key(x, Z[i]))).push(i));
    // перекрёстки: там, где дороги подходят друг к другу ближе семи метров
    for (let i = 0; i < X.length; i++) {
      const best = new Map();
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const j of grid.get(key(X[i] + a * 8, Z[i] + b * 8)) || [])
            if (owner[j] !== owner[i]) {
              const d = Math.hypot(X[i] - X[j], Z[i] - Z[j]);
              if (d < 7 && !(best.get(owner[j])?.[1] < d)) best.set(owner[j], [j, d]);
            }
      for (const [j] of best.values()) owner[j] > owner[i] && join(i, j);
    }
    return (w.net33 = { X, Z, E });
  }
  const closest = (g, x, z) => {
    let b = 0, d = 1e9;
    for (let i = 0; i < g.X.length; i++) {
      const q = (g.X[i] - x) ** 2 + (g.Z[i] - z) ** 2;
      q < d && ((d = q), (b = i));
    }
    return [b, Math.sqrt(d)];
  };
  function path(g, from, to) {
    const N = g.X.length, D = new Float64Array(N).fill(Infinity), P = new Int32Array(N).fill(-1), heap = [[0, from]];
    D[from] = 0;
    const push = (v) => {
        let i = heap.push(v) - 1;
        while (i) {
          const p = (i - 1) >> 1;
          if (heap[p][0] <= v[0]) break;
          ((heap[i] = heap[p]), (i = p));
        }
        heap[i] = v;
      },
      pop = () => {
        const top = heap[0], v = heap.pop();
        if (heap.length) {
          let i = 0;
          for (;;) {
            let c = i * 2 + 1;
            if (c >= heap.length) break;
            if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
            if (heap[c][0] >= v[0]) break;
            ((heap[i] = heap[c]), (i = c));
          }
          heap[i] = v;
        }
        return top;
      };
    while (heap.length) {
      const [d, u] = pop();
      if (u === to) break;
      if (d > D[u]) continue;
      for (const [v, c] of g.E[u]) if (d + c < D[v]) ((D[v] = d + c), (P[v] = u), push([d + c, v]));
    }
    if (D[to] === Infinity) return null;
    const out = [];
    for (let i = to; i >= 0; i = P[i]) out.push(i);
    return out.reverse();
  }
  // в какую сторону по кольцу регионов ближе
  const hops = (a, b) => {
    const n = Fe.length, f = (b - a + n) % n;
    return f <= n - f ? f : f - n;
  };
  function plan() {
    route = null;
    const q = I.goal33;
    if (!q) return;
    const g = net(ne), h = hops(I.track, q.t);
    let tx = q.x, tz = q.z;
    if (h) ((tx = Math.sign(h) * 490), (tz = 0));
    const a = closest(g, F.x, F.z)[0], b = closest(g, tx, tz)[0], p = path(g, a, b);
    if (!p) return;
    const n = p.map((i) => [g.X[i], g.Z[i], g.E[i].length > 2 ? 1 : 0]);
    h || n.push([q.x, q.z, 0]);
    const d = new Array(n.length).fill(0);
    for (let i = n.length - 2; i >= 0; i--) d[i] = d[i + 1] + Math.hypot(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]);
    route = { n, d, far: Math.max(0, Math.abs(h) - 1), h };
    near = 0;
  }
  function goal(q) {
    I.goal33 = q;
    plan();
    save();
  }
  const left = () => (route ? route.d[near] + (route.h ? 480 + route.far * 980 : 0) : 0);
  const dist = (m) => (m < 950 ? Math.max(10, Math.round(m / 10) * 10) + " м" : (m / 1000).toFixed(1).replace(".", ",") + " км");

  // ---------- линия на дороге
  const SEG = 34,
    lineGeo = new Ce(),
    linePos = new Float32Array((SEG + 1) * 6),
    lineMesh = new qt(
      lineGeo,
      new hn({
        transparent: !0, depthWrite: !1, side: Ge, polygonOffset: !0, polygonOffsetFactor: -6, polygonOffsetUnits: -20,
        uniforms: { t: be.t },
        vertexShader: "attribute vec2 q;varying vec2 u;void main(){u=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;uniform float t;void main(){float a=abs(u.x),c=fract(u.y*.22-t*1.1+a*.28);float k=smoothstep(.34,.4,c)*(1.-smoothstep(.62,.68,c));
 float e=1.-smoothstep(.82,1.,a);float f=smoothstep(0.,8.,u.y)*(1.-smoothstep(62.,96.,u.y));gl_FragColor=vec4(mix(vec3(.05,.42,1.),vec3(.45,.85,1.),k),e*f*(.34+.5*k));
#include <colorspace_fragment>
}`,
      }),
    );
  {
    const q = [], ix = [];
    for (let i = 0; i <= SEG; i++) {
      q.push(-1, i * 3, 1, i * 3);
      i && ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    lineGeo.setAttribute("position", new De(linePos, 3));
    lineGeo.setAttribute("q", new se(q, 2));
    lineGeo.setIndex(ix);
    lineMesh.frustumCulled = !1;
    lineMesh.renderOrder = 3;
    lineMesh.visible = !1;
    te.add(lineMesh);
  }
  function trace() {
    // точки через три метра вперёд по маршруту
    const pts = [];
    let i = near, [x, z] = [F.x, F.z], need = 0;
    for (; i < route.n.length - 1 && Math.hypot(route.n[i][0] - F.x, route.n[i][1] - F.z) < 4; i++);
    let cx = x, cz = z;
    while (pts.length <= SEG && i < route.n.length) {
      const [nx, nz] = route.n[i], d = Math.hypot(nx - cx, nz - cz);
      if (d < 0.01) {
        i++;
        continue;
      }
      if (d >= need) ((cx += ((nx - cx) * need) / d), (cz += ((nz - cz) * need) / d), pts.push([cx, cz]), (need = 3));
      else ((need -= d), (cx = nx), (cz = nz), i++);
    }
    lineGeo.setDrawRange(0, Math.max(0, pts.length - 1) * 6);
    pts.forEach(([a, b], k) => {
      const p = pts[Math.max(0, k - 1)], q = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ox = ((q[1] - p[1]) / L) * 0.62, oz = (-(q[0] - p[0]) / L) * 0.62;
      linePos.set([a + ox, ne.h(a + ox, b + oz) + 0.13, b + oz, a - ox, ne.h(a - ox, b - oz) + 0.13, b - oz], k * 6);
    });
    lineGeo.attributes.position.needsUpdate = !0;
  }
  // ближайший поворот на перекрёстке: + налево, − направо
  function turn() {
    const n = route.n, back = Math.atan2(F.vx, F.vz);
    for (let i = near + 1, run = 0; i < n.length - 2 && run < 420; i++) {
      run += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]);
      if (!n[i][2]) continue;
      const a = n[Math.max(0, i - 4)], b = n[Math.min(n.length - 1, i + 5)], c = n[i],
        h0 = Math.atan2(c[0] - a[0], c[1] - a[1]), h1 = Math.atan2(b[0] - c[0], b[1] - c[1]);
      const d = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0));
      if (Math.abs(d) > 0.55) return { d, at: run };
    }
    return null;
  }
  function hud() {
    const el = W("#gps"), on = I.tour && I.goal33 && route && !F.fin;
    el.hidden = !on;
    if (!on) return;
    const t = turn(), q = I.goal33,
      yaw = (() => {
        const p = route.n[Math.min(route.n.length - 1, near + 5)], a = Math.atan2(p[0] - F.x, p[1] - F.z) - F.yaw;
        return Math.atan2(Math.sin(a), Math.cos(a));
      })(),
      behind = Math.abs(yaw) > 2;
    const g = W("#gps svg");
    g.style.transform = behind ? "none" : t && t.at < 260 ? `scaleX(${t.d > 0 ? -1 : 1})` : "none";
    W("#gpp").setAttribute("d", behind ? "M12 34V16C12 6 30 6 30 16V22M23 17l7 8 7-8" : t && t.at < 260 ? "M10 34V22C10 15 14 12 20 12H33M26 4l9 8-9 8" : "M22 35V7M12 16 22 6l10 10");
    pe("#gpa", behind ? "Развернись" : t && t.at < 260 ? (t.at < 18 ? "Сейчас " : "Через " + dist(t.at) + " ") + (t.d > 0 ? "налево" : "направо") : "Прямо");
    pe("#gpb", q.n + (q.t !== I.track ? ", " + Fe[q.t].name : "") + " · " + (route.h ? "≈ " : "") + dist(left()));
  }

  // ---------- память
  function save() {
    if (!I?.tour || !F) return;
    (I.visits29 ??= {})[I.track] = ne.stops.map((p) => !!p.hit);
    H.roam = { t: I.track, x: +F.x.toFixed(1), z: +F.z.toFixed(1), a: +F.yaw.toFixed(2), k: Math.round(I.km28 || 0), v: I.visits29, g: I.goal33 || null, s: Math.round(Math.max(0, I.t) % 255) };
    fe();
  }
  const good = (r) => r && Number.isInteger(r.t) && r.t >= 0 && r.t < Fe.length && [r.x, r.z, r.a].every(Number.isFinite) && Math.abs(r.x) < 470 && Math.abs(r.z) < 460;
  const count = () => Object.values(I.visits29 || {}).reduce((a, v) => a + v.filter(Boolean).length, 0);
  function begin() {
    const r = H.roam;
    if (!I?.tour || !good(r) || r.t !== I.track) return;
    I.visits29 = {};
    for (const k in r.v || {}) Array.isArray(r.v[k]) && Fe[k] && (I.visits29[k] = r.v[k].slice(0, 9).map(Boolean));
    ne.stops.forEach((p, i) => ((p.hit = !!I.visits29[I.track]?.[i]), (p.inside = Math.hypot(p.x - r.x, p.z - r.z) < 21)));
    I.km28 = +r.k || 0;
    I.count28 = count();
    // если место оказалось вне дороги, ставим на ближайшую дорогу
    const g = net(ne), [i, d] = closest(g, r.x, r.z), q = d < 14 || atSite33(ne, r.x, r.z, 3) ? [r.x, r.z] : [g.X[i], g.Z[i]];
    let b = 0, bd = 1e9;
    for (let k = 0; k < ne.M; k++) {
      const e = Math.hypot(ne.px[k] - q[0], ne.pz[k] - q[1]);
      e < bd && ((bd = e), (b = k));
    }
    F.place(b, 0);
    ((F.x = q[0]), (F.z = q[1]), (F.yaw = r.a), (F.y = ne.h(...q) + 0.05), (F.ghost = 1.5));
    F.pose(0.016);
    for (const c of Fi) if (Math.hypot(c.x - F.x, c.z - F.z) < 14) (c.place((b + 40) % ne.M, 2), c.pose(0.01));
    I.fly = 0;
    ta();
    const w = r.g;
    if (w && Fe[w.t] && Number.isFinite(w.x) && Number.isFinite(w.z)) I.goal33 = { t: w.t, x: w.x, z: w.z, n: String(w.n || "Метка").slice(0, 40) };
    plan();
    jn("Продолжаем: " + Fe[I.track].name, 2);
  }
  // ---------- каждый шаг
  function step(dt) {
    ne.glow33?.color.setScalar(Wt(0.34, 1.5, Math.max(lampK, ne.T.night ? 1 : 0)));
    const k = I.goal33;
    if (k) {
      if (!route && (redo -= dt) < 0) ((redo = 1), plan());
      if (route) {
        // едем вдоль маршрута, съехали далеко: строим заново
        let b = near, bd = 1e9;
        for (let i = Math.max(0, near - 3); i < Math.min(route.n.length, near + 26); i++) {
          const d = Math.hypot(route.n[i][0] - F.x, route.n[i][1] - F.z);
          d < bd && ((bd = d), (b = i));
        }
        near = b;
        if (bd > 22 && (redo -= dt) < 0) ((redo = 1.2), plan());
        if (k.t === I.track && Math.hypot(k.x - F.x, k.z - F.z) < 15) {
          jn("Приехали: " + k.n, 2.4);
          ms.tap?.();
          I.goal33 = route = null;
          save();
        }
      }
    }
    const on = !!route;
    lineMesh.visible = on && en === "race";
    (show = (show + 1) % 3) || (on && trace());
    if ((drawT -= dt) < 0) ((drawT = 0.15), hud());
    if ((saveT -= dt) < 0) ((saveT = 4), save());
    service(dt);
  }
  // Заехал на площадку заправки или мастерской: обслуживают машину. Останавливаться не нужно, газ на телефоне может быть автоматическим.
  function service(dt) {
    const p = ne.stops.find((q) => (q.kind === "f" || q.kind === "g") && Math.hypot(q.x - F.x, q.z - F.z) < 11);
    if (!p) return void ((stopT = 0), (I.done33 = null));
    if (I.done33 === p) return;
    if ((stopT += dt) < 0.25) return;
    I.done33 = p;
    const own = F.mesh.userData.own;
    if (p.kind === "f") {
      F.nitro = 1;
      jn("Нитро заправлено полностью", 2);
    } else {
      F.setHp(100);
      F.lost = 0;
      for (const q of Object.values(F.mesh.userData.parts || {})) q?.isObject3D && (q.visible = !0);
      for (const d of own.d.value) d.set(0, 0, 0, 0);
      own.g.value = 0;
      jn("Починили и помыли", 2);
    }
  }

  // ---------- большая карта
  let page = 0, scale = 1;
  const SZ = 720, P = (x) => SZ / 2 - (x * SZ) / 980;
  const loaded = (t) => (ne.T.id === t ? ne : queue29.get(t)) || null;
  function paint(t) {
    const w = loaded(t), old = maps.get(t);
    if (old && (old.full || !w)) return old;
    const c = document.createElement("canvas");
    c.width = c.height = SZ;
    const q = c.getContext("2d"), T = Fe[t], rgb = (v) => `rgb(${v.join()})`;
    q.fillStyle = T.lava ? "#33231f" : T.snow ? "#b9c5cf" : T.night ? "#1e3a35" : t === 1 ? "#a8683a" : t === 3 ? "#8a7434" : "#4c7a3c";
    q.fillRect(0, 0, SZ, SZ);
    const stroke = (pts, width, col, close) => {
      q.beginPath();
      pts.forEach(([x, z], i) => q[i ? "lineTo" : "moveTo"](P(x), P(z)));
      close && q.closePath();
      ((q.lineWidth = width), (q.strokeStyle = col), (q.lineJoin = q.lineCap = "round"), q.stroke());
    };
    if (w) {
      // рельеф с тенью по настоящим высотам
      const n = An + 1, im = q.createImageData(n, n), base = q.getImageData(0, 0, 1, 1).data, H0 = w.H;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = j * n + i, h = H0[a], s = (h - H0[j * n + Math.min(n - 1, i + 1)]) * 0.05 + (h - H0[Math.min(n - 1, j + 1) * n + i]) * 0.05, o = ((n - 1 - j) * n + (n - 1 - i)) * 4, water = h < w.T.water, k = Math.max(0.45, Math.min(1.5, 0.86 + s * 2.4 + h * 0.004));
          for (let c = 0; c < 3; c++) im.data[o + c] = water ? (w.T.lava ? [214, 84, 26] : [58, 128, 158])[c] : base[c] * k;
          im.data[o + 3] = 255;
        }
      const m = document.createElement("canvas");
      m.width = m.height = n;
      m.getContext("2d").putImageData(im, 0, 0);
      const e = (960 * SZ) / 980;
      q.drawImage(m, (SZ - e) / 2, (SZ - e) / 2, e, e);
      const roads = w.alts.map((a) => Array.from(a.px, (x, i) => [x, a.pz[i]])), loop = Array.from(w.px, (x, i) => [x, w.pz[i]]);
      for (const [k, col] of [[1, "#1b2226"], [0, "#f0e6cf"]]) {
        for (const r of roads) stroke(r, k ? 9 : 5, col);
        stroke(loop, k ? 14 : 9, k ? col : "#ffffff", 1);
      }
      c.stops = w.stops.map((s) => ({ x: s.x, z: s.z, n: s.n, kind: s.kind, d: s.n === "Депо" }));
      c.full = 1;
    } else {
      const loop = T.pts.map((p) => [p[0], p[1]]);
      // замкнутая плавная линия по опорным точкам трассы
      const n = loop.length, sm = [];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 10; k++) {
          const u = k / 10, [a, b, c, d] = [-1, 0, 1, 2].map((o) => loop[(i + o + n) % n]);
          sm.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u ** 3)));
        }
      (stroke(sm, 14, "#1b2226", 1), stroke(sm, 9, "#ffffff", 1));
      for (const d of [-1, 1]) (stroke([[d * 300, 0], [d * 490, 0]], 9, "#1b2226"), stroke([[d * 300, 0], [d * 490, 0]], 5, "#f0e6cf"));
      c.loop = sm;
    }
    maps.set(t, c);
    return c;
  }
  function draw() {
    const cv = W("#wmc"), q = cv.getContext("2d"), m = paint(page), t = page;
    q.clearRect(0, 0, SZ, SZ);
    q.drawImage(m, 0, 0);
    if (route && t === I.track) {
      q.beginPath();
      route.n.slice(near).forEach(([x, z], i) => q[i ? "lineTo" : "moveTo"](P(x), P(z)));
      ((q.lineWidth = 9), (q.strokeStyle = "#1f8bff"), (q.lineJoin = q.lineCap = "round"), q.stroke());
    }
    q.textAlign = "center";
    q.textBaseline = "middle";
    const v = t === I.track ? ne.stops.map((p) => p.hit) : I.visits29?.[t];
    (m.stops || []).forEach((s, i) => {
      const K = KINDS[s.kind], x = P(s.x), y = P(s.z);
      ((q.fillStyle = "#0b1318"), q.beginPath(), q.arc(x, y, 18, 0, 7), q.fill());
      ((q.fillStyle = K ? K.c : i ? "#58d3ff" : "#ffffff"), q.beginPath(), q.arc(x, y, 15, 0, 7), q.fill());
      q.fillStyle = "#0b1318";
      q.font = "bold 18px sans-serif";
      q.fillText(K ? K.s : i || "Д", x, y + 1);
      if (v?.[i]) ((q.fillStyle = "#1fa653"), q.beginPath(), q.arc(x + 13, y - 13, 7, 0, 7), q.fill());
    });
    for (const d of [1, -1]) {
      q.save();
      q.translate(d > 0 ? 20 : SZ - 20, SZ / 2 - 120);
      q.rotate(d > 0 ? -Math.PI / 2 : Math.PI / 2);
      ((q.font = "bold 20px sans-serif"), (q.lineWidth = 5), (q.strokeStyle = "#0b1318"), (q.fillStyle = "#ffca54"));
      const s = "↑ " + Fe[adj29(t, d)].name;
      (q.strokeText(s, 0, 0), q.fillText(s, 0, 0), q.restore());
    }
    const g = I.goal33;
    if (g?.t === t) {
      const x = P(g.x), y = P(g.z);
      ((q.fillStyle = "#ff3d2e"), (q.strokeStyle = "#fff"), (q.lineWidth = 4), q.beginPath(), q.moveTo(x, y), q.bezierCurveTo(x - 26, y - 26, x - 17, y - 52, x, y - 52), q.bezierCurveTo(x + 17, y - 52, x + 26, y - 26, x, y), q.fill(), q.stroke());
      ((q.fillStyle = "#fff"), q.beginPath(), q.arc(x, y - 33, 7, 0, 7), q.fill());
    }
    if (t === I.track) {
      q.save();
      q.translate(P(F.x), P(F.z));
      q.rotate(-F.yaw);
      ((q.fillStyle = "#ffcf1a"), (q.strokeStyle = "#0b1318"), (q.lineWidth = 4), q.beginPath(), q.moveTo(0, -20), q.lineTo(14, 15), q.lineTo(0, 7), q.lineTo(-14, 15), q.closePath(), q.fill(), q.stroke(), q.restore());
    }
    pe("#wmn", Fe[t].name);
    pe("#wmt", g ? g.n + (g.t !== I.track ? ", " + Fe[g.t].name : "") + (route ? " · " + (route.h ? "≈ " : "") + dist(left()) : "") : m.full ? "Коснись места или дороги, и навигатор проведёт." : "Здесь ты ещё не был. Можно поставить метку на дороге, места откроются, когда приедешь.");
    W("#wmd").hidden = !g;
    pe("#wmk", `Найдено мест: ${((I.visits29 ||= {}), (I.visits29[I.track] = ne.stops.map((p) => !!p.hit)), count())} из ${Fe.length * 9} · проехал ${((I.km28 || 0) / 1000).toFixed(1).replace(".", ",")} км`);
    W("#wmr").replaceChildren(
      ...Fe.map((f, i) => {
        const b = ee("button", "", f.name);
        b.setAttribute("aria-pressed", String(i === t));
        i === I.track && b.classList.add("here");
        b.onclick = () => ((page = i), draw());
        return b;
      }),
    );
  }
  function open() {
    if (!I?.tour) return;
    page = I.track;
    fs || sa();
    W("#pause").hidden = !0;
    W("#wmap").hidden = !1;
    draw();
  }
  function close() {
    W("#wmap").hidden = !0;
    if (fs && en === "race") ((W("#pause").hidden = !1), sa());
  }
  W("#wmc").onclick = (e) => {
    const r = W("#wmc").getBoundingClientRect();
    // экран телефона может быть повёрнут самой игрой
    const u = Di ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, v = Di ? 1 - (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const x = (0.5 - u) * 980, z = (0.5 - v) * 980, m = paint(page);
    let best = null, d = 34;
    for (const s of m.stops || []) {
      const q = Math.hypot(s.x - x, s.z - z);
      q < d && ((d = q), (best = s));
    }
    if (best) goal({ t: page, x: best.x, z: best.z, n: best.n });
    else {
      // своя метка ставится на ближайшую дорогу
      const w = loaded(page);
      let p = null, k = 1e9;
      if (w) {
        const g = net(w), [i, q] = closest(g, x, z);
        ((p = [g.X[i], g.Z[i]]), (k = q));
      } else for (const q of m.loop || []) Math.hypot(q[0] - x, q[1] - z) < k && ((k = Math.hypot(q[0] - x, q[1] - z)), (p = q));
      if (!p || k > 120 || Math.abs(p[0]) > 440) return;
      goal({ t: page, x: +p[0].toFixed(1), z: +p[1].toFixed(1), n: "Моя метка" });
    }
    draw();
  };
  W("#wmd").onclick = () => (goal(null), draw());
  W("#wmx").onclick = close;
  W("#wmo").onclick = open;
  W("#map").addEventListener("click", () => I?.tour && en === "race" && open());
  addEventListener("keydown", (e) => {
    if (e.code === "KeyM" && e.target.tagName !== "INPUT" && I?.tour && en === "race") W("#wmap").hidden ? open() : close();
    else if (e.code === "Escape" && !W("#wmap").hidden) (e.stopImmediatePropagation(), close());
  }, !0);
  function pins(ctx) {
    if (route) {
      ctx.beginPath();
      route.n.slice(near).forEach(([x, z], i) => ctx[i ? "lineTo" : "moveTo"](120 - x * 0.24, 120 - z * 0.24));
      ((ctx.lineWidth = 4.5), (ctx.strokeStyle = "#2f9bff"), ctx.stroke());
    }
    ne.stops.forEach((p) => {
      ctx.fillStyle = KINDS[p.kind]?.c || "#58d3ff";
      (ctx.beginPath(), ctx.arc(120 - p.x * 0.24, 120 - p.z * 0.24, 5, 0, 7), ctx.fill());
    });
    const g = I.goal33;
    if (g?.t === I.track) ((ctx.fillStyle = "#ff3d2e"), ctx.beginPath(), ctx.arc(120 - g.x * 0.24, 120 - g.z * 0.24, 8, 0, 7), ctx.fill());
  }
  const off = () => ((lineMesh.visible = !1), (route = null), (W("#gps").hidden = !0), (W("#wmap").hidden = !0));
  return { step, begin, save, goal, plan, pins, off, open, close, count, net, path, closest, get route() { return route; }, get near() { return near; }, left };
})();
window.__roam = Roam;
