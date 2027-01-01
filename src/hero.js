// ---------- Эталонная машина: полноценная модель вместо собранного из секций кузова.
// Модель: Car Concept, Eric Chadwick (Darmstadt Graphics Group) по модели Unity Fan, CC BY 4.0, изменена.
// Данные готовит tools/cars/pack.mjs: наборы 0 гараж, 1 своя машина в заезде, 2 соперники.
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
    DIM = { wb: 1.358, w: 0.946, wr: 0.372 };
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
  function geo(list, { color, at = [0, 0, 0], cut = 0 } = {}) {
    let V = 0, I = 0;
    for (const p of list) ((V += p.P.length), (I += p.X.length));
    const pos = new Float32Array(V), nor = new Float32Array(V), col = color && new Float32Array(V), ix = [];
    let o = 0;
    for (const p of list) {
      for (let i = 0; i < p.P.length; i++) ((pos[o + i] = p.P[i] - at[i % 3]), (nor[o + i] = p.N[i] / 127), col && (col[o + i] = p.C ? p.C[i] : (TONE[p.k] || [0.02, 0.02, 0.02])[i % 3]));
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
  const INNER = ["soft", "metal", "chrome", "accent"],
    hot = { value: 0 };

  function mats(hero) {
    const noise = (r) => {
      r.vertexShader = r.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO,vON;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;vON=normal;");
      r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO,vON;" + Or);
    };
    return {
      // карбон: переплетение нитей считается из координат кузова
      carbon: Fn(new dl({ color: "#ffffff", roughness: 0.34, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }), (r) => {
        noise(r);
        r.fragmentShader = r.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float cw=0.;{vec3 w=abs(vON);vec2 p=(w.y>w.x&&w.y>w.z?vO.xz:w.x>w.z?vO.zy:vO.xy)*105.;vec2 c=floor(p),f=fract(p);float s=mod(c.x+c.y,4.);float warp=step(s,1.5);float a=warp>.5?f.x:f.y,sh=.45+.55*sin(a*3.1416);
 float fade=1.-smoothstep(.25,.8,max(fwidth(p.x),fwidth(p.y)));cw=(warp-.5)*fade;diffuseColor.rgb=vec3(.021,.022,.025)*mix(1.,(warp>.5?1.55:.6)*sh,fade);}`,
        ).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+cw*.22,.1,1.);");
      }, "h-carbon"),
      soft: Fn(new ye({ vertexColors: !0, roughness: 0.62, side: Ge }), (r) => {
        noise(r);
        // зерно кожи и пластика
        r.fragmentShader = r.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{float nr=1.-smoothstep(.0006,.003,length(fwidth(vO)));if(nr>.01)normal=normalize(normal+(vec3(vN(vO*420.),vN(vO*420.+5.),vN(vO*420.+9.))-.5)*.3*nr);}");
      }, "h-soft"),
      metal: Fn(new ye({ vertexColors: !0, roughness: 0.36, metalness: 0.85 })),
      chrome: Fn(new ye({ vertexColors: !0, roughness: 0.06, metalness: 1 })),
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
      rim: Fn(new dl({ color: hero.rim ? new Bt(...hero.rim) : new Bt(0.022, 0.022, 0.025), roughness: 0.28, metalness: 0.75, clearcoat: 0.8, clearcoatRoughness: 0.08 })),
      // вентилируемый диск с перфорацией, краснеет от долгого торможения
      disc: Fn(new ye({ color: "#8d9093", roughness: 0.32, metalness: 0.95 }), (r) => {
        noise(r);
        r.uniforms.uHot = hot;
        r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uHot;").replace("#include <color_fragment>", `#include <color_fragment>
{float R=length(vO.yz),a=atan(vO.y,vO.z);float ring=floor(R*62.);vec2 h=vec2(fract(a*38./6.2832+ring*.33)-.5,(fract(R*62.)-.5)*.85);float nr=1.-smoothstep(.002,.008,length(fwidth(vO)));diffuseColor.rgb*=1.-.9*nr*(1.-smoothstep(.16,.24,length(h)))*step(.1,R);diffuseColor.rgb*=.92+.08*sin(R*2600.)*nr;}`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(2.6,.42,.05)*uHot*uHot*smoothstep(.08,.16,length(vO.yz));");
      }, "h-disc"),
      tyre: Fn(new ye({ vertexColors: !0, roughness: 0.92 }), (r) => {
        noise(r);
        // протектор: канавки по кругу и косые ламели
        r.fragmentShader = r.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
{float R=length(vO.yz),a=atan(vO.y,vO.z)/6.2832;float tr=smoothstep(.345,.358,R),nr=1.-smoothstep(.003,.012,length(fwidth(vO)));float g=0.;g=max(g,1.-smoothstep(.0035,.006,abs(abs(vO.x)-.032)));g=max(g,1.-smoothstep(.0035,.006,abs(abs(vO.x)-.078)));float l=fract(a*58.+abs(vO.x)*9.);g=max(g,(1.-smoothstep(.07,.13,abs(l-.5)))*step(.034,abs(vO.x)));diffuseColor.rgb*=1.-.8*g*tr*nr;}`);
      }, "h-tyre"),
      caliper: Fn(new dl({ color: hero.cal || "#c8281c", roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 })),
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
    const u = c.userData, h = u.body, hero = u.hero, L = data.lods[s === 2 ? 2 : garage ? 0 : 1],
      M = mats({ ...hero, seat: new Bt("#7d1410") }), piv = data.piv, open = garage && s === 0;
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
    const fixed = L.filter((p) => p.g !== "wheel" && p.g !== "steer"), by = new Map();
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
      if (k === "dash") continue;
      const m = mesh(geo(list, { at, color: k === "trim" || ["soft", "metal", "chrome", "tyre"].includes(k) }), M[k], groups[g], k !== "glass");
      if (k === "glass") ((m.renderOrder = 3), (m.castShadow = !1));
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
    const W = L.filter((p) => p.g === "wheel"), gs = {};
    for (const p of W) (gs[p.k] ||= []).push(p);
    const gg = {};
    for (const k in gs) gg[k] = geo(gs[k], { color: ["tyre", "chrome", "metal", "soft"].includes(k) });
    const ring = s < 2 && new Ru0(0.306, 0.36, 48).rotateY(Math.PI / 2), ringM = ring && new ye({ map: tyreText(), transparent: !0, roughness: 0.9, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -2 });
    for (const w of u.wheels) {
      for (const o of [...w.h.children]) w.h.remove(o);
      const spin = new qe(), side = new qe(), stay = new qe();
      w.s < 0 && ((side.rotation.y = Math.PI), (stay.rotation.y = Math.PI));
      for (const k in gg) {
        if (k === "caliper") mesh(gg[k], M.caliper, stay);
        else mesh(gg[k], M[k] || M.metal, side);
      }
      if (ring) {
        const q = mesh(ring, ringM, side, !1);
        q.position.x = 0.1385;
      }
      spin.add(side);
      w.h.add(spin, stay);
      w.w = spin;
      w.h.position.set(w.s * DIM.w, DIM.wr, Math.sign(w.z) * DIM.wb);
      w.z = Math.sign(w.z) * DIM.wb;
    }
    // ---------- номер
    if (s < 2) {
      const p = new qt(new Ke(0.36, 0.09), new ye({ map: plate(), roughness: 0.5 })), b = new In(), v = new D();
      for (const q of fixed) if (q.k === "plate") for (let i = 0; i < q.P.length; i += 3) b.expandByPoint(v.set(q.P[i], q.P[i + 1], q.P[i + 2]));
      b.isEmpty() || (b.getCenter(p.position), (p.position.z -= 0.025), (p.rotation.y = Math.PI), h.add(p));
    }
    // ---------- место водителя по центру, свой руль и приборы
    const ax = new D(piv.steerM[4], piv.steerM[5], piv.steerM[6]).normalize(), hub = new D(...piv.steer), rimAt = hub.clone().addScaledVector(ax, 0.243),
      eye = [0, 0.925, rimAt.z - 0.5], dx = eye[0] - u.eye[0], dy = eye[1] - u.eye[1], dz = eye[2] - u.eye[2];
    u.pilot.position.set(dx, dy - 0.02, dz - 0.04);
    u.pilot.scale.setScalar(1);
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
        const g = geo(sub[k], { at: piv.steer, color: ["soft", "metal", "chrome"].includes(k) });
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
        cd.R = 0.15;
        cd.tilt = Math.atan2(ax.y, -ax.z);
        cd.tick = () => (rotor.rotation.y = -probe.rotation.z);
      }
    }
    // экран приборов за рулём и навигация сбоку
    if (screens[0]) {
      const a = screens[0], d = new D(), b = new In();
      for (const p of L) if (p.k === "dash") for (let i = 0; i < p.P.length; i += 3) b.expandByPoint(d.set(p.P[i], p.P[i + 1], p.P[i + 2]));
      b.isEmpty() ? a.position.set(0, 0.72, 1.12) : b.getCenter(a.position);
      a.position.y += 0.03;
      a.position.z -= 0.035;
      a.scale.setScalar(0.94);
      a.rotation.x = 0.32;
      cab.add(a);
      if (screens[1]) {
        screens[1].position.set(-0.36, 0.69, 1.14);
        screens[1].rotation.set(0.3, 0.3, 0);
        screens[1].scale.setScalar(0.82);
        cab.add(screens[1]);
      }
    }
    if (open) u.doors = groups;
    u.isHero = 1;
    u.heroM = M;
    return c;
  }
  // ---------- в гараже двери, капот и багажник открываются на своих петлях
  const SWING = { doorL: ["y", 1.05], doorR: ["y", -1.05], hood: ["x", 0.95], hatch: ["x", -0.85] };
  const want = { doorL: 0, doorR: 0, hood: 0, hatch: 0 };
  function tick(dt) {
    const u = Nn?.userData;
    if (en === "menu") {
      const key = (u?.isHero ? 1 : 0) + "" + W("#garage").hidden + Object.values(want) + lights;
      key !== was && ((was = key), W("#garage").hidden && shut(), sync());
      if (u?.isHero) {
        u.heroM.head.emissiveIntensity = lights ? 6 : 1.6;
        for (const b of u.beams) (b.scale.setScalar(lights ? 0.95 : 0.29), (b.material.opacity = lights ? 0.8 : 0.14));
      }
    }
    if (u?.doors && en === "menu")
      for (const k in SWING) {
        const [a, full] = SWING[k], g = u.doors[k], to = want[k] * full;
        g.rotation[a] += (to - g.rotation[a]) * Math.min(1, dt * 5);
      }
    if (en === "race" && F) {
      const b = F.inp.b && F.vf > 8 ? Math.min(1, F.vf / 40) : 0;
      hot.value = Lt(hot.value + dt * (b ? 0.55 * b : -0.16), 0, 1);
      const m = F.mesh.userData.heroM;
      m && (m.head.emissiveIntensity = Wt(1.6, 4.5, lampK));
    }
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
