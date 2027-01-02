// ---------- Водитель: анатомическая модель со скелетом вместо фигуры из шаров и трубок.
// Движение считает навык human-character-motion (runtime/*.js). Данные: assets/21.bin (основа MakeHuman, CC0).
const Man = (() => {
  let data = null, R = null, T = null, rest2 = null;
  const Tex = Object.getPrototypeOf(Ln);
  class Skin extends qt {
    constructor(g, m, tex) {
      super(g, m);
      this.isSkinnedMesh = !0;
      this.bindMode = "attached";
      this.bindMatrix = new ve();
      this.bindMatrixInverse = new ve();
      this.skeleton = { boneTexture: tex, update() {} };
      this.frustumCulled = !1;
    }
  }
  async function load() {
    if (data) return;
    const z = Uint8Array.from(atob("@@ASSET_21.bin@@"), (c) => c.charCodeAt(0)), raw = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()),
      n = new DataView(raw.buffer).getUint32(0, !0), h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
    let at = 4 + n;
    const un = (v) => (v >>> 1) ^ -(v & 1),
      b8 = (V, C, A) => { const o = new A(V * C); for (let q = 0; q < C; q++) for (let i = 0, p = 0; i < V; i++) o[i * C + q] = p = (p + raw[at++]) & 255; return o; };
    h.lods = h.lods.map((l) => l.map(([hd, V, I]) => {
      const P = new Float32Array(V * 3);
      for (let q = 0; q < 3; q++) { for (let i = 0, p = 0; i < V; i++) ((p = ((p + un(raw[at + i] | (raw[at + V + i] << 8))) << 16) >> 16), (P[i * 3 + q] = p / 16000)); at += 2 * V; }
      const N = new Int8Array(b8(V, 3, Uint8Array).buffer), c3 = b8(V, 3, Uint8Array), kd = b8(V, 1, Uint8Array), W = b8(V, 4, Uint8Array), B = b8(V, 4, Uint8Array), A = new Uint8Array(V * 4), X = new Uint32Array(I);
      for (let i = 0; i < V; i++) ((A[i * 4] = c3[i * 3]), (A[i * 4 + 1] = c3[i * 3 + 1]), (A[i * 4 + 2] = c3[i * 3 + 2]), (A[i * 4 + 3] = kd[i]));
      for (let i = 0, p = 0; i < I; i++) X[i] = p += un(raw[at + i] | (raw[at + I + i] << 8) | (raw[at + 2 * I + i] << 16));
      at += 3 * I;
      const g = new Ce();
      (g.setAttribute("position", new De(P, 3)), g.setAttribute("normal", new De(N, 3, !0)), g.setAttribute("ak", new De(A, 4)), g.setAttribute("skinIndex", new De(B, 4)), g.setAttribute("skinWeight", new De(W, 4, !0)), g.setIndex(new De(X, 1)));
      return { hd, g };
    }));
    T = { V: D, Q: wn, M4: ve };
    R = HumanRig(T, h);
    R.sole = h.sole;
    data = h;
  }
  const mat = (sk) => Fn(new dl({ color: "#ffffff", roughness: 0.8, clearcoat: 0.0001, clearcoatRoughness: 0.05 }), (r) => {
    r.vertexShader = r.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 ak;varying vec3 vO;varying vec4 vA;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;vA=ak/vec4(255.,255.,255.,1.);");
    r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;varying vec4 vA;float mR,mC;" + Or)
      .replace("#include <color_fragment>", `{float k=floor(vA.w+.5),nr=1.-smoothstep(.0006,.004,length(fwidth(vO)));vec3 c;float g=smoothstep(.44,.56,vA.g),s=vA.b;mR=.82;mC=0.;
 if(k<.5){c=mix(vec3(.030,.033,.039),vec3(.80,.34,.02),g);float w=sin(vO.x*3800.)*sin(vO.y*3800.+vO.z*3800.);c*=1.+.16*w*nr*step(length(fwidth(vO)),.0007);c=mix(c,vec3(.42,.43,.45),smoothstep(.55,.85,s)*.55);}
 else if(k<1.5){float q=vN(vO*700.);c=mix(vec3(.014,.0145,.016),vec3(.050,.052,.058),g)*(.8+.4*q*nr);c=mix(c,vec3(.80,.34,.02),smoothstep(.5,.8,s)*.85);mR=mix(.9,.45,g);}
 else if(k<2.5){c=mix(vec3(.018,.019,.021),vec3(.40,.41,.42),g);c=mix(c,vec3(.80,.34,.02),smoothstep(.5,.8,s)*.8);mR=.6;}
 else if(k<3.5){c=vec3(.013);mR=.75;}else if(k<4.5){vec2 p=vO.xz*120.;float q=step(1.5,mod(floor(p.x)+floor(p.y),4.));c=vec3(.016,.017,.019)*mix(1.,.6+q,nr);mR=.35;mC=1.;}
 else if(k<5.5){c=vec3(.38,.010,.012)*(1.+.2*sin(vO.x*2600.)*nr);mR=.7;}else if(k<6.5){c=vec3(.50,.51,.53);mR=.3;}
 else if(k<7.5){float b=abs(vO.x),t=vO.y;c=vec3(.62,.63,.65);float st=step(abs(b-.050-.03*(vO.z*4.)),.012);c=mix(c,vec3(.80,.34,.02),st);c=mix(c,vec3(.02),step(b,.012)*step(-.05,vO.z));mR=.28;mC=1.;}
 else{c=vec3(.006,.008,.011);mR=.06;mC=1.;}
 diffuseColor.rgb=c*(k<6.5?vA.r:1.);}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mR;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=abs(vA.w-6.)<.5?1.:0.;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=mC;\n#endif");
  }, "man" + sk);
  // посадка: у каждой машины свои точки
  const SEAT = {
    10: () => { const t = (20 * Math.PI) / 180; return { hip: [0.36, 0.232, -0.09], back: 0.55, curl: [-0.03, 0.05, 0.08, 0.08, 0.05], hub: [0.36, 0.64, 0.28], axis: [0, Math.sin(t), -Math.cos(t)], rim: (a) => { const r = 0.168 * (1 + 0.054 * Math.cos(4 * a + Math.PI)), x = Math.cos(a) * r * 1.04, y = Math.sin(a) * r * 0.98; return Math.hypot(x, Math.max(y, -0.142)); }, tube: 0.0155, grip: 0.05, up: 1.12, down: 1.3,
      gas: { c: [0.28, 0.32, 0.752], tilt: 0.49 }, brake: { c: [0.4, 0.32, 0.752], tilt: 0.49 }, rest: { c: [0.5, 0.3, 0.748], tilt: 0.6 }, gear: { p: [0.03, 0.566, 0.27] }, start: { p: [0, 0.452, 0.183], n: [0, 0.96, -0.28] }, nitro: { p: [0.165, 0.691, 0.4545], n: [0, 0.06, -1] } }; },
  };
  const has = (id) => Hero.ready(id) && !!data;
  // s: 0/1 живой водитель, 2 неподвижная посадка для соперников
  function seat(id, s, body) {
    if (!has(id)) return null;
    const g = new qe();
    body.add(g);
    if (s === 2) {
      if (!rest2) {
        const C = DriverController(T, R, SEAT[10]()), v = new D(), w = new D(), n = new D(), m = new D();
        C.update(0.016, { wheel: 0 });
        rest2 = data.lods[2].map(({ g: q }) => { const o = q.clone(), P = o.attributes.position, N = new Float32Array(P.count * 3), B = o.attributes.skinIndex.array, K = o.attributes.skinWeight.array, n0 = o.attributes.normal.array; for (let i = 0; i < P.count; i++) { w.set(0, 0, 0); n.set(0, 0, 0); for (let k = 0; k < 4; k++) { const b = B[i * 4 + k], x = K[i * 4 + k] / 255; if (!x) continue; v.fromBufferAttribute(P, i).sub(R.rest[b]).applyQuaternion(C.P.q[b]).add(C.P.p[b]); w.addScaledVector(v, x); m.set(n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]).applyQuaternion(C.P.q[b]); n.addScaledVector(m, x); } P.setXYZ(i, w.x, w.y, w.z); n.normalize(); n.toArray(N, i * 3); } o.setAttribute("normal", new De(N, 3)); (o.deleteAttribute("skinIndex"), o.deleteAttribute("skinWeight")); return o; });
      }
      const m = (Man.m2 ||= mat("s"));
      for (const q of rest2) g.add(new qt(q, m));
      return { g, still: 1, step() {}, event() {}, hit() {}, head() {} };
    }
    const C = DriverController(T, R, SEAT[10]()), P = C.P, tex = new Tex({ data: P.a, width: P.W, height: P.W }, void 0, 1001, 1001, 1003, 1003, 1023, 1015, 1, "");
    (tex.isDataTexture = !0), (tex.generateMipmaps = !1), (tex.flipY = !1), (tex.unpackAlignment = 1), (tex.needsUpdate = !0);
    P.tex = tex;
    const m = mat(""), hm = [];
    for (const { hd, g: q } of data.lods[s && Ee < 1 ? 1 : 0]) { const k = new Skin(q, m, tex); k.castShadow = !0; g.add(k); hd && hm.push(k); }
    C.update(0.016, { wheel: 0 });
    return { g, C, step: (dt, x) => C.update(dt, x), event: C.event, hit: C.hit, head(on) { for (const k of hm) k.visible = on; }, off() { tex.dispose(); m.dispose(); } };
  }
  return { load, has, seat, SEAT, get ready() { return !!data; }, get R() { return R; }, get T() { return T; } };
})();
window.__man = Man;
