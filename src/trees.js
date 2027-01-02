// ---------- Городские деревья: липа, клён, берёза, тополь. Строение одно и то же для ближней объёмной модели и для
// дальней картинки (её рисует tools/nature/citytrees.cjs из настоящих листьев), поэтому подмена незаметна.
const CITY_TREES = [
  // рост, низ кроны, полуширина, вытянутость книзу, число крон-облаков, размер облака, наклон ветвей, кора
  { H: 11.5, lo: 2.6, w: 3.1, top: 0.55, n: 22, r: 1.18, up: 0.75, bark: [0.13, 0.105, 0.08], tr: 0.19, seed: 11 },
  { H: 10.5, lo: 2.4, w: 3.9, top: 0.8, n: 24, r: 1.28, up: 0.6, bark: [0.17, 0.145, 0.12], tr: 0.21, seed: 27 },
  { H: 12.5, lo: 2.7, w: 2.5, top: 0.45, n: 21, r: 0.92, up: 0.9, bark: [0.36, 0.355, 0.33], tr: 0.14, seed: 35 },
  { H: 15.5, lo: 1.5, w: 1.25, top: 0.5, n: 34, r: 0.82, up: 2.6, bark: [0.2, 0.18, 0.145], tr: 0.2, seed: 42 },
];
function cityTree(k) {
  const q = CITY_TREES[k];
  let s = q.seed * 7919 + 1;
  const rnd = () => ((s = (s * 16807) % 2147483647), s / 2147483647), h = q.H - q.lo, lumps = [], limbs = [];
  // облака листвы: по спирали вдоль ствола, шире всего в нижней трети кроны
  for (let i = 0; i < q.n; i++) {
    const t = (i + 0.6) / q.n, y = q.lo + q.r * 0.6 + t * (h - q.r * 1.15), pr = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t * 0.86 + 0.16, q.top > 0.6 ? 0.8 : 0.68))), 0.75), a = i * 2.4 + rnd() * 0.7, R = Math.max(0, q.w * pr - q.r * 0.62) * (0.55 + 0.62 * rnd()) * (i === q.n - 1 ? 0.15 : 1), r = q.r * (0.66 + 0.62 * rnd()) * (0.72 + 0.28 * pr);
    lumps.push([Math.cos(a) * R, y + (rnd() - 0.5) * q.r * (q.w < 2 ? 0.3 : 0.9), Math.sin(a) * R, r]);
  }
  for (const e of [0.28, 0.46, 0.64, 0.8]) lumps.push([0.1, q.lo + h * e, -0.1, q.r * 1.15 * (1 - 0.35 * e)]);
  // ствол с лёгким изгибом и ветви к каждому облаку
  const bend = (y) => [Math.sin(y * 0.42 + q.seed) * 0.11, y, Math.cos(y * 0.37 + q.seed) * 0.1], T = q.H * 0.9, tr = (y) => q.tr * Math.pow(1 - y / (T * 1.06), 0.8) + 0.012, N = 6;
  const b0 = bend(0);
  for (let i = 0; i < N; i++) { const y0 = (i / N) ** 1.15 * T, y1 = ((i + 1) / N) ** 1.15 * T, A = bend(y0), B = bend(y1); limbs.push([[A[0] - b0[0], y0, A[2] - b0[2]], [B[0] - b0[0], y1, B[2] - b0[2]], i ? tr(y0) : q.tr * 1.45, tr(y1), 1]); }
  for (const [x, y, z] of lumps.slice(0, q.n - 1).filter((_, i) => i % (q.n > 30 ? 4 : 2) === 0)) { const d = Math.hypot(x, z); if (d < 0.35) continue; const ys = Math.max(q.lo * 0.82, y - d * q.up), A = bend(ys), P = [A[0] - b0[0], ys, A[2] - b0[2]], M = [x * 0.55, ys + (y - ys) * 0.45, z * 0.55], r = tr(ys) * 0.5; limbs.push([P, M, r, r * 0.66, 0], [M, [x * 0.95, y, z * 0.95], r * 0.66, r * 0.22, 0]); }
  return { q, lumps, limbs, rnd };
}
// видимость неба в точке кроны: чем глубже и ниже, тем темнее
const crownLight = (t, x, y, z) => { const { q } = t, m = (q.H + q.lo) / 2, e = Math.hypot(x / q.w, (y - m) / ((q.H - q.lo) / 2), z / q.w), u = (y - q.lo) / (q.H - q.lo); return Math.min(1, 0.34 + 0.46 * Math.min(1, e) ** 2 + 0.3 * Math.max(0, u)); };
// Ближние деревья объёмные (ствол, ветви, ветки с листьями), дальние картинкой, которая смотрит на игрока.
// Ближние берутся из общего списка: K самых близких; граница uEye.z подвигается так, чтобы замена совпала.
class CityGreens {
  constructor(w, rn) {
    this.w = w; this.rn = rn; this.cells = new Set(); this.eye = { value: new D(1e9, 1e9, 0) };
    this.K = [16, 36, 70][be.tier]; this.R = [34, 50, 70][be.tier];
    const col = `vec3 lf(vec4 q,float t){return mix(vec3(dot(pow(q.rgb,vec3(2.2)),vec3(.3,.6,.1))),pow(q.rgb,vec3(2.2)),.80)*.52*(.78+.44*t)*mix(vec3(1.16,1.0,.80),vec3(.92,1.0,.98),fract(t*7.3));}`, map = mountainMaps.cityTrees;
    const H = `const float CH[4]=float[4](${CITY_TREES.map((q) => (q.H * 1.02).toFixed(3)).join()});`;
    this.far = rn(new ye({ map, alphaTest: 0.38, side: Ge, roughness: 1 }), (m) => {
      m.uniforms.uEye = this.eye;
      m.vertexShader = "attribute vec2 tk;uniform float uT;uniform vec3 uEye;varying vec2 vTu;varying float vTs;" + H + "\n" + m.vertexShader
        .replace("#include <beginnormal_vertex>", `vec3 wc=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;vec2 td=normalize(cameraPosition.xz-wc.xz+vec2(.001));float fl=tk.y>.5?-1.:1.;vec3 objectNormal=normalize(vec3(td.y,0.,-td.x)*position.x*fl*1.7+vec3(td.x*.7,.35+position.y*.5,td.y*.7));`)
        .replace("#include <begin_vertex>", `float kk=tk.x,hh=CH[int(kk+.5)];vec3 transformed=vec3(td.y*position.x*fl,position.y,-td.x*position.x*fl)*hh*step(uEye.z,distance(wc.xz,uEye.xy));
 transformed.x+=position.y*position.y*hh*.010*sin(uT*1.1+wc.x*.13);vTu=vec2((kk+.006+uv.x*.988)*.25,.504+uv.y*.492);vTs=tk.y;`);
      m.fragmentShader = m.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vTu;varying float vTs;" + col)
        .replace("#include <map_fragment>", "{vec4 q=texture2D(map,vTu);q.a*=1.+min(vFogDepth*.010,1.5);diffuseColor.a*=q.a;diffuseColor.rgb*=lf(q,vTs);}").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
    }, "cityfar");
    this.near = rn(new ye({ map, alphaTest: 0.4, side: Ge, roughness: 1 }), (m) => {
      m.vertexShader = "attribute vec2 tk;attribute vec4 cl;uniform float uT;varying vec2 vTu;varying float vTs;varying vec4 vCl;\n" + m.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
vTu=uv;vTs=tk.y;vCl=cl;{vec3 wc=instanceMatrix[3].xyz;float s=position.y*position.y*.0011;transformed.x+=s*sin(uT*1.1+wc.x*.13);if(cl.a>.5){float f=uT*2.3+wc.z+dot(position,vec3(1.7,1.1,2.3));transformed+=vec3(sin(f),sin(f*1.3)*.6,cos(f*.9))*.022;}}`);
      m.fragmentShader = m.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vTu;varying float vTs;varying vec4 vCl;" + col)
        .replace("#include <map_fragment>", "if(vCl.a>.5){vec4 q=texture2D(map,vTu);q.a*=1.+min(vFogDepth*.02,.8);diffuseColor.a*=q.a;diffuseColor.rgb*=lf(q,vTs)*vCl.r;}else{float b=fract(sin(dot(floor(vec2(vTu.x*9.,vTu.y*7.)),vec2(12.9,78.2)))*43758.5);diffuseColor.rgb*=vCl.rgb*(.72+.5*b);if(vCl.r>.3)diffuseColor.rgb*=mix(1.,.16,step(.80,fract(sin(floor(vTu.y*9.)*12.9)*43758.5))*step(b,.62));}").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
    }, "citynear");
    this.shade = new Mn({ color: 0x000000, transparent: !0, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    rn(this.shade, (m) => {
      m.uniforms.uK = { value: 0 }; this.shade.userData.k = m.uniforms.uK;
      m.vertexShader = "varying vec2 vQ;varying vec2 vS;\n" + m.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ=position.xz*2.;vS=instanceMatrix[3].xz;");
      m.fragmentShader = "varying vec2 vQ,vS;uniform float uK;float sh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4581.3);}float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1.,0.)),f.x),mix(sh(i+vec2(0.,1.)),sh(i+1.),f.x),f.y);}\n" + m.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n{float n=sn(vQ*3.+vS)*.55+sn(vQ*9.+vS)*.45,d=length(vQ);diffuseColor.a=uK*smoothstep(1.,.55,d+(n-.5)*.7)*(.55+.45*smoothstep(.30,.55,n));}");
    }, "cityshade");
    this.quad = new Ke(1, 1).translate(0, 0.5, 0);
    this.o = new ze();
    this.set = CITY_TREES.map((_, k) => { const g = this.model(k), tk = (g.tk = new Ds(new Float32Array(this.K * 2), 2)); g.setAttribute("tk", tk); const m = new Fr(g, this.near, this.K); m.count = 0; m.frustumCulled = !1; w.group.add(m); m.matrixAutoUpdate = !1; return m; });
    this.dark = new Fr(new Ke(1, 1).rotateX(-Math.PI / 2), this.shade, this.K); this.dark.count = 0; this.dark.frustumCulled = !1; this.dark.renderOrder = 1; w.group.add(this.dark);
  }
  model(k) {
    const t = cityTree(k), { q, rnd } = t, p = [], n = [], uv = [], cl = [], ix = [], v3 = (a, b, s) => a.map((e, i) => e + b[i] * s), nm = (a) => { const l = Math.hypot(...a) || 1; return a.map((e) => e / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (const [A, B, ra, rb, tr] of t.limbs) { const m = tr ? 7 : 4, b = p.length / 3, d = nm(v3(B, A, -1)), s = nm(X(d, [0.31, 0.11, 0.94])), e = X(d, s); for (let i = 0; i <= m; i++) { const a = (i / m) * 6.2832, N = s.map((c, j) => c * Math.cos(a) + e[j] * Math.sin(a)); for (const [P, r, y] of [[A, ra, A[1]], [B, rb, B[1]]]) { p.push(...v3(P, N, r)); n.push(...N); uv.push(i / m, y); cl.push(...(k === 2 && !tr ? [0.1, 0.075, 0.055] : q.bark), 0); } } for (let i = 0; i < m; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const mid = (q.H + q.lo) / 2, per = [6, 6, 5, 4][k] + (be.tier > 1 ? 1 : 0);
    for (const [x, y, z, r] of t.lumps) for (let i = 0; i < per; i++) {
      const a = i * 2.4 + rnd() * 6.3, e = rnd() * 1.5 - 0.6, c = Math.sqrt(Math.max(0, 1 - e * e)), D = [Math.cos(a) * c, e, Math.sin(a) * c], P = [x + D[0] * r * 0.5, y + D[1] * r * 0.45, z + D[2] * r * 0.5], F = nm([D[0] + (rnd() - 0.5) * 0.9, D[1] * 0.7 + 0.35 + (rnd() - 0.5) * 0.6, D[2] + (rnd() - 0.5) * 0.9]), s = nm(X(F, [rnd() - 0.5, 1, rnd() - 0.5])), u = X(s, F), h = r * (0.78 + 0.2 * rnd()), b = p.length / 3;
      for (const [i2, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const C = P.map((c2, m) => c2 + (s[m] * i2 + u[m] * j) * h * 0.95); p.push(...C); n.push(...nm([C[0] / q.w + D[0] * 0.6, (C[1] - mid) / (q.H - q.lo) + 0.45 + D[1] * 0.5, C[2] / q.w + D[2] * 0.6])); uv.push((k + 0.5 + i2 * 0.492) * 0.25, (0.5 + j * 0.49) * 0.5); cl.push(crownLight(t, ...C) * 1.02, 0, 0, 1); }
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new Ce();
    g.setAttribute("position", new se(p, 3)); g.setAttribute("normal", new se(n, 3)); g.setAttribute("uv", new se(uv, 2)); g.setAttribute("cl", new se(cl, 4)); g.setIndex(ix);
    return g;
  }
  // деревья квартала: [x, y, z, размер, случай, порода]
  cell(list, cx, cz) {
    const g = new Ce(), o = this.o; for (const k of ["position", "normal", "uv"]) g.setAttribute(k, this.quad.attributes[k]); g.setIndex(this.quad.index);
    g.setAttribute("tk", new Ds(new Float32Array(list.flatMap((q) => [q[5] | 0, q[4]])), 2));
    const f = new Fr(g, this.far, list.length);
    list.forEach((q, i) => { o.position.set(q[0] - cx, q[1], q[2] - cz); o.rotation.set(0, 0, 0); o.scale.setScalar(q[3]); o.updateMatrix(); f.setMatrixAt(i, o.matrix); });
    f.computeBoundingSphere(); f.boundingSphere.radius += 18; f.boundingSphere.center.y += 5;
    f.position.set(cx, 0, cz); f.castShadow = !1; f.receiveShadow = !1;
    this.cells.add(list); this.stale = 1;
    return f;
  }
  step(x, z, now) {
    if (this.shade.userData.k) this.shade.userData.k.value = 0.46 * (1 - 0.85 * Lt(lampK, 0, 1)) * (1 - 0.6 * be.wet.value);
    if (!this.stale && !now && (this.w.frame % 6 || Math.hypot(x - this.eye.value.x, z - this.eye.value.y) < 1.2)) return;
    this.stale = 0;
    const R = this.R, near = [], o = this.o;
    for (const l of this.cells) for (const q of l) { const d = (q[0] - x) ** 2 + (q[2] - z) ** 2; d < R * R && near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    this.eye.value.set(x, z, near.length > this.K ? Math.sqrt(near[this.K][0]) : R);
    near.length = Math.min(near.length, this.K);
    const n = [0, 0, 0, 0], L = an.position.clone().sub(an.target.position).normalize(), sx = Lt(-L.x / Math.max(L.y, 0.2), -1.6, 1.6), sz = Lt(-L.z / Math.max(L.y, 0.2), -1.6, 1.6), ln = Math.hypot(sx, sz), an2 = Math.atan2(sx, sz);
    near.forEach(([, q], i) => {
      const k = q[5] | 0, m = this.set[k], T = CITY_TREES[k];
      o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[4] * 40, 0); o.scale.setScalar(q[3]); o.updateMatrix(); m.setMatrixAt(n[k], o.matrix); m.geometry.tk.setXY(n[k]++, k, q[4]);
      const c = ((T.lo + T.H) / 2) * q[3] * 0.8; o.position.set(q[0] + sx * c, Math.max(this.w.h(q[0], q[2]), this.w.h(q[0] + sx * c, q[2] + sz * c)) + 0.05, q[2] + sz * c); o.rotation.set(0, an2, 0); o.scale.set(T.w * 2.3 * q[3], 1, (T.w * 2.3 + ln * (T.H - T.lo) * 0.55) * q[3]); o.updateMatrix(); this.dark.setMatrixAt(i, o.matrix);
    });
    this.set.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.geometry.tk.needsUpdate = !0; });
    this.dark.count = near.length; this.dark.visible = near.length > 0; this.dark.instanceMatrix.needsUpdate = !0;
  }
  dispose() { for (const m of [...this.set, this.dark]) { this.w.group.remove(m); m.dispose(); m.geometry.dispose(); } this.quad.dispose(); this.far.dispose(); this.near.dispose(); this.shade.dispose(); }
}
