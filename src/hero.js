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
  let data = null,
    garage = 0;
  const cache = new Map(),
    FOR = 10,
    DIM = { wb: 1.358, w: 0.84, wr: 0.36 };
  async function load() {
    if (data) return;
    const z = Uint8Array.from(atob("@@ASSET_20.bin@@"), (c) => c.charCodeAt(0));
    const raw = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
    const n = new DataView(raw.buffer).getUint32(0, !0),
      head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
    let at = 4 + n;
    const un8 = (V, C) => {
        const o = new Uint8Array(V * C);
        for (let q = 0; q < C; q++) for (let i = 0, p = 0; i < V; i++) o[i * C + q] = p = (p + raw[at++]) & 255;
        return o;
      },
      back = (v) => (v >>> 1) ^ -(v & 1);
    head.lods = head.lods.map((list) =>
      list.map(([g, k, zone, V, I, col]) => {
        const P = new Float32Array(V * 3), lo = at, hi = at + V * 3;
        for (let q = 0, e = 0; q < 3; q++) for (let i = 0, p = 0; i < V; i++, e++) ((p = ((p + back(raw[lo + e] | (raw[hi + e] << 8))) << 16) >> 16), (P[i * 3 + q] = p / 12000));
        at = hi + V * 3;
        const N = new Int8Array(un8(V, 3).buffer),
          C = col ? un8(V, 3) : null,
          X = new Uint32Array(I);
        for (let i = 0, p = 0; i < I; i++) X[i] = p += back(raw[at + i] | (raw[at + I + i] << 8) | (raw[at + 2 * I + i] << 16));
        at += I * 3;
        let L = null;
        if (C) {
          L = new Float32Array(V * 3);
          for (let i = 0; i < V * 3; i++) L[i] = (C[i] / 255) ** 2;
        }
        return { g, k, zone, P, N, C: L, X };
      }),
    );
    data = head;
    Object.assign(Qe[FOR], DIM);
  }
  // одна сетка из нескольких частей; cut оставляет только одну сторону
  function geo(list, { color, at = [0, 0, 0], cut = 0, mix = 0 } = {}) {
    let V = 0, I = 0;
    for (const p of list) ((V += p.P.length), (I += p.X.length));
    const pos = new Float32Array(V), nor = new Float32Array(V), col = color && new Float32Array(V), ix = [];
    let o = 0;
    for (const p of list) {
      for (let i = 0; i < p.P.length; i++) ((pos[o + i] = p.P[i] - at[i % 3]), (nor[o + i] = p.N[i] / 127), col && (col[o + i] = mix && TONE[p.k] ? TONE[p.k][i % 3] * (p.C ? p.C[i] : 1) : p.C ? p.C[i] : 0.02));
      for (let i = 0; i < p.X.length; i += 3) {
        if (cut && p.P[p.X[i] * 3] * cut < 0) continue;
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
float cw=0.;{vec3 w=abs(vON);vec2 p=(w.y>w.x&&w.y>w.z?vO.xz:w.x>w.z?vO.zy:vO.xy)*105.;vec2 c=floor(p),f=fract(p);float s=mod(c.x+c.y,4.);float warp=step(s,1.5);float a=warp>.5?f.x:f.y,sh=.45+.55*sin(a*3.1416);
 float fade=1.-smoothstep(.25,.8,max(fwidth(p.x),fwidth(p.y)));cw=(warp-.5)*fade;diffuseColor.rgb=vec3(.021,.022,.025)*mix(1.,(warp>.5?1.55:.6)*sh,fade)*vColor;}`,
        ).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+cw*.22,.1,1.);").replace("#include <opaque_fragment>", "outgoingLight*=mix(.12,1.,smoothstep(.1,.95,vColor.g));\n#include <opaque_fragment>");
      }, "h-carbon"),
      soft: Fn(new ye({ vertexColors: !0, roughness: 0.62, side: Ge }), (r) => {
        noise(r);
        // зерно кожи и пластика
        r.fragmentShader = r.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{float nr=1.-smoothstep(.0006,.003,length(fwidth(vO)));if(nr>.01)normal=normalize(normal+(vec3(vN(vO*420.),vN(vO*420.+5.),vN(vO*420.+9.))-.5)*.3*nr);}");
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

  function dress(c, n, s) {
    const u = c.userData, h = u.body, hero = u.hero, L = data.lods[s === 2 ? 2 : garage && Ee > 0 ? 0 : 1],
      M = mats({ ...hero, seat: new Bt("#7d1410") }), piv = data.piv, open = garage && s === 0;
    // краска в несколько слоёв: глубокий цвет, металлик, толстый лак
    u.paint.color.offsetHSL(u.paint.color.getHSL({}).h < 0.06 ? -0.008 : 0, 0.12, -u.paint.color.getHSL({}).l * (garage ? 0.42 : 0.3));
    garage || (u.paint.clearcoat = Math.min(u.paint.clearcoat, 0.5));
    u.paint.metalness = garage ? 0.42 : 0.16;
    u.paint.roughness = garage ? 0.34 : 0.3;
    u.paint.clearcoatRoughness = 0.02;
    M.paint = u.paint;
    M.paint2 = M.carbon;
    M.stop = u.red;
    // старый кузов убираем, служебные узлы (огонь, пилот, приборы) остаются
    const keep = new Set([u.flame, u.pilot, u.cab, ...u.sig, ...u.beams, ...u.glow]), old = new qe();
    for (const o of [...h.children]) keep.has(o) || u.parts.includes(o) || (h.remove(o), old.add(o));
    for (const p of u.parts) for (const q of p ? [...p.children] : []) old.add(q);
    const junk = new Set([u.paint, u.red]);
    old.traverse((o) => o.isMesh && o.geometry.dispose());
    junk.clear();
    const mesh = (g, m, to, cast = !0) => {
      const q = new qt(g, m);
      q.castShadow = cast;
      q.receiveShadow = !1;
      to.add(q);
      return q;
    };
    const groups = { body: h };
    if (open) for (const g of ["doorL", "doorR", "hood", "hatch"]) {
      const q = new qe();
      q.position.set(...piv[g]);
      h.add(q);
      groups[g] = q;
    }
    const fixed = L.filter((p) => !/^(wheel|cal|steer|ped|lever|nbtn)/.test(p.g)), by = new Map();
    for (const p of fixed) {
      const g = open && groups[p.g] ? p.g : "body",
        k = s === 2 && !["paint", "glass", "stop", "head", "turn"].includes(p.k) ? "trim" : p.k,
        key = g + "|" + k;
      (by.get(key) || by.set(key, []).get(key)).push(p);
    }
    const sides = [];
    for (const [key, list] of by) {
      const [g, k] = key.split("|"), at = g === "body" ? [0, 0, 0] : piv[g];
      if (k === "plate") continue;
      if (k === "turn") {
        for (const side of [1, -1]) {
          const m = M.turn.clone();
          m.emissiveIntensity = 3.2;
          sides.push([side, geo(list, { at: [0, 0, 0], cut: side }), m]);
        }
        mesh(geo(list, { at }), M.turn, groups[g], !1);
        continue;
      }
            const m = mesh(geo(list, { at, mix: k === "trim", color: k === "trim" || COL.includes(k) }), M[k], groups[g], !/glass|lens|mesh|ambient/.test(k));
      if (k === "glass" || k === "lens") m.renderOrder = k === "lens" ? 4 : 3;
      // повороту двери краска не мешает: вмятины и грязь считаются в координатах кузова
    }
    // ---------- свет: настоящие места фар из самой модели
    const box = (k, side) => {
      const b = new In(), v = new D();
      for (const p of fixed) if (p.k === k) for (let i = 0; i < p.P.length; i += 3) p.P[i] * side > 0 && b.expandByPoint(v.set(p.P[i], p.P[i + 1], p.P[i + 2]));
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
    const gg = {};
    for (const p of L) if (/^(wheel|cal)/.test(p.g)) ((gg[p.g] ||= {})[p.k] ||= []).push(p);
    for (const g in gg) for (const k in gg[g]) gg[g][k] = geo(gg[g][k], { color: COL.includes(k) });
    const ring = s < 2 && new Ru0(0.285, 0.345, 64).rotateY(Math.PI / 2), ringM = ring && new ye({ map: tyreText(), transparent: !0, roughness: 0.9, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -2 });
    for (const w of u.wheels) {
      for (const o of [...w.h.children]) w.h.remove(o);
      const e = w.z > 0 ? "F" : "R", spin = new qe(), side = new qe(), stay = new qe();
      side.scale.x = stay.scale.x = w.s;
      for (const k in gg["wheel" + e]) mesh(gg["wheel" + e][k], M[k] || M.metal, side);
      for (const k in gg["cal" + e]) mesh(gg["cal" + e][k], M[k] || M.metal, stay);
      if (ring) {
        const q = mesh(ring, ringM, side, !1);
        q.position.x = e === "F" ? 0.1318 : 0.1658;
        w.s < 0 && ((q.scale.z = -1));
      }
      spin.add(side);
      w.h.add(spin, stay);
      w.w = spin;
      w.h.position.set(w.s * DIM.w, DIM.wr, Math.sign(w.z) * DIM.wb);
      w.z = Math.sign(w.z) * DIM.wb;
    }
    // ---------- педали, рычаг и кнопка нитро на своих осях
    u.moving = {};
    for (const g of ["pedG", "pedB", "lever", "nbtn"]) {
      const q = new qe(), by2 = {};
      q.position.set(...piv[g]);
      for (const p of L) p.g === g && (by2[p.k] ||= []).push(p);
      for (const k in by2) mesh(geo(by2[k], { at: piv[g], color: COL.includes(k) }), M[k] || M.soft, q, !1);
      s < 2 && h.add(q);
      u.moving[g] = q;
    }
    // ---------- номер
    if (s < 2) {
      const p = new qt(new Ke(0.36, 0.09), new ye({ map: plate(), roughness: 0.5 })), q = new qt(new Ze(0.374, 0.104, 0.008), M.soft);
      p.position.set(0, 0.452, -2.318);
      p.rotation.y = Math.PI;
      q.position.set(0, 0.452, -2.313);
      q.geometry.setAttribute("color", new se(new Array(72).fill(0.01), 3));
      h.add(p, q);
    }
    // ---------- место водителя слева, свой руль и приборы
    const tl = (piv.tilt * Math.PI) / 180, ax = new D(0, Math.sin(tl), -Math.cos(tl)), hub = new D(...piv.steer), rimAt = hub,
      eye = [hub.x, 0.925, -0.13], dx = eye[0] - u.eye[0], dy = eye[1] - u.eye[1], dz = eye[2] - u.eye[2];
    if (Man.has(FOR)) {
      for (const o of [...u.pilot.children]) (u.pilot.remove(o), o.geometry?.dispose());
      u.pilot.position.set(0, 0, 0);
      garage || (u.man = Man.seat(FOR, s, u.pilot));
    } else u.pilot.position.set(dx, dy - 0.02, dz - 0.04);
    u.eye = eye;
    const cab = u.cab, cd = cab.userData, screens = cab.children.filter((o) => o.isMesh && o.material.map);
    for (const o of [...cab.children]) cab.remove(o);
    const st = L.filter((p) => p.g === "steer");
    if (st.length) {
      const rotor = new qe(), base = new qe(), q = new wn().setFromUnitVectors(new D(0, 1, 0), ax);
      base.position.copy(hub);
      base.quaternion.copy(q);
      const inv = q.clone().invert(), sub = {};
      for (const p of st) (sub[p.k] ||= []).push(p);
      for (const k in sub) {
        const g = geo(sub[k], { at: piv.steer, color: COL.includes(k) });
        g.applyQuaternion(inv);
        mesh(g, k === "accent" ? M.grip : M[k] || M.soft, rotor, !1);
      }
      base.add(rotor);
      (s === 2 ? h : cab.parent === h ? h : h).add(base);
      if (s < 2) {
        const probe = new qe();
        probe.position.copy(rimAt);
        probe.add(new qe());
        cd.st = probe;
        cd.R = 0.165;
        cd.tilt = Math.atan2(ax.y, -ax.z);
        cd.tick = () => ((u.wheelT = probe.rotation.z * 1.25), (rotor.rotation.y = -(u.wheelS ?? u.wheelT)));
        u.rotor = rotor;
      }
    }
    // экран приборов за рулём и навигация сбоку
    if (screens[0]) {
      const a = screens[0];
      a.position.set(0.36, 0.762, 0.59);
      a.scale.setScalar(0.8);
      a.rotation.x = 0.28;
      cab.add(a);
      if (screens[1]) {
        screens[1].position.set(0, 0.796, 0.6315);
        screens[1].scale.setScalar(0.72);
        screens[1].rotation.set(0.244, 0, 0);
        cab.add(screens[1]);
      }
    }
    if (open) u.doors = groups;
    u.isHero = 1;
    u.heroM = M;
    return c;
  }
  // ---------- в гараже двери, капот и багажник открываются на своих петлях
  // двери поднимаются вверх и чуть наружу, капот петлями к стеклу, крышка мотора к крыше
  const SWING = { doorL: { x: 1.02, z: -0.3 }, doorR: { x: 1.02, z: 0.3 }, hood: { x: -0.8 }, hatch: { x: 0.72 } };
  const want = { doorL: 0, doorR: 0, hood: 0, hatch: 0 };
  function tick(dt) {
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
    if (u?.doors && en === "menu")
      for (const k in SWING) {
        const g = u.doors[k];
        for (const a in SWING[k]) g.rotation[a] += (want[k] * SWING[k][a] - g.rotation[a]) * Math.min(1, dt * 4);
      }
    if (en === "race" && F) {
      const b = F.inp.b && F.vf > 8 ? Math.min(1, F.vf / 40) : 0;
      hot.value = Lt(hot.value + dt * (b ? 0.55 * b : -0.16), 0, 1);
      drive(dt);
      const m = F.mesh.userData.heroM;
      m && ((m.head.emissiveIntensity = Wt(1.6, 4.5, lampK)), (m.optic.emissiveIntensity = Wt(0.05, 4, lampK)));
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
    ((q.pedG.rotation.x = -i.gas * 0.16), (q.pedB.rotation.x = -i.brake * 0.14), (q.lever.rotation.x = i.lever * 0.3), (q.nbtn.position.z = 0.46 + (i.what === "nitro" ? i.press * 0.006 : 0)));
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
  return { load, dress, tick, sync, shut, want, get ready() { return !!data; }, FOR, set garage(v) { garage = v; } };
})();
window.__hero = Hero;
