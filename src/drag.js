// ---------- Прямая: гонка без руля. Старт на оборотах, передачи в зелёной зоне, нитро.
const PLACES = [
    { n: "Ночной город", d: "мокрый асфальт и неон", grip: 0.97, night: 4 },
    { n: "Взлётная полоса", d: "день, самый цепкий бетон", grip: 1.06, night: 0 },
    { n: "Пустынное шоссе", d: "закат, песок на дороге", grip: 1, night: 1 },
  ],
  DISTS = [402, 1000],
  RATIO = [0.17, 0.29, 0.43, 0.59, 0.78, 1],
  LANE = 4.1;
H.dplace = Lt(H.dplace | 0, 0, 2);
H.ddist = Lt(H.ddist | 0, 0, 1);
H.dn = Lt(H.dn ?? 1, 1, 5);
H.dlv = Lt(+H.dlv || 0, 0, 40);
Yl("dbest", {});
const distName = (k) => (k ? "1 км" : "402 м");

// ---------- Физика: одна и та же у тебя и у соперников
function dragSpec(C, no, extra = 1) {
  const e = no ? ENGINES[no - 1] : null,
    pm = dragPower(C) * (e ? e.w : 1) * extra,
    pk = e ? e.pk : [0.84, 0.8, 0.9, 0.86, 0.8, 0.72, 0.9, 0.84, 0.82, 0.91, 0.93][C.id] ?? 0.86,
    vt = Math.cbrt(pm / 0.00042),
    pc = (f) => (f >= 1 ? 0 : Math.max(0.22, 1 - (f < pk ? 2.4 : 9) * (f - pk) ** 2)),
    S = {
      pm, pk, pc,
      v: RATIO.map((r) => r * vt),
      mu: 0.98 + (C.grip - 7.4) * 0.05,
      cut: C.shiftT * 1.5,
      nT: 2.3 * (C.np / 8),
      nP: 0.3 + (0.3 - C.nd) * 1.2,
      red: Motor.CARS[soundOf(C.id, no)].red,
    };
  // где переключаться выгоднее всего
  S.opt = RATIO.slice(0, 5).map((r, g) => {
    const q = r / RATIO[g + 1];
    for (let f = pk; f < 0.985; f += 0.005) if (pc(f) <= pc(f * q)) return f;
    return 0.975;
  });
  return S;
}
const evenDrag = () => dragSpec({ ...evenSpec(Qe[8]), id: 8 }, 0, 0.62);
class Racer {
  constructor(o) {
    Object.assign(this, { z: 0, v: 0, g: 0, f: 0.12, cut: 0, slip: 0, nit: o.S.nT, burn: 0, fin: 0, trap: 0, gone: 0, perf: 0, bonus: 0, spin: 0, dive: 0, a: 0 }, o);
  }
  rev(dt, gas) {
    this.f = Lt(this.f + (gas ? 1.05 * (1.15 - this.f * 0.55) : -0.85) * dt, 0.12, 1);
    if (this.f >= 1) this.f = 0.93;
  }
  launch() {
    // хороший старт: обороты в зоне 0.58–0.74
    const d = this.f < 0.58 ? this.f - 0.58 : this.f > 0.74 ? this.f - 0.74 : 0;
    this.gone = 1;
    this.g = 1;
    this.start = d;
    this.slip = d > 0 ? 0.35 + d * 3.4 : 0;
    this.bog = d < 0 ? Math.min(1.1, -d * 2.6) : 0;
    this.hold = Lt(this.f, 0.45, 0.8);
    return d ? (d > 0 ? "Пробуксовка" : "Мало оборотов") : "Идеальный старт!";
  }
  shift() {
    if (!this.gone || this.g >= 6 || this.cut > 0 || this.fin) return "";
    const d = this.f - this.S.opt[this.g - 1];
    this.g++;
    const good = d > -0.045 && this.f < 0.995;
    this.cut = this.S.cut * (good ? 0.45 : 1);
    if (good) {
      this.perf++;
      this.bonus = 0.55;
      return "Идеально!";
    }
    return d < -0.15 ? "Рано" : d < 0 ? "Чуть рано" : "Поздно";
  }
  nitro() {
    if (!this.gone || this.nit <= 0 || this.burn || this.fin) return;
    this.burn = 1;
  }
  step(dt, road, D, t) {
    if (!this.gone) return;
    const S = this.S,
      vg = S.v[this.g - 1];
    if (this.fin) {
      this.a = -Math.min(11, 4 + this.v * 0.12);
      this.v = Math.max(0, this.v + this.a * dt);
      this.f = Math.max(0.12, this.f - dt * 0.7);
      this.burn = 0;
      this.z += this.v * dt;
      return;
    }
    const f = this.v / vg,
      clutch = this.g === 1 && f < this.hold,
      fe2 = clutch ? this.hold : f;
    this.cut = Math.max(0, this.cut - dt);
    this.bog = Math.max(0, this.bog - dt);
    this.bonus = Math.max(0, this.bonus - dt);
    let push = this.cut > 0 ? 0 : S.pm * S.pc(fe2);
    this.bog > 0 && (push *= 0.42);
    this.bonus > 0 && (push *= 1.05);
    if (this.burn) {
      this.nit -= dt;
      push *= 1 + S.nP;
      if (this.nit <= 0) this.burn = 0;
    }
    const max = S.mu * 9.81 * road * (1 + this.v * 0.0035);
    let a = push / Math.max(this.v, 2.5);
    if (a > max * 1.9 && this.burn && this.g < 3) this.slip = Math.max(this.slip, 0.12);
    this.spin = 0;
    if (this.slip > 0) {
      this.slip -= dt;
      this.spin = 1;
      a = Math.min(a, max * 0.62);
    } else if (a > max) {
      this.spin = clutch ? 0.35 : 0.1;
      a = max;
    }
    a -= 0.00042 * this.v * this.v + 0.12;
    this.a = a;
    const z0 = this.z;
    this.v = Math.max(0, this.v + a * dt);
    if (this.v > vg) this.v = vg;
    this.z += this.v * dt;
    const want = this.cut > 0 ? this.v / vg : this.slip > 0 ? Math.min(0.99, fe2 + 0.18) : fe2;
    this.f += (Lt(want, 0.12, 1) - this.f) * Math.min(1, dt * 22);
    if (this.z >= D) {
      this.fin = t - dt * ((this.z - D) / Math.max(0.01, this.z - z0));
      this.trap = this.v;
    }
  }
}
// Соперник: те же правила, но с человеческими ошибками.
function drive(r, dt, t) {
  const k = r.ai;
  if (!r.gone) {
    r.rev(dt, t > -2.6 && r.f < k.launch);
    if (t >= k.react) (r.launch(), (k.err = (Math.random() - 0.5) * k.miss));
    return;
  }
  if (r.fin) return;
  if (r.g < 6 && r.f > r.S.opt[r.g - 1] - 0.03 + k.err) (r.shift(), (k.err = -Math.random() * k.miss));
  if (!r.burn && r.g >= 3 && r.z > k.nit * D9.dist) r.nitro();
}

// ---------- Три места
let D9 = null; // идущий заезд
const strip = new Br();
const SU = { t: { value: 0 }, D: { value: 402 }, w: { value: 8 }, me: { value: new D() }, fc: { value: new Bt() }, fd: { value: 0.003 }, uN: { value: null }, v: { value: 0 } };
const FOG = `uniform vec3 fc;uniform float fd;vec3 fogy(vec3 c,vec3 p){float L=length(p-cameraPosition);return mix(fc,c,exp(-L*fd));}`,
  HASH = `float h1(float n){return fract(sin(n*91.345)*47453.5);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}`,
  TAIL = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  VERT = `varying vec3 p;varying vec3 nn;varying vec3 vc;varying vec3 lp;
#ifdef USE_INSTANCING_COLOR
#endif
void main(){vec4 w=vec4(position,1.);nn=normal;lp=position;vc=vec3(1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;nn=mat3(instanceMatrix)*nn;
#endif
#ifdef USE_INSTANCING_COLOR
vc=instanceColor;
#endif
w=modelMatrix*w;p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  // фасад улицы: один и тот же рисунок на домах и в отражениях на мокрой дороге
  FACADE = `vec3 neon(float n){float k=h1(n);return k<.2?vec3(1.,.12,.45):k<.4?vec3(.1,.7,1.):k<.55?vec3(1.,.5,.08):k<.7?vec3(.55,.2,1.):k<.85?vec3(.1,1.,.55):vec3(1.,.85,.55);}
vec3 facade(float z,float y,float s,float blur){float b=floor(z/24.),H=14.+h1(b+s*7.)*34.;if(y>H||y<0.)return vec3(0.);
 vec2 q=vec2(z/2.6,y/3.4),i=floor(q),f=fract(q);float on=step(.62,h2(i+s*3.1));vec3 wc=mix(vec3(1.,.72,.38),vec3(.65,.82,1.),step(.7,h2(i+9.)));
 float win=mix(smoothstep(.14,.2,f.x)*smoothstep(.86,.8,f.x)*smoothstep(.16,.24,f.y)*smoothstep(.84,.76,f.y),.45,blur);
 vec3 c=wc*on*win*.55*step(3.4,y);
 float shop=step(y,3.2)*step(.35,h1(floor(z/8.)+s*31.));c+=neon(floor(z/8.)+s*13.)*shop*.75*mix(step(.3,y)*step(abs(fract(z/8.)-.5),.42),.8,blur);
 float u=fract(z/24.);float edge=smoothstep(.03,.0,abs(u-.04))+smoothstep(.35,.0,abs(y-H+.4));c+=neon(b*3.+s)*edge*.9;return c;}`;
const shaderMat = (frag, extra = {}) =>
  new hn({ fog: !1, uniforms: { ...SU, ...(extra.uniforms || {}) }, vertexShader: extra.vert || VERT, fragmentShader: frag, side: extra.side ?? ls0, transparent: !!extra.clear, depthWrite: !extra.clear, blending: extra.add ? Hs : 1 });
const ls0 = 0;
const ROAD = [
  `vec3 g=texture2D(uN,p.xz*.11).rgb,g2=texture2D(uN,p.xz*.013).rgb;vec3 c=vec3(.028,.031,.038)*(.7+.6*g.r);
 vec3 dir=normalize(p-cameraPosition);float wet=.55+.45*smoothstep(.35,.65,g2.b);
 vec3 n=normalize(vec3((g.g-.5)*.10,1.,(g.b-.5)*.16));vec3 R=reflect(dir,n);float s=R.x>0.?1.:-1.;float T=(s*(w+7.)-p.x)/(abs(R.x)<.002?.002*s:R.x);vec3 q=p+R*T;
 float fr=.05+.95*pow(1.-max(-dir.y,0.),5.);vec3 rf=facade(q.z,q.y,s,.75)+.5*facade(q.z+1.5,q.y*1.12,s,1.);
 float L=mod(p.z,30.)-15.;vec3 lamp=vec3(1.,.66,.34);c+=lamp*.13*exp(-(L*L+pow(w+1.-abs(p.x),2.))*.018);
 float RL=mod(q.z,30.)-15.;rf+=lamp*3.*exp(-RL*RL*.12)*exp(-abs(q.y-8.5)*.35);
 float tracks=abs(fract((p.x+.9)/3.6)-.5);
 float pool=smoothstep(.48,.64,g2.b+.055*g.g);
 float lampGrip=exp(-pow(abs(abs(p.x)-w+1.)*.54,2.)-L*L*.04);
 float trail=exp(-abs(abs(p.x)-w+1.+(g.r-.5)*.9)*1.85)*exp(-abs(L)*.13);
 c*=1.-.15*pool-.075*(1.-smoothstep(.02,.12,tracks));
 c+=lamp*(.21*lampGrip+.43*trail*wet*(.45+g.b));
 if(active28>.5){vec4 pr28=m28*vec4(p,1.);vec2 uv28=.5+.5*pr28.xy/max(.01,pr28.w);
 uv28+=(g.gb-.5)*vec2(.006,.024)*(.95-.7*pool);
 vec3 real28=texture2D(r28,uv28).rgb*.5+.25*(texture2D(r28,uv28+vec2(0.,.006)).rgb+texture2D(r28,uv28-vec2(0.,.006)).rgb);
 rf=mix(rf,real28,.76);}
 c+=rf*fr*wet*(.64+.52*pool)+vec3(.02,.016,.04)*fr;`,
  `vec3 g=texture2D(uN,p.xz*.09).rgb,g2=texture2D(uN,p.xz*vec2(.05,.004)).rgb;vec3 c=vec3(.40,.40,.385)*(.82+.3*g.r);
 float sl=min(abs(fract(p.z/7.5)-.5)*7.5,99.);c*=1.-.25*smoothstep(3.72,3.75,sl);
 float lane=abs(fract(p.x/4.1+.5*mod(uW,2.))-.5)*4.1;c*=1.-.62*smoothstep(.55,.2,abs(lane-.85))*(.45+.55*g2.g)*smoothstep(260.,10.,p.z);`,
  `vec3 g=texture2D(uN,p.xz*.1).rgb,g2=texture2D(uN,p.xz*vec2(.03,.008)).rgb;vec3 c=vec3(.085,.075,.07)*(.75+.55*g.r);
 float sand=smoothstep(w-2.6,w,abs(p.x)+(g2.g-.5)*3.)+.35*smoothstep(.62,.75,g2.b);c=mix(c,vec3(.52,.27,.13)*(.8+.4*g.g),clamp(sand,0.,1.)*.85);
 vec3 dir=normalize(p-cameraPosition);c+=vec3(1.,.42,.16)*pow(max(0.,dir.z),24.)*pow(1.-max(-dir.y,0.),6.)*.55;`,
];
const roadFrag = (k) => `uniform float active28;uniform sampler2D r28;uniform mat4 m28;varying vec3 p;uniform sampler2D uN;uniform float w,D,uW,t;uniform vec3 me;${FOG}${HASH}${k ? "" : FACADE}
void main(){${ROAD[k]}
 vec3 paint=${k === 2 ? "vec3(.85,.52,.10)" : "vec3(.86,.87,.85)"};float m=0.,lx=p.x/4.1+.5*uW;float d=abs(fract(lx+.5)-.5)*4.1;
 if(abs(p.x)<uW*2.05-.5)m=step(d,.075)*step(fract(p.z/9.),.5);m=max(m,step(abs(abs(p.x)-uW*2.05-.12),.09));
 float ch=step(.5,fract(p.x*.8))*2.-1.;float zf=p.z-D;if(abs(p.x)<uW*2.05){if(zf>0.&&zf<2.5)c=mix(c,mix(vec3(.03),vec3(.9),step(0.,ch*(step(1.25,zf)*2.-1.))),.92);if(p.z>.9&&p.z<1.35)m=1.;}
 c=mix(c,paint*${k ? ".8" : ".5"},m*(.75+.25*texture2D(uN,p.xz*.5).r));
 ${k === 0 ? "vec3 hd=p-me;c+=vec3(.9,.95,1.)*.20*exp(-hd.x*hd.x*.09)*smoothstep(2.,9.,hd.z)*exp(-max(hd.z,0.)*.045);" : ""}
 gl_FragColor=vec4(fogy(c,p),1.);${TAIL}`;
const SKYF = [
  `vec3 c=mix(vec3(.075,.045,.13),vec3(.006,.009,.024),smoothstep(0.,.45,d.y));c+=vec3(.42,.16,.30)*exp(-max(d.y,0.)*16.)*.45;
 float a=atan(d.x,d.z)*40.,b=floor(a);float H=.03+.10*h1(b+3.)*h1(floor(a/3.));if(d.y<H){c=vec3(.012,.014,.026);vec2 q=vec2(a*4.,d.y*260.);c+=vec3(1.,.75,.45)*step(.74,h2(floor(q)))*step(.3,fract(q.x))*step(.35,fract(q.y))*.30;}
 float st=h2(floor(d.xy*260.)+floor(d.z*260.));c+=step(.9975,st)*step(.16,d.y)*.35;`,
  `vec3 c=mix(vec3(.60,.76,.90),vec3(.10,.30,.68),pow(smoothstep(0.,.75,d.y),.6));vec2 q=d.xz/(d.y+.12);float n=texture2D(uN,q*.035).b*.6+texture2D(uN,q*.09).g*.4;
 c=mix(c,vec3(.97,.97,.96),smoothstep(.5,.72,n)*smoothstep(.02,.2,d.y)*.85);c+=vec3(1.,.9,.7)*(pow(max(dot(d,normalize(vec3(-.5,.55,.35))),0.),420.)*3.);
 float a=atan(d.x,d.z);float H=.035+.055*texture2D(uN,vec2(a*.12,.3)).b+.02*texture2D(uN,vec2(a*.6,.7)).r;c=mix(c,mix(vec3(.30,.41,.50),vec3(.52,.64,.74),.4),smoothstep(H+.002,H-.002,d.y));`,
  `vec3 c=mix(vec3(1.,.42,.13),vec3(.24,.10,.28),smoothstep(0.,.34,d.y));c=mix(c,vec3(.055,.045,.15),smoothstep(.3,.85,d.y));vec3 s=normalize(vec3(-.12,.075,1.));float k=max(dot(d,s),0.);
 c+=vec3(1.,.55,.22)*(pow(k,10.)*.55+smoothstep(.9988,.9992,k)*3.);vec2 q=d.xz/(d.y+.1);float n=texture2D(uN,q*vec2(.02,.05)).b;c+=vec3(1.,.35,.2)*smoothstep(.52,.72,n)*smoothstep(.02,.12,d.y)*smoothstep(.6,.15,d.y)*.5;
 float a=atan(d.x,d.z)*3.2;float m=texture2D(uN,vec2(a*.045,.2)).b;float H=.012+.085*smoothstep(.5,.56,m)+.028*smoothstep(.60,.63,m);c=mix(c,vec3(.20,.065,.075)+vec3(.35,.12,.04)*smoothstep(.0,.05,d.y)*.4,smoothstep(H+.0015,H-.0015,d.y));`,
];
const stage = { k: -1, n: 0, g: null, env: [] };
const wet28=new ai(8,8), mirror28=new cn(), mp28=new ve();
function reflect28(){
 if(stage.k!==0||Ee<2)return;
 const road=stage.road,eye=Xt.position,dir=Xt.getWorldDirection(new D());
 if(!road||eye.y<=0)return;
 const width=Math.min(768,Math.max(128,Math.round(he.domElement.width*.48)));
 wet28.setSize(width,Math.max(72,Math.round(width/Xt.aspect)));
 mirror28.copy(Xt);mirror28.position.y=-eye.y;
 const up=new D(0,1,0).applyQuaternion(Xt.quaternion);up.y*=-1;mirror28.up.copy(up);
 dir.y*=-1;mirror28.lookAt(dir.add(mirror28.position));mirror28.updateMatrixWorld();
 mp28.multiplyMatrices(mirror28.projectionMatrix,mirror28.matrixWorldInverse);
 const old=he.getRenderTarget();road.visible=false;
 try{he.setRenderTarget(wet28);he.render(strip,mirror28)}finally{road.visible=true;he.setRenderTarget(old)}
}
const PASS = `varying vec3 p,nn,vc,lp;${FOG}${HASH}`;
function inst(g, geo, mat, list, color) {
  const m = new Fr(geo, mat, list.length),
    M = new ve(),
    q = new wn(),
    up = new D(0, 1, 0),
    col = new Bt();
  list.forEach((o, i) => {
    q.setFromAxisAngle(up, o.r || 0);
    M.compose(new D(o.x, o.y || 0, o.z), q, new D(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    m.setMatrixAt(i, M);
    color && m.setColorAt(i, col.set(o.c));
  });
  m.frustumCulled = !1;
  g.add(m);
  return m;
}
function glows(g, list) {
  const geo = new Ke(1, 1),
    mat = shaderMat(`varying vec3 vc;varying vec2 q;void main(){float r=length(q)*2.;gl_FragColor=vec4(vc*(exp(-r*r*7.)*1.4+exp(-r*2.6)*.35)*smoothstep(1.,.7,r),1.);${TAIL}`, {
      clear: 1, add: 1,
      vert: `varying vec3 vc;varying vec2 q;void main(){q=position.xy;vc=instanceColor;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz)*(1.+.003*max(0.,-c.z-30.));c.xy+=position.xy*s;c.z+=.4;gl_Position=projectionMatrix*c;vc*=exp(c.z*.009);}`,
    });
  const m = inst(g, geo, mat, list.map((o) => ({ ...o, sx: o.s, sy: o.s, sz: o.s })), 1);
  m.renderOrder = 6;
}
const flat = (hex, rough = "0.") => {
  const c = new Bt(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};
// Простой свет для предметов вокруг: солнце, небо и цвет экземпляра.
const LIT = [
  ["vec3(-.3,.8,-.5)", "vec3(.55,.40,.30)", "vec3(.10,.09,.16)"],
  ["vec3(-.55,.62,-.45)", "vec3(1.6,1.45,1.2)", "vec3(.42,.5,.6)"],
  ["vec3(-.2,.25,.9)", "vec3(2.1,.85,.34)", "vec3(.26,.17,.26)"],
];
const litMat = (k, body = "") =>
  shaderMat(`${PASS}uniform float t;void main(){vec3 N=normalize(nn);vec3 c=vc;${body}
 c*=${LIT[k][1]}*max(dot(N,normalize(${LIT[k][0]})),0.)+${LIT[k][2]}*(.75+.25*N.y);gl_FragColor=vec4(fogy(c,p),1.);${TAIL}`);
function buildStage(k, lanes) {
  if (stage.k === k && stage.n === lanes && stage.tier === Ee) return;
  if (stage.g) {
    stage.g.traverse((o) => (o.geometry?.dispose(), o.material?.dispose?.(), o.isInstancedMesh && o.dispose()));
    strip.remove(stage.g);
  }
  SU.uN.value = c_();
  const g = (stage.g = new qe()),
    rnd = Bn(77 + k),
    w = (SU.w.value = lanes * 2.05 + 1.6),
    len = 1700,
    few = Ee ? 1 : 0.6;
  Object.assign(stage, { k, n: lanes, tier: Ee });
  strip.add(g);
  const uW = { value: lanes };
  SU.fc.value.set(["#171125", "#b9d3e4", "#c9663a"][k]);
  SU.fd.value = [0.0028, 0.0011, 0.0016][k];
  const sky = new qt(
    new Xn(900, 32, 20),
    shaderMat(`varying vec3 lp;uniform sampler2D uN;uniform float t;${HASH}void main(){vec3 d=normalize(lp);d.y=max(d.y,-.02);${SKYF[k]}gl_FragColor=vec4(c,1.);${TAIL}`, { side: gn, vert: `varying vec3 lp;void main(){lp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}` }),
  );
  sky.material.depthWrite = !1;
  sky.renderOrder = 8;
  sky.onBeforeRender = (r, s, c) => (sky.position.copy(c.position), sky.updateMatrixWorld());
  sky.frustumCulled = !1;
  g.add(sky);
  const road = new qt(new Ke(w * 2, len).rotateX(-Math.PI / 2).translate(0, 0, len / 2 - 80), shaderMat(roadFrag(k), { uniforms: { uW, active28:{value:Ee>1?1:0}, m28:{value:mp28},r28:{value:wet28.texture} } }));
  road.renderOrder = 2;
  stage.road=road;g.add(road);
  const box = new Ze(1, 1, 1).translate(0, 0.5, 0),
    side = (z0, z1, step, f) => {
      for (let z = z0; z < z1; z += step) for (const s of [-1, 1]) f(z, s);
    };
  const lights = [],
    solid = [];
  const people = (z0, z1, n) => {
    for (let i = 0; i < n * few; i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      crowd.push({ x: s * (w + 1.9 + rnd() * 2.4), z: z0 + rnd() * (z1 - z0), r: -s * 1.57 + (rnd() - 0.5) * 0.9, sx: 0.92 + rnd() * 0.16, sy: 0.92 + rnd() * 0.16, sz: 0.92 + rnd() * 0.16, c: ["#8d2f2a", "#2d4c74", "#d6d2c6", "#30353a", "#4d6b43", "#b98a35", "#6b4a7c"][(rnd() * 7) | 0] });
    }
  };
  const crowd = [];
  if (k === 0) {
    side(-70, 1560, 24, (z, s) => solid.push({ x: s * (w + 7 + 9), z: z + 12, sx: 18, sy: 48, sz: 24, c: "#fff" }));
    inst(g, box, shaderMat(`${PASS}${FACADE}void main(){float s=p.x>0.?1.:-1.;float b=floor(p.z/24.),H=14.+h1(b+s*7.)*34.;if(p.y>H)discard;vec3 c=vec3(.020,.022,.032)*(.6+h1(b*5.+s));
 if(abs(nn.x)>.5){c+=facade(p.z,p.y,s,0.);}else{vec2 q=vec2(p.x/2.6,p.y/3.4);c+=vec3(1.,.72,.4)*step(.72,h2(floor(q)+b))*step(.2,fract(q.x))*step(.25,fract(q.y))*.35;}
 c+=vec3(1.,.6,.3)*.05*exp(-p.y*.12);gl_FragColor=vec4(fogy(c,p),1.);${TAIL}`), solid);
    // тротуар
    const walk = new qt(new Ke(16, len).rotateX(-Math.PI / 2).translate(0, 0.12, len / 2 - 80), shaderMat(`${PASS}uniform sampler2D uN;uniform float w;void main(){vec3 g=texture2D(uN,p.xz*.2).rgb;vec3 c=vec3(.05,.05,.058)*(.7+.5*g.r)*(1.-.4*step(.96,fract(p.z/1.5)));float L=mod(p.z,30.)-15.;c+=vec3(1.,.66,.34)*.16*exp(-L*L*.02);gl_FragColor=vec4(fogy(c,p),1.);${TAIL}`));
    for (const s of [-1, 1]) {
      const m = s < 0 ? walk : walk.clone();
      m.position.x = s * (w + 8);
      g.add(m);
    }
    const pole = $e([new Jt(.16,.23,.74,12).translate(0,.37,0),new Jt(.13,.13,.19,10).translate(0,8.4,0),new Ze(1.68,.08,.08).rotateZ(-.49).translate(-.74,8.52,0),new Jt(0.07, 0.11, 9, 8).translate(0, 4.5, 0), new Ze(2.6, 0.09, 0.12).translate(-1.2, 8.95, 0), new Ze(0.9, 0.12, 0.34).translate(-2.3, 8.86, 0)].map(Li)),
      poles = [];
    side(15, 1500, 30, (z, s) => {
      poles.push({ x: s * (w + 1.3), z, r: s > 0 ? 0 : Math.PI, c: "#2a3036" });
      lights.push({ x: s * (w - 1), y: 8.7, z, s: 4.4, c: "#ffb066" });
    });
    inst(g, pole, litMat(k), poles, 1);
    if(Ee>0){
      const shafts=poles.map(o=>({x:Math.sign(o.x)*(w-1),y:4.45,z:o.z}));
      const mist=shaderMat(`varying float h27;varying float d27;void main(){float f=clamp(h27,0.,1.);gl_FragColor=vec4(1.,.68,.34,.065*f*exp(-.016*d27));}`,{clear:1,add:1,vert:`varying float h27;varying float d27;void main(){vec4 p27=modelViewMatrix*instanceMatrix*vec4(position,1.);h27=position.y/8.5+.5;d27=-p27.z;gl_Position=projectionMatrix*p27;}`});
      inst(g,new Jt(.32,3.45,8.5,16,1,true),mist,shafts).renderOrder=5;
    }
    const signs = [],
      hue = ["#ff2e86", "#27b9ff", "#ff9326", "#9a5bff", "#2dffa0"];
    side(10, 1400, 31, (z, s) => {
      if (rnd() < 0.75) signs.push({ x: s * (w + 5.6), y: 4 + rnd() * 5, z: z + rnd() * 14, sx: 1.7, sy: 2.6 + rnd() * 3.4, sz: 0.25, c: hue[(rnd() * 5) | 0] });
    });
    inst(g, box, shaderMat(`${PASS}uniform float t;void main(){vec2 q=lp.xy+vec2(.5,0.);float e=max(abs(q.x-.5)*2.,abs(q.y-.5)*2.);float bars=step(.42,fract(q.y*6.))*step(abs(q.x-.5),.28*(.5+.5*h1(floor(q.y*6.)+vc.r*9.)));float on=step(.05,h1(floor(t*9.)+vc.g*70.));vec3 c=vc*(smoothstep(.86,.93,e)+bars)*1.9*on+vc*.10;gl_FragColor=vec4(fogy(c,p),1.);${TAIL}`), signs, 1);
    signs.forEach((o) => lights.push({ x: o.x, y: o.y + o.sy / 2, z: o.z - 0.4, s: 7, c: "#" + new Bt(o.c).multiplyScalar(0.32).getHexString() }));
  } else {
    const ground = new qt(
      new Ke(1100, len).rotateX(-Math.PI / 2).translate(0, -0.04, len / 2 - 80),
      shaderMat(`${PASS}uniform sampler2D uN;void main(){vec3 g=texture2D(uN,p.xz*.06).rgb,b=texture2D(uN,p.xz*.006).rgb;${k === 1 ? "vec3 c=mix(vec3(.13,.24,.06),vec3(.26,.31,.10),b.b)*(.7+.55*g.r);c=mix(c,vec3(.42,.38,.28)*(.8+.3*g.g),smoothstep(4.,0.,abs(p.x)-14.)*.6);" : "vec3 c=mix(vec3(.50,.24,.11),vec3(.70,.36,.17),b.b)*(.72+.4*g.r);c*=.86+.22*sin(p.z*1.7+b.g*14.+p.x*.5);"}gl_FragColor=vec4(fogy(c${k === 1 ? "*1.25" : "*.8"},p),1.);${TAIL}`),
    );
    ground.renderOrder = 3;
    g.add(ground);
  }
  if (k === 1) {
    side(0, 1500, 25, (z, s) => (solid.push({ x: s * (w + 0.7), z, sx: 0.28, sy: 0.3, sz: 0.28, c: "#e8c23a" }), lights.push({ x: s * (w + 0.7), y: 0.4, z, s: 1.1, c: "#fff2c0" })));
    const hang = $e([new Jt(11, 11, 26, 28, 1, !1, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateY(Math.PI / 2)].map(Li)),
      sheds = [];
    side(60, 1200, 46, (z, s) => s > 0 && sheds.push({ x: s * (w + 46), z, c: rnd() < 0.5 ? "#8d99a1" : "#a3a79f" }));
    inst(g, hang, litMat(k, "c*=.82+.18*step(.12,fract(lp.z*.8+lp.x*.8));"), sheds, 1);
    const plane = $e(
        [
          new Jt(1.5, 1.5, 17, 18).rotateX(Math.PI / 2).translate(0, 3.1, 0),
          new Xn(1.5, 18, 12).scale(1, 1, 2.2).translate(0, 3.1, 8.5),
          new Bs(1.5, 5, 18).rotateX(-Math.PI / 2).translate(0, 3.4, -11),
          new Ze(20, 0.25, 3.2).translate(0, 2.6, 0.5),
          new Ze(7, 0.2, 1.8).translate(0, 3.7, -11.5),
          new Ze(0.25, 4, 2.6).translate(0, 5.6, -11.8),
          new Jt(0.75, 0.65, 3.2, 14).rotateX(Math.PI / 2).translate(4.4, 1.7, 1.5),
          new Jt(0.75, 0.65, 3.2, 14).rotateX(Math.PI / 2).translate(-4.4, 1.7, 1.5),
          new Ze(0.3, 1.6, 0.3).translate(0, 0.8, 6),
          new Ze(3.4, 1.6, 0.4).translate(0, 0.8, -1),
        ].map(Li),
      ),
      fleet = [];
    for (let i = 0; i < 6; i++) fleet.push({ x: -(w + 24 + (i % 2) * 6), z: 90 + i * 130, r: 0.9 + i * 0.13, c: "#eef1f2" });
    inst(g, plane, litMat(k, "float st=step(abs(lp.y-3.5),.16)*step(abs(lp.x),1.7);c=mix(c,vec3(.1,.25,.55),st);"), fleet, 1);
    solid.push({ x: w + 34, z: 30, sx: 5, sy: 22, sz: 5, c: "#dcdcd6" }, { x: w + 34, y: 22, z: 30, sx: 8.5, sy: 3.4, sz: 8.5, c: "#28424d" }, { x: w + 34, y: 25.4, z: 30, sx: 9.4, sy: 0.5, sz: 9.4, c: "#d23b2a" });
    inst(g, box, litMat(k), solid, 1);
  }
  if (k === 2) {
    const post = $e([new Ze(0.14, 1, 0.14).translate(0, 0.5, 0)].map(Li)),
      cactus = $e(
        [
          new Jt(0.24, 0.27, 3.2, 10).translate(0, 1.6, 0), new Xn(0.24, 10, 6).translate(0, 3.2, 0),
          new Jt(0.15, 0.15, 0.8, 8).rotateZ(1.57).translate(0.45, 1.5, 0), new Jt(0.15, 0.15, 1.1, 8).translate(0.82, 2.05, 0), new Xn(0.15, 8, 6).translate(0.82, 2.6, 0), new Xn(0.15, 8, 6).translate(0.82, 1.5, 0),
          new Jt(0.13, 0.13, 0.6, 8).rotateZ(1.57).translate(-0.4, 1.9, 0), new Jt(0.13, 0.13, 0.8, 8).translate(-0.68, 2.3, 0), new Xn(0.13, 8, 6).translate(-0.68, 2.7, 0), new Xn(0.13, 8, 6).translate(-0.68, 1.9, 0),
        ].map(Li),
      ),
      pylon = $e([new Jt(0.12, 0.16, 9, 7).translate(0, 4.5, 0), new Ze(3, 0.15, 0.15).translate(0, 8.2, 0), new Ze(2.2, 0.13, 0.13).translate(0, 7.3, 0)].map(Li)),
      posts = [], cacti = [], stones = [], pyl = [];
    side(0, 1500, 20, (z, s) => posts.push({ x: s * (w + 0.9), z, c: "#d9cfc0" }));
    for (let i = 0; i < 170 * few; i++) {
      const s = rnd() < 0.5 ? -1 : 1, q = 0.7 + rnd() * 0.8;
      cacti.push({ x: s * (w + 6 + rnd() * rnd() * 110), z: rnd() * 1400, r: rnd() * 6, sx: q, sy: q, sz: q, c: "#4c6a34" });
    }
    for (let i = 0; i < 260 * few; i++) {
      const s = rnd() < 0.5 ? -1 : 1, q = 0.3 + rnd() ** 3 * 5;
      stones.push({ x: s * (w + 4 + q * 1.5 + rnd() * rnd() * 130), y: -q * 0.2, z: rnd() * 1450, r: rnd() * 6, sx: q * (1 + rnd() * 0.6), sy: q * (0.5 + rnd() * 0.5), sz: q, c: ["#8a4527", "#a2552f", "#6f3a26"][(rnd() * 3) | 0] });
    }
    for (let z = 20; z < 1500; z += 55) pyl.push({ x: w + 15, z, c: "#3f2c22" });
    const rockG = new Xn(1, 9, 7), P = rockG.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = 1 + 0.22 * Math.sin(x * 7.3 + y * 5.1) * Math.cos(z * 6.7);
      P.setXYZ(i, x * q, y * q, z * q);
    }
    const flatRock = rockG.toNonIndexed();
    flatRock.computeVertexNormals();
    inst(g, post, litMat(k, "c=mix(c,vec3(.75,.12,.06),step(.72,lp.y));"), posts, 1);
    inst(g, cactus, litMat(k, "c*=.8+.3*step(.5,fract(atan(lp.z,lp.x)*3.));"), cacti, 1);
    inst(g, flatRock, litMat(k), stones, 1);
    inst(g, pylon, litMat(k), pyl, 1);
  }
  // общее: ограждение, арки старта и финиша, знаки, зрители
  const rail = [];
  side(-20, 66, 4, (z, s) => rail.push({ x: s * (w + 1.1), z, sx: 0.35, sy: 0.85, sz: 3.7, c: ((z / 4) | 0) % 2 ? "#e9e6dd" : "#c23222" }));
  inst(g, box, litMat(k), rail, 1);
  const gate = [];
  for (const [z, c] of [[9, "#ffc24d"], [0, "#f1efe8"]]) {
    const base = z ? z : -999;
    for (const s of [-1, 1]) gate.push({ x: s * (w + 0.7), z: base, sx: 0.4, sy: 6.6, sz: 0.4, c: "#20262b" });
    gate.push({ x: 0, y: 6, z: base, sx: w * 2 + 1.8, sy: 1.1, sz: 0.35, c });
  }
  stage.gate = inst(g, box, litMat(k, "c=mix(c,vec3(.02),step(6.,p.y)*step(p.y,7.2)*step(.5,fract(p.x*.45+step(6.55,p.y)*.5))*step(9.5,p.z+0.));"), gate, 1);
  people(-14, 62, 90);if(k===0)for(const a of crowd)a.y=.14;
  stage.people = crowd.length;
  const manG = $e(
    [
      new Jt(0.2, 0.15, 0.62, 9).translate(0, 1.12, 0), new Xn(0.125, 10, 8).scale(0.9, 1.12, 1).translate(0, 1.62, 0), new Jt(0.05, 0.05, 0.1, 6).translate(0, 1.47, 0),
      new Jt(0.085, 0.07, 0.86, 7).translate(-0.09, 0.42, 0), new Jt(0.085, 0.07, 0.86, 7).translate(0.09, 0.42, 0),
      new Jt(0.05, 0.045, 0.6, 6).rotateZ(2.7).translate(-0.33, 1.62, 0), new Jt(0.05, 0.045, 0.6, 6).rotateZ(-2.7).translate(0.33, 1.62, 0),
    ].map(Li),
  );
  const crowdM = litMat(k, "c=lp.y>1.44?vec3(.42,.27,.19):lp.y<.84?c*.3:c;if(abs(lp.x)>.24&&lp.y>1.7)c=vec3(.42,.27,.19);");
  crowdM.vertexShader = VERT.replace("w=instanceMatrix*w;", "w.y+=abs(sin(t*5.+instanceMatrix[3].x*9.+instanceMatrix[3].z*3.))*.13;w=instanceMatrix*w;").replace("void main", "uniform float t;void main");
  inst(g, manG, crowdM, crowd, 1);
  glows(g, lights);
  // светофор над стартом
  stage.lamps = [0, 1, 2, 3].map((i) => {
    const m = new qt(new Xn(0.34, 18, 12), new Mn({ color: "#181c1f", fog: !1 }));
    m.position.set((1.5 - i) * 1.1, 5.35, 8.7);
    g.add(m);
    return m;
  });
  const bar = new qt(new Ze(5, 1, 0.3), new Mn({ color: "#0b0e10", fog: !1 }));
  bar.position.set(0, 5.35, 8.98);
  g.add(bar);
  // свет для машин
  const hemi = new ml([0x5a5f9a, 0xcfe4ff, 0xb06a86][k], [0x2a1c24, 0x7d7a5a, 0x7a3a1c][k], [0.9, 1.25, 1][k]),
    sun = new vl([0xffc48a, 0xfff2dc, 0xff8a42][k], [1.3, 2.9, 3][k]);
  sun.position.set(...[[-3, 8, -5], [-5.5, 6.2, -4.5], [-4, 3.2, -6]][k]);
  g.add(hemi, sun);
  if (!stage.env[k]) {
    const s = new Br(),
      dome = new qt(new Xn(50, 24, 16), sky.material.clone());
    dome.material.uniforms = sky.material.uniforms;
    dome.material.depthWrite = !0;
    const floor = new qt(new ul(49, 24).rotateX(-Math.PI / 2).translate(0, -1, 0), new Mn({ color: ["#0c0d14", "#8f9088", "#6b3a22"][k], fog: !1 }));
    s.add(dome, floor);
    if (!k)
      for (const [x, y, z, ww, hh, c, q] of [[-18, 8, 0, 34, 1.2, "#ff2e86", 5], [18, 6, 4, 30, 1, "#27b9ff", 5], [0, 14, 0, 2, 40, "#ffb066", 9], [-18, 4, -14, 8, 4, "#ffcf8a", 3], [18, 12, -8, 10, 3, "#9a5bff", 5]]) {
        const m = new qt(new Ke(ww, hh), new Mn({ color: new Bt(c).multiplyScalar(q), side: Ge, fog: !1 }));
        m.position.set(x, y, z);
        m.lookAt(0, 0.5, 0);
        s.add(m);
      }
    stage.env[k] = Kp.fromScene(s, 0.012).texture;
  }
  strip.environment = stage.env[k];
  // краска машин рассчитывает на туман сцены
  strip.fog = new il(SU.fc.value, 200, 2600);
  strip.environmentIntensity = [1.25, 0.8, 0.95][k];
}
function setFinish(D) {
  SU.D.value = D;
  const M = new ve(), P = new D3(), q = new wn(), s = new D3();
  for (let i = 3; i < 6; i++) {
    stage.gate.getMatrixAt(i, M);
    M.decompose(P, q, s);
    P.z = D + 1.2;
    stage.gate.setMatrixAt(i, M.compose(P, q, s));
  }
  stage.gate.instanceMatrix.needsUpdate = !0;
}
const D3 = D;

// ---------- Дым и встречный ветер
const PUFF = 90,
  puffs = Array.from({ length: PUFF }, () => ({ a: 0 })),
  puffMesh = (() => {
    const m = new Fr(
      new Ke(1, 1),
      shaderMat(`varying vec4 vk;varying vec2 q;void main(){float r=length(q)*2.;gl_FragColor=vec4(vk.rgb,vk.a*smoothstep(1.,.1,r));${TAIL}`, {
        clear: 1,
        vert: `attribute vec4 kk;varying vec4 vk;varying vec2 q;void main(){q=position.xy;vk=kk;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);c.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*c;}`,
      }),
      PUFF,
    );
    m.geometry.setAttribute("kk", new Ds(new Float32Array(PUFF * 4), 4));
    m.frustumCulled = !1;
    m.renderOrder = 7;
    strip.add(m);
    return m;
  })(),
  gust = (() => {
    const n = 46,
      list = Array.from({ length: n }, (_, i) => ({ x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 })),
      m = inst(new qe(), new Ke(1, 1).rotateX(-Math.PI / 2), shaderMat(`varying float a;void main(){gl_FragColor=vec4(vec3(.85,.93,1.),a);${TAIL}`, {
        clear: 1, add: 1, side: Ge,
        vert: `uniform float t,v;varying float a;float h(float n){return fract(sin(n*12.9)*4375.);}void main(){float i=float(gl_InstanceID);float x=(h(i)-.5)*15.;x+=sign(x)*1.7;float y=.3+h(i+7.)*4.2;float z=mod(h(i+3.)*46.-t*v,46.)-8.;vec3 P=vec3(cameraPosition.x+x+position.x*.018,y,cameraPosition.z+z+position.z*(1.+v*.05));a=.20*smoothstep(38.,75.,v)*smoothstep(38.,24.,z);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      }), list);
    m.removeFromParent();
    m.renderOrder = 7;
    strip.add(m);
    return m;
  })();
let puffNo = 0;
function puff(x, y, z, col, size, vz) {
  const p = puffs[(puffNo = (puffNo + 1) % PUFF)];
  Object.assign(p, { a: 1, x, y, z, s: size, vx: (Math.random() - 0.5) * 1.6, vy: 0.5 + Math.random(), vz, c: new Bt(col) });
}
function stepPuffs(dt) {
  const M = new ve(), kk = puffMesh.geometry.attributes.kk;
  puffs.forEach((p, i) => {
    if (p.a > 0) {
      p.a -= dt * 0.75;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz *= 1 - dt * 1.4;
      p.s += dt * 2.1;
    }
    const s = p.a > 0 ? p.s : 0;
    M.makeScale(s, s, s).setPosition(p.x || 0, p.y || 0, p.z || 0);
    puffMesh.setMatrixAt(i, M);
    p.a > 0 ? kk.setXYZW(i, p.c.r, p.c.g, p.c.b, p.a * 0.4) : kk.setXYZW(i, 0, 0, 0, 0);
  });
  puffMesh.instanceMatrix.needsUpdate = kk.needsUpdate = !0;
}

// ---------- Заезд
const Drag = {
  get on() {
    return en === "drag";
  },
  // o: { place, dist, cars: [{me, bot, id, name, car, color, look, eng, spec}], t, online }
  start(o) {
    Ku();
    Nn && (releaseVehicle(Nn), (Nn = null));
    !H.gq && !window.__noadapt && Qp() !== Ee && Bm(Qp());
    if (be.tier !== Ee) be.tier = Ee;
    const n = Math.max(2, o.cars.length),
      P = PLACES[o.place];
    buildStage(o.place, n);
    const my = Math.max(0, o.cars.findIndex((c) => c.me));
    D9 = { ...o, dist: DISTS[o.dist], dk: o.dist, road: P.grip, t: -o.t, list: [], shown: 0, note: 0, sent: 0, lamp: -1, gas: 0, cam: 0, shake: 0 };
    setFinish(D9.dist);
    o.cars.forEach((c, i) => {
      const color = Xr[c.color] || Xr[0],
        look = Go(c.look),
        mesh = Cu(c.car, color, P.night, look, c.me && Ee ? 0 : c.me ? 1 : 2),
        r = new Racer({ ...c, S: c.spec, x: -(i - (o.cars.length - 1) / 2) * LANE, mesh, look, col: color, lane: i });
      c.me && !mesh.userData.cab.parent && mesh.userData.body.add(mesh.userData.cab);
      if (look[24]) {
        const ch = new qt(new Xn(1.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), litMat(o.place, `c=${["", "vec3(.75,.05,.04)", "vec3(.05,.2,.7)", "vec3(step(.5,fract(atan(lp.y,lp.x)*1.9)))"][look[24]]};c*=.7+.3*step(.06,abs(fract(atan(lp.y,lp.x)*1.9)-.5));`));
        ch.material.side = Ge;
        ch.visible = !1;
        strip.add(ch);
        r.chute = ch;
      }
      strip.add(mesh);
      D9.list.push(r);
      c.me && (D9.me = r);
    });
    en = "drag";
    fs = !1;
    En(null);
    W("#drg").hidden = !1;
    W("#hud").hidden = W("#hint").hidden = !0;
    W("#dres").hidden = !0;
    hudStart();
    yi();
    ms.ready4(D9.list.map((r) => r.eng));
    D9.snd = { inp: { g: 0, b: 0 }, C: { top: 1, tu: 0.09 }, gnd: !0, slide: 0, air: 0, yaw: 0, x: 0, z: 0, vf: 0 };
    be.dir.value = 1;
    this.step(0.0001);
    if (window.__noadapt) return;
    const id = ++warmId,
      from = performance.now();
    warming = 1;
    waitBox.hidden = !1;
    let ready;
    try {
      ready = he.compileAsync(strip, Xt);
    } catch {}
    Promise.race([Promise.resolve(ready).catch(() => {}), new Promise((r) => setTimeout(r, 5000))]).then(() => {
      if (id !== warmId) return;
      warming = 0;
      if (D9 && o.online) D9.t += (performance.now() - from) / 1e3;
      let left = 3;
      const hide = () => id === warmId && (left-- > 0 ? requestAnimationFrame(hide) : (waitBox.hidden = !0));
      hide();
    });
  },
  stop() {
    if (!D9) return;
    for (const r of D9.list) {
      releaseVehicle(r.mesh);
      r.chute && (r.chute.removeFromParent(), r.chute.geometry.dispose(), r.chute.material.dispose());
    }
    D9 = null;
    puffs.forEach((p) => (p.a = 0));
    W("#drg").hidden = W("#dres").hidden = !0;
  },
  press(down) {
    if (!D9 || D9.pause) return;
    const m = D9.me;
    if (!m.gone) {
      D9.gas = down ? 1 : 0;
      down && D9.t >= 0 && goDr(m);
      return;
    }
    if (down && !m.fin) {
      const s = m.shift();
      s && say(s, s === "Идеально!" ? "good" : s === "Чуть рано" ? "" : "bad");
      s && no(s === "Идеально!" ? 18 : 8);
    }
  },
  nitro() {
    if (!D9 || D9.pause || !D9.me.gone || D9.me.burn || D9.me.nit <= 0 || D9.me.fin) return;
    D9.me.nitro();
    say("Нитро!", "nit");
    no(25);
  },
  net(id, e) {
    const r = D9?.list.find((q) => q.id === id);
    if (!r || !Array.isArray(e) || e.length < 7 || !e.every(Number.isFinite)) return;
    Object.assign(r, { nt: e[0], nz: e[1], nv: Lt(e[2], 0, 160), nf: Lt(e[3], 0, 1), g: Lt(e[4] | 0, 0, 6), burn: e[5] & 1, spin: e[5] & 2 ? 1 : 0, seen: performance.now() });
    if (e[6] > 0 && !r.fin) ((r.fin = e[6]), (r.trap = r.nv));
  },
  step(dt) {
    const d = D9;
    if (!d) return;
    if (!d.pause || d.online) {
      d.t += dt;
      SU.t.value = (SU.t.value + dt) % 1000;
      be.t.value += dt;
      const m = d.me,
        sub = Math.max(1, Math.ceil(dt / 0.009));
      for (let i = 0; i < sub; i++) {
        const h = dt / sub,
          t = d.t - dt + h * (i + 1);
        for (const r of d.list) {
          if (r.id && !r.me) continue;
          if (r.me) {
            if (!r.gone) {
              r.rev(h, d.gas);
              if (t >= 0 && d.gas) goDr(r);
            }
          } else drive(r, h, t);
          r.step(h, d.road, d.dist, t);
        }
      }
      for (const r of d.list)
        if (r.id && !r.me) {
          if (r.seen == null) continue;
          const z = r.nz + r.nv * Lt(d.t - r.nt, -0.3, 1.2);
          r.v = r.nv;
          r.f += (r.nf - r.f) * Math.min(1, dt * 14);
          r.z = Math.abs(z - r.z) > 25 ? z : r.z + r.nv * dt + (z - r.z - r.nv * dt) * Math.min(1, dt * 7);
          r.left = performance.now() - r.seen > 6000 && !r.fin;
        }
      if (d.online && (d.sent -= dt) <= 0) {
        d.sent = 0.1;
        const q = (v, k) => Math.round(v * k) / k;
        ce.send("d", [q(d.t, 1000), q(m.z, 100), q(m.v, 100), q(m.f, 100), m.g, (m.burn ? 1 : 0) | (m.spin > 0.5 ? 2 : 0), q(m.fin, 1000)]);
      }
      if (m.fin && !d.over && (d.t > m.fin + 1.7)) finish();
      stepPuffs(dt);
    }
    pose(dt);
    hud(dt);
    reflect28();he.render(strip, Xt);
  },
  // с ботами
  bots() {
    const no = engNo(H.car),
      S = dragSpec(wu(Qe[H.car], to(H.car)), no),
      cars = [],
      used = new Set([H.car]);
    for (let i = 0; i < H.dn; i++) {
      let car;
      do car = Math.floor(Math.random() * Qe.length);
      while (used.has(car) && used.size < Qe.length);
      used.add(car);
      const lv = H.dlv - i * 1.6 + Math.random() * 2,
        eng = Math.random() < 0.3 + lv * 0.03 ? 1 + Math.floor(Math.random() * Math.min(ENGINES.length, 3 + lv * 0.5)) : 0,
        spec = dragSpec(wu(Qe[car], [0, 2, 0, 2, 0, 2, 0, 0]), eng),
        k = (S.pm * Lt(0.86 + lv * 0.011, 0.8, 1.16)) / spec.pm,
        look = nM(i);
      [16, 17, 18, 20, 21, 22, 25].forEach((h) => (look[h] = Math.floor(Math.random() * Au[h][1].length)));
      cars.push({
        bot: 1, name: $o[i].n, car, color: (H.color + 2 + i * 3) % Xr.length, look, eng: soundOf(car, eng),
        spec: dragSpec(wu(Qe[car], [0, 2, 0, 2, 0, 2, 0, 0]), eng, k),
        ai: { launch: 0.66 + (Math.random() - 0.5) * 0.24 * Math.max(0.25, 1 - lv / 26), react: 0.04 + Math.random() * 0.16, miss: Math.max(0.03, 0.17 - lv * 0.006), nit: 0.25 + Math.random() * 0.4, err: 0 },
      });
    }
    cars.splice(Math.floor(cars.length / 2), 0, { me: 1, name: H.name || "Ты", car: H.car, color: H.color, look: eo(H.car), spec: S, eng: soundOf(H.car, no) });
    this.last = 1;
    this.start({ place: H.dplace, dist: H.ddist, cars, t: 4.6 });
  },
  // онлайн: список игроков из лобби
  online(n, mine2, left) {
    this.start({
      place: Lt(n.track | 0, 0, 2),
      dist: n.laps === 2 ? 1 : 0,
      online: 1,
      fair: n.f !== 0,
      t: Math.max(0.5, left),
      cars: n.pl.map((s) => {
        const me = s.i === mine2,
          no = me ? engNo(H.car) : 0;
        return { id: s.i, me, name: s.nm, car: s.c, color: s.k, look: s.lk, eng: Jn(s.g, 16) ? s.g : s.c, spec: n.f !== 0 ? evenDrag() : me ? dragSpec(wu(Qe[H.car], to(H.car)), no) : evenDrag() };
      }),
    });
  },
};
function goDr(r) {
  const s = r.launch();
  D9.react = Math.max(0, D9.t);
  say(s, r.start ? "bad" : "good");
  no(r.start ? 12 : 30);
  if (!r.start) r.perf++;
}

// ---------- Машины и камера
const camAt = new D(),
  lookAt = new D();
function pose(dt) {
  const d = D9,
    m = d.me;
  for (const r of d.list) {
    const u = r.mesh.userData,
      C = Qe[r.car];
    r.mesh.visible = !r.left;
    r.mesh.position.set(r.x, 0, r.z - 1.2 - C.wb);
    const a = r.id && !r.me ? (r.v - (r.pv ?? r.v)) / Math.max(dt, 0.004) : r.a;
    r.pv = r.v;
    const want = r.gone || r.v > 1 ? Lt(-a * 0.0068, -0.085, 0.07) : -0.012 * Math.max(0, r.f - 0.2) * (r.me ? d.gas : 1);
    r.dive += (want - r.dive) * Math.min(1, dt * 7);
    const shiver = r.f > 0.2 && r.v < 1 ? Math.sin(d.t * 60) * 0.0016 * r.f : 0;
    u.body.rotation.set(r.dive, 0, shiver);
    u.body.position.y = (C.lift || 0) + (u.ride || 0) + Math.abs(r.dive) * 0.25;
    const w = (r.v / C.wr) * dt,
      wheelie = r.dive < -0.07 ? (-r.dive - 0.07) * 2.2 : 0;
    r.mesh.rotation.x = -wheelie * 0.6;
    for (const q of u.wheels) {
      const drivenBack = q.z < 0 || C.off > 0.85;
      q.w.rotation.x += w + (r.spin > 0.5 && drivenBack ? 28 * dt : 0);
    }
    needles28(u,r.v,r.f);fire28(u.flame,!!r.burn,dt,r.v);
    u.red.emissiveIntensity = r.fin ? 3 : r.look[23] === 2 ? 1.7 : 0.5;
    for (const q of u.glow) q.material.opacity = r.fin ? 0.8 : u.night ? 0.42 : 0.07;
    if (r.spin > 0.5 || (r.v < 1 && r.f > 0.86 && r.gone)) {
      r.pf = (r.pf || 0) - dt;
      if (r.pf <= 0) {
        r.pf = 0.035;
        for (const s of [-1, 1]) puff(r.x + s * C.w, 0.3, r.mesh.position.z - C.wb, SMOKE[r.look[22]], 0.8, r.v * 0.35 - 2);
      }
    }
    if (r.chute) {
      const open = r.fin && r.v > 9;
      r.chute.visible = !!open;
      if (open) {
        r.op = Math.min(1, (r.op || 0) + dt * 3);
        r.chute.scale.setScalar(r.op);
        r.chute.position.set(r.x + Math.sin(d.t * 5) * 0.12, 1.5 + Math.sin(d.t * 7) * 0.1, r.mesh.position.z - 5.5);
      }
    }
  }
  SU.me.value.copy(m.mesh.position);
  SU.v.value += (m.v - SU.v.value) * Math.min(1, dt * 5);
  const u = m.mesh.userData,
    inside = H.view && !d.over && d.t > -3.2;
  u.pilot.visible = !inside;
  d.shake += ((m.burn ? 1 : 0) + (m.spin > 0.5 ? 0.6 : 0) + (m.v / 90) ** 2 * 0.5 - d.shake) * Math.min(1, dt * 6);
  const q = hs ? 0 : d.shake * 0.02,
    jx = (Math.random() - 0.5) * q,
    jy = (Math.random() - 0.5) * q;
  Xt.view && Xt.clearViewOffset();
  Xt.up.set(0, 1, 0);
  Xt.near = inside ? 0.06 : 0.25;
  Xt.far = 1100;
  const P = m.mesh.position;
  if (inside) {
    const e = u.eye;
    camAt.set(P.x + e[0] + jx, (Qe[m.car].lift || 0) + (u.ride || 0) + e[1] - 0.01 + jy, P.z + e[2] - 0.02);
    lookAt.set(camAt.x, camAt.y - 0.02 - m.dive * 1.4, camAt.z + 10);
    Xt.fov = 66 + H.pvview + Math.min(16, m.v * 0.17);
  } else {
    const tall = Qe[m.car].lift || Qe[m.car].big ? 1.5 : 1,
      intro = Lt((-3.1 - d.t) / 1.5, 0, 1),
      e = intro * intro * (3 - 2 * intro),
      over = d.over ? Math.min(1, (d.t - d.overAt) / 1.4) : 0,
      ang = e * 2.5 + over * 2.2,
      dist = (6.1 + Math.min(1.6, m.v * 0.02) + (m.burn ? 0.7 : 0) - e * 0.6) * tall,
      hgt = (2.05 - e * 0.9 - over * 0.8) * tall;
    d.far = (d.far ?? dist) + (dist - (d.far ?? dist)) * Math.min(1, dt * 3.5);
    camAt.set(P.x + Math.sin(ang) * d.far + jx, hgt + jy, P.z - Math.cos(ang) * d.far);
    lookAt.set(P.x, (0.95 - 0.75 * (1 - Math.max(e, over))) * tall, P.z + 6 * (1 - Math.max(e, over)));
    Xt.fov = 56 + H.pvview + Math.min(20, m.v * 0.22) + (m.burn ? 4 : 0);
  }
  Xt.position.copy(camAt);
  Xt.lookAt(lookAt);
  Xt.updateProjectionMatrix();
  for (const r of d.list) faceLamps(r.mesh, Xt);
  // звук
  const s = d.snd;
  const put = (o, r, gas) => Object.assign(o, { id: r.car, eng: r.eng, vf: r.v, x: r.x, z: r.z, want: Lt((r.f - 0.1) / 0.9, 0, 1), inp: { g: gas, b: 0 }, shift: r.cut, boost: r.burn, slide: r.spin > 0.5 ? 9 : 0, tb: r.f * (gas ? 1 : 0.2) });
  put(s, m, m.fin ? 0 : m.gone ? 1 : d.gas);
  s.C.top = 90;
  ms.frame(!d.pause && !document.hidden, s, d.list.filter((r) => r !== m && !r.left).map((r) => put((r.so ||= { C: { top: 90, tu: 0 }, gnd: !0 }), r, r.fin ? 0 : 1)), 0);
}

// ---------- Приборы
const tachC = W("#dtc").getContext("2d");
let tachSize = 0,
  sayT = 0;
function say(text, cls = "") {
  const m = W("#dms");
  m.textContent = text;
  m.className = "d " + cls;
  void m.offsetWidth;
  m.classList.add("pop");
  sayT = 0.95;
}
function hudStart() {
  sayT = 0;
  pe("#dms", "");
  const bar = W("#dpr");
  bar.replaceChildren(
    ...D9.list.map((r) => {
      const i = ee("i", r.me ? "me" : "");
      i.style.background = r.col;
      i.title = r.name;
      r.dot = i;
      return i;
    }),
  );
  const c = W("#dtc"),
    s = Math.min(3, devicePixelRatio || 1);
  c.width = 300 * s;
  c.height = 168 * s;
  tachSize = s;
  W("#dni").classList.remove("used");
}
function hud(dt) {
  const d = D9,
    m = d.me,
    c = tachC,
    s = tachSize;
  if ((sayT -= dt) < 0 && sayT > -1) (pe("#dms", ""), (sayT = -2));
  const lamp = d.t >= 0 ? 3 : d.t > -0.8 ? 2 : d.t > -1.6 ? 1 : d.t > -2.4 ? 0 : -1;
  if (lamp !== d.lamp) {
    d.lamp = lamp;
    Ae("#dlt i").forEach((q, i) => (q.className = i < 3 ? (lamp >= i && lamp < 3 ? "y" : "") : lamp === 3 ? "g" : ""));
    stage.lamps.forEach((q, i) => q.material.color.set(i < 3 ? (lamp >= i && lamp < 3 ? "#ffb52e" : "#181c1f") : lamp === 3 ? "#35ff5e" : "#181c1f"));
    lamp >= 0 && ms.beep?.(lamp === 3);
    lamp === 3 && !m.gone && !d.gas && say("Газ!", "bad");
  }
  W("#dlt").classList.toggle("off", d.t > 1.6);
  const order = [...d.list].sort((a, b) => (a.fin || 1e4 - a.z) - (b.fin || 1e4 - b.z));
  pe("#dps", order.indexOf(m) + 1 + "/" + d.list.length);
  pe("#dtm", (m.fin || Math.max(0, d.t)).toFixed(2).replace(".", ","));
  for (const r of d.list) r.dot.style.left = Lt((r.z / d.dist) * 100, 0, 100) + "%";
  const rival = order.find((r) => r !== m);
  if (rival && m.gone && !m.fin) {
    const g = m.z - rival.z;
    pe("#dgp", (g >= 0 ? "Ты впереди: " : rival.name + " впереди: ") + Math.abs(g).toFixed(0) + " м");
  } else if (!m.gone) pe("#dgp", d.t < 0 ? "Держи обороты в зелёной зоне" : "Жми газ!");
  else pe("#dgp", "");
  pe("#dbt", m.gone ? "Передача" : "Газ");
  W("#dgo").classList.toggle("sh", !!m.gone);
  const near = m.gone && !m.fin && m.g < 6 && m.f > m.S.opt[m.g - 1] - 0.045;
  W("#dgo").classList.toggle("now", near);
  W("#dni").style.setProperty("--n", Lt(m.nit / m.S.nT, 0, 1) * 100 + "%");
  W("#dni").classList.toggle("used", m.nit <= 0);
  // тахометр
  c.setTransform(s, 0, 0, s, 0, 0);
  c.clearRect(0, 0, 300, 168);
  const X = 150, Y = 142, R = 122, A = (f) => Math.PI * (1 + Lt(f, 0, 1));
  const arc = (a, b, w, col, r = R) => {
    c.beginPath();
    c.lineWidth = w;
    c.strokeStyle = col;
    c.arc(X, Y, r, A(a), A(b));
    c.stroke();
  };
  c.beginPath();
  c.fillStyle = "#0b1216d0";
  c.arc(X, Y, R + 14, Math.PI, 0);
  c.lineTo(X + R + 14, Y + 20);
  c.lineTo(X - R - 14, Y + 20);
  c.fill();
  arc(0, 1, 10, "#ffffff24");
  const zone = !m.gone ? [0.58, 0.74] : m.g < 6 ? [m.S.opt[m.g - 1] - 0.045, Math.min(0.99, m.S.opt[m.g - 1] + 0.03)] : null;
  arc(0.985, 1, 14, "#ff3b2a");
  zone && arc(zone[0], zone[1], 16, "#37d968");
  arc(0, m.f, 10, m.f > 0.97 ? "#ff5a3d" : near || (!m.gone && m.f >= 0.58 && m.f <= 0.74) ? "#5dff8a" : "#ffc24d");
  c.fillStyle = "#cfd8da";
  c.font = '600 11px system-ui';
  c.textAlign = "center";
  const top = Math.ceil(m.S.red / 1000);
  for (let i = 0; i <= top; i += top > 8 ? 2 : 1) {
    const a = A((i * 1000) / m.S.red);
    if (i * 1000 > m.S.red) break;
    c.fillText(i, X + Math.cos(a) * (R - 18), Y + Math.sin(a) * (R - 18) + 4);
  }
  const a = A(m.f);
  c.beginPath();
  c.lineWidth = 3.5;
  c.lineCap = "round";
  c.strokeStyle = "#ff6a45";
  c.moveTo(X + Math.cos(a) * 62, Y + Math.sin(a) * 62);
  c.lineTo(X + Math.cos(a) * (R - 4), Y + Math.sin(a) * (R - 4));
  c.stroke();
  c.lineCap = "butt";
  c.fillStyle = "#fff";
  c.font = '400 46px "Russo One", system-ui';
  c.fillText(Math.round(m.v * 3.6), X, Y - 6);
  c.font = '600 12px system-ui';
  c.fillStyle = "#9fb0b5";
  c.fillText("км/ч", X, Y + 9);
  c.fillStyle = "#ffc24d";
  c.font = '400 26px "Russo One", system-ui';
  c.fillText(m.gone ? m.g : "N", X + 92, Y + 12);
}
function finish() {
  const d = D9,
    m = d.me;
  d.over = 1;
  d.overAt = d.t;
  const beat = d.list.filter((r) => r !== m && !r.left && r.fin && r.fin < m.fin).length,
    place = beat + 1,
    rivals = d.list.length - 1,
    win = place === 1 && rivals > 0,
    key = String(d.dk),
    best = H.dbest[key];
  let pts = win ? 90 + 35 * rivals + (d.dk ? 40 : 0) : 35 + (rivals - beat) * 15;
  const perf = m.perf * 8,
    rec = !best || m.fin < best;
  if (!d.fair && rec) H.dbest[key] = +m.fin.toFixed(3);
  if (!d.online) H.dlv = Lt(H.dlv + (win ? 1 : -0.8), 0, 40);
  Qe[H.car].id === 0 && (pts = Math.round(pts * 1.15));
  H.pts += pts + perf;
  fe();
  pe("#dwt", win ? "Победа!" : place + "-е место");
  W("#dwt").classList.toggle("win", win);
  const row = (a, b) => {
    const p = ee("p");
    p.append(ee("span", 0, a), ee("b", 0, b));
    return p;
  };
  const n2 = (v, k = 2) => v.toFixed(k).replace(".", ",");
  W("#dst").replaceChildren(
    row("Время", n2(m.fin, 3) + " с" + (rec && best && !d.fair ? " рекорд!" : "")),
    row("Скорость на финише", Math.round(m.trap * 3.6) + " км/ч"),
    row("Старт", m.start ? (m.start > 0 ? "пробуксовка" : "мало оборотов") : "идеальный"),
    row("Идеальных переключений", String(Math.max(0, m.perf - (m.start ? 0 : 1)))),
    row("Заработано", "+" + rub51(pts + perf)),
  );
  W("#dres").hidden = !1;
  W("#drg").classList.add("done");
  board();
  win && no(60);
}
function board() {
  const d = D9;
  if (!d?.over || W("#dres").hidden) return;
  const list = [...d.list].sort((a, b) => (a.fin || 999 + (a.left ? 1 : 0) - a.z / 1e4) - (b.fin || 999 + (b.left ? 1 : 0) - b.z / 1e4));
  W("#dlb").replaceChildren(
    ...list.map((r, i) => {
      const li = ee("li", r.me ? "me" : ""),
        dot = ee("i");
      dot.style.background = r.col;
      li.append(ee("b", 0, String(i + 1)), dot, ee("span", 0, r.name + (r.me ? " (ты)" : "")), ee("em", 0, r.fin ? r.fin.toFixed(2).replace(".", ",") : r.left ? "вышел" : "едет"));
      return li;
    }),
  );
}
setInterval(board, 500);

// ---------- Кнопки и меню
ms.beep = function (go2) {
  if (!this.ready || !this.vol) return;
  const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = "sine";
  o.frequency.value = go2 ? 880 : 440;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime([0, 0.05, 0.09, 0.13][this.vol], t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0005, t + (go2 ? 0.45 : 0.16));
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + 0.5);
};
{
  const hold = (el, down, up) => {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      el.classList.add("on");
      down();
    });
    for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => (el.classList.remove("on"), up?.()));
  };
  hold(W("#dgo"), () => Drag.press(1), () => Drag.press(0));
  hold(W("#dni"), () => Drag.nitro());
  addEventListener("keydown", (e) => {
    if (!Drag.on || e.repeat) return;
    if (["Space", "ArrowUp", "KeyW", "Enter"].includes(e.code)) (e.preventDefault(), D9?.over ? 0 : Drag.press(1));
    if (["ShiftLeft", "ShiftRight", "KeyN", "ArrowRight"].includes(e.code)) (e.preventDefault(), Drag.nitro());
    if (e.code === "KeyC") W("#dvw").click();
    if (e.code === "Escape") W("#dpz").click();
  });
  addEventListener("keyup", (e) => Drag.on && ["Space", "ArrowUp", "KeyW", "Enter"].includes(e.code) && Drag.press(0));
  W("#dvw").onclick = () => ((H.view = H.view ? 0 : 1), fe());
  const quit = () => {
    Drag.stop();
    W("#drg").classList.remove("done");
    ce.leave();
    Dt = null;
    Jl();
    openStrip();
  };
  W("#dpz").onclick = () => {
    if (!D9 || D9.over) return;
    D9.pause = !D9.pause;
    W("#dps2").hidden = !D9.pause;
  };
  W("#dcn").onclick = () => W("#dpz").onclick();
  W("#dqt").onclick = W("#dhm").onclick = () => ((W("#dps2").hidden = !0), quit());
  W("#dag").onclick = () => {
    const net = D9?.online;
    W("#drg").classList.remove("done");
    Drag.stop();
    if (!net) return heavy(() => Drag.bots());
    const n = ff;
    en = "race";
    n.pub ? Um(1) : nc(n.code, n.owner, 1);
  };
  W("#dtu").onclick = () => {
    quit();
    W("#gar").click();
  };
}
function openStrip() {
  drawStrip();
  En("dragm");
}
const placeArt = [
  '<path fill="#120d20" d="M0 0h200v100H0z"/><path fill="#1d1830" d="M0 20h26v80H0zM30 34h18v66H30zM150 12h24v88h-24zM178 30h22v70h-22z"/><g fill="#ffcf7a"><path d="M5 28h4v5H5zM14 28h4v5h-4zM5 42h4v5H5zM156 22h4v5h-4zM164 36h4v5h-4zM156 50h4v5h-4zM36 44h4v5h-4zM184 40h4v5h-4z"/></g><path fill="#ff2e86" d="M50 30h4v26h-4z"/><path fill="#27b9ff" d="M144 26h4v30h-4z"/><path fill="#2a2d3a" d="M88 56h24l70 44H18z"/><path fill="#ff2e8655" d="M70 70l14-10-6 40H40z"/><path fill="#27b9ff55" d="M130 70l-14-10 8 40h36z"/>',
  '<path fill="#7fb6e6" d="M0 0h200v100H0z"/><path fill="#a9c3d3" d="M0 50l40-14 34 12 40-16 46 16 40-10v20H0z"/><path fill="#5d8a35" d="M0 54h200v46H0z"/><path fill="#a5a59d" d="M90 54h20l62 46H28z"/><path stroke="#fff" stroke-width="2.5" stroke-dasharray="7 6" d="M100 56v44"/><path fill="#eef2f4" d="M22 58h34l8 5-8 4H22l-6-10h5z"/>',
  '<path fill="#e8743a" d="M0 0h200v100H0z"/><path fill="#6b2f52" d="M0 0h200v22H0z" opacity=".6"/><circle cx="92" cy="48" r="13" fill="#ffd27a"/><path fill="#7b2f2a" d="M0 54V38h34l6 16zM140 54l5-22h40l5 22z"/><path fill="#b9632f" d="M0 54h200v46H0z"/><path fill="#33292a" d="M91 54h18l66 46H25z"/><path stroke="#f0a92c" stroke-width="2.5" stroke-dasharray="7 6" d="M100 56v44"/>',
];
function drawStrip() {
  const own = ys(H.car),
    no = engNo(H.car);
  W("#dpl").replaceChildren(
    ...PLACES.map((p, i) => {
      const b = ee("button");
      b.innerHTML = `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${placeArt[i]}</svg>`;
      b.append(ee("b", 0, p.n), ee("small", 0, p.d));
      b.setAttribute("aria-pressed", String(H.dplace === i));
      b.onclick = () => ((H.dplace = i), fe(), drawStrip());
      return b;
    }),
  );
  const seg = (id, list, now, f) =>
    W(id).replaceChildren(
      ...list.map(([v, label]) => {
        const b = ee("button", 0, label);
        b.setAttribute("aria-pressed", String(now === v));
        b.onclick = () => (f(v), fe(), drawStrip());
        return b;
      }),
    );
  seg("#dds", [[0, "402 метра"], [1, "1 километр"]], H.ddist, (v) => (H.ddist = v));
  seg("#dnn", [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], H.dn, (v) => (H.dn = v));
  const best = H.dbest[String(H.ddist)];
  pe("#dinf", Qe[H.car].name + " · " + (no ? ENGINES[no - 1].n : "заводской мотор") + " · " + We(horses(H.car, no)) + " л. с." + (best ? " · рекорд " + best.toFixed(2).replace(".", ",") + " с" : ""));
  W("#dbo").disabled = !own;
}
W("#drb").onclick = () => {
  (Ql(), ys(H.car) || ((H.car = Math.max(...H.own)), fe(), Gi(), ln()));
  openStrip();
};
W("#dbo").onclick = () => heavy(() => Drag.bots());
W("#dfr").onclick = () => nc(Vs(5), !0, 1);
W("#dli").onclick = () => Um(1);
W("#rndd").onclick = () => Um(1);
W("#dgr").onclick = () => W("#gar").click();
window.__drag = { get d() { return D9; }, Drag, dragSpec, Racer, drive, DISTS };
window.__wu = (c, up) => wu(Qe[c], up);
