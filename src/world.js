// ---------- Открытый мир: посёлки, заправки, мастерские, большая карта, GPS по дорогам, память места.
// Виды мест: f заправка, g мастерская с мойкой, v посёлок, o смотровая площадка.
const KINDS = {
  f: { n: "Заправка", s: "З", c: "#ffb52e", r: 10, off: 21 },
  g: { n: "Мастерская", s: "М", c: "#6bd0ff", r: 10, off: 21 },
  v: { n: "Посёлок", s: "П", c: "#ffe2a8", r: 24, off: 37 },
  o: { n: "Смотровая", s: "О", c: "#b6ff9c", r: 9, off: 20 },
  s: { n: "Магазин", s: "Т", c: "#ff9ad1", r: 7, off: 9 },
  w: { n: "Мойка", s: "В", c: "#7fe3ff", r: 5, off: 9 },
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
    const city=kind==="v"&&w.T.id===0,K=city?{off:96,r:77}:KINDS[kind];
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
        if (apart < 95 || w.sites.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+K.r+21)) continue;
        const grade = Math.abs(w.ph[(i + 5) % M] - w.ph[(i + M - 5) % M]),
          score = (kind === "o" ? w.ph[i] * 0.5 : 0) - grade * 2.2 + Math.min(apart, 320) * 0.02 + (Math.abs(((i * 7919) % 97) / 97) * 1.5);
        if (!best || score > best.score) best = { city,off:K.off,score, kind, i, x, z, y: w.ph[i], r: K.r, a: Math.atan2(w.px[i] - x, w.pz[i] - z) };
      }
    }
    best && w.sites.push(best);
  }
  for (const s of w.sites) w.stops.push({ x: s.x, z: s.z, n: s.city?"Кавказ-Сити":s.kind === "v" ? "Посёлок " + TOWNS[w.T.id] : KINDS[s.kind].n, kind: s.kind, site: s });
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
      // стена: настоящий прямоугольник, turn поворачивает его вместе с домом
      solid = (x, z, a, b, turn = 0, top = 30, mat = "wall") => Solid.box(w, ...out(x, z), a / 2, b / 2, s.a + turn, mat, s.base - 3, s.base + ground(x, z) + top),
      peg = (x, z, r, top = 4, mat = "post") => Solid.round(w, ...out(x, z), r, mat, s.base - 3, s.base + ground(x, z) + top),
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
        solid(x, z, W, D, turn);
      },
      lamp = (x, z, h = 5.4) => {
        const y = ground(x, z);
        add(new Jt(0.06, 0.1, h, 8).translate(x, y + h / 2, z), "#4a5259");
        box(x, y + h, z + 0.5, 0.16, 0.1, 1.1, "#4a5259");
        box(x, y + h - 0.07, z + 0.85, 0.26, 0.05, 0.5, "#fff0c4", lit);
        peg(x, z, 0.12, 5);
      },
      fences = [],
      fence = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2);
        for (let i = 0; i < n; i++) {
          const k = (i + 0.5) / n, [X, Z] = out(Wt(x0, x1, k), Wt(z0, z1, k));
          fences.push({ x: X, y: w.h(X, Z), z: Z, a: s.a + Math.atan2(x1 - x0, z1 - z0) });
        }
      },
      car = (x, z, turn, hex, dynamic=false) => {
        const y = ground(x, z), k = walls.length;
        box(0, 0.62, 0, 1.7, 0.5, 4, hex);
        box(0, 1.08, -0.25, 1.48, 0.52, 2.1, "#1c303e");
        for(let d of [-1,1]){
          add(new Ze(1.47,.074,.78).rotateX(d*.79).translate(0,1.09,-.25+d*1.29),"#273947");
          box(d*.75,1.1,-.24,.055,.53,.12,hex);
          box(d*.89,.99,.74,.22,.115,.2,hex);
          box(d*.57,.7,2,.49,.15,.045,"#f5f4df");
          box(d*.57,.68,-2,.49,.16,.04,"#aa2e1d");
          for(const e of [-1,1])add(new Jt(.2,.2,.235,12).rotateZ(Math.PI/2).translate(d*.78,.33,e*1.25),"#a3abaf");
        }
        box(0,.56,2,.67,.27,.05,"#16191e");
        box(0,.51,-2,.46,.13,.05,"#efede4");
        box(0, 1.36, -0.25, 1.4, 0.07, 1.8, hex);
        for (const a of [-1, 1]) for (const b of [-1, 1]) add(new Jt(0.33, 0.33, 0.22, 12).rotateZ(Math.PI / 2).translate(a * 0.78, 0.33, b * 1.25), "#15171a");
        for (const q of walls.slice(k)) q.rotateY(turn).translate(x, y, z);
        if(!dynamic)solid(x, z, 1.86, 4.1, turn, 1.5);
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
        peg(x, z, 0.19, 6, "wall");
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
        solid(x, 2.3, 1.5, 3, 0, 1.9);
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
      solid(8.3, 9.5, 0.24, 1.5, 0, 4);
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
      for (const q of [-1, 1]) peg(0.6 + q * 1.3, -0.8, 0.3, 3);
      sign("МАСТЕРСКАЯ", "#22313b", "#ffc24d", -4.4, y + 3.86, -1.05, 4.2, 0.72);
      sign("МОЙКА", "#2f7fc4", "#ffffff", 0.9, y + 3.86, -1.05, 3.2, 0.72);
      // шины и бочки
      for (let i = 0; i < 4; i++) add(new Oe(0.34, 0.14, 7, 14).rotateX(Math.PI / 2).translate(7.9, y + 0.14 + i * 0.25, 0.4), "#17191b");
      for (const x of [-8, -7.3]) add(new Jt(0.29, 0.29, 0.9, 14).translate(x, y + 0.45, 0.2), x < -7.5 ? "#a33a2b" : "#3b6c92");
      peg(7.9, 0.4, 0.5, 1.1, "tyre");
      for (const x of [-8, -7.3]) peg(x, 0.2, 0.3, 1);
      lamp(8.4, 8);
    } else if(s.kind==="v"&&s.city){
      w.city44=s;
      w.urban44=(X,Z)=>{
        const dx=X-s.x,dz=Z-s.z,x=Math.abs(ca*dx-sa*dz),z=sa*dx+ca*dz;
        return (x<53&&Math.abs(z)<53)||(x<6&&z>=53&&z<96)
      };
      const grove=[];function plant(x,z,size){let [X,Z]=out(x,z);grove.push([X,s.base+.34,Z,size,rnd()*6])}
      const stone="#bcb1a2", slate="#394455", bronze="#945740", dark="#273642", gold="#ffdd98";
      parts.push(pad(12,50,w.big?s.off-8.6:s.off));
      w.streets43=[];
      function street(a,b,c,d){let r=[],n=Math.ceil(Math.hypot(c-a,d-b)/3);for(let i=0;i<=n;i++)r.push(out(Wt(a,c,i/n),Wt(b,d,i/n)));w.streets43.push(r)}
      street(0,s.off,0,18);
      for(let i of [-50.6,-18,18,50.6]){street(i,-50.6,i,50.6);street(-50.6,i,50.6,i)}
      // Каменные кварталы вокруг бульвара. Все фасады ориентированы на улицу.
      function block(x,z,rot,n,style){
        const y=ground(x,z),h=3.7+n*3.05, start=walls.length,litStart=lit.length,
          tone=["#dcc8ab","#b7bdc3","#b77a62","#e6dec9"][style], roof=style%2?slate:bronze;
        const rect=(a,b,c,d,e,f,color,l)=>box(a,y+b,c,d,e,f,color,l);
        rect(0,h/2-.45,0,14,h+.9,11,tone);
        rect(0,1.5,0,14.35,3.55,11.35,stone);
        rect(0,1.6,5.7,13.8,3.1,.14,dark);
        for(let i=-6;i<=6;i+=3){
          add(new Jt(.19,.27,3.35,10).translate(i,y+1.6,6.38),stone);
          rect(i,2.78,6.38,.59,.23,.59,"#efdfbf");
          rect(i,1.4,5.81,.09,2.9,.09,bronze);
          if(i<6)add(new Oe(1.4,.12,4,12,Math.PI).scale(1,.56,1).translate(i+1.5,y+2.55,6.38),stone);
        }
        for(const a of [3.48,h]) rect(0,a,0,15,.38,13.5,roof);
        for(let k=0;k<n;k++){
          const b=5+k*3.05;
          for(const d of [-1,1]){
            for(let i=-2;i<=2;i++){
              const u=i*2.72;
              rect(u,b,5.53*d,1.77,2.16,.14,stone);
              rect(u,b,5.62*d,1.55,1.95,.09,d===1&&rnd()<.26?gold:dark);
              rect(u,b,5.69*d,.075,2,.08,tone);
              rect(u,b-1.03,5.74*d,1.89,.13,.36,stone);
            }
            for(let i=-1;i<=1;i++)rect(d*7.02,b,i*3.1,.12,1.86,1.62,dark);
          }
          for(let i of [-4.1,4.1]){
            rect(i,b-1.12,6.2,5,.2,1.55,stone);
            rect(i,b-.23,6.92,5,.1,.1,slate);
            for(let j=-2;j<=2;j++)rect(i+j,b-.68,6.92,.07,.87,.07,slate);
          }
        }
        for(const d of [-1,1]){
          add(new Ze(15.6,.2,7.6).rotateX(.42*d).translate(0,y+h+1.48,3.4*d),roof);
          rect(d*4.8,h+2,-2,.9,2.8,.86,stone);
          rect(d*4.8,h+3.4,-2,1.1,.23,1.06,slate);
          if(d===1)for(let j=0;j<10;j++)rect(0,h+.14+j*.28,0,14,.31,12-j*1.15,tone);
        }
        for(const d of [-1,1]){
          for(let i=-2;i<=2;i++){
            rect(7.21*d,1.5,i*2.12,.13,2.54,1.79,dark);
            rect(7.31*d,1.5,i*2.12,.06,2.46,.09,bronze);
            rect(7.29*d,2.36,i*2.12,.09,.1,1.82,stone);
            rect(7.35*d,2.97,i*2.12,.8,.14,2.12,style===2?"#13545b":"#722d2d");
          }
          for(let j=0;j<n;j++){
            rect(7.02*d,3.84+j*3.05,0,.28,.17,11.3,stone);
            for(let i=-1;i<=1;i++){
              rect(7.11*d,5.15+j*3.05,i*3.1,.08,1.75,.1,stone);
              rect(7.23*d,4.12+j*3.05,i*3.1,.5,.16,1.95,roof);
            }
          }
          for(let i of [-1,1])rect(6.99*d,h/2,i*5.47,.31,h,.34,stone);
        }
        for(const m of walls.slice(start).concat(lit.slice(litStart)))m.rotateY(rot).translate(x,0,z);
        {const k=Math.cos(rot),q=Math.sin(rot);solid(x+q*.4,z+k*.4,14.5,12.5,rot)}
      }
      const road="#414952",line="#efebcf";
            const pavement=new Ke(106,106).rotateX(-Math.PI/2);
      const uv=pavement.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*14,uv.getY(i)*14);
      const asphalt=new qt(pavement,rn(new ye({color:0x666b72,map:mountainMaps.gravelTex,roughness:.85})));
      asphalt.position.y=.042;asphalt.receiveShadow=true;signs.push(asphalt);
      for(const d of [-1,1]){
        for(const z of [-36,0,36]){
          const x=d*36;
          for(const k of [-1,1]){
            const a=x+k*10.7,b=z-8;
            plant(a,b,.62);
            hit(...out(a,b),.35);
          }
          for(let i=-2;i<=2;i++)box(x+i*4,.22,z+12,.12,.035,1,line);
          for(let i=-1;i<=1;i++)box(x+8*d,.24,z+i*3.5,5,.035,.105,line);
          for(let side of [-1,1])box(x+side*12.42,.21,z,.22,.18,25,"#dcd1b9");
          const title=(d<0?["ОТЕЛЬ","КОФЕ","АПТЕКА"]:["БАНК","АТЕЛЬЕ","ПЕКАРНЯ"])[1+z/36];
          sign(title,slate,gold,x-d*6.91,3.62,z,8,1.04);
          signs.at(-1).rotation.y=-d*Math.PI/2;
        }
        for(let i=-2;i<=2;i++){
          const z=i*20;
          box(52*d,.07,z,.14,.045,18,line);
          box(z,.07,52*d,18,.045,.14,line);
        }
        lamp(d*9.8,29,6.8);lamp(d*9.8,43,6.8);
        for(let z of [30,40]){
          add(new Jt(1.38,1.18,.68,12).translate(d*9,.38,z),stone);
          plant(d*9,z,.79);
          peg(d*9,z,1.38,.8,"wall");
        }
      }

      for(const x of [-36,0,36]){
        for(const z of [-36,0,36]){
          if(x===0&&z>=0)continue;
          box(x,.1,z,25,.2,25,"#9d9993");
          block(x,z,x===0?(z>0?Math.PI:0):-Math.sign(x)*Math.PI/2,2+Math.floor(rnd()*4),Math.floor(rnd()*4));
          lamp(x+10,z+10,6);
          {const k=walls.length;car(x-10,z,0,rnd()>.5?"#562623":"#a4aeb2");for(const q of walls.slice(k))q.translate(0,.2,0)}
        }
      }
      // Центральная площадь и башня с арочным основанием
      for(let i=0;i<4;i++)add(new Jt(9-i,9.6-i,.24,32).translate(0,.15+i*.23,0),stone);
      add(new Jt(3.4,4.6,24,8).translate(0,12.7,0),stone);
      for(let i=0;i<8;i++){
        let a=i*Math.PI/4;
        
        add(new Jt(.24,.3,4,8).translate(0,26,3.25).rotateY(a),stone);
      }
      add(new Bs(5.1,8,8).translate(0,32,0),slate);
      add(new Jt(4.5,4.5,.5,8).translate(0,24,0),bronze);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const panel=(w,h,d,x,y,z,c)=>add(new Ze(w,h,d).translate(x,y,z).rotateY(a),c);
        panel(2.5,3.5,.2,0,2.65,4.29,dark);
        panel(.12,3.6,.12,0,2.7,4.44,bronze);
        for(let j of [-1,1])panel(.24,3.88,.4,j*1.4,2.85,4.4,stone);
        add(new Oe(1.4,.18,6,16,Math.PI).translate(0,4.7,4.4).rotateY(a),stone);
        for(let j=0;j<4;j++)panel(.95,2.05,.24,0,8.2+4*j,3.99-.2*j,dark);
      }
      for(let j=0;j<5;j++)add(new Jt(4.7-j*.2,4.84-j*.2,.33,8).translate(0,6.6+j*4,0),bronze);
      for(let d of [-1,1])for(let i=0;i<7;i++)box(i*1.1-3.3,.065,d*15,.6,.02,3.2,line);
      peg(0,0,9.5,40,"wall");
      for(const i of [-18,18]){
        for(let j=-50;j<51;j+=6)if(Math.abs(Math.abs(j)-18)>6){
          box(i,.06,j,.14,.015,3,line);box(j,.06,i,3,.015,.14,line);
        }
        for(const z of [-18,18])for(let j=-4;j<=4;j++)box(i+j,.063,z-6,.52,.015,2.3,line);
      }
      for(const d of [-1,1])for(let i=0;i<3;i++)lamp(d*5.4,54+i*9);
      sign((s.name||"Кавказ-Сити").toUpperCase(),dark,gold,0,5.35,53,12,1.5);
      for(let d of [-1,1])box(5.6*d,2.4,53,.23,5,.23,slate);
      sign("ГАЛЕРЕЯ",slate,gold,0,3.56,-29,8,.94);
      sign("СТАРЫЙ ГОРОД",slate,gold,0,4,4.7,6,.95);
      // Скруглённый маршрут вокруг башни. Точка отсчёта — середина северного перехода.
      const signals=[],cars=[];
      const signal=(x,z,yaw,cross)=>{
        const pole=new qe();pole.position.set(x,.08,z);pole.rotation.y=yaw;signs.push(pole);
        const bar=(g,c,y,z=0)=>{const m=new qt(g,new ye({color:c}));m.position.set(0,y,z);pole.add(m);return m};
        bar(new Jt(.065,.098,4,10),0x424950,2);
        bar(new Ze(.52,1.36,.36),0x191f24,3.53);
        for(let i=0;i<3;i++){
          const lens=bar(new Jt(.159,.159,.04,16).rotateX(Math.PI/2),0x151f1c,3.95-i*.42,.195);
          signals.push({lens,cross,i});
          bar(new Ze(.42,.04,.34),0x21252a,4.14-i*.42,.3)
        }
        peg(x,z,.1,4);
      };
      signal(-6.8,24,0,true);signal(-7,12.1,-Math.PI/2,false);signal(7,23.9,Math.PI/2,false);
      for(let i=-5;i<=5;i++)box(i,.07,25,.56,.02,2.3,line);
      for(const d of [-1,1]){
        box(d*8.4,.07,18+d*2.4,.34,.02,4,line);
        for(let j=0;j<5;j++)box(d*6,.07,29+j*5,.13,.025,4,line);
        for(let j=0;j<4;j++){
          const z=27.5+j*5.9;
          box(d*7,.15,z,1.55,.22,5.83,"#c0b7a8");
          for(const q of [-1,1]){add(new Jt(.085,.13,.92,10).translate(d*7,.64,z+q*2),slate);peg(d*7,z+q*2,.13,1.1)}
          box(d*7,.87,z,.09,.09,4,slate);solid(d*7,z,.1,4,0,.95,"rail")
        }
        for(const z of [12,-12])lamp(11*d,z,5);
        for(let j=0;j<6;j++){
          const x=d*(12+j*6.6);
          plant(x,-51,.51+.07*(j%3));
        }
      }
      for(let z=29;z<75;z+=5)box(0,.07,z,.14,.02,2.6,line);
      const route44=(r,dir,u)=>{
        const curve=5,flat=r-curve,len=2*flat+Math.PI*curve/2;
        const a=(u%4+4)%4,k=Math.floor(a),q=(a-k)*len;
        let x,z,ang;
        if(q<flat){x=q;z=r;ang=0}
        else if(q<len-flat){
          ang=(q-flat)/curve;x=flat+curve*Math.sin(ang);z=flat+curve*Math.cos(ang)
        }else{x=r;z=len-q;ang=Math.PI/2}
        const c=Math.cos(k*Math.PI/2),s0=Math.sin(k*Math.PI/2);
        return [dir*(c*x+s0*z),c*z-s0*x,dir*(Math.PI/2+ang+k*Math.PI/2)]
      };
      for(let j=0;j<6;j++){
        const start=walls.length;
        car(0,0,0,["#9eb2bd","#824138","#e7e6da","#174b64","#42464e","#d9a243"][j],true);
        const body=new qt($e(walls.splice(start).map(Li)),mat);
        body.castShadow=true;body.receiveShadow=true;signs.push(body);
        const tail=new qt(new Ze(1.53,.09,.04),new Mn({color:0x8c1a18}));tail.position.set(0,.69,-2.01);body.add(tail);
        cars.push({body,tail})
      }
      w.movers=cars.map((c)=>(c.o={on:0,x:0,z:0,hx:.93,hz:2.05,s:0,c:1,m:Solid.MAT.wall,y0:-1e9,y1:1e9,vx:0,vz:0}));
      let clock=0,last=null,flow=1;
      w.traffic44=(now,player)=>{
        const dt=last===null?0:Lt(now-last,0,.1);last=now;
        // часы движения останавливаются, пока впереди машины стоит игрок
        let stop=0;
        for(const {o} of cars)if(o.on)for(const q of player.foot?[player,F]:[player]){const X=q.x-o.x,Z=q.z-o.z,l=X*o.s+Z*o.c;if(l>0&&l<7.4&&Math.abs(X*o.c-Z*o.s)<2.1)stop=1}
        flow+=Lt((stop?0:1)-flow,-dt*3.2,dt*1.1);
        clock+=dt*flow;
        const time=last===now&&dt===0&&clock===0?now:clock;
        const near=Math.hypot(player.x-s.x,player.z-s.z)<210;
        const ph=time%10, green=ph<5.6;
        const enabled=near&&H.traffic44!==false;
        for(const {lens,cross,i} of signals){
          let state=cross?(ph<6.8?0:ph<9?2:ph<9.7?1:0):(green?2:ph<6.5?1:0);
          lens.material.emissive.setHex(i===state?[0xff2010,0xffa200,0x22ff76][i]:0)
        }
        // Три автомобиля на каждой полосе, плавное торможение и разгон.
        const v=Math.min(1,ph/6.25),u=ph/10,cycle=Math.floor(time/10);
        const dx=player.x-s.x,dz=player.z-s.z,px=ca*dx-sa*dz,pz=sa*dx+ca*dz;
        for(const [j,{body,tail}] of cars.entries()){
          if(!enabled){body.visible=false;cars[j].o.on=0;continue}
          const d=j%2?1:-1,r=18-2.25*d;
          const stage=(cycle+Math.floor(j/2))%3;
          const step=stage===2?v*v*(3-2*v)+.625*v*(1-v)**2:stage===0?u*u*(2-u):u;
          const travel=(cycle+step)*4/3;
          const [x,z,yaw]=route44(r,d,travel+Math.floor(j/2)*4/3-11/(2*(r-5)+5*Math.PI/2));
          body.position.set(x,.065,z);body.rotation.y=yaw;
          tail.material.color.setHex(stage===2&&ph>4?0xff301a:0x771918);
          body.visible=true;
          const o=cars[j].o,[X,Z]=out(x,z),seen=o.on&&dt>0;
          o.vx=seen?Lt((X-o.x)/dt,-16,16):0;o.vz=seen?Lt((Z-o.z)/dt,-16,16):0;
          if(Math.hypot(o.vx,o.vz)>15)o.vx=o.vz=0;
          o.x=X;o.z=Z;o.s=Math.sin(yaw+s.a);o.c=Math.cos(yaw+s.a);o.on=1
        }
      };
      w.traffic44(0,{x:1e5,z:1e5});
      // тротуары и клумбы: приподняты, колёса поднимаются на бордюр
      const raised=[];
      for(const x of [-36,0,36])for(const z of [-36,0,36])if(!(x===0&&z>=0))raised.push([x,z,12.5,12.5,.2]);
      for(const d of [-1,1])for(let j=0;j<4;j++)raised.push([d*7,27.5+j*5.9,.78,2.92,.26]);
      const flat=w.h.bind(w);
      w.h=(X,Z)=>{
        const y=flat(X,Z),dx=X-s.x,dz=Z-s.z;
        if(dx*dx+dz*dz>6000)return y;
        const x=ca*dx-sa*dz,z=sa*dx+ca*dz;
        for(const q of raised){const u=Math.min(q[2]-Math.abs(x-q[0]),q[3]-Math.abs(z-q[1]));if(u>0)return y+q[4]*Math.min(1,u/.16)}
        return y
      };
      const bins=[],cones=[];
      for(const d of [-1,1])for(const z of [-36,0,36])for(const k of [-1,1]){const [x,Z]=out(d*24.2,z+k*6.5);bins.push({x,y:w.h(x,Z),z:Z,a:rnd()*6})}
      for(let k=0;k<7;k++){const [x,Z]=out(52.3,-30+k*2.2);cones.push({x,y:w.h(x,Z),z:Z})}
      const tint=(g,hex)=>{const c=col(hex);return xe(g.index?g.toNonIndexed():g,()=>c)};
      Props.add(w,$e([tint(new Jt(.31,.26,.86,14).translate(0,.45,0),"#2f4a3c"),tint(new Jt(.34,.34,.08,14).translate(0,.91,0),"#1c2023"),tint(new Jt(.325,.325,.05,14).translate(0,.7,0),"#aab4ba")]),mat,bins,[.3,.3,.95],24,140);
      Props.add(w,$e([tint(new Ze(.42,.05,.42).translate(0,.03,0),"#1a1c1e"),tint(new Jt(.03,.15,.62,12).translate(0,.36,0),"#e0481f"),tint(new Jt(.075,.108,.14,12).translate(0,.4,0),"#f2f2ee")]),mat,cones,[.17,.17,.68],3,110);
      w.inst(grove,...natureTree(rn,0),false,true,undefined,144,true);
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
      peg(-4.4, -3, 0.95, 2, "wall");
      const y = ground(-4.6, 21);
      box(-4.6, y + 1.2, 21, 0.1, 2.6, 0.1, "#dfe4e6");
      sign(s.name || TOWNS[w.T.id], "#f4f4ee", "#15181a", -4.6, y + 2.5, 21.08, 3, 0.75);
      peg(-4.6, 21, 0.08, 2.5);
    } else {
      parts.push(pad(15, -6, 13.5));
      for (let i = -3; i < 3; i++) {
        const y0 = ground(i * 2.3, -6.4), y1 = ground((i + 1) * 2.3, -6.4);
        box(i * 2.3, y0 + 0.5, -6.4, 0.14, 1.2, 0.14, "#8d7657");
        for (const q of [0.55, 1]) add($t([i * 2.3, y0 + q, -6.4], [(i + 1) * 2.3, y1 + q, -6.4], 0.05), "#a58c69");
        Solid.wall(w, ...out(i * 2.3, -6.4), ...out((i + 1) * 2.3, -6.4), 0.08, "rail", s.base - 3, s.base + Math.max(y0, y1) + 1.1);
      }
      // беседка и подзорная труба
      const y = ground(-4, -2.5);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(-4 + a * 1.5, y + 1.2, -2.5 + b * 1.5, 0.16, 2.6, 0.16, "#7a5b3b");
      add(new Bs(2.9, 1.3, 4).rotateY(Math.PI / 4).translate(-4, y + 3.05, -2.5), snow ? "#e6ebf0" : "#7c3327");
      box(-4, y + 0.45, -2.5, 1.9, 0.1, 0.9, "#a58c69");
      box(-4, y + 0.2, -2.5, 0.2, 0.5, 0.5, "#7a5b3b");
      for (const a of [-1, 1]) for (const b of [-1, 1]) peg(-4 + a * 1.5, -2.5 + b * 1.5, 0.1, 2.6);
      solid(-4, -2.5, 1.9, 0.9, 0, 0.6);
      const ty = ground(2.5, -5.2);
      add(new Jt(0.06, 0.11, 1.25, 10).translate(2.5, ty + 0.6, -5.2), "#4a5259");
      add(new Jt(0.13, 0.17, 0.75, 14).rotateX(1.35).translate(2.5, ty + 1.35, -5.3), "#c9a24f");
      peg(2.5, -5.2, 0.12, 1.4);
      lamp(6.6, 3);
    }
    if (fences.length) {
      const c1 = col("#8d7657"), c2 = col("#a58c69"), part = (g, c) => xe(g.toNonIndexed(), () => c);
      Props.add(w, $e([part(new Ze(0.1, 1.15, 0.1).translate(0, 0.5, -0.9), c1), part(new Ze(0.1, 1.15, 0.1).translate(0, 0.5, 0.9), c1), ...[0.35, 0.62, 0.9].map((y) => part(new Ze(0.045, 0.12, 2.02).translate(0, y, 0), c2))]), mat, fences, [0.07, 0.95, 1], 18, 150);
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
    for(const [i,r] of (w.streets43||[]).entries())line(r.map(a=>a[0]),r.map(a=>a[1]),0,w.alts.length+i+1);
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
    const g = net(ne), h = ne.big ? 0 : hops(I.track, q.t);
    let tx = q.x, tz = q.z;
    if (h) ((tx = Math.sign(h) * 490), (tz = 0));
    const a = closest(g, Me().x, Me().z)[0], b = closest(g, tx, tz)[0], p = path(g, a, b);
    if (!p) return;
    const n = p.map((i) => [g.X[i], g.Z[i], g.E[i].length > 2 ? 1 : 0]);
    h || n.push([q.x, q.z, 0]);
    const d = new Array(n.length).fill(0);
    for (let i = n.length - 2; i >= 0; i--) d[i] = d[i + 1] + Math.hypot(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]);
    route = { n, d, far: Math.max(0, Math.abs(h) - 1), h };
    near = 0;
  }
  function goal(q) {
    if(q?.n==="Кавказ-Сити" && q.t===0){
      const a=ne.city44?.a??0.057912167;
      q={...q,x:q.x+18*Math.sin(a),z:q.z+18*Math.cos(a)}
    }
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
    let i = near, [x, z] = [Me().x, Me().z], need = 0;
    for (; i < route.n.length - 1 && Math.hypot(route.n[i][0] - Me().x, route.n[i][1] - Me().z) < 4; i++);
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
    const n = route.n, back = Math.atan2(Me().vx, Me().vz);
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
        const p = route.n[Math.min(route.n.length - 1, near + 5)], a = Math.atan2(p[0] - Me().x, p[1] - Me().z) - Me().yaw;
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
    if (!I?.tour || !F || I.online) return;
    (I.visits29 ??= {})[I.track] = ne.stops.map((p) => !!p.hit);
    H[ne.big ? "big" : "roam"] = { t: I.track, x: +F.x.toFixed(1), z: +F.z.toFixed(1), a: +F.yaw.toFixed(2), k: Math.round(I.km28 || 0), v: I.visits29, g: I.goal33?.job ? null : I.goal33 || null, s: Math.round(Math.max(0, I.t) % 255) };
    fe();
  }
  const good = (r) => r && Number.isInteger(r.t) && r.t >= -1 && r.t < Fe.length && [r.x, r.z, r.a].every(Number.isFinite) && Math.abs(r.x) < (r.t < 0 ? 7900 : 470) && Math.abs(r.z) < (r.t < 0 ? 7900 : 460);
  const count = () => Object.values(I.visits29 || {}).reduce((a, v) => a + v.filter(Boolean).length, 0);
  function begin(r = ne?.big ? H.big : H.roam) {
    if (!I?.tour || !good(r) || r.t !== I.track) return;
    I.visits29 = {};
    for (const k in r.v || {}) Array.isArray(r.v[k]) && Fe[k] && (I.visits29[k] = r.v[k].slice(0, 40).map(Boolean));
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
    ne.big && ne.settle(...q);
    F.place(b, 0);
    ((F.x = q[0]), (F.z = q[1]), (F.yaw = r.a), (F.y = ne.h(...q) + 0.05), (F.ghost = 1.5));
    F.pose(0.016);
    for (const c of Fi) if (Math.hypot(c.x - F.x, c.z - F.z) < 14) (c.place((b + 40) % ne.M, 2), c.pose(0.01));
    I.fly = 0;
    ta();
    const w = r.g;
    if (w && Fe[w.t] && Number.isFinite(w.x) && Number.isFinite(w.z)) I.goal33 = { t: w.t, x: w.x, z: w.z, n: String(w.n || "Метка").slice(0, 40) };
    plan();
    if(r===H.roam||r===H.big)jn("Продолжаем: " + Fe[I.track].name, 2);
  }
  // ---------- каждый шаг
  function step(dt) {
    ne.traffic44?.(Math.max(0,I.t),Me());
    Shifts53.tick(ne,F,dt);
    ne.glow33?.color.setScalar(Wt(0.34, 1.5, Math.max(lampK, ne.T.night ? 1 : 0)));
    const k = I.goal33;
    if (k) {
      if (!route && (redo -= dt) < 0) ((redo = 1), plan());
      if (route) {
        // едем вдоль маршрута, съехали далеко: строим заново
        let b = near, bd = 1e9;
        for (let i = Math.max(0, near - 3); i < Math.min(route.n.length, near + 26); i++) {
          const d = Math.hypot(route.n[i][0] - Me().x, route.n[i][1] - Me().z);
          d < bd && ((bd = d), (b = i));
        }
        near = b;
        if (bd > 22 && (redo -= dt) < 0) ((redo = 1.2), plan());
        if (!k.job && k.t === I.track && Math.hypot(k.x - Me().x, k.z - Me().z) < 15) {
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
  const act43=W("#act43"),sr43=W("#srv43");
  act43.onclick=()=>{if(I?.tour&&I.offer43?.run)return I.offer43.run();if(I?.tour&&I.offer43)I.service43=I.service43?null:{...I.offer43,t:0}};
  // ---------- 49: автомагазин и мойка на улице, запас в багажнике (H.bag)
  const GOODS=[["kit","Ремкомплект","Чинит машину на месте до 70 %",300],["n2o","Баллон нитро","Полный запас нитро сразу",200],["can","Канистра 20 л","Долить бак в дороге",100]];
  const shop49=ee("div","");shop49.id="shop49";shop49.hidden=true;W("#srv43").after(shop49);
  const bag=()=>(H.bag&&typeof H.bag==="object"?H.bag:(H.bag={}));
  function buy49(k){const g=GOODS.find(q=>q[0]===k);if(!g||H.pts<g[3]||(bag()[k]|0)>=5)return;H.pts-=g[3];City53.sale("s",g[3]);bag()[k]=(bag()[k]|0)+1;fe();jn(g[1]+" в багажнике",1.6);draw49()}
  function draw49(){const list=GOODS.filter(g=>g[0]!=="can"||H.fuel43);shop49.replaceChildren();const h=ee("b","","Автомагазин"),m=ee("span","",rub51(H.pts)),x=ee("button","x","Закрыть");x.onclick=()=>{shop49.hidden=true};shop49.append(h,m);for(const [k,n,d,c] of list){const q=ee("button","g"),have=bag()[k]|0;q.append(ee("b","",n+(have?" · есть "+have:"")),ee("i","",d),ee("u","",have>=5?"Полно":rub51(c)));q.disabled=H.pts<c||have>=5;q.onclick=()=>buy49(k);shop49.append(q)}shop49.append(x)}
  function town49(dt,busy){
    const t=busy?null:ne.town?.serve?.(F.x,F.z),w=I.wash49,slow=Math.abs(F.vf)<1;
    if(!t||t.code!=="shop")shop49.hidden=true;
    if(w&&(t?.code!=="wash"||Math.abs(F.vf)>1.6)){I.wash49=null;ne.town?.turn(0,0)}
    let label="",run=null;
    if(t?.code==="shop"){label="Автомагазин";run=()=>{draw49();shop49.hidden=!shop49.hidden}}
    else if(t?.code==="wash"){
      if(I.wash49){const q=I.wash49,own=F.mesh.userData.own;q.t+=dt;const u=Math.min(1,q.t/8);ne.town.turn(q.t,Math.min(1,u*6,(1-u)*6));label=(u<.3?"Пена":u<.75?"Щётки и вода":"Сушка")+" · "+Math.floor(u*100)+"%";if(own?.g){q.d??=own.g.value;own.g.value=q.d*(1-u)}run=()=>{I.wash49=null;ne.town.turn(0,0)};if(u>=1){H.pts=Math.max(0,H.pts-t.price);City53.sale("w",t.price);fe();jn("Машина чистая · −"+t.price,2);I.wash49=null;I.clean49=t;ne.town.turn(0,0)}}
      else if(I.clean49!==t){label=H.pts<t.price?"Мойка · нужно "+rub51(t.price):slow?t.label:"Мойка · остановись внутри";run=()=>{if(H.pts>=t.price&&Math.abs(F.vf)<1)I.wash49={t:0}}}
    }else{
      I.clean49=null;const b=bag(),use=(k,f,n)=>()=>{if((b[k]|0)<1)return;b[k]--;f();fe();jn(n,1.6)};
      if(!busy&&F.hp<55&&b.kit>0&&slow){label="Ремкомплект · "+b.kit;run=use("kit",()=>F.setHp(70),"Машина починена до 70 %")}
      else if(!busy&&F.nitro<.06&&b.n2o>0){label="Баллон нитро · "+b.n2o;run=use("n2o",()=>{F.nitro=1},"Нитро полное")}
      else if(!busy&&H.fuel43&&I.litres<8&&b.can>0&&slow){label="Канистра · "+b.can;run=use("can",()=>{I.litres=Math.min(50,I.litres+20)},"Долито 20 л")}
    }
    if(!label)return false;
    I.service43=null;I.offer43={code:t?.code||"bag",label,run};sr43.hidden=!!Foot.on;if(act43.textContent!==label)act43.textContent=label;return true;
  }
  function service(dt){
    const p=ne.stops.find(q=>(q.kind==="f"||q.kind==="g")&&Math.hypot(q.x-F.x,q.z-F.z)<12);
    const fuel=H.fuel43;
    if(fuel){
      I.litres??=50;
      I.litres=Math.max(0,I.litres-Math.abs(F.vf)*dt*(.00013+(F.boost?.0004:0)));
      if(I.litres<.01&&F.vf>5)F.vx*=Math.exp(-dt),F.vz*=Math.exp(-dt);
    }
    const busy49=!W("#jhold").hidden||!W("#wmap").hidden||!W("#pause").hidden;
    Tune.near(!busy49&&(p?.kind==="g"||/^(shop|tune)$/.test(ne.town?.serve?.(F.x,F.z)?.code||"")));if(Tune.on){sr43.hidden=true;return}
    if((!p||I.done33===p)&&town49(dt,busy49)){if(!p)I.done33=null;return}
    if(!p||I.done33===p||!W("#jhold").hidden||!W("#wmap").hidden||!W("#pause").hidden){
      if(!p)I.done33=null;
      I.offer43=I.service43=null;sr43.hidden=true;return;
    }
    const site=p.site,x=(F.x-p.x)*Math.cos(site.a)-(F.z-p.z)*Math.sin(site.a);
    const code=p.kind==="f"?"fuel":x<-1.9?"fix":"wash", label=code==="fuel"?(fuel?"Заправить бак и нитро":"Заправить нитро"):code==="fix"?"Ремонт":"Мойка";
    sr43.hidden=false;I.offer43={code,label};
    const a=I.service43;
    let txt=label;
    if(a){
      if(Math.abs(F.vf)>1)txt="Остановка · отменить";
      else{
        a.t+=dt;
        const u=Math.min(1,a.t/(a.code==="wash"?5:3));
        txt=(a.code==="wash"?(u<.35?"Пена":u<.8?"Ополаскивание":"Сушка"):a.label)+" · "+Math.floor(u*100)+"% ×";
        const own=F.mesh.userData.own;
        if(a.code==="wash"&&own?.g){a.dirt??=own.g.value;own.g.value=a.dirt*(1-u)}
        if(u>=1){
          if(a.code==="fuel"){I.litres=50;F.nitro=1}
          if(a.code==="fix"){
            F.setHp(100);F.lost=0;
            for(const q of Object.values(F.mesh.userData.parts||{}))if(q?.isObject3D)q.visible=true;
            for(const d of own?.d?.value||[])d.set(0,0,0,0);
          }
          jn(a.label+" · готово",2);I.done33=p;I.service43=null;sr43.hidden=true
        }
      }
    }
    if(act43.textContent!==txt)act43.textContent=txt;
  }
  // ---------- большая карта
  let page = 0, scale = 1;
  const SZ = 1440, WS = () => (page < 0 ? 16000 : 980), P = (x) => SZ / 2 - (x * SZ) / 980;
  const loaded = (t) => (ne.T.id === t ? ne : queue29.get(t)) || null;
  function paint(t) {
    if (t < 0) return bigPaint();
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
      ((q.lineWidth = width * 1.7), (q.strokeStyle = col), (q.lineJoin = q.lineCap = "round"), q.stroke());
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
      const roads = w.alts.map((a) => Array.from(a.px, (x, i) => [x, a.pz[i]])), loop = Array.from(w.px, (x, i) => [x, w.pz[i]]);roads.push(...(w.streets43||[]));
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
  // вид карты: центр в метрах мира и точек экрана на метр
  const view = { x: 0, z: 0, k: 0 }, cvm = W("#wmc");
  let pick = null, filt = "", mw = 0, mh = 0, dpr = 1;
  const K0 = () => Math.min(mw, mh) / WS(), mx = (x) => mw / 2 - (x - view.x) * view.k, my = (z) => mh / 2 - (z - view.z) * view.k;
  function aim(k = view.k) {
    view.k = Lt(k || K0(), K0(), K0() * (page < 0 ? 44 : 7));
    const a = Math.max(0, WS() / 2 - mw / 2 / view.k), b = Math.max(0, WS() / 2 - mh / 2 / view.k);
    view.x = Lt(view.x, -a, a);
    view.z = Lt(view.z, -b, b);
  }
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = cvm.clientWidth || 400, h = cvm.clientHeight || 300;
    if (w !== mw || h !== mh) ((mw = w), (mh = h), (cvm.width = w * dpr), (cvm.height = h * dpr), aim(view.k));
  }
  const keyOf = (s) => s.kind || (s.n === "Депо" ? "d" : "p");
  const ICON = { f: "M-3.5 5V-4.500h5V5M-4.500 5h7M1.500-1h1.500v4.500q1.500 1 1.500-1V-2l-2-2", g: "M-4.500 4.500 1-1M1.500-4.500a3 3 0 1 0 3 3l-2 1-1.500-1.500z", v: "M-5 5V-1l5-4 5 4v6zM-1.500 5V1.500h3V5", o: "M-5.500 0Q0-5.500 5.500 0 0 5.500-5.500 0zM-1.300 0a1.300 1.300 0 1 0 2.600 0 1.300 1.300 0 1 0-2.600 0", d: "M-5 5V-2l5-3 5 3v7M-2.500 5V.500h5V5", p: "M-2.500 5.500v-10h6l-1.500 2.500 1.500 2.500h-6" };
  function draw() {
    size();
    const q = cvm.getContext("2d"), m = paint(page), t = page;
    q.setTransform(dpr, 0, 0, dpr, 0, 0);
    q.fillStyle = "#0b0e13";
    q.fillRect(0, 0, mw, mh);
    const e = WS() * view.k;
    q.imageSmoothingQuality = "high";
    q.drawImage(m, mx(WS() / 2), my(WS() / 2), e, e);
    t < 0 && bigRoads(q, mx, my, view.k);
    if (route && t === I.track) {
      const way = (w, c) => { q.beginPath(); route.n.slice(near).forEach(([x, z], i) => q[i ? "lineTo" : "moveTo"](mx(x), my(z))); ((q.lineWidth = w), (q.strokeStyle = c), (q.lineJoin = q.lineCap = "round"), q.stroke()); };
      way(8, "#0b0e13");
      way(5, "#3d9bff");
    }
    q.textAlign = "center";
    q.textBaseline = "middle";
    const v = t === I.track ? ne.stops.map((p) => p.hit) : I.visits29?.[t];
    (m.stops || []).forEach((s, i) => {
      if (filt && keyOf(s) !== filt) return;
      const x = mx(s.x), y = my(s.z), on = pick && pick.n === s.n;
      ((q.fillStyle = on ? "#e0202f" : "#0b0e13"), (q.strokeStyle = v?.[i] || on ? "#ffffff" : "#ffffff73"), (q.lineWidth = 1.5), q.beginPath(), q.arc(x, y, on ? 15 : 13, 0, 7), q.fill(), q.stroke());
      q.save();
      q.translate(x, y);
      ((q.strokeStyle = "#fff"), (q.lineWidth = 1.5), (q.lineJoin = q.lineCap = "round"), q.stroke(new Path2D(ICON[keyOf(s)])));
      q.restore();
      if (view.k > K0() * 1.7 || on) ((q.font = "600 12.5px M42, sans-serif"), (q.lineWidth = 4), (q.strokeStyle = "#0b0e13d0"), q.strokeText(s.n, x, y + 23), (q.fillStyle = "#fff"), q.fillText(s.n, x, y + 23));
    });
    // выезды в соседние регионы
    if (t >= 0) for (const d of [1, -1]) {
      const s = Fe[adj29(t, d)].name, x = Lt(mx(d * 484), 12, mw - 12), y = Lt(my(0), 30, mh - 30);
      ((q.font = "600 12.5px M42, sans-serif"), (q.textAlign = d > 0 ? "left" : "right"), (q.lineWidth = 4), (q.strokeStyle = "#0b0e13d0"), (q.fillStyle = "#fff"));
      const l = d > 0 ? "‹ " + s : s + " ›";
      (q.strokeText(l, x, y - 18), q.fillText(l, x, y - 18));
    }
    const pin = (g, col) => { const x = mx(g.x), y = my(g.z); ((q.fillStyle = col), (q.strokeStyle = "#fff"), (q.lineWidth = 2), q.beginPath(), q.moveTo(x, y), q.bezierCurveTo(x - 14, y - 14, x - 10, y - 29, x, y - 29), q.bezierCurveTo(x + 10, y - 29, x + 14, y - 14, x, y), q.fill(), q.stroke(), (q.fillStyle = "#fff"), q.beginPath(), q.arc(x, y - 18, 3.5, 0, 7), q.fill()); };
    const g = I.goal33;
    if (g?.t === t) pin(g, "#e0202f");
    if (pick && pick.own && pick.t === t) pin(pick, "#0b0e13");
    if (I.online) for (const r of Qn.values()) if (!r.car.left && t === I.track) ((q.fillStyle = r.car.color || "#fff"), (q.strokeStyle = "#fff"), (q.lineWidth = 2), q.beginPath(), q.arc(mx(r.car.x), my(r.car.z), 7, 0, 7), q.fill(), q.stroke(), (q.textAlign = "center"), (q.font = "600 12px M42, sans-serif"), (q.lineWidth = 4), (q.strokeStyle = "#0b0e13d0"), q.strokeText(r.car.name || "", mx(r.car.x), my(r.car.z) - 15), (q.fillStyle = "#fff"), q.fillText(r.car.name || "", mx(r.car.x), my(r.car.z) - 15));
    if (t === I.track) {
      q.save();
      q.translate(mx(Me().x), my(Me().z));
      q.rotate(-Me().yaw);
      ((q.fillStyle = "#fff"), (q.strokeStyle = "#0b0e13"), (q.lineWidth = 2.5), q.beginPath(), q.moveTo(0, -13), q.lineTo(9, 10), q.lineTo(0, 5), q.lineTo(-9, 10), q.closePath(), q.stroke(), q.fill(), q.restore());
    }
    pe("#wmn", Fe[t].name);
    const gl = g ? g.n + (g.t !== I.track ? ", " + Fe[g.t].name : "") + (route ? " · " + (route.h ? "≈ " : "") + dist(left()) : "") : m.full ? "Выбери место или точку на дороге" : "Выбери точку. Места появятся, когда приедешь в регион";
    pe("#wmt", gl);
    W("#wmd").hidden = !g || !!g.job;
    pe("#wmk", `Найдено мест: ${((I.visits29 ||= {}), (I.visits29[I.track] = ne.stops.map((p) => !!p.hit)), count())} из ${ne.big ? ne.stops.length : Fe.length * 9} · проехал ${((I.km28 || 0) / 1000).toFixed(1).replace(".", ",")} км`);
    W("#wmr").replaceChildren(
      ...(ne.big ? [] : Fe).map((f, i) => {
        const b = ee("button", "", f.name);
        b.setAttribute("aria-pressed", String(i === t));
        i === I.track && b.classList.add("here");
        b.onclick = () => { page = i; i === I.track ? ((view.x = Me().x), (view.z = Me().z)) : ((view.x = view.z = 0), (view.k = K0())); aim(); choose(null); };
        return b;
      }),
    );
  }
  // снимок места: один кадр игры с хорошей точки
  const shots = new Map();
  function photo(s) {
    const key = page + s.n;
    if (shots.has(key) || page !== I.track) return shots.get(key) || null;
    const st = ne.stops.find((q) => q.n === s.n);
    if (!st || (ne.big && Math.hypot(st.x - F.x, st.z - F.z) > 500)) return null;
    const cam = Xt.clone(), r = st.site ? st.site.r : 8, a = (st.site ? st.site.a : Math.atan2(st.x, st.z) + 0.65) + 0.55, d = Math.min(r * 1.15 + 11, 62), y = ne.h(st.x, st.z), x = st.x + Math.sin(a) * d, z = st.z + Math.cos(a) * d;
    cam.position.set(x, Math.max(y + 4 + r * 0.2, ne.h(x, z) + 2.5), z);
    cam.lookAt(st.x, y + 2 + r * 0.06, st.z);
    cam.fov = 52;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const c = document.createElement("canvas"), src = he.domElement;
    ((c.width = 320), (c.height = 150));
    try {
      he.render(te, cam);
      const h = Math.min(src.height, (src.width * 150) / 320), w = (h * 320) / 150;
      c.getContext("2d").drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 320, 150);
    } catch { return null; }
    shots.size > 20 && shots.clear();
    shots.set(key, c);
    return c;
  }
  const away = (q) => {
    if (q.t !== I.track) return Fe[q.t].name;
    const g = net(ne), p = path(g, closest(g, Me().x, Me().z)[0], closest(g, q.x, q.z)[0]);
    if (!p) return "";
    let d = 0;
    for (let i = 1; i < p.length; i++) d += Math.hypot(g.X[p[i]] - g.X[p[i - 1]], g.Z[p[i]] - g.Z[p[i - 1]]);
    return dist(d) + " по дороге";
  };
  function choose(q) {
    pick = q;
    const el = W("#wpl");
    el.hidden = !q;
    if (q) {
      pe("#wpl b", q.n);
      pe("#wpl span", away(q));
      const c = q.own ? null : photo(q);
      W("#wpl i").replaceChildren(...(c ? [c] : []));
      W("#wpl i").hidden = !c;
      if (my(q.z) > mh - 96 || mx(q.x) < 20 || mx(q.x) > mw - 70 || my(q.z) < 66) ((view.x = q.x), (view.z = q.z), aim(Math.max(view.k, K0() * 1.8)), (view.z = q.z - 30 / view.k));
    }
    draw();
  }
  W("#wpg").onclick = () => { if (!pick) return; const { t, x, z, n } = pick; goal({ t, x, z, n }); choose(null); };
  W("#wpx").onclick = () => choose(null);
  [["", "Все"], ["f", "Заправка"], ["g", "Мастерская"], ["v", "Посёлки"], ["o", "Смотровая"], ["s", "Магазины"], ["w", "Мойка"], ["p", "Посты"]].forEach(([k, n]) => {
    const b = ee("button", "", n);
    b.type = "button";
    b.setAttribute("aria-pressed", String(!k));
    b.onclick = () => { filt = k; [...W("#wmf").children].forEach((c) => c.setAttribute("aria-pressed", String(c === b))); draw(); };
    W("#wmf").append(b);
  });
  function open() {
    if (!I?.tour) return;
    page = I.track;
    fs || I.online || sa();
    W("#pause").hidden = !0;
    W("#wmap").hidden = !1;
    pick = null;
    W("#wpl").hidden = !0;
    size();
    ((view.x = Me().x), (view.z = Me().z), aim(K0() * (page < 0 ? 5 : 1.8)));
    draw();
  }
  function close() {
    W("#wmap").hidden = !0;
    if (fs && en === "race") ((W("#pause").hidden = !1), sa());
  }
  // палец двигает, два пальца приближают, короткое касание выбирает
  const at = (e) => { const r = cvm.getBoundingClientRect(); return Di ? [((e.clientY - r.top) / r.height) * mw, (1 - (e.clientX - r.left) / r.width) * mh] : [((e.clientX - r.left) / r.width) * mw, ((e.clientY - r.top) / r.height) * mh]; };
  const fingers = new Map();
  let moved = 0, gap = 0, due = 0;
  const soon = () => { due || (due = setTimeout(() => { due = 0; W("#wmap").hidden || draw(); }, 24)); };
  const zoom = (f, x = mw / 2, y = mh / 2) => { const X = view.x - (x - mw / 2) / view.k, Z = view.z - (y - mh / 2) / view.k; aim(view.k * f); view.x = X + (x - mw / 2) / view.k; view.z = Z + (y - mh / 2) / view.k; aim(); soon(); };
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cvm.onpointerdown = (e) => { fingers.set(e.pointerId, at(e)); try { cvm.setPointerCapture(e.pointerId); } catch {} if (fingers.size === 1) moved = 0; else if (fingers.size === 2) ((gap = spread()), (moved = 99)); };
  cvm.onpointermove = (e) => {
    const a = fingers.get(e.pointerId);
    if (!a) return;
    const b = at(e);
    fingers.set(e.pointerId, b);
    if (fingers.size === 1) {
      moved += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (moved > 7) ((view.x += (b[0] - a[0]) / view.k), (view.z += (b[1] - a[1]) / view.k), aim(), soon());
    } else if (fingers.size === 2) { const d = spread(), c = [...fingers.values()]; gap > 10 && zoom(d / gap, (c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2); gap = d; }
  };
  cvm.onpointercancel = (e) => fingers.delete(e.pointerId);
  cvm.onpointerup = (e) => { const a = fingers.get(e.pointerId); fingers.delete(e.pointerId); a && !fingers.size && moved <= 7 && tap(...at(e)); };
  cvm.addEventListener("wheel", (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...at(e)); }, { passive: !1 });
  W("#wzi").onclick = () => zoom(1.5);
  W("#wzo").onclick = () => zoom(1 / 1.5);
  W("#wzm").onclick = () => { page = I.track; view.x = Me().x; view.z = Me().z; aim(K0() * (page < 0 ? 12 : 2.4)); choose(null); };
  function tap(px, py) {
    const x = view.x - (px - mw / 2) / view.k, z = view.z - (py - mh / 2) / view.k, m = paint(page);
    let best = null, d = 24 / view.k;
    for (const s of m.stops || []) {
      if (filt && keyOf(s) !== filt) continue;
      const q = Math.hypot(s.x - x, s.z - z);
      q < d && ((d = q), (best = s));
    }
    if (best) return choose({ t: page, x: best.x, z: best.z, n: best.n });
    // своя метка ставится на ближайшую дорогу
    const w = loaded(page);
    let p = null, k = 1e9;
    if (w) {
      const g = net(w), [i, q] = closest(g, x, z);
      ((p = [g.X[i], g.Z[i]]), (k = q));
    } else for (const q of m.loop || []) Math.hypot(q[0] - x, q[1] - z) < k && ((k = Math.hypot(q[0] - x, q[1] - z)), (p = q));
    if (!p || k > (page < 0 ? Math.max(60, 34 / view.k) : 60) || (page >= 0 && Math.abs(p[0]) > 440)) return choose(null);
    choose({ t: page, x: +p[0].toFixed(1), z: +p[1].toFixed(1), n: "Моя метка", own: 1 });
  }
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
  return { dist, choose, zoom, view, step, begin, save, goal, plan, pins, off, open, close, count, net, path, closest, get route() { return route; }, get near() { return near; }, left };
})();
window.__roam = Roam;
