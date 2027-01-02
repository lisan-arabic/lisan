// ---------- Эталонная машина: полноценная модель вместо собранного из секций кузова.
// Модель своя: поверхности, раскрой панелей, салон и механика строятся программой tools/cars/studio,
// данные готовит tools/cars/pack.mjs: наборы 0 гараж, 1 своя машина в заезде, 2 соперники.
// плоское кольцо для надписи на шине
const Ru0 = function (a, b, n) {
  const g = new Ce(), p = [], u = [], m = [], x = [];
  for (let i = 0; i <= n; i++)
    for (const r of [a, b]) {
      const t = (i / n) * Math.PI * 2;
      (p.push(Math.cos(t) * r, Math.sin(t) * r, 0), u.push(0.5 + (Math.cos(t) * r) / (2 * b), 0.5 + (Math.sin(t) * r) / (2 * b)), m.push(0, 0, 1));
      i && r === a && x.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
  g.setAttribute("position", new se(p, 3));
  g.setAttribute("normal", new se(m, 3));
  g.setAttribute("uv", new se(u, 2));
  g.setIndex(x);
  return g;
};
const Hero = (() => {
  let garage = 0;
  // машины из мастерской: 10 «Комета» (в ней же общий салон), остальные берут у неё салон и общий набор колёс
  const BASE = 10, CARS = {}, BIN = { 10: "@@ASSET_20.bin@@", wheels: "@@ASSET_c-wheels.bin@@", 8: "@@ASSET_c-grom.bin@@", /*NEW*/0: "@@ASSET_c-bars.bin@@", 1: "@@ASSET_c-buran.bin@@", 2: "@@ASSET_c-strizh.bin@@", 3: "@@ASSET_c-molniya.bin@@", 4: "@@ASSET_c-medved.bin@@", 5: "@@ASSET_c-titan.bin@@", 6: "@@ASSET_c-iskra.bin@@", 7: "@@ASSET_c-putnik.bin@@", 9: "@@ASSET_c-vihr.bin@@", 11: "@@ASSET_c-sapsan.bin@@", 12: "@@ASSET_c-orlan.bin@@", 13: "@@ASSET_c-kochevnik.bin@@"/*END*/ },
    BASEMETA = { wheel: { wb: 1.358, r: 0.36, xF: 0.84, xR: 0.84 }, off: [0, 0, 0], plate: [0, 0.452, -2.313],
      // двери поднимаются вверх и чуть наружу, капот петлями к стеклу, крышка мотора к крыше
      swing: { doorL: { x: 1.02, z: -0.3 }, doorR: { x: 1.02, z: 0.3 }, hood: { x: -0.8 }, hatch: { x: 0.72 } } };
  const warm = [];
  const un64 = (b) => { const t = atob(b), z = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) z[i] = t.charCodeAt(i); return z; };
  // модели сжаты форматом 3 (tools/cars/studio/mesh3.py): точки общие для трёх подробностей,
  // новая точка угадывается по соседнему треугольнику, в файле только поправка
  async function read(b64) {
    const raw = new Uint8Array(await new Response(new Blob([un64(b64)]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    const n = new DataView(raw.buffer).getUint32(0, !0),
      head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), G = head.parts, nl = head.nl, NP = G.length;
    head.f = head.old ? 1 : 2;
    // где лежат потоки каждой подробности: сначала дальняя
    const at = [], all = G.map(() => 0);
    let end = 4 + n;
    for (let s = 0; s < nl; s++) {
      const o = { sy: [], sh: [], ax: [], ah: [], po: [], ph: [], no: [], nh: [], co: [] }, run = (k, f) => G.forEach((g, i) => { const c = g[5]; (o[k][i] = end), (end += f(c[s * 3], c[s * 3 + 1], c[s * 3 + 2], g[4])); });
      (run("sy", (v, t) => t), run("sh", (v, t) => t), run("ax", (v, t, a) => a), run("ah", (v, t, a) => a), run("po", (v) => v * 3), run("ph", (v) => v * 3));
      (run("no", (v) => v * 2), run("nh", (v, t, a, f) => (f & 1 ? v * 2 : 0)), run("co", (v, t, a, f) => (f & 2 ? v * 3 : 0)));
      (at.push(o), G.forEach((g, i) => (all[i] += g[5][s * 3])));
    }
    const back = (v) => (v >>> 1) ^ -(v & 1);
    const make = (li) => {
      const out = [];
      for (let gi = 0; gi < NP; gi++) {
        const [g, ks, zone, mir, fl, cnt] = G[gi], k = typeof ks === "string" ? ks : ks[li], top = nl - 1 - li, I = cnt[top * 3 + 1];
        if (!k || !I) continue;
        const nf = fl & 2 ? 8 : 5, W = new Int32Array(all[gi] * nf), X = new Uint32Array(I);
        let own = 0, last = -1;
        for (let s = 0; s <= top; s++) {
          const o = at[s], V = cnt[s * 3], n3 = cnt[s * 3 + 1], fin = fl & 1, sy = o.sy[gi], sh = o.sh[gi], ax = o.ax[gi], ah = o.ah[gi], po = o.po[gi], ph = o.ph[gi], no = o.no[gi], nh = o.nh[gi], co = o.co[gi];
          if (!n3) continue;
          const A = !s ? null : new Uint32Array(V + cnt[s * 3 + 2]), T = s === top ? X : new Uint32Array(n3);
          let an = 0, lo = 0, ak = 0, r = 0;
          for (let q = 0; q < n3; q++) {
            const y = raw[sy + q] | (raw[sh + q] << 8);
            let v;
            if (y > 1) { v = A ? A[an - y + 1] : an - y + 1; T[q] = v; continue; }
            if (y) { lo += back(raw[ax + ak] | (raw[ah + ak] << 8)); ak++; v = lo; }
            else {
              v = own++;
              const j = q % 3, w = v * nf;
              if (j === 2) {
                const a = T[q - 2], b = T[q - 1], fa = a * nf, fb = b * nf;
                for (let e = 0; e < nf; e++) W[w + e] = (W[fa + e] + W[fb + e]) >> 1;
                if (q > 4) {
                  const p = T[q - 5], u = T[q - 4], t = T[q - 3];
                  if ((a === p || a === u || a === t) && (b === p || b === u || b === t)) { const c = (p !== a && p !== b ? p : u !== a && u !== b ? u : t) * nf; for (let e = 0; e < 3; e++) W[w + e] = W[fa + e] + W[fb + e] - W[c + e]; }
                }
              } else { const c = j ? T[q - 1] : r ? last : -1; if (c >= 0) for (let e = 0; e < nf; e++) W[w + e] = W[c * nf + e]; }
              for (let e = 0; e < 3; e++) W[w + e] = ((W[w + e] + back(raw[po + e * V + r] | (raw[ph + e * V + r] << 8))) << 16) >> 16;
              for (let e = 0; e < 2; e++) W[w + 3 + e] += back(raw[no + e * V + r] | (fin ? raw[nh + e * V + r] << 8 : 0));
              for (let e = 5; e < nf; e++) W[w + e] += back(raw[co + (e - 5) * V + r]);
              (r++, (last = v));
            }
            (A && (A[an] = v), an++, (T[q] = v));
          }
        }
        const P = new Float32Array(own * 3), N = new Float32Array(own * 3), L = fl & 2 ? new Float32Array(own * 3) : null, Q = fl & 1 ? 600 : 63;
        for (let i = 0, w = 0, e = 0; i < own; i++, w += nf, e += 3) {
          ((P[e] = W[w] / head.q), (P[e + 1] = W[w + 1] / head.q), (P[e + 2] = W[w + 2] / head.q));
          let x = W[w + 3] / Q, y = W[w + 4] / Q;
          const z = 1 - Math.abs(x) - Math.abs(y), t = z < 0 ? -z : 0;
          ((x += x >= 0 ? -t : t), (y += y >= 0 ? -t : t));
          const l = 127 / Math.sqrt(x * x + y * y + z * z);
          ((N[e] = x * l), (N[e + 1] = y * l), (N[e + 2] = z * l));
          if (L) for (let c = 0; c < 3; c++) L[e + c] = (W[w + 5 + c] / 63) ** 2;
        }
        const o = { g, k, zone, P, N, C: L, X };
        // v.<место>.<номер>[.<петля>][:<кузова>]
        if (head.f === 2 && g.startsWith("v.")) { const [w, on] = g.split(":"), [, sl, n, hg] = w.split("."); ((o.sl = +sl), (o.n = +n), (o.on = on && on.split(",").map(Number)), (o.g = hg || "body")); }
        out.push(o);
        if (mir) {
          const P2 = P.slice(), N2 = N.slice(), X2 = new Uint32Array(I);
          for (let i = 0; i < P2.length; i += 3) ((P2[i] = -P2[i]), (N2[i] = -N2[i]));
          for (let i = 0; i < I; i += 3) ((X2[i] = X[i]), (X2[i + 1] = X[i + 2]), (X2[i + 2] = X[i + 1]));
          out.push({ ...o, g: o.g === "doorL" ? "doorR" : o.g, P: P2, N: N2, X: X2 });
        }
      }
      return out;
    };
    // в памяти держим разобранными только последние: остальные лежат сжатыми числами
    head.lods = {};
    for (const li of [0, 1, 2]) Object.defineProperty(head.lods, li, { get() {
      const key = head, hit = warm.find((w) => w.key === key && w.li === li);
      if (hit) { warm.splice(warm.indexOf(hit), 1); warm.push(hit); return hit.v; }
      const v = make(li);
      warm.push({ key, li, v });
      while (warm.length > 14) warm.shift();
      return v;
    } });
    return head;
  }
  async function load() {
    if (CARS[BASE]) return;
    const ids = Object.keys(BIN), got = await Promise.all(ids.map((k) => read(BIN[k])));
    ids.forEach((k, i) => (CARS[k] = got[i], (BIN[k] = 0)));
    CARS[BASE].meta = BASEMETA;
    for (const k of ids) if (k !== "wheels") { const w = CARS[k].meta.wheel; const q = Qe[k]; q.lift && ((q.big = 1), (q.lift = 0)); Object.assign(q, { wb: w.wb, w: w.xF, wr: w.r }); }
    hands();
  }
  // кузов: только те варианты, что построены для этой машины
  const sty = (id) => CARS[id]?.meta?.sty || [0], body = (id, look) => (sty(id).includes(look?.[5] | 0) ? look[5] | 0 : 0);
  const ready = (id) => !!CARS[BASE] && !!CARS[id] && id !== "wheels", hands = () => {};
  // детали машины: свой кузов, общий салон со сдвигом, мотор, выбранный тюнинг
  const INNER = /^(cab|cabm|steer|pedG|pedB|lever|nbtn)$/, RIMS = [null, 6, 5, null, 1, 2, 0, 3];
  const motor = (id) => (Nn0 === +id ? engNo(id) : 0);
  let Nn0 = -1;
  const box3 = (ps) => { const b = [9, 9, 9, -9, -9, -9]; for (const p of ps) for (let i = 0; i < p.P.length; i++) { const q = i % 3; (b[q] = Math.min(b[q], p.P[i]), b[q + 3] = Math.max(b[q + 3], p.P[i])); } return b; };
  function parts(id, lod, look, eng) {
    const c = CARS[id], all = CARS[BASE];
    if (+id === BASE) return c.lods[lod].filter((p) => eng || p.g !== "eng" || lod === 2);
    const out = [];
    const st = body(id, look);
    for (const p of c.lods[lod]) {
      if (p.sl) { const w = p.sl === 5 ? st : p.sl === 7 && look[7] === 3 ? 0 : look[p.sl] | 0; if (w !== p.n || (p.on && !p.on.includes(st))) continue; out.push({ ...p, v: String(p.sl) }); }
      else if (p.g.startsWith("v.")) { const [, sl, n] = p.g.split("."); if ((look[sl] | 0) !== +n) continue; out.push({ ...p, v: sl }); }
      else out.push(p);
    }
    for (const p of all.lods[lod]) {
      if (INNER.test(p.g)) out.push({ ...p, off: c.meta.off, zone: p.zone || "cab", C: p.g === "cabm" && p.k === "chrome" ? p.C.map((v) => v * 0.3) : p.C });
      else if (eng && p.g === "eng" && c.meta.eng) {
        if (c.f !== 2) out.push({ ...p, off: c.meta.eng, turn: 1, g: "body" });
        else if (!motor(id)) { // заводской мотор встаёт серединой в свой отсек
          const [ex, ey, ez, mid, room] = c.meta.eng, b = (all.engBox ||= box3(all.lods[0].filter((q) => q.g === "eng"))), k = mid ? 1 : -1, sc = room ? Math.min(1, room[0] / (b[3] - b[0]), room[1] / (b[4] - b[1]), room[2] / (b[5] - b[2])) : 1;
          out.push({ ...p, sc, off: [ex - (k * sc * (b[0] + b[3])) / 2, ey - sc * b[1], ez - (k * sc * (b[2] + b[5])) / 2], turn: mid ? 0 : 1, g: "body" });
        }
      }
    }
    return out;
  }
  // одна сетка из нескольких частей; cut оставляет только одну сторону
  function geo(list, { color, at = [0, 0, 0], cut = 0, mix = 0, band = 0, by = 0, sill = 0, wide = 0.86, low = 0.72, dz = 0 } = {}) {
    let V = 0, I = 0;
    for (const p of list) ((V += p.P.length), (I += p.X.length));
    const pos = new Float32Array(V), nor = new Float32Array(V), col = color && new Float32Array(V), ix = [];
    let o = 0;
    for (const p of list) {
      const sx = p.turn ? [-1, 1, -1] : [1, 1, 1], of = p.off || [0, 0, 0], ks = p.sc || 1;
      for (let i = 0; i < p.P.length; i++) ((pos[o + i] = p.P[i] * sx[i % 3] * ks + of[i % 3] - at[i % 3]), (nor[o + i] = (p.N[i] / 127) * sx[i % 3]), col && (col[o + i] = mix && TONE[p.k] ? TONE[p.k][i % 3] * (p.C ? p.C[i] : 1) : p.C ? p.C[i] : 0.02));
      for (let i = 0; i < p.X.length; i += 3) {
        if (cut && p.P[p.X[i] * 3] * cut < 0) continue;
        // band: 1 только верх кабины (крыша, потолок), -1 всё остальное
        if (band) { const a = p.X[i] * 3, b = p.X[i + 1] * 3, c = p.X[i + 2] * 3, oy = p.off ? p.off[1] : 0, y = (p.P[a + 1] + p.P[b + 1] + p.P[c + 1]) / 3 + oy; const z = p.P[a + 2] + (p.off ? p.off[2] : 0), top = (y > by && Math.abs(z - dz) < 1.5) || (sill && p.zone === "cab" && p.g === "body" && /^(alc|soft|leather)$/.test(p.k) && z > 0.3 + dz && y > low && Math.abs(p.P[a]) > 0.3) || (sill && y > sill && z < 0.97 + dz && z > -1.3 + dz && (p.zone !== "cab" || p.k === "alc" && p.g === "body") && !(p.g === "doorL" && p.zone === "cab") && (Math.abs(p.P[a]) < wide || y > sill + 0.03)) || (sill > 0.81 && Math.abs(p.P[a]) > 1 && y > sill - 0.2 && p.zone !== "cab"); if (top !== band > 0) continue; }
        ix.push(p.X[i] + o / 3, p.X[i + 1] + o / 3, p.X[i + 2] + o / 3);
      }
      o += p.P.length;
    }
    const g = new Ce();
    g.setAttribute("position", new De(pos, 3));
    g.setAttribute("normal", new De(nor, 3));
    col && g.setAttribute("color", new De(col, 3));
    g.setIndex(ix);
    return g;
  }
  // всё непрозрачное одной сеткой: цвет, шероховатость и металл лежат в вершинах
  const UBER = { soft: [0.62, 0], metal: [0.36, 0.85], chrome: [0.08, 1], alu: [0.3, 1], alc: [0.95, 0], leather: [0.48, 0], tyre: [0.92, 0], paint2: [0.3, 0.3, [0.02, 0.021, 0.024]], rim: [0.28, 0.75], disc: [0.32, 0.95, [0.27, 0.28, 0.29]], caliper: [0.3, 0.2], mesh: [0.5, 0.4, [0.006, 0.006, 0.007]], dash: [0.12, 0, [0.004, 0.004, 0.005]], screen: [0.12, 0, [0.004, 0.006, 0.01]], optic: [0.05, 0.6, [0.2, 0.33, 0.55]], roof: [0.25, 0.2], hoodp: [0.3, 0.3, [0.02, 0.021, 0.024]], ambient: [0.6, 0] };
  function uber(list, M, opt = {}) {
    const g = geo(list, { ...opt, color: 1 }), c = g.attributes.color.array, rm = new Uint8Array((c.length / 3) * 2), marks = [];
    let o = 0;
    for (const p of list) {
      const u = UBER[p.k] || UBER.soft, n = p.P.length / 3, tint = u[2] || (p.k === "rim" || p.k === "caliper" || p.k === "roof" ? M[p.k].color.toArray() : null);
      marks.push([p.k, o, n]);
      for (let i = o; i < o + n; i++) {
        rm[i * 2] = u[0] * 255; rm[i * 2 + 1] = u[1] * 255;
        if (tint) for (let q = 0; q < 3; q++) c[i * 3 + q] = tint[q] * (p.C ? p.C[(i - o) * 3 + q] : 1);
      }
      o += n;
    }
    g.setAttribute("rm", new De(rm, 2, !0));
    g.userData.marks = marks;
    return g;
  }
  const TONE = { accent: [0.2, 0.012, 0.008], rim: [0.03, 0.03, 0.033], disc: [0.2, 0.2, 0.21], caliper: [0.5, 0.02, 0.01], dash: [0.01, 0.01, 0.01], plate: [0.02, 0.02, 0.02], paint2: [0.012, 0.012, 0.014], head: [0.8, 0.85, 1], stop: [0.3, 0.01, 0.01], turn: [0.3, 0.12, 0.01] };
  const COL = ["soft", "metal", "chrome", "alu", "alc", "leather", "tyre", "ambient", "paint2", "rim", "disc", "caliper"],
    hot = { value: 0 };

  function mats(hero) {
    const noise = (r) => {
      r.vertexShader = r.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO,vON;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;vON=normal;");
      r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO,vON;" + Or);
    };
    return {
      // карбон: переплетение нитей считается из координат кузова
      carbon: Fn(new dl({ vertexColors: !0, color: "#ffffff", roughness: 0.34, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.72 }), (r) => {
        noise(r);
        r.fragmentShader = r.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float cw=0.;{vec3 w=abs(vON);vec2 p=(w.y>w.x&&w.y>w.z?vO.xz:w.x>w.z?vO.zy:vO.xy)*210.;vec2 c=floor(p),f=fract(p);float s=mod(c.x+c.y,4.);float warp=step(s,1.5);float a=warp>.5?f.x:f.y,sh=.45+.55*sin(a*3.1416);
 float fade=1.-smoothstep(.25,.8,max(fwidth(p.x),fwidth(p.y)));cw=(warp-.5)*fade;diffuseColor.rgb=vec3(.021,.022,.025)*mix(1.,(warp>.5?1.55:.6)*sh,fade)*vColor;}`,
        ).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+cw*.22,.1,1.);").replace("#include <opaque_fragment>", "outgoingLight*=mix(.12,1.,smoothstep(.1,.95,vColor.g));\n#include <opaque_fragment>");
      }, "h-carbon"),
      soft: Fn(new ye({ vertexColors: !0, roughness: 0.62, side: Ge }), (r) => {
        noise(r);
        // зерно кожи и пластика
        r.fragmentShader = r.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{float nr=1.-smoothstep(.0006,.003,length(fwidth(vO)));if(nr>.01)normal=normalize(normal+(vec3(vN(vO*420.),vN(vO*420.+5.),vN(vO*420.+9.))-.5)*.3*nr);}").replace("#include <opaque_fragment>", "outgoingLight*=mix(.1,1.,smoothstep(.007,.02,vColor.g));\n#include <opaque_fragment>");
      }, "h-soft"),
      metal: Fn(new ye({ vertexColors: !0, roughness: 0.36, metalness: 0.85 })),
      chrome: Fn(new ye({ vertexColors: !0, roughness: 0.06, metalness: 1 })),
      alu: Fn(new ye({ vertexColors: !0, roughness: 0.3, metalness: 1 })),
      // алькантара: матовый ворс, светлее под острым углом
      alc: Fn(new ye({ vertexColors: !0, roughness: 0.97, side: Ge, envMapIntensity: 0.55 }), (r) => {
        noise(r);
        r.fragmentShader = r.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n{float nr=1.-smoothstep(.0005,.003,length(fwidth(vO)));diffuseColor.rgb*=1.+(vN(vO*900.)+vN(vO*330.)-1.)*.7*nr;}").replace("#include <opaque_fragment>", "outgoingLight+=vec3(.016)*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);\n#include <opaque_fragment>");
      }, "h-alc"),
      leather: Fn(new ye({ vertexColors: !0, roughness: 0.46, side: Ge, envMapIntensity: 0.8 }), (r) => {
        noise(r);
        r.fragmentShader = r.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{float nr=1.-smoothstep(.0005,.0026,length(fwidth(vO)));if(nr>.01){vec3 q=vO*260.;float c=vN(q)+.5*vN(q*2.3);normal=normalize(normal+(vec3(vN(q+.35),vN(q+5.),vN(q+9.))-.5)*.34*nr);}}");
      }, "h-leather"),
      // сетка во входах: шестигранные соты с настоящими просветами
      mesh: Fn(new ye({ color: "#141517", roughness: 0.42, metalness: 0.6, side: Ge }), (r) => {
        noise(r);
        r.fragmentShader = r.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
{vec2 p=vO.xy/vec2(.017,.0147);p.x+=.0;vec2 q=vec2(p.x,p.y);float row=floor(q.y);vec2 best=vec2(9.);float d1=9.,d2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){float ry=row+float(j);vec2 c=vec2(floor(q.x-.5*mod(ry,2.))+float(i)+.5+.5*mod(ry,2.),ry+.5);vec2 e=(q-c)*vec2(1.,.866);float d=dot(e,e);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 float wall=sqrt(d2)-sqrt(d1),w=max(fwidth(p.x),fwidth(p.y));if(w<.5&&wall>.20)discard;diffuseColor.rgb*=w<.5?1.:.5;}`);
      }, "h-mesh"),
      lens: Fn(new ye({ color: "#dfeaf2", roughness: 0.02, metalness: 0, transparent: !0, opacity: 0.06, depthWrite: !1, envMapIntensity: 1.3 }), (r) => {
        r.fragmentShader = r.fragmentShader.replace("#include <opaque_fragment>", "float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),5.);diffuseColor.a=mix(.07,.6,fz);outgoingLight*=mix(2.2,1.,fz);\n#include <opaque_fragment>");
      }, "h-lens"),
      optic: new ye({ color: "#7fa0c4", roughness: 0.03, metalness: 0.6, emissive: "#dfeaff", emissiveIntensity: 0.05 }),
      ambient: new Mn({ vertexColors: !0 }),
      screen: new ye({ color: "#05080c", roughness: 0.12 }),
      dash: new ye({ color: "#030405", roughness: 0.12 }),
      accent: Fn(new ye({ color: hero.seat, vertexColors: !1, roughness: 0.5, side: Ge }), (r) => {
        noise(r);
        // стёжка ромбом и строчка
        r.fragmentShader = r.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
{float seat=1.-smoothstep(.42,.5,vO.z);seat*=step(abs(vO.x),.84);vec2 q=vec2(vO.x,vO.y*.7+vO.z*.7)*19.;vec2 d=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float e=min(d.x,d.y),nr=1.-smoothstep(.0015,.006,length(fwidth(vO)));float seam=1.-smoothstep(.02,.07,e);diffuseColor.rgb*=1.-.45*seam*nr*seat;float st=(1.-smoothstep(.004,.016,abs(e-.035)))*step(.45,fract((q.x+q.y)*7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),st*nr*.5*seat);
 // торпедо двухцветное: верх тёмный и не бликует, по границе строчка
 float ds=smoothstep(.48,.5,vO.z),ln=vO.y-.735+.05*abs(vO.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.016,.018),ds*smoothstep(-.002,.002,ln));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),ds*nr*(1.-smoothstep(.0012,.0025,abs(ln+.012)))*step(.4,fract(vO.x*70.))*.7);}`);
      }, "h-seat"),
      grip: Fn(new ye({ color: "#1b1c1f", roughness: 0.58 })),
      glass: Fn(new ye({ color: "#0a1013", roughness: 0.03, metalness: 0.1, transparent: !0, opacity: 0.36, depthWrite: !1, side: Ge, envMapIntensity: 1.5 }), (r) => {
        // под острым углом стекло отражает сильнее и становится плотнее
        r.fragmentShader = r.fragmentShader.replace("#include <opaque_fragment>", "float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.);diffuseColor.a=mix(diffuseColor.a,.92,fz);\n#include <opaque_fragment>");
      }, "h-glass"),
      rim: Fn(new dl({ vertexColors: !0, color: hero.rim ? new Bt(...hero.rim) : new Bt(0.022, 0.022, 0.025), roughness: 0.28, metalness: 0.75, clearcoat: 0.8, clearcoatRoughness: 0.08 })),
      // вентилируемый диск с перфорацией, краснеет от долгого торможения
      disc: Fn(new ye({ vertexColors: !0, color: "#8d9093", roughness: 0.32, metalness: 0.95 }), (r) => {
        noise(r);
        r.uniforms.uHot = hot;
        r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uHot;").replace("#include <color_fragment>", `#include <color_fragment>
{float R=length(vO.yz),a=atan(vO.y,vO.z);float ring=floor(R*62.);vec2 h=vec2(fract(a*38./6.2832+ring*.33)-.5,(fract(R*62.)-.5)*.85);float nr=1.-smoothstep(.002,.008,length(fwidth(vO)));diffuseColor.rgb*=1.-.9*nr*(1.-smoothstep(.16,.24,length(h)))*step(.1,R);diffuseColor.rgb*=.92+.08*sin(R*2600.)*nr;}`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(2.6,.42,.05)*uHot*uHot*smoothstep(.08,.16,length(vO.yz));");
      }, "h-disc"),
      tyre: Fn(new ye({ vertexColors: !0, roughness: 0.92 }), (r) => {
        noise(r);
        // протектор: канавки по кругу и косые ламели
        r.fragmentShader = r.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
{float R=length(vO.yz),a=atan(vO.y,vO.z)/6.2832;float tr=smoothstep(.334,.348,R),nr=1.-smoothstep(.003,.012,length(fwidth(vO)));float g=0.;g=max(g,1.-smoothstep(.0035,.006,abs(abs(vO.x)-.032)));g=max(g,1.-smoothstep(.0035,.006,abs(abs(vO.x)-.078)));g=max(g,1.-smoothstep(.0035,.006,abs(abs(vO.x)-.122)));float l=fract(a*58.+abs(vO.x)*9.);g=max(g,(1.-smoothstep(.07,.13,abs(l-.5)))*step(.034,abs(vO.x)));diffuseColor.rgb*=1.-.8*g*tr*nr;}`);
      }, "h-tyre"),
      caliper: Fn(new dl({ vertexColors: !0, color: hero.cal || "#c8281c", roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 })),
      head: new ye({ color: "#dfe8f2", roughness: 0.08, metalness: 0.2, emissive: hero.lamp || "#dfeaff", emissiveIntensity: 1.6 }),
      turn: new ye({ color: "#3a1a04", roughness: 0.2, emissive: "#ff8a12", emissiveIntensity: 0 }),
      trim: Fn(new ye({ vertexColors: !0, roughness: 0.5, metalness: 0.15 })),
      uber: Fn(new ye({ vertexColors: !0, roughness: 1, metalness: 1, side: Ge }), (r) => {
        r.vertexShader = r.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 rm;varying vec2 vRm;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRm=rm;");
        r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRm;").replace("#include <roughnessmap_fragment>", "float roughnessFactor=vRm.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vRm.y;").replace("#include <opaque_fragment>", "if(vRm.y<.1)outgoingLight*=mix(.1,1.,smoothstep(.007,.02,vColor.g));\n#include <opaque_fragment>");
      }, "h-uber"),
      roof: Fn(new dl({ color: "#0a0a0c", roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 })),
    };
  }
  // надпись на боковине шины и номер
  let sideTex = null;
  const tyreText = () => {
    if (sideTex) return sideTex;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const q = c.getContext("2d");
    q.translate(256, 256);
    q.fillStyle = "#b9bbbd";
    q.font = "bold 30px sans-serif";
    q.textAlign = "center";
    for (const [text, from] of [["ПЕРЕВАЛ СПОРТ", -Math.PI / 2], ["255/35 R19 96Y", Math.PI / 2]])
      [...text].forEach((ch, i) => {
        q.save();
        q.rotate(from + (i - text.length / 2 + 0.5) * 0.115 + Math.PI / 2);
        q.fillText(ch, 0, -214);
        q.restore();
      });
    sideTex = new Ln(c);
    sideTex.colorSpace = Ye;
    return sideTex;
  };
  const plate = () => sign33("П 010 ВЛ", "#f4f5f1", "#111416", 512, 128);

  const shadowM = new ye({ colorWrite: !1, depthWrite: !1 });
  function dress(c, n, s, look = []) {
    !garage && s === 0 && (s = 1);
    Nn0 = garage && s === 0 ? +n : -1;
    const u = c.userData, h = u.body, hero = u.hero, car = CARS[n], meta = car.meta, W0 = car.f === 2 && look[9] ? { ...meta.wheel, xF: meta.wheel.xF + 0.032, xR: meta.wheel.xR + 0.032 } : meta.wheel, lod = s === 2 ? 2 : garage && Ee > 0 ? 0 : 1, own = +n === BASE,
      L = parts(n, lod, look, s === 0), M = mats({ ...hero, seat: new Bt("#7d1410") }), piv = car.piv, off = meta.off, open = garage && s === 0, race = s > 0;
    // краска в несколько слоёв: глубокий цвет, металлик, толстый лак
    u.paint.color.offsetHSL(u.paint.color.getHSL({}).h < 0.06 ? -0.008 : 0, 0.12, -u.paint.color.getHSL({}).l * (garage ? 0.42 : 0.3));
    garage || (u.paint.clearcoat = Math.min(u.paint.clearcoat, 0.5));
    garage && u.own?.g && (u.own.g.value = -0.484); // в гараже машина стоит вымытой
    u.paint.metalness = garage ? 0.42 : 0.16;
    u.paint.roughness = garage ? 0.34 : 0.3;
    u.paint.clearcoatRoughness = 0.02;
    M.paint = u.paint;
    M.paint2 = M.carbon;
    M.hoodp = look[7] === 3 ? M.carbon : u.paint;
    look[15] === 2 && M.roof.color.set("#d9dcde");
    if (look[15] === 0 && !own) M.roof = u.paint;
    M.stop = u.red;
    look[11] && (M.glass.opacity = [0.36, 0.66, 0.9][look[11]]);
    // старый кузов убираем, служебные узлы (огонь, пилот, приборы) остаются
    const keep = new Set([u.flame, u.pilot, u.cab, ...u.sig, ...u.beams, ...u.glow]), old = new qe();
    for (const o of [...h.children]) keep.has(o) || u.parts.includes(o) || (h.remove(o), old.add(o));
    for (const p of u.parts) for (const q of p ? [...p.children] : []) old.add(q);
    old.traverse((o) => o.isMesh && o.geometry.dispose());
    const mesh = (g, m, to, cast = !0) => {
      const q = new qt(g, m);
      q.castShadow = cast && !race;
      q.receiveShadow = !1;
      to.add(q);
      return q;
    };
    const groups = { body: h }, PV = (g) => (own || !INNER.test(g) ? piv[g] : CARS[BASE].piv[g].map((v, i) => v + off[i]));
    if (open) for (const g of ["doorL", "doorR", "hood", "hatch"]) {
      const q = new qe();
      q.position.set(...piv[g]);
      h.add(q);
      groups[g] = q;
    }
    // «Большой край»: у своей машины левая дверь на петле, водитель садится и выходит (src/foot.js)
    const split = race && s === 1 && !!ne?.big && !!piv.doorL;
    const where = (p) => (p.sl ? p.g : p.v === "7" ? "hood" : p.v === "8" ? "hatch" : p.g),
      moving = /^(wheel|cal|steer|ped|lever|nbtn|rim|tyre|brake)/, fixed = L.filter((p) => !moving.test(p.g)), sides = [], hull = [], inner = [];
    // у этой модели к дверям прилип край капота: вернуть кузову
    if (+n === 11 && (open || split)) for (let j = fixed.length - 1; j >= 0; j--) {
      const p = fixed[j], a = p.P, X = [[], []]; if (!/^door/.test(where(p))) continue;
      for (let i = 0; i < p.X.length; i += 3) { const m = (k) => (a[3 * p.X[i] + k] + a[3 * p.X[i + 1] + k] + a[3 * p.X[i + 2] + k]) / 3, x = Math.abs(m(0)), y = m(1), z = m(2); X[z > 0.985 && !(x > 0.5 && x < 0.76 && y > 0.76 && z < 1.12) ? 1 : 0].push(p.X[i], p.X[i + 1], p.X[i + 2]); }
      if (X[1].length) fixed.splice(j, 1, ...[{ ...p, X: X[0] }, { ...p, X: X[1], g: "body", v: "0" }].filter((q) => q.X.length));
    }
    // петля по переднему краю двери
    let doorAt = piv.doorL;
    if (split) { let z = -9; for (const p of fixed) if (p.k === "paint" && where(p) === "doorL") for (const i of p.X) z = Math.max(z, p.P[i * 3 + 2]); z - doorAt[2] > 0.12 && (doorAt = [doorAt[0], doorAt[1], z - 0.03]); const q = new qe(); q.position.set(...doorAt); h.add(q); groups.doorL = q; }
    const LIT = /^(paint|hoodp|roof|glass|lens|head|stop|turn)$/;
    const build = (list, to, opt = {}) => {
      const by = new Map();
      for (const p of list) {
        const g = (open || split) && groups[where(p)] ? where(p) : "body", key = g + "|" + p.k;
        (by.get(key) || by.set(key, []).get(key)).push(p);
      }
      for (const [key, ps] of by) {
        const [g, k] = key.split("|"), at = g === "body" ? [0, 0, 0] : g === "doorL" ? doorAt : piv[g], dst = g === "body" ? to : groups[g];
        if (k === "plate") continue;
        if (k === "turn") {
          for (const side of [1, -1]) {
            const m = M.turn.clone();
            m.emissiveIntensity = 3.2;
            sides.push([side, geo(ps, { at: [0, 0, 0], cut: side }), m]);
          }
          mesh(geo(ps, { at }), M.turn, dst, !1);
          continue;
        }
        const gm0 = geo(ps, { at, color: COL.includes(k), ...opt });
        // дверь и капот стоят от своей петли: лаку нужно место на всей машине, иначе пыль и наклейки ложатся на них иначе
        if (/^(paint|hoodp|roof)$/.test(k) && at.some((v) => v)) { const a = new Float32Array(gm0.attributes.position.count * 3); for (let i = 0; i < a.length; i++) a[i] = at[i % 3]; gm0.setAttribute("aAt", new De(a, 3)); }
        const m = mesh(gm0, M[k] || M.soft, dst, !/glass|lens|mesh|ambient/.test(k));
        if (k === "glass" || k === "lens") m.renderOrder = k === "lens" ? 4 : 3;
        if (k === "glass") u.pane = m;
      }
    };
    if (open && car.f === 2 && meta.eng && engNo(n)) {
      const m = engineModel(ENGINES[engNo(n) - 1]), b = new In().setFromObject(m), [ex, ey, ez, mid, room] = meta.eng, k = Math.min((room?.[0] || 0.62) / (b.max.x - b.min.x), (room?.[1] || 0.42) / (b.max.y - b.min.y), (room?.[2] || 0.72) / (b.max.z - b.min.z));
      m.scale.setScalar(k);
      m.rotation.y = mid ? Math.PI : 0;
      m.position.set(ex, ey - b.min.y * k, ez);
      h.add(m);
    }
    const topY = CARS[BASE].piv.steer[1] + 0.225 + off[1], sill = own ? 0.80 : 0.755 + off[1], dzc = off[2], low = own ? 0.72 : 0.57 + off[1], lidG = new qe();
    h.add(lidG);
    if (!race) {
    if(open){
      // Отделяем пояс под стеклом от крыла без изменения исходных буферов.
      for(let j=fixed.length-1;j>=0;j--){
        const p=fixed[j]; if(p.g!=="body"||p.k!=="paint"||!(+n===10||+n===8))continue;
        const ix=[[],[],[]],a=p.P;
        for(let i=0;i<p.X.length;i+=3){
          const t=[p.X[i],p.X[i+1],p.X[i+2]],mean=k=>t.reduce((r,v)=>r+a[3*v+k],0)/3;
          const x=mean(0),y=mean(1),z=mean(2),b=+n===10;
          const strip=Math.abs(x)>(b?.686:.74)&&y>(b?.70:.81)&&y<(b?.84:.95)&&z>(b?-.419:-.445)&&z<(b?.795:.825);
          ix[strip?(x>0?1:2):0].push(...t)
        }
        fixed.splice(j,1,...ix.map((X,k)=>({...p,X,g:["body","doorL","doorR"][k]})).filter(p=>p.X.length));
      }
    }
    build(fixed,h);
    }
    else {
      // в заезде: краска, стёкла и огни отдельно, остальное одной сеткой. Подробный салон только для вида из кабины
      const isIn = (p) => p.zone === "cab" || /^cab/.test(p.g), lit = [], dl = split ? fixed.filter((p) => where(p) === "doorL") : [];
      for (const p of fixed) split && where(p) === "doorL" ? 0 : (LIT.test(p.k) && !(p.k === "hoodp" && look[7] === 3) && !(p.k === "roof" && M.roof !== u.paint)) ? lit.push(p.k === "hoodp" || p.k === "roof" ? { ...p, k: "paint" } : p) : s === 1 && isIn(p) ? p.g !== "cabm" && inner.push(p) : p.k !== "ambient" && hull.push(p);
      if (s === 1) { build(lit.filter((p) => p.k !== "paint"), h); const pt = lit.filter((p) => p.k === "paint"); build(pt, h, { band: -1, by: topY, sill, low, dz: dzc }); build(pt, lidG, { band: 1, by: topY, sill, low, dz: dzc }); } else build(lit, h);
      if (dl.length) {
        const q = groups.doorL, at = doorAt, seen = new Set(q.children), pane = u.pane, paint = (p) => (/^(hoodp|roof)$/.test(p.k) ? { ...p, k: "paint" } : p), isLit = (p) => LIT.test(p.k), top = [];
        const fresh = (to) => { for (const o of q.children) seen.has(o) || (seen.add(o), to?.push(o)); }, out = dl.filter((p) => !isLit(p) && !isIn(p)), inn = dl.filter((p) => !isLit(p) && isIn(p));
        build(dl.filter((p) => isLit(p) && p.k !== "paint"), h); fresh(top);
        const pt = dl.filter((p) => p.k === "paint").map(paint); build(pt, h, { band: -1, by: topY, sill, low, dz: dzc }); fresh(); build(pt, h, { band: 1, by: topY, sill, low, dz: dzc }); fresh(top);
        out.length && top.push(mesh(uber(out, M, { at }), M.uber, q, !1));
        const panel = inn.length ? mesh(uber(inn, M, { at }), M.uber, q, !1) : null; panel && (panel.visible = !1);
        const b = new In(), v = new D(); for (const p of dl) if (p.k === "paint") for (let j = 0; j < p.X.length; j++) { const i = p.X[j] * 3; b.expandByPoint(v.set(p.P[i], p.P[i + 1], p.P[i + 2])); }
        u.pane = pane; u.door = { g: q, top, panel, at, box: b, swing: meta.swing?.doorL || { y: -1.1 }, a: 0 };
      }
    }
    // ---------- свет: настоящие места фар из самой модели
    const box = (k, side) => {
      const b = new In(), v = new D();
      for (const p of fixed) if (p.k === k && p.v !== "19" && p.v !== "6") for (let i = 0; i < p.P.length; i += 3) p.P[i] * side > 0 && b.expandByPoint(v.set(p.P[i], p.P[i + 1], p.P[i + 2]));
      return b.getCenter(new D());
    };
    [1, -1].forEach((side, i) => {
      const f = box("head", side), b = box("stop", side), t = box("turn", side), sg = u.sig[i];
      const a = u.beams.find((q) => Math.sign(q.position.x) === side), r = u.glow.find((q) => Math.sign(q.position.x) === side);
      a?.position.set(f.x, f.y, f.z + 0.16);
      r?.position.set(b.x, b.y, b.z - 0.1);
      for (const q of [...sg.children]) q.isMesh && (sg.remove(q), q.geometry.dispose());
      const [q0, q1] = sg.children;
      q0?.position.set(f.x * 1.06, f.y - 0.05, f.z + 0.1);
      q1?.position.set(t.x, t.y, t.z - 0.1);
      for (const [sd, g, m] of sides) if (sd === side) mesh(g, m, sg, !1);
    });
    // ---------- колёса: шина, диск и тормозной диск крутятся, суппорт стоит
    const rimNo = own ? 0 : (RIMS[look[0] | 0] ?? W0.rim), gg = { F: [], R: [], calF: [], calR: [] };
    for (const p of own ? L : CARS.wheels.lods[lod]) {
      if (own) { if (/^wheel/.test(p.g)) gg[p.g[5]].push(p); else if (/^cal/.test(p.g)) gg[p.g].push(p); }
      else if (p.g === "rim" + rimNo || p.g === "tyre" + W0.tyre || p.g === "brake") (gg.F.push(p), gg.R.push(p));
      else if (/^cal/.test(p.g)) gg[p.g].push(p);
    }
    const wheelGeo = {};
    for (const g in gg) {
      if (race) wheelGeo[g] = { uber: uber(gg[g], M) };
      else { const by = {}; for (const p of gg[g]) (by[p.k] ||= []).push(p); wheelGeo[g] = {}; for (const k in by) wheelGeo[g][k] = geo(by[k], { color: COL.includes(k) }); }
    }
    const ring = s < 2 && !(race && Ee < 1) && W0.tyre !== "M" && new Ru0(0.285, 0.345, 64).rotateY(Math.PI / 2), ringM = ring && new ye({ map: tyreText(), transparent: !0, roughness: 0.9, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -2 });
    for (const w of u.wheels) {
      for (const o of [...w.h.children]) w.h.remove(o);
      const e = w.z > 0 ? "F" : "R", spin = new qe(), side = new qe(), stay = new qe(), k0 = own ? 1 : W0.r / 0.36, kx = own ? 1 : W0["w" + e] / 0.262;
      side.scale.set(w.s * kx, k0, k0);
      stay.scale.copy(side.scale);
      for (const k in wheelGeo[e]) mesh(wheelGeo[e][k], M[k] || M.metal, side);
      for (const k in wheelGeo["cal" + e]) mesh(wheelGeo["cal" + e][k], M[k] || M.metal, stay);
      if (ring) {
        const q = mesh(ring, ringM, side, !1);
        q.position.x = own && e === "R" ? 0.1658 : 0.1318;
        w.s < 0 && (q.scale.z = -1);
      }
      spin.add(side);
      w.h.add(spin, stay);
      w.w = spin;
      w.z = W0.zs && w.z < 0 ? W0.zs[w.z < -1.8 ? 1 : 0] : Math.sign(w.z) * W0.wb;
      w.h.position.set(w.s * W0["x" + e], W0.r, w.z);
    }
    // ---------- педали, рычаг и кнопка нитро на своих осях
    const cockpit = new qe();
    h.add(cockpit);
    u.moving = {};
    for (const g of ["pedG", "pedB", "lever", "nbtn"]) {
      const q = new qe(), by2 = {}, at = PV(g);
      q.position.set(...at);
      const ps = L.filter((p) => p.g === g);
      if (race && ps.length) { mesh(uber(ps, M, { at }), M.uber, q, !1); if (s === 2) hull.push(...ps); }
      else { for (const p of ps) (by2[p.k] ||= []).push(p); for (const k in by2) mesh(geo(by2[k], { at, color: COL.includes(k) }), M[k] || M.soft, q, !1); }
      s < 2 && cockpit.add(q);
      u.moving[g] = q;
      q.userData.z = at[2];
    }
    // ---------- номер
    if (s < 2) {
      const [, py, pz] = meta.plate, p = new qt(new Ke(0.36, 0.09), new ye({ map: plate(), roughness: 0.5 }));
      p.position.set(0, py, pz - 0.005);
      p.rotation.y = Math.PI;
      h.add(p);
    }
    // ---------- место водителя слева, свой руль и приборы
    const base0 = CARS[BASE].piv, steerAt = base0.steer.map((v, i) => v + off[i]), tl = (base0.tilt * Math.PI) / 180, ax = new D(0, Math.sin(tl), -Math.cos(tl)), hub = new D(...steerAt),
      eye = [hub.x, 0.925 + off[1], -0.13 + off[2]], dx = eye[0] - u.eye[0], dy = eye[1] - u.eye[1], dz = eye[2] - u.eye[2];
    if (Man.has(n)) {
      for (const o of [...u.pilot.children]) (u.pilot.remove(o), o.geometry?.dispose());
      u.pilot.position.set(...off);
      garage || (u.man = Man.seat(n, s, u.pilot));
    } else u.pilot.position.set(dx, dy - 0.02, dz - 0.04);
    u.eye = eye;
    const cab = u.cab, cd = cab.userData, screens = cab.children.filter((o) => o.isMesh && o.material.map);
    for (const o of [...cab.children]) cab.remove(o);
    const st = L.filter((p) => p.g === "steer");
    if (s === 2) hull.push(...st);
    else if (st.length) {
      const rotor = new qe(), base = new qe(), q = new wn().setFromUnitVectors(new D(0, 1, 0), ax);
      base.position.copy(hub);
      base.quaternion.copy(q);
      const inv = q.clone().invert(), sub = {};
      for (const p of st) (sub[race ? "uber" : p.k] ||= []).push(p);
      for (const k in sub) {
        const g = race ? uber(sub[k], M, { at: steerAt }) : geo(sub[k], { at: steerAt, color: COL.includes(k) });
        g.applyQuaternion(inv);
        mesh(g, k === "accent" ? M.grip : M[k] || M.soft, rotor, !1);
      }
      base.add(rotor);
      h.add(base);
      const probe = new qe();
      probe.position.copy(hub);
      probe.add(new qe());
      cd.st = probe;
      cd.R = 0.165;
      cd.tilt = Math.atan2(ax.y, -ax.z);
      cd.tick = () => ((u.wheelT = probe.rotation.z * 1.25), (rotor.rotation.y = -(u.wheelS ?? u.wheelT)));
      u.rotor = rotor;
    }
    // экран приборов за рулём и навигация сбоку
    if (screens[0]) {
      const a = screens[0];
      a.position.set(0.36 + off[0], 0.762 + off[1], 0.59 + off[2]);
      a.scale.setScalar(0.8);
      a.rotation.x = 0.28;
      cab.add(a);
      if (screens[1]) {
        screens[1].position.set(off[0], 0.796 + off[1], 0.6315 + off[2]);
        screens[1].scale.setScalar(0.72);
        screens[1].rotation.set(0.244, 0, 0);
        cab.add(screens[1]);
      }
    }
    if (race) {
      u.tints = [];
      u.seatCam = [eye[0] * 0.86, eye[1] + 0.045, eye[2] + 0.1];
      const far = new qe();
      h.add(far);
      if (s === 1) {
        build(inner, cockpit, { band: -1, by: topY, sill, low, dz: dzc });
        far.add(new qt(uber(parts(n, 2, look).filter((p) => !(split && p.g === "doorL") && (p.zone === "cab" || /^cab/.test(p.g)) && !LIT.test(p.k) && p.k !== "ambient"), M), M.uber));
      }
      const lid = mesh(uber(hull, M), M.uber, h, !1);
      // тень отбрасывает одна упрощённая сетка
      const sh = new qt(geo(parts(n, 2, look).filter((p) => !/^(wheel|cal)/.test(p.g) && p.zone !== "cab" && !INNER.test(p.g))), shadowM);
      sh.castShadow = !0;
      // в основном проходе эта сетка не видна, поэтому и не рисуем её: видеокарта занята только в проходе теней
      sh.onBeforeShadow = () => sh.geometry.setDrawRange(0, 1 / 0);
      sh.onBeforeRender = () => sh.geometry.setDrawRange(0, 0);
      h.add(sh);
      for (const w of u.wheels) { const q = new qt(new Jt(W0.r, W0.r, 0.24, 20).rotateZ(Math.PI / 2), shadowM); q.castShadow = !0; w.h.add(q); }
      cockpit.visible = !1;
      // вид из салона: потолок, верх рамы и тонировка не закрывают дорогу
      // полка между торпедо и капотом: снаружи её роль играет обвязка стекла
      const shelf = new qt(new Ze(1.56, 0.05, 0.62), new ye({ color: "#08090a", roughness: 0.9 }));
      shelf.position.set(0, piv.hood[1] - (own ? 0.045 : 0.085), piv.hood[2] - 0.16);
      cockpit.add(shelf);
      u.inside = (on) => cockpit.visible !== on && ((cockpit.visible = on), (far.visible = !on), (lidG.visible = !on), (lid.visible = !on), u.pane && (u.pane.visible = !on), u.door && (u.door.top.forEach((o) => (o.visible = !on)), u.door.panel && (u.door.panel.visible = on)));
      // видно салон снаружи: дверь открыта
      u.ajar = (on) => { cockpit.visible = on; far.visible = !on; u.door?.panel && (u.door.panel.visible = on); };
      // перекраска дисков, суппортов и кожи прямо в вершинах
      u.tint = (kind, col, mul = 1) => h.parent.traverse((o) => {
        const g = o.geometry;
        if (!g?.userData?.marks) return;
        for (const [k, from, n1] of g.userData.marks) if (k === kind) { const a = g.attributes.color; for (let i = from; i < from + n1; i++) a.setXYZ(i, col.r * mul, col.g * mul, col.b * mul); a.needsUpdate = !0; }
      });
    }
    if (open) ((u.doors = groups), (u.swing = meta.swing));
    u.isHero = 1;
    u.heroM = M;
    return c;
  }
  // одна деталь отдельно, для карточки в магазине: bumper, капот, крыло, диск или целый кузов
  const TINT = { glass: [0.02, 0.03, 0.035], lens: [0.5, 0.55, 0.6], mesh: [0.01, 0.01, 0.011], rim: [0.32, 0.33, 0.35], tyre: [0.02, 0.02, 0.021] };
  function part(id, slot, f, look, color) {
    const lk = [...look]; lk[slot] = f;
    const P = (r) => CARS.wheels.lods[1].filter((p) => p.g === "rim" + r || p.g === "tyre" + (CARS[id].meta.wheel.tyre || "S")), W0 = CARS[id].meta.wheel, rim = RIMS[lk[0] | 0] ?? W0.rim ?? 1;
    let list;
    if (slot === 0) list = P(rim);
    else if (slot === 5) {
      list = parts(id, 1, lk, 0).filter((p) => p.zone !== "cab" && !INNER.test(p.g));
      for (const z of [W0.wb, ...(W0.zs || [-W0.wb])]) for (const s of [1, -1]) for (const p of P(rim)) list.push({ ...p, off: [s * W0.xF, W0.r, z], turn: s < 0, sc: W0.r / 0.36 });
    } else list = parts(id, 1, lk, 0).filter((p) => p.v === String(slot));
    if (!list.length) return null;
    // парные детали показываем одной стороной, так их видно крупнее
    const pair = slot === 9 || slot === 17 || (slot === 14 && list.every((p) => { for (let i = 0; i < p.P.length; i += 3) if (Math.abs(p.P[i]) < 0.2) return !1; return !0; }));
    const g = geo(list, { color: 1, mix: 1, cut: pair ? 1 : 0 }), c = g.attributes.color.array, paint = new Bt(color), carbon = slot === 7 && f === 3;
    let o = 0;
    for (const p of list) {
      const t = /^(paint|hoodp|roof)$/.test(p.k) ? (carbon ? [0.02, 0.021, 0.024] : [paint.r, paint.g, paint.b]) : TINT[p.k];
      if (t) for (let i = 0; i < p.P.length; i++) c[o + i] = t[i % 3];
      o += p.P.length;
    }
    if (pair) { // лишние вершины другой стороны убрать, иначе рамка снимка останется широкой
      const ps = g.attributes.position.array, ix = [], X = g.index.array, mid = slot === 9 ? 0 : -99, P0 = []; for (let i = 0; i < X.length; i += 3) if (ps[X[i] * 3 + 2] > mid) ix.push(X[i], X[i + 1], X[i + 2]);
      const seen = new Uint8Array(ps.length / 3); for (const i of ix) seen[i] = 1;
      for (let i = 0; i < seen.length; i++) if (seen[i]) { P0.push(ps[i * 3], ps[i * 3 + 1], ps[i * 3 + 2]); break; }
      for (let i = 0; i < seen.length; i++) if (!seen[i]) { ps[i * 3] = P0[0]; ps[i * 3 + 1] = P0[1]; ps[i * 3 + 2] = P0[2]; }
      g.setIndex(ix);
    }
    const m = new qt(g, new ye({ vertexColors: !0, roughness: 0.3, metalness: 0.25, side: Ge }));
    /^(8|14|18)$/.test(slot) && (m.rotation.y = Math.PI);
    return m;
  }
  const pivots = (id) => CARS[id]?.piv;
  const want = { doorL: 0, doorR: 0, hood: 0, hatch: 0 };
  function tick(dt) {
    Ui42.frame();if(en!=="race"||!I?.tour)W("#srv43").hidden=true,Tune.off();
    const u = Nn?.userData;
    if (en === "menu") {
      const key = (u?.isHero ? 1 : 0) + "" + W("#garage").hidden + Object.values(want) + lights;
      key !== was && ((was = key), W("#garage").hidden && shut(), sync());
      if (u?.isHero) {
        u.heroM.head.emissiveIntensity = lights ? 6 : 1.6;
        u.heroM.optic.emissiveIntensity = lights ? 5 : 0.05;
        for (const b of u.beams) (b.scale.setScalar(lights ? 0.95 : 0.29), (b.material.opacity = lights ? 0.8 : 0.14));
      }
    }
    else if (!bar.hidden) bar.hidden = !0;
    if (u?.doors && en === "menu")
      for (const k in u.swing) {
        const g = u.doors[k];
        for (const a in u.swing[k]) g.rotation[a] += (want[k] * u.swing[k][a] - g.rotation[a]) * Math.min(1, dt * 4);
      }
    if (en === "race" && F) {
      const b = F.inp.b && F.vf > 8 ? Math.min(1, F.vf / 40) : 0;
      hot.value = Lt(hot.value + dt * (b ? 0.55 * b : -0.16), 0, 1);
      Foot.cab || F.mesh.userData.inside?.(H.view === 1 && !F.fin && !Foot.on);
      drive(dt);
      const m = F.mesh.userData.heroM;
      m && (m.head.emissiveIntensity = Wt(1.6, 4.5, lampK));
    }
  }
  // ---------- водитель реагирует на настоящую физику машины
  const was2 = { vf: 0, vy: 0, gear: 0, n: 0, hp: 100, f: null, go: 0, a: 0, l: 0, v: 0, nt: 0 };
  function drive(dt) {
    const u = F.mesh.userData, m = u.man;
    if (!m?.C || !dt) return;
    const w = was2;
    if (w.f !== F) (Object.assign(w, { f: F, vf: F.vf, vy: F.vy, gear: F.gear, n: 0, hp: F.hp, go: I.go ? 1 : 0, nt: 0 }), m.C.reset());
    const f = Math.min(1, dt * 9), a = Lt((F.vf - w.vf) / dt, -60, 60), v = Lt((F.vy - w.vy) / dt, -60, 60);
    ((w.a += (a - w.a) * f), (w.l += (Lt(F.vf * (F.yr || 0), -30, 30) - w.l) * f), (w.v += (v - w.v) * Math.min(1, dt * 16)));
    // удар: рывок за один кадр
    if (F.hp < w.hp - 0.5) m.hit((F.vf - w.vf) * 0.5, (F.yr || 0) * 1.5, 2);
    // запуск мотора перед стартом
    if (!w.go && !I.go && !w.st) ((w.st = 1), m.event("start"));
    I.go && ((w.go = 1), (w.st = 0));
    // передача: вручную рычагом, у автомата подрулевым лепестком
    if (F.gear !== w.gear && w.gear && F.gear && F.vf > 1) m.event(H.ctl.gb ? "gear" : "paddle", F.gear > w.gear ? 1 : -1);
    // резко включил нитро: правая рука жмёт кнопку
    const n = F.boost || (F.inp.n && F.nitro > 0 && F.inp.g) ? 1 : 0;
    w.nt -= dt;
    if (n && !w.n && w.nt < 0) (m.event("nitro"), (w.nt = 1.6));
    ((w.vf = F.vf), (w.vy = F.vy), (w.gear = F.gear), (w.n = n), (w.hp = F.hp));
    // человек крутит руль не быстрее 8 рад/с: обод и кисти идут вместе
    u.wheelS ??= 0;
    u.wheelS += Lt((u.wheelT || 0) - u.wheelS, -8 * dt, 8 * dt);
    u.rotor && (u.rotor.rotation.y = -u.wheelS);
    const i = m.step(dt, { wheel: u.wheelS, gas: F.inp.g && !F.inp.b ? 1 : 0, brake: F.inp.b && F.vf > -0.5 ? 1 : 0, long: w.a, lat: w.l, vert: w.v, speed: Math.abs(F.vf), back: F.vf < -0.8 }), q = u.moving;
    ((q.pedG.rotation.x = -i.gas * 0.16), (q.pedB.rotation.x = -i.brake * 0.14), (q.lever.rotation.x = i.lever * 0.3), (q.nbtn.position.z = q.nbtn.userData.z + (i.what === "nitro" ? i.press * 0.006 : 0)));
  }
  // кнопки под машиной в гараже
  let lights = 0;
  const bar = W("#heroTools"),
    sync = () => {
      const on = Nn?.userData.isHero;
      bar.hidden = !on || W("#garage").hidden;
      for (const b of bar.children) b.setAttribute("aria-pressed", String(b.dataset.h === "l" ? !!lights : !!b.dataset.h.split(",").every((k) => want[k])));
    };
  for (const b of bar.children)
    b.onclick = () => {
      const k = b.dataset.h;
      if (k === "e") return void (ms.start(), ms.rev(soundOf(H.car, engNo(H.car))));
      if (k === "l") lights = lights ? 0 : 1;
      else {
        const ks = k.split(","), to = ks.every((q) => want[q]) ? 0 : 1;
        for (const q of ks) want[q] = to;
      }
      spinResume = performance.now() + 9000;
      sync();
    };
  const shut = () => (Object.keys(want).forEach((k) => (want[k] = 0)), (lights = 0));
  let was = null;
  return { cards: (id) => CARS[id]?.f === 2, part, load, pivots, dress, tick, sync, shut, want, ready, sty, body, meta: (id) => CARS[id]?.meta, has: (id) => id in BIN, set garage(v) { garage = v; } };
})();
window.__hero = Hero;
window.__regarage = () => Gi();
