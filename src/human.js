// ---------- Люди: одна модель и один скелет для игрока, жителей и патрульного.
// Данные: assets/people56.bin (tools/people). Тело MakeHuman CC0, движения CMU: mocap.cs.cmu.edu, NSF EIA-0196217.
// Crowd рисует много людей одним вызовом на подробность: кости каждого лежат строкой в текстуре.
const Human = (() => {
  const NB = 74, SLOT = 8, W0 = NB * 3 + SLOT;
  // части, которые можно спрятать (номера из tools/people/clothes.py)
  const PART = { hair: 1, tee: 2, short: 3, long: 4, jacket: 5, beanie: 6, cap: 7, hood: 8, pack: 9, nojacket: 10, head: 11 };
  const HAND = [[10, 18, 14, 0], [16, 24, 14, 0], [22, 30, 18, 0], [28, 36, 22, 0], [33, 40, 24, 0]];
  let D = null, wait = null, R = null, mats = null;
  const rest = new Float32Array(NB * 3), off = new Float32Array(NB * 3), par = new Int16Array(NB);
  const load = () => (wait ||= (async () => {
    if (!Man.ready || typeof DecompressionStream === "undefined") throw new Error("нет скелета");
    const z = Uint8Array.from(atob("@@ASSET_people56.bin@@"), (c) => c.charCodeAt(0)), raw = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), n = new DataView(raw.buffer).getUint32(0, !0), h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
    R = Man.R;
    R.B.forEach((b, i) => { par[i] = b.parent; for (let k = 0; k < 3; k++) ((rest[i * 3 + k] = b.head[k]), (off[i * 3 + k] = b.head[k] - (b.parent < 0 ? 0 : R.B[b.parent].head[k]))); });
    let at = 4 + n;
    const un = (v) => (v >>> 1) ^ -(v & 1), b8 = (V, C, A) => { const o = new A(V * C); for (let q = 0; q < C; q++) for (let i = 0, p = 0; i < V; i++) o[i * C + q] = p = (p + raw[at++]) & 255; return o; };
    const geo = ([V, I]) => {
      const P = new Float32Array(V * 3);
      for (let q = 0; q < 3; q++) { for (let i = 0, p = 0; i < V; i++) ((p = ((p + un(raw[at + i] | (raw[at + V + i] << 8))) << 16) >> 16), (P[i * 3 + q] = p / 16000)); at += 2 * V; }
      const N = new Int8Array(b8(V, 3, Uint8Array).buffer), c3 = b8(V, 3, Uint8Array), kd = b8(V, 1, Uint8Array), W = b8(V, 4, Uint8Array), B = b8(V, 4, Uint8Array), A = new Uint8Array(V * 4), X = V < 65536 ? new Uint16Array(I) : new Uint32Array(I);
      for (let i = 0; i < V; i++) ((A[i * 4] = c3[i * 3]), (A[i * 4 + 1] = c3[i * 3 + 1]), (A[i * 4 + 2] = c3[i * 3 + 2]), (A[i * 4 + 3] = kd[i]));
      for (let i = 0, p = 0; i < I; i++) X[i] = p += un(raw[at + i] | (raw[at + I + i] << 8) | (raw[at + 2 * I + i] << 16));
      at += 3 * I;
      return { P, N, A, W, B, X };
    };
    const lods = { civil: h.civil.map(geo), cop: h.cop.map(geo) }, clips = {};
    for (const k in h.clips) {
      const [f, T, v] = h.clips[k], C = 3 + h.act.length * 4, a = new Int16Array(f * C), m = f * C;
      for (let q = 0, i = 0; q < C; q++) for (let j = 0, p = 0; j < f; j++, i++) { p = ((p + un(raw[at + i] | (raw[at + m + i] << 8))) << 16) >> 16; a[j * C + q] = p; }
      at += 2 * m;
      clips[k] = { f, T, v, C, a };
    }
    D = { lods, clips, act: h.act, relax: h.relax };
    // расслабленная кисть: от указательного к мизинцу пальцы согнуты всё сильнее
    { const p = R.pose(), F = FingerGrip(Man.T, R); p.fk(); for (const k of ["L", "R"]) F.apply(p, k, HAND); let n = 0; for (let b = 0; b < NB; b++) if (!h.act.includes(b)) { /finger|metacarpal/.test(R.B[b].name) && (D.relax[n] = [p.l[b].x, p.l[b].y, p.l[b].z, p.l[b].w]); n++; } }
    return D;
  })());

  const near = (a, b, o, k) => { const s = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0 ? -k : k, r = 1 - k; let m = 0; for (let i = o; i < o + 4; i++) { a[i] = a[i] * r + b[i] * s; m += a[i] * a[i]; } m = 1 / Math.sqrt(m || 1); for (let i = o; i < o + 4; i++) a[i] *= m; };
  // ---------- поза: местные повороты l, мировые q и точки p без создания объектов
  class Pose {
    constructor() { this.l = new Float32Array(NB * 4); this.q = new Float32Array(NB * 4); this.p = new Float32Array(NB * 3); this.r = [0, 0, 0]; let n = 0; for (let b = 0; b < NB; b++) { this.l[b * 4 + 3] = 1; D.act.includes(b) || this.l.set(D.relax[n++], b * 4); } }
    rest() { let n = 0; for (let b = 0; b < NB; b++) D.act.includes(b) || this.l.set(D.relax[n++], b * 4); return this; }
    begin() { this.w = 0; this.r[0] = this.r[1] = this.r[2] = 0; for (const b of D.act) this.l.fill(0, b * 4, b * 4 + 4); return this; }
    // u доля цикла 0..1, w вес
    add(name, u, w) {
      if (w < 0.002) return this;
      const c = D.clips[name], l = this.l, x = (u - Math.floor(u)) * c.f, i = Math.floor(x) % c.f, j = (i + 1) % c.f, t = x - Math.floor(x), A = i * c.C, B = j * c.C, a = c.a, first = !this.w;
      for (let k = 0; k < 3; k++) this.r[k] += ((a[A + k] * (1 - t) + a[B + k] * t) / 16000) * w;
      for (let n = 0; n < D.act.length; n++) {
        const o = D.act[n] * 4, e = A + 3 + n * 4, g = B + 3 + n * 4, s2 = a[e] * a[g] + a[e + 1] * a[g + 1] + a[e + 2] * a[g + 2] + a[e + 3] * a[g + 3] < 0 ? -t : t, s1 = 1 - t;
        const q0 = a[e] * s1 + a[g] * s2, q1 = a[e + 1] * s1 + a[g + 1] * s2, q2 = a[e + 2] * s1 + a[g + 2] * s2, q3 = a[e + 3] * s1 + a[g + 3] * s2, k = (!first && q0 * l[o] + q1 * l[o + 1] + q2 * l[o + 2] + q3 * l[o + 3] < 0 ? -w : w) / 32000;
        ((l[o] += q0 * k), (l[o + 1] += q1 * k), (l[o + 2] += q2 * k), (l[o + 3] += q3 * k));
      }
      this.w += w;
      return this;
    }
    end() { const l = this.l, w = 1 / (this.w || 1); for (let k = 0; k < 3; k++) this.r[k] *= w; for (const b of D.act) { const o = b * 4, m = 1 / (Math.hypot(l[o], l[o + 1], l[o + 2], l[o + 3]) || 1); ((l[o] *= m), (l[o + 1] *= m), (l[o + 2] *= m), (l[o + 3] *= m)); } return this; }
    // довернуть кость в местных осях: сначала эта добавка, потом поза
    turn(b, x, y, z) {
      const c1 = Math.cos(x / 2), s1 = Math.sin(x / 2), c2 = Math.cos(y / 2), s2 = Math.sin(y / 2), c3 = Math.cos(z / 2), s3 = Math.sin(z / 2), l = this.l, o = b * 4;
      const ax = s1 * c2 * c3 + c1 * s2 * s3, ay = c1 * s2 * c3 - s1 * c2 * s3, az = c1 * c2 * s3 + s1 * s2 * c3, aw = c1 * c2 * c3 - s1 * s2 * s3, X = l[o], Y = l[o + 1], Z = l[o + 2], W = l[o + 3];
      ((l[o] = aw * X + ax * W + ay * Z - az * Y), (l[o + 1] = aw * Y - ax * Z + ay * W + az * X), (l[o + 2] = aw * Z + ax * Y - ay * X + az * W), (l[o + 3] = aw * W - ax * X - ay * Y - az * Z));
    }
    fk() {
      const { l, q, p } = this;
      for (let i = 0; i < NB; i++) {
        const o = i * 4, e = i * 3, g = par[i];
        if (g < 0) { ((q[o] = l[o]), (q[o + 1] = l[o + 1]), (q[o + 2] = l[o + 2]), (q[o + 3] = l[o + 3]), (p[e] = this.r[0]), (p[e + 1] = this.r[1]), (p[e + 2] = this.r[2])); continue; }
        const a = g * 4, ax = q[a], ay = q[a + 1], az = q[a + 2], aw = q[a + 3], X = l[o], Y = l[o + 1], Z = l[o + 2], W = l[o + 3];
        ((q[o] = aw * X + ax * W + ay * Z - az * Y), (q[o + 1] = aw * Y - ax * Z + ay * W + az * X), (q[o + 2] = aw * Z + ax * Y - ay * X + az * W), (q[o + 3] = aw * W - ax * X - ay * Y - az * Z));
        const vx = off[e], vy = off[e + 1], vz = off[e + 2], tx = 2 * (ay * vz - az * vy), ty = 2 * (az * vx - ax * vz), tz = 2 * (ax * vy - ay * vx), f = g * 3;
        ((p[e] = p[f] + vx + aw * tx + ay * tz - az * ty), (p[e + 1] = p[f + 1] + vy + aw * ty + az * tx - ax * tz), (p[e + 2] = p[f + 2] + vz + aw * tz + ax * ty - ay * tx));
      }
      return this;
    }
    // местные повороты из мировых
    local() { const { l, q } = this; this.r[0] = this.p[0]; this.r[1] = this.p[1]; this.r[2] = this.p[2]; for (let i = 0; i < NB; i++) { const o = i * 4, a = par[i] * 4; if (a < 0) { l[o] = q[o]; l[o + 1] = q[o + 1]; l[o + 2] = q[o + 2]; l[o + 3] = q[o + 3]; continue; } const ax = -q[a], ay = -q[a + 1], az = -q[a + 2], aw = q[a + 3], X = q[o], Y = q[o + 1], Z = q[o + 2], W = q[o + 3]; l[o] = aw * X + ax * W + ay * Z - az * Y; l[o + 1] = aw * Y - ax * Z + ay * W + az * X; l[o + 2] = aw * Z + ax * Y - ay * X + az * W; l[o + 3] = aw * W - ax * X - ay * Y - az * Z; } return this; }
    // смешать местные повороты с другой позой, вес на каждую кость
    mix(o2, w) { for (let i = 0; i < NB; i++) { const k = w(i); if (k > 0) near(this.l, o2.l, i * 4, k); } return this; }
    // смешать готовые мировые позы
    blend(o2, k) { for (let i = 0; i < NB; i++) { near(this.q, o2.q, i * 4, k); for (let j = i * 3; j < i * 3 + 3; j++) this.p[j] += (o2.p[j] - this.p[j]) * k; } return this; }
    // скелет HumanRig <-> плоские массивы: нужен решателям рук и ног
    to(P) { for (let i = 0; i < NB; i++) { const o = i * 4, e = i * 3; (P.l[i].set(this.l[o], this.l[o + 1], this.l[o + 2], this.l[o + 3]), P.q[i].set(this.q[o], this.q[o + 1], this.q[o + 2], this.q[o + 3]), P.p[i].set(this.p[e], this.p[e + 1], this.p[e + 2])); } return P; }
    from(P) { for (let i = 0; i < NB; i++) { const o = i * 4, e = i * 3, q = P.q[i], p = P.p[i]; ((this.q[o] = q.x), (this.q[o + 1] = q.y), (this.q[o + 2] = q.z), (this.q[o + 3] = q.w), (this.p[e] = p.x), (this.p[e + 1] = p.y), (this.p[e + 2] = p.z)); } return this; }
    write(a, row) {
      const { q, p } = this;
      for (let i = 0, o = row * W0 * 4; i < NB; i++, o += 12) {
        const x = q[i * 4], y = q[i * 4 + 1], z = q[i * 4 + 2], w = q[i * 4 + 3], e = i * 3, hx = rest[e], hy = rest[e + 1], hz = rest[e + 2], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
        ((a[o] = 1 - yy - zz), (a[o + 1] = xy - wz), (a[o + 2] = xz + wy), (a[o + 4] = xy + wz), (a[o + 5] = 1 - xx - zz), (a[o + 6] = yz - wx), (a[o + 8] = xz - wy), (a[o + 9] = yz + wx), (a[o + 10] = 1 - xx - yy));
        ((a[o + 3] = p[e] - a[o] * hx - a[o + 1] * hy - a[o + 2] * hz), (a[o + 7] = p[e + 1] - a[o + 4] * hx - a[o + 5] * hy - a[o + 6] * hz), (a[o + 11] = p[e + 2] - a[o + 8] * hx - a[o + 9] * hy - a[o + 10] * hz));
      }
    }
  }

  // ---------- материал. Вершина: кости и краски человека из текстуры, строка row
  const HEAD = `attribute vec4 ak,skinIndex,skinWeight;attribute float row;uniform sampler2D hb;varying vec3 vO,vC1,vC2;varying vec4 vA;
vec4 hT(int i){return texelFetch(hb,ivec2(i,int(row+.5)),0);}
vec4 h0,h1,h2;vec3 hP;
void hSkin(){ivec4 b=ivec4(skinIndex+.5)*3;h0=hT(b.x)*skinWeight.x;h1=hT(b.x+1)*skinWeight.x;h2=hT(b.x+2)*skinWeight.x;
 if(skinWeight.y>0.){h0+=hT(b.y)*skinWeight.y;h1+=hT(b.y+1)*skinWeight.y;h2+=hT(b.y+2)*skinWeight.y;}
 if(skinWeight.z>0.){h0+=hT(b.z)*skinWeight.z;h1+=hT(b.z+1)*skinWeight.z;h2+=hT(b.z+2)*skinWeight.z;}
 if(skinWeight.w>0.){h0+=hT(b.w)*skinWeight.w;h1+=hT(b.w+1)*skinWeight.w;h2+=hT(b.w+2)*skinWeight.w;}
 float kd=floor(ak.w+.5),pt=floor(kd/16.),k=kd-pt*16.;vec4 s=hT(${NB * 3});hP=position;
 // под кепкой и шапкой волосы прижаты
 if(k>.5&&k<1.5&&s.w>65535.5){vec3 c=vec3(0.,1.648,.032);hP=c+(hP-c)*mix(1.,.90,smoothstep(1.60,1.68,position.y));}
 if(mod(floor(mod(s.w,65536.)/exp2(pt)),2.)>.5){h0=h1=h2=vec4(0.);hP=vec3(0.);}
 vO=position;vA=vec4(ak.xyz/255.,k);
 if(k<.5){vC1=s.rgb;vC2=s.rgb*vec3(1.05,.8,.75);}else if(k<1.5){vC1=hT(${NB * 3 + 1}).rgb;vC2=vC1*1.9+.006;}else if(k<2.5){vC1=hT(${NB * 3 + 2}).rgb;vC2=vC1;}else if(k<3.5){vC1=hT(${NB * 3 + 3}).rgb;vC2=hT(${NB * 3 + 4}).rgb;}
 else if(k<4.5){vec4 q=hT(${NB * 3 + 5});vC1=q.rgb;vC2=mix(q.rgb,q.rgb*2.1+.02,q.w);}else if(k<5.5){vC1=hT(${NB * 3 + 6}).rgb;vC2=vC1*.45+.02;}else if(k<6.5){vC1=vC2=vec3(hT(${NB * 3 + 6}).w);}else if(k<7.5){vC1=vC2=vec3(.028);}else if(k<8.5){vC1=hT(${NB * 3 + 7}).rgb;vC2=vC1;}else{vC1=vC2=ak.xyz*ak.xyz/65025.;}
}
`;
  const vert = (s) => "#define HSK\n" + HEAD + s.replace("#include <beginnormal_vertex>", "hSkin();vec3 objectNormal=vec3(dot(h0.xyz,normal),dot(h1.xyz,normal),dot(h2.xyz,normal));").replace("#include <begin_vertex>", `${s.includes("beginnormal_vertex") ? "" : "hSkin();"}vec4 h4=vec4(hP,1.);vec3 transformed=vec3(dot(h0,h4),dot(h1,h4),dot(h2,h4));`);
  const FRAG = `{float k=vA.w,px=length(fwidth(vO)),nr=1.-smoothstep(.0002,.0007,px);vec3 c=mix(vC1,vC2,clamp(vA.g,0.,1.));float s=vA.r,y=vO.y,x=abs(vO.x);
#define LN(d,w) (1.-smoothstep(w,w+max(px*1.2,.0008),abs(d)))
 if(k<8.6){if(k>1.5&&k<2.5){c*=1.+.10*nr*sin(vO.x*2600.)*sin(y*2600.);if(x<.30)c*=1.-.35*LN(y-.902,.0008);}
 else if(k>2.5&&k<3.5){float body=step(x,.19+.25*(y-1.2));if(hJ>.5)c=mix(c,vC2,smoothstep(1.3345,1.3355+px,y)*step(x,.30));else if(hJ<-.5)c=mix(c,vC2,smoothstep(.0,.002,x-.205-(1.42-y)*.12)*step(1.05,y));
  float z=step(0.,vO.z)*step(.84,y);s*=1.-.72*LN(x,.0022)*z;c=mix(c,vec3(.30),.75*nr*LN(x,.0012)*z*step(.35,fract(y*260.)));s*=1.-.5*body*LN(y-.868,.0010);s*=1.-.6*step(0.,vO.z)*LN(x-.125+(y-1.0)*.28,.0014)*smoothstep(.925,.935,y)*smoothstep(1.085,1.075,y);c*=1.+.14*nr*sin((vO.x+vO.z+y)*3100.);}
 else if(k>3.5&&k<4.5){float w=sin((vO.x*.8+y+vO.z*.4)*3600.);c*=1.+.16*w*nr;s*=1.-.45*step(0.,vO.z)*LN(vO.x,.0010)*step(.84,y);s*=1.-.5*step(.10,vO.z*-1.+.10)*0.;s*=1.-.45*LN(y-.083,.0010);float q=max(abs(x-.088)-.047,abs(y-.868)-.052);s*=1.-.45*step(vO.z,-.02)*LN(q,.0012);}
 else if(k>.5&&k<1.5)c*=.8+.5*nr*sin(vO.x*900.+sin(y*300.)*2.);}
 else s=1.;
 diffuseColor.rgb=c*s;}`;
  function make(tex) {
    const u = { value: tex }, patch = (r) => {
      r.uniforms.hb = u;
      r.vertexShader = vert(r.vertexShader).replace("varying vec4 vA;", "varying vec4 vA;varying float vJ;").replace("vO=position;", `vJ=hT(${NB * 3 + 4}).w;vO=position;`);
      r.fragmentShader = "varying vec3 vO,vC1,vC2;varying vec4 vA;varying float vJ;\n" + r.fragmentShader.replace("#include <color_fragment>", "float hJ=vJ;" + FRAG).replace("#include <roughnessmap_fragment>", "float roughnessFactor=vA.w<.5?.58:vA.w<1.5?.62:vA.w>4.5&&vA.w<6.5?.55:.88;");
    };
    const near = Fn(new ye({ roughness: 0.85 }), patch, "human56n"), mat = rn(new ye({ roughness: 0.85 }), patch, "human56"), dep = new Lh({ depthPacking: v0 });
    dep.onBeforeCompile = (r) => { r.uniforms.hb = u; r.vertexShader = vert(r.vertexShader); };
    dep.customProgramCacheKey = () => "human56d";
    return { near, mat, dep };
  }
  const Tex = Object.getPrototypeOf(Ln);
  // ---------- толпа. rows сколько людей, top самая подробная модель для них
  class Crowd {
    constructor(group, rows, { top = 0, shadow = true, near = false } = {}) {
      this.group = group; this.rows = rows; this.top = top;
      this.a = new Float32Array(W0 * rows * 4);
      const t = (this.tex = new Tex({ data: this.a, width: W0, height: rows }, void 0, 1001, 1001, 1003, 1003, 1023, 1015, 1, ""));
      (t.isDataTexture = !0), (t.generateMipmaps = !1), (t.flipY = !1), (t.unpackAlignment = 1), (t.needsUpdate = !0);
      this.m = make(t); this.sets = {};
      for (const kind of near ? ["civil"] : ["civil", "cop"]) this.sets[kind] = D.lods[kind].map((d, l) => {
        if (l < top || (near && l)) return null;
        const g = new Ce(), n = near ? 1 : rows;
        (g.setAttribute("position", new De(d.P, 3)), g.setAttribute("normal", new De(d.N, 3, !0)), g.setAttribute("ak", new De(d.A, 4)), g.setAttribute("skinIndex", new De(d.B, 4)), g.setAttribute("skinWeight", new De(d.W, 4, !0)), g.setIndex(new De(d.X, 1)));
        const r = new Ds(new Float32Array(n), 1); g.setAttribute("row", r);
        const m = new Fr(g, near ? this.m.near : this.m.mat, n);
        ((m.customDepthMaterial = this.m.dep), (m.frustumCulled = !1), (m.castShadow = shadow && (near || l < 2 || be.tier > 1)), (m.count = 0), (m.visible = !1), group.add(m));
        return { m, r, n: 0 };
      });
      this.o = new ze();
      // мягкая тень под ногами: видна и там, где солнца нет
      const c = new De(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3), bg = new Ce(); bg.setAttribute("position", c); bg.setIndex([0, 2, 1, 0, 3, 2]);
      const bm = rn(new Mn({ color: "#000", transparent: !0, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), (r) => { r.vertexShader = r.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=position.xz;"); r.fragmentShader = r.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vB;").replace("#include <color_fragment>", "float bq=1.-min(1.,dot(vB,vB));diffuseColor.a=.5*bq*bq;"); }, "blob56");
      const b = (this.blob = new Fr(bg, bm, rows)); b.frustumCulled = !1; b.count = 0; b.visible = !1; b.renderOrder = 1; group.add(b); this.bn = 0;
    }
    begin() { this.bn = 0; for (const k in this.sets) for (const s of this.sets[k]) s && (s.n = 0); }
    // краски и спрятанные части человека в строку row
    dress(row, f) {
      const o = (row * W0 + NB * 3) * 4, a = this.a; let hide = 0; for (const k of f.hide) hide |= 1 << PART[k];
      a.set([...f.skin, hide + (f.press ? 65536 : 0), ...f.hair, 0, ...f.top, 0, ...f.jacket, 0, ...f.accent, f.style || 0, ...f.pants, f.denim || 0, ...f.shoe, f.sole ?? 0.62, ...f.cap, 0], o);
    }
    put(kind, lod, row, x, y, z, yaw, size, flat = 0) { const s = this.sets[kind][Math.max(lod, this.top)]; if (!s || s.n >= this.rows) return; const o = this.o; (o.position.set(x, y, z), o.rotation.set(0, yaw, 0), o.scale.setScalar(size), o.updateMatrix(), s.m.setMatrixAt(s.n, o.matrix)); s.r.array[s.n++] = row; if (this.bn < this.rows && !flat) { o.position.y += 0.025; o.scale.set(0.34 * size, 1, 0.3 * size); o.updateMatrix(); this.blob.setMatrixAt(this.bn++, o.matrix); } }
    end() { this.blob.count = this.bn; this.blob.visible = this.bn > 0; this.blob.instanceMatrix.needsUpdate = !0; for (const k in this.sets) for (const s of this.sets[k]) if (s) { s.m.count = s.n; s.m.visible = s.n > 0; if (s.n) s.m.instanceMatrix.needsUpdate = s.r.needsUpdate = !0; } this.tex.needsUpdate = !0; }
    dispose() { this.group.remove(this.blob); this.blob.geometry.dispose(); this.blob.material.dispose(); this.blob.dispose(); for (const k in this.sets) for (const s of this.sets[k]) if (s) { s.m.removeFromParent(); s.m.geometry.dispose(); s.m.dispose(); } this.tex.dispose(); this.m.near.dispose(); this.m.mat.dispose(); this.m.dep.dispose(); }
  }

  // ---------- одежда. Цвета в линейном свете
  const lin = (h) => { const v = parseInt(h.slice(1), 16); return [16, 8, 0].map((s) => (((v >> s) & 255) / 255) ** 2.2); }, L = (s) => s.split(" ").map((c) => lin("#" + c));
  const SKIN = L("d9a682 c98f6a e0b394 b77d58 8f5c3e cf9a76"), HAIR = L("1d1613 2c201a 3b2a1f 14110f 54402e 6f675f"), TOP = L("c9cbc7 23282f 6d2b2a 2f4a5e 47573f 8a8f94 b49a6a 3b3f5c"), JACK = L("20262e 3a4634 4a3526 2c3f58 5b5f63 6b2f2c 15171a 7a6b4d"), ACC = L("c65a1a d8d6ce 2f5f8a 8d9296 1b1e22 b3322c"), PANT = L("2b3a55 1f2733 3d5274 2a2b2e 5b5140 3a3f37"), SHOE = L("d8d8d4 1b1c1f 7a2c28 31445c 6a4a30"), CAP = L("20262e 7a2622 3a4634 8a8f94 2c3f58");
  function outfit(seed) {
    const r = (k) => { const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, of = (l, k) => l[Math.floor(r(k) * l.length)], t = r(1), c = r(2), p = Math.floor(r(7) * PANT.length);
    const hide = ["pack"]; t < 0.5 ? hide.push("tee", "short", "long", "nojacket") : t < 0.76 ? hide.push("jacket", "long") : hide.push("jacket", "short");
    (t >= 0.5 || r(3) > 0.35) && hide.push("hood"); const press = c < 0.34; c < 0.17 ? hide.push("beanie") : c < 0.34 ? hide.push("cap") : hide.push("cap", "beanie");
    return { hide, press, skin: of(SKIN, 4), hair: of(HAIR, 5), top: of(TOP, 6), jacket: of(JACK, 8), accent: of(ACC, 9), style: [0, 1, 0, -1][Math.floor(r(10) * 4)], pants: PANT[p], denim: p < 3 ? 1 : 0, shoe: of(SHOE, 11), sole: r(12) < 0.6 ? 0.6 : 0.04, cap: of(CAP, 13) };
  }
  // свой персонаж: тёмная куртка с оранжевым плечом, джинсы, белые кроссовки
  const OWN = () => ({ hide: ["pack", "tee", "short", "long", "nojacket", "hood", "beanie", "cap"], skin: lin("#d2a07c"), hair: lin("#1f1713"), top: lin("#d5d6d2"), jacket: lin("#232a33"), accent: lin("#b4602c"), style: 1, pants: lin("#2f4161"), denim: 1, shoe: lin("#dcdcd8"), sole: 0.66, cap: lin("#232a33") });
  const COP = { hide: [], skin: [0, 0, 0], hair: [0, 0, 0], top: [0, 0, 0], jacket: [0, 0, 0], accent: [0, 0, 0], pants: [0, 0, 0], shoe: [0, 0, 0], cap: [0, 0, 0] };
  return { HAND, load, Pose, Crowd, outfit, OWN, COP, PART, lin, get ready() { return !!D; }, get clips() { return D.clips; }, get R() { return R; } };
})();
window.__human = Human;
