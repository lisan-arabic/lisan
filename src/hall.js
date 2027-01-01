// ---------- Шоурум: бетон с отражением, световые рамы, панорамные окна на Кавказский хребет, мастерская.
// Он же фон главного меню. Пол отражает машину: сцена рисуется второй раз перевёрнутой.
const Hall = (() => {
  const X = 10.5, Z = 13, Y = 4.7, GL = [], night = { value: 0 }, tm = { value: 0 };
  for (const o of [...showroom.children]) o !== Nn && showroom.remove(o);
  const bag = {};
  // копилка деталей: одна сетка на материал
  const put = (m, g, x = 0, y = 0, z = 0, c = [1, 1, 1], r) => {
    r && g.rotateX(r[0] || 0).rotateY(r[1] || 0).rotateZ(r[2] || 0);
    g.translate(x, y, z);
    (bag[m] ||= []).push([g, c]);
  };
  const box = (m, w, h, d, x, y, z, c, r) => put(m, new Ze(w, h, d), x, y, z, c, r);
  const merge = (list) => {
    const p = [], n = [], c = [], ix = [];
    for (const [g, k] of list) {
      const o = p.length / 3, a = g.attributes.position, b = g.attributes.normal;
      for (let i = 0; i < a.count; i++) (p.push(a.getX(i), a.getY(i), a.getZ(i)), n.push(b.getX(i), b.getY(i), b.getZ(i)), c.push(...k));
      for (const i of g.index.array) ix.push(i + o);
      g.dispose();
    }
    const g = new Ce();
    (g.setAttribute("position", new se(p, 3)), g.setAttribute("normal", new se(n, 3)), g.setAttribute("color", new se(c, 3)), g.setIndex(ix));
    return g;
  };
  // ---- вид за окном: небо, пять гряд, снег, дымка, огни села
  const view = new qt(
    new Xn(70, 48, 32),
    new hn({
      side: gn,
      depthWrite: !1,
      uniforms: { n: night, t: tm },
      vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform float n,t;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 d=normalize(v);float a=atan(d.x,d.z)*3.2,y=d.y/max(length(d.xz),.001);
 vec3 day=mix(vec3(.86,.82,.80),vec3(.12,.30,.64),smoothstep(0.,.5,y)),ng=mix(vec3(.050,.075,.13),vec3(.008,.014,.035),smoothstep(0.,.5,y));
 float sun=exp(-22.*((a+4.6)*(a+4.6)*.10+(y-.20)*(y-.20)));day+=vec3(1.5,.85,.4)*sun;
 float cl=smoothstep(.48,.78,fb(vec2(a*1.1+t*.004,y*7.)))*smoothstep(.06,.25,y)*(1.-smoothstep(.5,.9,y));day=mix(day,vec3(1.15,.93,.82),cl*.65);
 vec3 c=mix(day,ng,n);if(n>.1){vec2 g=vec2(a*46.,y*60.);float s=h1(floor(g));c+=n*step(.985,s)*smoothstep(.45,.0,length(fract(g)-.5))*smoothstep(.16,.4,y)*vec3(.8,.9,1.);}
 if(y<-.05)c=mix(vec3(.10,.12,.09),vec3(.006,.008,.012),n);
 gl_FragColor=vec4(c*mix(1.15,1.,n),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    }),
  );
  view.renderOrder = -2;
  showroom.add(view);
  const still = [];
  // дорогой рисунок считается один раз в развёртке сетки, на экран идёт готовая картинка
  const freeze = (m, w, h) => {
    const rt = new ai(w, h, { generateMipmaps: !0, minFilter: 1008, depthBuffer: !1 }), slow = m.material, frag = slow.fragmentShader.replace(/gl_FragColor=vec4\(([\s\S]*?),1\.\);\s*#include <tonemapping_fragment>\s*#include <colorspace_fragment>/, "gl_FragColor=vec4(sqrt(clamp(($1)*.25,0.,1.)),1.);"),
      draw = new hn({ side: Ge, depthTest: !1, depthWrite: !1, uniforms: slow.uniforms, vertexShader: slow.vertexShader.replace(/gl_Position=[^;]*;/, "gl_Position=vec4(uv*2.-1.,0.,1.);"), fragmentShader: frag }), sc = new Br(), q = new qt(m.geometry, draw);
    q.frustumCulled = !1;
    sc.add(q);
    rt.texture.anisotropy = 4;
    m.material = new hn({ side: slow.side, depthWrite: slow.depthWrite, uniforms: { m: { value: rt.texture } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u;uniform sampler2D m;void main(){vec3 c=texture2D(m,u).rgb;gl_FragColor=vec4(c*c*4.,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
    still.push(() => { const o = he.getRenderTarget(); he.setRenderTarget(rt); he.render(sc, Xt); he.setRenderTarget(o); });
  };
  freeze(view, 2048, 1024);
  // ---- хребет за окном: настоящий рельеф, снег по высоте и крутизне, дымка
  {
    const hs2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); },
      n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; (f = f * f * f * (f * (f * 6 - 15) + 10)), (g = g * g * g * (g * (g * 6 - 15) + 10)); const a = hs2(i, j), b = hs2(i + 1, j), c = hs2(i, j + 1), d = hs2(i + 1, j + 1); return a + (b - a) * f + (c - a + (a - b - c + d) * f) * g; },
      ridge = (x, y) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < 7; i++) { let q = 1 - Math.abs(2 * n2(x, y) - 1); ((q *= q * w), (w = Math.min(1, q * 1.9)), (s += q * a), (a *= 0.52)); const X1 = x * 1.62 - y * 1.21 + 5.3; ((y = x * 1.21 + y * 1.62 + 1.7), (x = X1)); } return s; },
      hgt = (x, z) => { const r = Math.hypot(x, z), m = un(24, 62, r), wx = n2(x * 0.06 + 3, z * 0.06) * 9, wz = n2(x * 0.06, z * 0.06 + 8) * 9; return -3.4 + 2.2 * n2(x * 0.09, z * 0.09) * m + Math.pow(m, 1.9) * (0.35 + 0.9 * n2(x * 0.035 + 9, z * 0.035)) * ridge((x + wx * 0.5) * 0.052 + 11, (z + wz * 0.5) * 0.052 + 4) * 20; },
      A = Ee > 1 ? 560 : Ee ? 400 : 260, B = Ee > 1 ? 84 : Ee ? 60 : 40, p = [], nn = [], uv = [], ix = [], R0 = 22, R1 = 69;
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const a = Math.PI * 0.42 + (i / A) * Math.PI * 1.66, r = R0 + (R1 - R0) * Math.pow(j / B, 0.85), x = Math.sin(a) * r, z = Math.cos(a) * r, h = hgt(x, z), e = 0.16;
      p.push(x, h, z);
      uv.push(i / A, j / B);
      const q = new D(h - hgt(x + e, z), e, h - hgt(x, z + e)).normalize();
      nn.push(q.x, q.y, q.z);
      if (i && j) { const o = i * (B + 1) + j; ix.push(o, o - 1, o - B - 2, o, o - B - 2, o - B - 1); }
    }
    const g = new Ce();
    (g.setAttribute("position", new se(p, 3)), g.setAttribute("normal", new se(nn, 3)), g.setAttribute("uv", new se(uv, 2)), g.setIndex(ix));
    const m = new qt(g, new hn({
      side: Ge,
      uniforms: { n: night },
      vertexShader: "varying vec3 p,q;void main(){p=position;q=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p,q;uniform float n;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*9.1)*.08;}
void main(){vec2 u=p.xz*1.9+p.y*vec2(3.7,4.3);float d0=fb(u),e=.1;vec3 g=vec3(fb(u+vec2(e,0.))-d0,0.,fb(u+vec2(0.,e))-d0)/e;vec3 N=normalize(normalize(q)-g*.35);
 vec3 L=normalize(vec3(.55,.42,.72));float li=max(dot(N,L),0.),sk=.5+.5*N.y,r=length(p.xz);
 float snow=smoothstep(2.0,5.0,p.y+d0*3.-1.5)*smoothstep(.34,.60,normalize(q).y+(d0-.5)*.35);
 vec3 rock=mix(vec3(.105,.095,.095),vec3(.21,.185,.165),fb(u*3.))*(.7+.6*d0),grass=mix(vec3(.040,.062,.026),vec3(.105,.120,.048),d0),tr=vec3(.016,.030,.020)*(.6+.9*ns(p.xz*9.));
 vec3 c=mix(mix(grass,tr,smoothstep(.42,.55,ns(p.xz*.42)+.25*d0)),rock,smoothstep(.5,2.6,p.y+d0*1.6)*.9+.1*smoothstep(.75,.5,normalize(q).y));c=mix(c,vec3(.80,.84,.92),snow);
 vec3 o=c*(li*vec3(2.3,1.85,1.4)+sk*vec3(.20,.28,.44));
 float fog=1.-exp(-max(r-24.,0.)*.0115);fog*=mix(1.,.45,smoothstep(0.,9.,p.y));o=mix(o,vec3(.62,.68,.80),clamp(fog,0.,.6));
 vec3 m=c*(li*vec3(.060,.080,.13)+sk*vec3(.012,.018,.034))+vec3(.004,.007,.015)*fog*2.;
 vec2 k=p.xz*3.2;float s=h1(floor(k));m+=step(.955,s)*step(.5,ns(p.xz*.25+4.))*smoothstep(.35,.05,length(fract(k)-.5))*(1.-smoothstep(-.6,1.2,p.y))*vec3(3.,1.7,.6);
 gl_FragColor=vec4(mix(o,m,n),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    }));
    freeze(m, Math.min(he.capabilities.maxTextureSize, Ee ? 8192 : 6144), Ee ? 1024 : 768);
    showroom.add(m);
  }
  // ---- стены, потолок, балки
  const DK = [0.030, 0.033, 0.038], MD = [0.065, 0.070, 0.078], LT = [0.15, 0.155, 0.165], AMB = [1, 0.5, 0.12], ALU = [0.42, 0.44, 0.47];
  box("wall", 2 * X + 1, 0.3, 2 * Z + 1, 0, Y + 0.25, 0, [0.018, 0.020, 0.024]);
  const rows = [-10.4, -6.2, -2, 2.2, 6.4, 10.6];
  for (const z of rows) {
    // световая рама: по стенам вверх и через потолок
    for (const s of [-1, 1]) {
      box("metal", 0.30, Y, 0.42, s * (X - 0.02), Y / 2, z, DK);
      box("led", 0.035, Y - 0.35, 0.07, s * (X - 0.19), Y / 2 - 0.05, z, [1, 1, 1]);
      box("metal", 2.5, 0.20, 0.40, s * (X - 1.2), Y - 0.12, z, DK, [0, 0, s * -0.0]);
    }
    box("metal", 2 * X, 0.16, 0.42, 0, Y - 0.02, z, DK);
    box("led", 2 * X - 0.6, 0.03, 0.07, 0, Y - 0.115, z, [1, 1, 1]);
  }
  // две мягкие световые панели над машиной и продольные линии
  for (const s of [-1, 1]) {
    box("metal", 1.06, 0.08, 7.6, s * 1.75, Y - 0.42, 0, DK);
    box("soft", 0.90, 0.02, 7.4, s * 1.75, Y - 0.47, 0, [1, 1, 1]);
    for (const z of [-3.2, 3.2]) box("metal", 0.02, 0.4, 0.02, s * 1.75, Y - 0.2, z, LT);
    box("led", 0.05, 0.03, 2 * Z - 1, s * 4.6, Y - 0.10, 0, [1, 1, 1]);
  }
  box("amb", 2 * X, 0.02, 0.02, 0, 0.07, -Z + 0.14, AMB);
  // левая и задняя стороны: окна в пол; переплёты
  const pane = (w, h, x, y, z, ry) => { const g = new qt(new Ke(w, h), null); (g.position.set(x, y, z), (g.rotation.y = ry), GL.push(g)); };
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], w = rows[i + 1] - a, m = a + w / 2;
    for (const f of [0.5]) box("metal", 0.07, Y, 0.06, -X, Y / 2, a + w * f, DK);
    box("metal", 0.10, 0.08, w, -X, 0.90, m, DK);
    box("metal", 0.12, 0.10, w, -X, 0.05, m, DK);
    pane(w, Y, -X, Y / 2, m, Math.PI / 2);
  }
  for (const z of [-11.9, 12]) (box("metal", 0.07, Y, 2.5, -X, Y / 2, z, DK));
  for (let x = -X; x <= X; x += 2.625) box("metal", 0.09, Y, 0.10, x, Y / 2, -Z, DK);
  (box("metal", 2 * X, 0.08, 0.10, 0, 0.90, -Z, DK), box("metal", 2 * X, 0.10, 0.12, 0, 0.05, -Z, DK), box("metal", 2 * X, 0.5, 0.14, 0, Y - 0.2, -Z, DK));
  pane(2 * X, Y, 0, Y / 2, -Z, 0);
  // правая стена: панели со швами, мастерская
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], w = rows[i + 1] - a;
    for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) box("wall", 0.16, 1.52, w / 2 - 0.045, X, 0.78 + j * 1.56, a + w * (k ? 0.75 : 0.25), j === 1 ? [0.050, 0.053, 0.060] : [0.040, 0.043, 0.049]);
  }
  box("wall", 0.1, Y, 2 * Z, X + 0.1, Y / 2, 0, [0.008, 0.008, 0.009]);
  // шкафы с инструментом, верстак
  const cab = (x, z, w, h, c) => {
    box("gloss", 0.62, h, w, x, h / 2 + 0.10, z, c);
    box("metal", 0.66, 0.04, w + 0.03, x, h + 0.12, z, LT);
    box("metal", 0.5, 0.10, w - 0.06, x, 0.05, z, DK);
    const n = Math.round(h / 0.15);
    for (let i = 0; i < n; i++) (box("metal", 0.016, 0.014, w * 0.72, x - 0.322, 0.20 + (i * (h - 0.06)) / n + 0.05, z, ALU), box("wall", 0.004, 0.006, w - 0.02, x - 0.312, 0.12 + (i * h) / n, z, [0.004, 0.004, 0.005]));
  };
  for (let i = 0; i < 4; i++) cab(X - 0.42, -4.1 + i * 1.03, 1.0, 0.86, i % 3 === 1 ? [0.34, 0.14, 0.016] : [0.030, 0.032, 0.036]);
  cab(X - 0.42, -5.35, 1.3, 1.95, [0.030, 0.032, 0.036]);
  for (let i = 0; i < 4; i++) box("gloss", 0.34, 0.62, 1.0, X - 0.24, 2.05, -4.1 + i * 1.03, [0.030, 0.032, 0.036]);
  box("led", 0.03, 0.02, 4.0, X - 0.28, 1.70, -2.56, [0.5, 0.5, 0.5]);
  // перфощит с ключами
  box("metal", 0.02, 0.62, 4.0, X - 0.12, 1.33, -2.56, [0.10, 0.105, 0.115]);
  for (let i = 0; i < 16; i++) { const h = 0.16 + 0.018 * (i % 8), z = -4.35 + i * 0.235; (box("metal", 0.012, h, 0.020, X - 0.145, 1.52 - h / 2, z, ALU), put("metal", new Jt(0.024, 0.024, 0.014, 8).rotateZ(Math.PI / 2), X - 0.145, 1.52, z, ALU)); }
  // стойка с колёсами и запасные шины
  const tyre = (x, y, z, flat, c = [0.45, 0.46, 0.48]) => {
    const t = new Oe(0.27, 0.095, 10, 28), r = new Jt(0.215, 0.215, 0.17, 20, 1, !0), d = new Jt(0.05, 0.05, 0.12, 10);
    if (flat) (t.rotateX(Math.PI / 2)); else (r.rotateX(Math.PI / 2), d.rotateX(Math.PI / 2));
    (put("rub", t, x, y, z, [0.012, 0.012, 0.013]), put("metal", r, x, y, z, c), put("metal", d, x, y, z, c));
    for (let i = 0; i < 5; i++) { const g = new Ze(0.035, 0.42, 0.03); (g.rotateZ((i * Math.PI) / 5), flat ? (g.rotateX(Math.PI / 2), put("metal", g, x, y + 0.05, z, c)) : put("metal", g, x, y, z + 0.05, c)); }
  };
  for (const y of [0.42, 1.14, 1.86]) { for (let i = 0; i < 4; i++) { const g0 = bag.rub?.length || 0, g1 = bag.metal.length; tyre(0, 0, 0, 0, y > 1 && i % 2 ? [0.30, 0.19, 0.06] : undefined); for (const q of [...bag.rub.slice(g0), ...bag.metal.slice(g1)]) q[0].rotateY(-Math.PI / 2).translate(X - 0.42, y + 0.1, 3.15 + i * 0.80); } box("metal", 0.5, 0.03, 3.3, X - 0.42, y - 0.28, 4.35, LT); }
  for (const z of [2.7, 6.0]) for (const x of [0.2, 0.64]) box("metal", 0.05, 2.35, 0.05, X - x, 1.17, z, DK);
  for (let i = 0; i < 4; i++) tyre(X - 1.1, 0.12 + i * 0.2, 7.5, 1);
  for (let i = 0; i < 3; i++) tyre(X - 1.0, 0.12 + i * 0.2, 8.35, 1);
  // подъёмник в углу
  for (const s of [-1, 1]) {
    const x = 5.6 + s * 1.55, z = 8.9;
    (box("gloss", 0.34, 3.1, 0.30, x, 1.55, z, [0.34, 0.14, 0.016]), box("metal", 0.6, 0.03, 0.7, x, 0.015, z, DK), box("metal", 0.20, 0.5, 0.36, x - s * 0.1, 0.55, z, DK));
    for (const d of [-1, 1]) (box("metal", 1.0, 0.07, 0.09, x - s * 0.55, 0.32, z + d * 0.45, LT, [0, d * s * 0.5, 0]), put("rub", new Jt(0.07, 0.07, 0.05, 14), x - s * 0.98, 0.38, z + d * 0.68, [0.02, 0.02, 0.02]));
  }
  box("metal", 3.5, 0.16, 0.3, 5.6, 3.15, 8.9, DK);
  // ворота впереди: секции, по краям свет
  for (let i = 0; i < 7; i++) box("wall", 7.4, 0.55, 0.10, 0, 0.30 + i * 0.58, Z, i === 4 ? [0.02, 0.022, 0.026] : [0.075, 0.080, 0.088]);
  for (const s of [-1, 1]) (box("metal", 0.26, 4.3, 0.34, s * 3.86, 2.15, Z - 0.04, DK), box("led", 0.03, 3.9, 0.04, s * 3.70, 2.0, Z - 0.16, [0.9, 0.45, 0.1]), box("wall", X - 3.9, Y, 0.16, s * (3.9 + (X - 3.9) / 2), Y / 2, Z, [0.040, 0.043, 0.049]));
  box("metal", 7.9, 0.34, 0.34, 0, 4.25, Z - 0.04, DK);
  // цилиндры-стойки ограждения и низкая скамья у окна
  box("gloss", 0.55, 0.08, 3.2, -X + 1.3, 0.44, 0.1, [0.02, 0.02, 0.022]);
  for (const z of [-1.1, 1.3]) box("metal", 0.4, 0.40, 0.06, -X + 1.3, 0.2, z, LT);
  const M = {
    wall: new ye({ vertexColors: !0, roughness: 0.62, metalness: 0.1 }),
    metal: new ye({ vertexColors: !0, roughness: 0.38, metalness: 0.75 }),
    gloss: new dl({ vertexColors: !0, roughness: 0.35, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rub: new ye({ vertexColors: !0, roughness: 0.9 }),
    led: new Mn({ vertexColors: !0, color: new Bt(5.2, 5.35, 5.6) }),
    soft: new Mn({ vertexColors: !0, color: new Bt(3.3, 3.3, 3.25) }),
    amb: new Mn({ vertexColors: !0, color: new Bt(3, 3, 3) }),
  };
  for (const k in bag) showroom.add(new qt(merge(bag[k]), M[k]));
  const gm = new ye({ color: "#9fb4bd", transparent: !0, opacity: 0.07, roughness: 0.02, metalness: 0.2, depthWrite: !1 });
  for (const g of GL) ((g.material = gm), (g.renderOrder = 1), showroom.add(g));
  // светящаяся вывеска
  {
    const c = document.createElement("canvas");
    (c.width = 1024), (c.height = 160);
    const q = c.getContext("2d");
    (q.fillStyle = "#fff"), (q.font = "italic 118px 'Russo One',sans-serif"), (q.textAlign = "center"), (q.textBaseline = "middle"), (q.letterSpacing = "22px"), q.fillText("ПЕРЕВАЛ", 512, 84);
    const t = new Ln(c);
    t.colorSpace = Ye;
    for (const [x, y, z, r, w] of [[X - 0.13, 2.95, -2.4, -Math.PI / 2, 4.2], [0, 4.25, Z - 0.23, Math.PI, 3.0]]) {
      const m = new qt(new Ke(w, (w * 160) / 1024), new Mn({ map: t, transparent: !0, color: new Bt(2.6, 2.5, 2.3) }));
      (m.position.set(x, y, z), (m.rotation.y = r), showroom.add(m));
    }
  }
  // ---- пол: полированный бетон, швы, отражение с размытием
  const rt = new ai(4, 4, { samples: 4, type: Wo.texture.type }), fu = { r: { value: rt.texture }, s: { value: new pt(1, 1) }, k: { value: 1 }, n: night, c: { value: new pt(1.05, 2.35) } };
  const floor = new qt(
    new Ke(2 * X + 1, 2 * Z + 1).rotateX(-Math.PI / 2),
    new hn({
      uniforms: fu,
      vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p;uniform sampler2D r;uniform vec2 s,c;uniform float k,n;
float h1(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=p.xz;float a=ns(q*.55)*.5+ns(q*1.7+3.)*.3+ns(q*6.)*.2,g=ns(q*60.)*.5+ns(q*170.)*.5;
 vec3 b=mix(vec3(.060,.064,.070),vec3(.115,.120,.128),a)*(.86+.28*g);
 vec2 j=abs(fract(q/3.5+vec2(.5,.5))-.5)*3.5,w=fwidth(q);float seam=max(1.-smoothstep(.006,.008+w.x*1.2,j.x),1.-smoothstep(.006,.008+w.y*1.2,j.y));b*=1.-.55*seam;
 // потолочный свет ложится мягкими пятнами, под машиной тень
 float l=.45+.9*exp(-dot(q*vec2(.20,.125),q*vec2(.20,.125)));b*=l*mix(1.,.82,n);
 vec2 e=abs(q)-c;float d=length(max(e,0.))+min(max(e.x,e.y),0.);b*=mix(.10,1.,smoothstep(-.35,.95,d));
 vec3 v=normalize(cameraPosition-p);float f=.045+.62*pow(1.-max(v.y,0.),4.);
 if(k>.5){vec2 u=gl_FragCoord.xy/s;float D=length(cameraPosition-p),bl=(.0016+.0030*a+.006*smoothstep(.4,.7,ns(q*.9+9.)))*8./D;vec3 z=vec3(0.);float W=0.;float jt=h1(gl_FragCoord.xy)*.8;
  for(int i=0;i<12;i++){float t=(float(i)+jt)/12.,an=float(i)*2.4;vec2 o=vec2(cos(an),sin(an)*1.7)*t*bl;float wt=1.-.6*t;z+=min(texture2D(r,u+o).rgb,vec3(4.))*wt;W+=wt;}
  b+=z/W*f*(1.-.5*seam)*(.78+.3*a);}
 else b+=vec3(.20,.22,.25)*f;
 gl_FragColor=vec4(b,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    }),
  );
  showroom.add(floor);
  // свет: мягкий сверху, холодный из окна, тёплый от ворот
  showroom.add(new ml(0xe9f0ff, 0x3c3f44, 0.30));
  const sunL = new vl(0xffd9ad, 1.5);
  for (const [l, x, y, z] of [[new vl(0xffffff, 1.25), 1, 7, 1.5], [sunL, -8, 3.2, -4], [new vl(0xbfd8ff, 0.45), 6, 3, -5]]) (l.position.set(x, y, z), showroom.add(l));
  showroom.fog = null;
  function bake() {
    const h = new Date().getHours() + new Date().getMinutes() / 60, f = window.__hour ?? h;
    night.value = Math.max(1 - un(5.5, 7.5, f), un(18.5, 20.5, f));
    sunL.intensity = 1.5 * (1 - night.value);
    for (const f2 of still) f2();
    showroom.environment?.dispose?.();
    showroom.environment = null;
    const c = Nn, v = c?.visible;
    c && (c.visible = !1);
    showroom.position.y = -0.75;
    fu.k.value = 0;
    showroom.environment = Kp.fromScene(showroom, 0.006, 0.05, 120).texture;
    showroom.position.y = 0;
    c && (c.visible = v);
    showroom.environmentIntensity = 1.15;
  }
  bake();
  setInterval(() => en === "menu" && bake(), 6e5);
  // кадр: сначала отражение, потом сама комната
  function render() {
    tm.value += 1 / 60;
    const w = he.domElement.width, h = he.domElement.height, good = Ee > 0;
    fu.k.value = good ? 1 : 0;
    fu.s.value.set(w, h);
    if (good) {
      const q = Ee > 1 ? 0.75 : 0.5, W1 = Math.max(4, (w * q) | 0), H1 = Math.max(4, (h * q) | 0);
      rt.width !== W1 || rt.height !== H1 ? rt.setSize(W1, H1) : 0;
      floor.visible = !1;
      const sh = Nn?.userData.shade, sv = sh?.visible;
      sh && (sh.visible = !1);
      showroom.scale.y = -1;
      he.setRenderTarget(rt);
      he.render(showroom, Xt);
      he.setRenderTarget(null);
      showroom.scale.y = 1;
      floor.visible = !0;
      sh && (sh.visible = sv);
    }
    he.render(showroom, Xt);
  }
  return { render, bake, X, Z, Y };
})();
window.__hall = Hall;
