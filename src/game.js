var be = {
    tier: 2,
    q: { value: 1 },
    wet: { value: 0 },
    t: { value: 0 },
    sun: { value: new D(0, 1, 0) },
    sc: { value: new Bt() },
    hb: { value: 0 },
    hd: { value: 0 },
    dir: { value: 1 },
    amb: { value: new Bt() },
  },
  wl = ie;
wl.fog_pars_vertex = `#ifdef USE_FOG
varying float vFogDepth;varying vec3 vFW;
#endif`;
wl.fog_vertex = `#ifdef USE_FOG
vFogDepth=-mvPosition.z;vec4 fw=vec4(transformed,1.);
#ifdef USE_INSTANCING
fw=instanceMatrix*fw;
#endif
vFW=(modelMatrix*fw).xyz;
#endif`;
wl.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFW;uniform float fogNear,fogFar;uniform float uT,uHB,uHD;uniform vec3 uSun,uSC;
#endif`;
wl.common =
  `#ifndef QT
#define QT 2
#endif
` + wl.common;
wl.fog_fragment = `#ifdef USE_FOG
#if QT < 2
{vec3 dv=vFW-cameraPosition;float L=length(dv);float f=smoothstep(fogNear,fogFar,vFogDepth);f*=.75+.25*f;
float low=(1.-smoothstep(uHB-9.,uHB+9.,vFW.y))*uHD*(1.-exp(-L*.017));f=1.-(1.-f)*(1.-low);
float s=max(dot(dv,uSun)/L,0.);s*=s;gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,uSC,s*s*s*.55),f);}
#else
{vec3 dv=vFW-cameraPosition;float L=length(dv);vec3 rd=dv/L;float f=smoothstep(fogNear,fogFar,vFogDepth);f=f*(.75+.25*f);
float w=sin(vFW.x*.021+uT*.16)*sin(vFW.z*.017-uT*.11)*3.+sin(vFW.x*.053-uT*.2+vFW.z*.04)*1.4;
float low=(1.-smoothstep(uHB-9.+w,uHB+9.+w,vFW.y))*uHD*(1.-exp(-L*.017));f=1.-(1.-f)*(1.-low);
vec3 c=mix(fogColor,uSC,pow(max(dot(rd,uSun),0.),5.)*.55);gl_FragColor.rgb=mix(gl_FragColor.rgb,c,f);}
#endif
#endif`;
// Мягкая тень за четыре выборки вместо девяти со сглаживанием.
wl.shadowmap_pars_fragment = wl.shadowmap_pars_fragment.replace(
  "#if defined( SHADOWMAP_TYPE_PCF )",
  `#if QT < 2
 { vec2 ts = .75 / shadowMapSize;
 shadow = ( texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( -1., -.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( .4, -1. ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( 1., .4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( -.4, 1. ), shadowCoord.z ) ) * .25; }
 #elif defined( SHADOWMAP_TYPE_PCF )`,
);
// Вода на дороге показывает настоящее небо: под острым углом ярче, как в жизни.
const puddle = (w) => {
  w.uniforms.uSky = { value: skyRT.texture };
  w.fragmentShader = w.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform samplerCube uSky;float gPu=0.;")
    .replace(
      "#include <opaque_fragment>",
      `if(gPu>.01){vec3 V=normalize(vFW-cameraPosition);vec2 rp=vec2(sin(vFW.x*6.+uT*7.)*sin(vFW.z*5.3-uT*6.),sin(vFW.z*6.7+uT*6.5)*sin(vFW.x*4.9+uT*5.));
 vec3 wN=normalize(vec3(rp.x*.022,1.,rp.y*.022)),R=reflect(V,wN);R.y=abs(R.y);float fr=.06+.94*pow(1.-clamp(-dot(V,wN),0.,1.),3.4);
 outgoingLight=mix(outgoingLight*mix(1.,.45,gPu),textureCube(uSky,R).rgb,gPu*clamp(fr,0.,.92));}
#include <opaque_fragment>`,
    );
};
var Or = `float hN(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.2,37.7)))*43758.5);}
#if QT < 2
uniform sampler2D uN;float vN(vec3 p){return texture2D(uN,(p.xz+p.y*vec2(.73,.41))*.0333).g;}
#else
float vN(vec3 p){vec3 f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(hN(p),hN(p+e.yxx),f.x),mix(hN(p+e.xyx),hN(p+e.yyx),f.x),f.y),mix(mix(hN(p+e.xxy),hN(p+e.yxy),f.x),mix(hN(p+e.xyy),hN(p+e.yyy),f.x),f.y),f.z);}
#endif
`,
  // Косая резкость текстур: на телефоне двух ступеней хватает.
  AF = matchMedia("(pointer:coarse)").matches ? 2 : 6,
  // Для телефона у мира простой свет: солнце и небо без зеркальных бликов.
  simpleLight = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <lights_physical_pars_fragment>",
        `#include <lights_physical_pars_fragment>
uniform vec3 uAmb;
void RE_DirectLite(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial m,inout ReflectedLight r){r.directDiffuse+=saturate(dot(gn,dl.direction))*dl.color*BRDF_Lambert(m.diffuseColor);}
#undef RE_Direct
#define RE_Direct RE_DirectLite
#undef RE_IndirectSpecular`,
      )
      .replace(
        "#include <lights_fragment_maps>",
        "irradiance+=uAmb*(.74+.26*inverseTransformDirection(geometryNormal,viewMatrix).y);",
      );
  },
  shade = (n, t, e, world) => (
    (n.onBeforeCompile = (i) => {
      const lite = world && be.tier < 2;
      (Object.assign(i.uniforms, {
        uT: be.t,
        uHB: be.hb,
        uHD: be.hd,
        uSun: be.sun,
        uSC: be.sc,
        uAmb: be.amb,
        uN: { value: c_() },
      }),
        t?.(i),
        lite && simpleLight(i));
      i.fragmentShader = "#define QT " + be.tier + "\n" + i.fragmentShader;
    }),
    (n.customProgramCacheKey = () =>
      (e || (t ? t.toString() : "std")) +
      (world ? "w" : "c") +
      be.tier),
    n
  ),
  rn = (n, t, e) => shade(n, t, e, 1),
  Fn = (n, t, e) => shade(n, t, e, 0),
  Be = 480,
  An = 320,
  Dn = 3;
var Lt = (n, t, e) => (n < t ? t : n > e ? e : n),
  Wt = (n, t, e) => n + (t - n) * e,
  un = (n, t, e) => {
    let i = Lt((e - n) / (t - n), 0, 1);
    return i * i * (3 - 2 * i);
  },
  Fe = [
    {
      id: 0,
      name: "\u0417\u0435\u043B\u0451\u043D\u044B\u0439 \u043F\u0435\u0440\u0435\u0432\u0430\u043B",
      note: "\u041B\u0435\u0441, \u043E\u0437\u0451\u0440\u0430, \u043F\u043B\u0430\u0432\u043D\u044B\u0435 \u043F\u043E\u0434\u044A\u0451\u043C\u044B",
      seed: 11,
      amp: 64,
      water: -13,
      grip: 1,
      pts: [
        [-300, -60],
        [-260, -240],
        [-90, -300],
        [20, -200],
        [130, -290],
        [290, -230],
        [310, -60],
        [180, 0],
        [240, 140],
        [320, 260],
        [150, 320],
        [30, 210],
        [-60, 110],
        [-150, 220],
        [-290, 240],
        [-340, 90],
      ],
      low: [92, 112, 52],
      mid: [74, 98, 50],
      rock: [116, 112, 104],
      top: [150, 148, 142],
      dirt: [139, 106, 72],
      topH: 46,
      sky: ["#3a73ab", "#d3dfe2"],
      fog: "#c6d3da",
      sun: "#fff0d2",
      sunPos: [0.55, 0.55, 0.35],
      hemi: ["#cfe6ff", "#5d6a42"],
      tree: "pine",
      trees: 3400,
      real: 1,
      dust: "#b99a74",
      mud: ".17,.105,.055",
      sunI: 3.1,
      hemiI: 1.35,
      fr: [240, 950],
      hd: 0.7,
      wat: ["#1d3f42", 0.07, 0.9, 0.018],
      gr: [[0.07, 0.12, 0.03], [0.24, 0.34, 0.09], 7e3],
    },
    {
      id: 1,
      name: "\u041A\u0440\u0430\u0441\u043D\u044B\u0439 \u043A\u0430\u043D\u044C\u043E\u043D",
      note: "\u041F\u0435\u0441\u043E\u043A, \u0441\u043A\u0430\u043B\u044B, \u0434\u043B\u0438\u043D\u043D\u044B\u0435 \u043F\u0440\u044B\u0436\u043A\u0438",
      seed: 47,
      amp: 78,
      water: -60,
      grip: 0.92,
      pts: [
        [-320, 0],
        [-280, -200],
        [-120, -180],
        [-60, -320],
        [120, -330],
        [180, -180],
        [330, -150],
        [300, 30],
        [130, 20],
        [60, 130],
        [200, 220],
        [140, 330],
        [-60, 310],
        [-80, 160],
        [-210, 90],
        [-250, 250],
      ],
      low: [190, 128, 82],
      mid: [176, 104, 64],
      rock: [150, 78, 50],
      top: [204, 140, 96],
      dirt: [214, 164, 116],
      topH: 40,
      strata: 1,
      sky: ["#4a6f9c", "#f6c08a"],
      fog: "#e9b98d",
      sun: "#ffc684",
      sunPos: [-0.72, 0.27, 0.42],
      hemi: ["#ffe9cc", "#8a5236"],
      tree: "bush",
      trees: 520,
      dust: "#dcae80",
      mud: ".48,.25,.12",
      sunI: 3.1,
      hemiI: 1.35,
      fr: [170, 800],
      hd: 0.55,
      fl: ["#e8b98a", 0.28, [-6, -0.5, 5]],
    },
    {
      id: 2,
      name: "\u0421\u043D\u0435\u0436\u043D\u044B\u0439 \u0445\u0440\u0435\u0431\u0435\u0442",
      note: "\u0421\u043A\u043E\u043B\u044C\u0437\u043A\u043E, \u043A\u0440\u0443\u0442\u044B\u0435 \u0441\u043F\u0443\u0441\u043A\u0438",
      seed: 83,
      amp: 86,
      water: -22,
      grip: 0.72,
      pts: [
        [-330, -150],
        [-200, -320],
        [0, -260],
        [200, -330],
        [330, -200],
        [240, -60],
        [330, 80],
        [250, 280],
        [60, 330],
        [40, 170],
        [130, 60],
        [0, -40],
        [-100, 80],
        [-80, 280],
        [-260, 310],
        [-300, 130],
        [-210, -20],
      ],
      low: [226, 233, 240],
      mid: [210, 220, 231],
      rock: [104, 110, 120],
      top: [240, 245, 250],
      dirt: [168, 166, 166],
      topH: 30,
      sky: ["#4c76a8", "#dfe6ee"],
      fog: "#d3dde8",
      sun: "#fff4e4",
      sunPos: [0.4, 0.34, -0.6],
      hemi: ["#dcebff", "#8b98a8"],
      tree: "snowpine",
      trees: 1100,
      dust: "#f2f6fa",
      mud: ".8,.85,.92",
      snow: 1,
      sunI: 2.5,
      hemiI: 1.25,
      fr: [90, 620],
      hd: 0.85,
      wat: ["#7fa3b8", 0.25, 0.94, 0.004],
      gr: [[0.22, 0.2, 0.15], [0.62, 0.6, 0.55], 1500],
      fl: ["#ffffff", 0.85, [-9, -5.5, 4]],
    },
    {
      id: 3,
      name: "\u041E\u0441\u0435\u043D\u043D\u0438\u0435 \u0445\u043E\u043B\u043C\u044B",
      note: "\u041B\u0438\u0441\u0442\u043E\u043F\u0430\u0434, \u0431\u044B\u0441\u0442\u0440\u044B\u0435 \u0434\u0443\u0433\u0438",
      seed: 129,
      amp: 50,
      water: -10,
      grip: 0.95,
      pts: [
        [-310, -180],
        [-150, -300],
        [30, -310],
        [90, -170],
        [220, -120],
        [330, -230],
        [350, -40],
        [230, 50],
        [300, 200],
        [180, 320],
        [20, 250],
        [-40, 120],
        [-160, 60],
        [-180, 220],
        [-320, 260],
        [-350, 60],
        [-240, -40],
      ],
      low: [142, 116, 50],
      mid: [120, 84, 42],
      rock: [122, 114, 106],
      top: [160, 140, 110],
      dirt: [122, 92, 64],
      topH: 40,
      sky: ["#6d8fae", "#f1dcc0"],
      fog: "#e2d3bd",
      sun: "#ffe0ae",
      sunPos: [0.7, 0.36, -0.4],
      hemi: ["#efe4d4", "#6a4f34"],
      tree: "leaf",
      trees: 1050,
      dust: "#b0906c",
      mud: ".15,.09,.05",
      sunI: 3.2,
      hemiI: 1.3,
      fr: [120, 700],
      hd: 0.8,
      wat: ["#3a5a60", 0.06, 0.88, 0.02],
      gr: [[0.2, 0.13, 0.04], [0.55, 0.4, 0.14], 6e3],
      fl: ["#d9852c", 0.95, [-3, -1.6, 2.5]],
      flS: 2.6,
    },
    {
      id: 4,
      name: "\u041D\u043E\u0447\u043D\u0430\u044F \u0442\u0430\u0439\u0433\u0430",
      note: "\u0424\u0430\u0440\u044B, \u043B\u0443\u043D\u0430 \u0438 \u0442\u0435\u043C\u043D\u043E\u0442\u0430",
      seed: 201,
      amp: 62,
      water: -14,
      grip: 0.97,
      night: 1,
      pts: [
        [-340, -40],
        [-330, -260],
        [-180, -330],
        [-90, -200],
        [40, -130],
        [90, -310],
        [260, -330],
        [340, -180],
        [220, -60],
        [110, 60],
        [260, 130],
        [340, 300],
        [160, 330],
        [30, 220],
        [-90, 320],
        [-260, 310],
        [-180, 160],
        [-60, 60],
        [-190, -30],
      ],
      low: [74, 96, 62],
      mid: [60, 82, 58],
      rock: [104, 108, 116],
      top: [140, 146, 156],
      dirt: [120, 104, 88],
      topH: 44,
      sky: ["#060c1c", "#1c2c48"],
      fog: "#16233a",
      sun: "#a9c4ff",
      sunPos: [-0.45, 0.6, -0.5],
      hemi: ["#6f8fc8", "#1c2430"],
      tree: "pine",
      trees: 1500,
      dust: "#5e6470",
      mud: ".1,.075,.05",
      sunI: 2.1,
      hemiI: 1.5,
      fr: [90, 620],
      hd: 0.75,
      wat: ["#0c1a2c", 0.05, 0.9, 0.02],
      gr: [[0.05, 0.08, 0.03], [0.16, 0.23, 0.09], 6e3],
      fl: ["#ffe9a0", 0.5, [0.5, 0.2, 0.3]],
    },
    {
      id: 5,
      name: "\u0412\u0443\u043B\u043A\u0430\u043D",
      note: "\u041B\u0430\u0432\u0430, \u043F\u0435\u043F\u0435\u043B, \u043A\u0440\u0443\u0442\u044B\u0435 \u0441\u043A\u0430\u043B\u044B",
      seed: 77,
      amp: 88,
      water: -26,
      grip: 0.94,
      pts: [
        [-300, -300],
        [-80, -260],
        [60, -340],
        [240, -310],
        [330, -130],
        [200, -90],
        [70, -150],
        [-40, -60],
        [90, 30],
        [280, 40],
        [340, 200],
        [220, 330],
        [60, 290],
        [10, 160],
        [-120, 130],
        [-160, 290],
        [-320, 310],
        [-340, 120],
        [-220, 10],
        [-340, -110],
      ],
      low: [66, 60, 60],
      mid: [52, 47, 48],
      rock: [74, 64, 62],
      top: [104, 84, 76],
      dirt: [140, 122, 112],
      topH: 34,
      sky: ["#2c2430", "#c0603a"],
      fog: "#7c4a3c",
      sun: "#ffb27a",
      sunPos: [0.62, 0.3, 0.5],
      hemi: ["#b98878", "#4a1c10"],
      tree: "dead",
      trees: 420,
      dust: "#6a5a56",
      mud: ".05,.045,.045",
      sunI: 4.2,
      hemiI: 2.1,
      fr: [110, 680],
      hd: 0.5,
      wat: ["#ff5a14", 0.6, 1, 0],
      lava: 1,
      fl: ["#ff9a4a", 0.8, [-2, 1.6, 1.4]],
    },
  ];
function Bn(n) {
  return () => {
    ((n |= 0), (n = (n + 1831565813) | 0));
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    return (
      (t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t),
      ((t ^ (t >>> 14)) >>> 0) / 4294967296
    );
  };
}
function l_(n) {
  let t = Bn(n),
    e = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) e[i] = t();
  return (i, s) => {
    let r = Math.floor(i),
      o = Math.floor(s),
      a = i - r,
      l = s - o;
    ((a = a * a * (3 - 2 * a)), (l = l * l * (3 - 2 * l)));
    let c = (h, u) => e[((u & 255) << 8) | (h & 255)];
    return (
      Wt(Wt(c(r, o), c(r + 1, o), a), Wt(c(r, o + 1), c(r + 1, o + 1), a), l) *
        2 -
      1
    );
  };
}
const adj29=(n,d)=>(n+d+Fe.length)%Fe.length;
const queue29=new Map();
let preload29=0;
function flush29(){
 clearTimeout(preload29);
 for(const w of queue29.values())w.dispose();
 queue29.clear()
}
function warm29(){
 clearTimeout(preload29);
 if(!ne?.roam||!I?.tour||ne.big)return;
 const owner=ne,n=ne.T.id;
 for(const [key,w] of queue29)if(w.tier!==Ee||![adj29(n,1),adj29(n,-1)].includes(key)){w.dispose();queue29.delete(key)}
 const todo=[1,-1].map(d=>adj29(n,d)).filter(id=>!queue29.has(id));
 const load=()=>{
   if(owner!==ne||!I?.tour||!todo.length)return;
   const k=todo.shift();
   if(!queue29.has(k)){const w=new Tl(Fe[k],Ee>0,true);w.tier=Ee;queue29.set(k,w)}
   if(todo.length)preload29=setTimeout(load,650);
 };
 if(todo.length)preload29=setTimeout(load,350);
}
function roads29(w,add){
 w.pass29=[];
 for(const d of [-1,1]){
   let k=0,best=-Infinity;
   for(let i=0;i<w.M;i++){
     if(Math.abs(i-w.br.i)<16||w.jumps.some(j=>Math.abs(i-j)<10))continue;
     const v=d*w.px[i]-Math.abs(w.pz[i])*.85-Math.abs(w.ph[i]-7)*.15;
     if(v>best){best=v;k=i}
   }
   const x=w.px[k],z=w.pz[k],y=w.ph[k],end=403*d;
   const n=Math.ceil(Math.hypot(end-x,z)/2.7),pts=[];
   for(let j=0;j<n;j++){
    const u=j/n,sm=u*u*(3-2*u);
    pts.push([Wt(x,end,u),z*(1-sm),Wt(y,7,sm)])
   }
   for(let j=403;j<=490;j+=3)pts.push([j*d,0,7]);
   add(pts);w.pass29.push({x:end,z:0,d,k,n:Fe[adj29(w.T.id,d)].name})
 }
}
function tunnel29(w){
 const bins=[[],[],[],[],[]], box=(i,x,y,z,a,b,c)=>bins[i].push(new Ze(a,b,c).translate(x,y,z));
 for(const d of [-1,1]){
  box(0,d*480,6.97,0,144,.16,18);
  box(1,d*480,15.2,0,144,.5,18);
  for(const s of [-1,1]){
   box(1,d*480,10.8,8.6*s,144,9,.5);
   box(2,d*480,7.075,6.9*s,144,.018,.15);
   box(3,d*480,7.48,8*s,144,.85,.57);
   box(4,d*480,8.17,8.26*s,144,.09,.12);
  }
  for(let j=0;j<18;j++){
   const x=d*(412+j*8);
   box(2,x,7.065,0,3.8,.02,.16);
   box(4,x,14.5,0,2.5,.14,.38);
   box(3,x,14.8,0,.44,.62,17);
   for(const s of [-1,1])box(3,x,10.95,8.2*s,.44,7.6,.38)
  }
  const cv=document.createElement('canvas');cv.width=768;cv.height=96;
  const ctx=cv.getContext('2d');ctx.fillStyle='#0e443f';ctx.fillRect(0,0,768,96);
  ctx.strokeStyle='#bfe0d9';ctx.lineWidth=6;ctx.strokeRect(5,5,758,86);
  ctx.fillStyle='white';ctx.font='bold 50px sans-serif';ctx.textAlign='center';ctx.fillText('↑  '+Fe[adj29(w.T.id,d)].name,384,66);
  const tex=new Ln(cv);tex.colorSpace=Ye;
  const plate=new qt(new Ke(11,1.4),new Mn({map:tex,fog:false}));plate.position.set(d*408,13.8,0);plate.rotation.y=-d*Math.PI/2;w.group.add(plate)
 }
 bins.forEach((a,i)=>{const m=new qt($e(a.map(Li)),new Mn({color:[0x343a40,0x242d36,0x97a0a7,0x49535b,0xffc368][i],fog:false}));w.group.add(m)})
}
function cross29(){
 const sign=Math.sign(F.x),id=adj29(I.track,sign),delta=-960*sign;
 const prev=ne;
 I.visits29??={};
 I.visits29[I.track]=prev.stops.map(p=>!!p.hit);
 oo(id,true,true);Vl(I.wx);
 for(const r of Qn.values()){r.car.world=ne;r.buf.length=0;r.car.left=true;te.remove(r.car.mesh)}
 I.track=id;
 ne.stops.forEach((p,i)=>{p.hit=!!I.visits29[id]?.[i];p.inside=false});
 F.world=ne;F.x+=delta;F.mesh.position.x+=delta;
 F.i=ne.pass29[sign>0?0:1].k;F.s=F.i*4;F.al=null;F.off=0;
 for(const q of [Yn,as,Xt.position,zp,Op])q.x+=delta;
 F.mesh.userData.night=!!ne.T.night;
 F.mesh.userData.cab.userData.region29?.();

 Fi.forEach((c,j)=>{c.world=ne;c.al=c.cut=c.ai=null;c.place(Math.floor(ne.M*(.17+j*.26)),j%2?2:-2);c.pose(.01)});
 clearTracks();warm29();Roam.plan();jn(Fe[id].name,2);
}

function explore28(w){
 const cross=[], elevation=w.ph.reduce((a,b)=>a+b,0)/w.M;
 const names=['Западный пост','Южный пост','Восточный пост','Северный пост'];
 w.stops=[{x:0,z:0,n:'Депо'}];
 for(let s=0;s<4;s++){
  const ax=Math.cos(Math.PI*s/2),az=Math.sin(Math.PI*s/2);
  let b=0,best=1e6;
  for(let i=0;i<w.M;i++){
    let x=w.px[i],z=w.pz[i];
    if(Math.abs(i-w.br.i)<16||w.jumps.some(j=>Math.abs(j-i)<10))continue;
    let score=Math.abs(z*ax-x*az)*2.6-(x*ax+z*az)+Math.abs(w.ph[i]-elevation)*1.3;
    if(score<best){best=score;b=i}
  }
  const bx=w.px[b],bz=w.pz[b],len=Math.hypot(bx,bz),n=Math.max(16,Math.round(len/3));
  let points=[];
  for(let i=0;i<=n;i++){
    let t=i/n,r=Math.sin(Math.PI*t)*Math.sin(2*Math.PI*t)*len*.095;
    points.push([bx*t-az*r,bz*t+ax*r,Wt(elevation,w.ph[b],t*t*(3-2*t))]);
  }
  cross.push(points);
  const q=points[Math.round(.58*n)];w.stops.push({x:q[0],z:q[1],n:names[s]});
 }
 function add(pts){
  const n=pts.length-1,px=[],pz=[],tx=[],tz=[],h=[];
  let len=0;
  pts.forEach(([x,z,y],i)=>{
    px.push(x);pz.push(z);h.push(Math.max(y,w.T.water+3));
    const p=pts[Math.max(0,i-1)],q=pts[Math.min(i+1,n)],d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;
    tx.push((q[0]-p[0])/d);tz.push((q[1]-p[1])/d);len+=Math.hypot(p[0]-x,p[1]-z);
  });
  w.alts.push({roam:true,px,pz,h,tx,tz,n,len,i:0,j:1});
 }
 roads29(w,add);cross.forEach(add);
 for(let s=0;s<4;s++){
  const half=a=>a[Math.round(.58*(a.length-1))],p=half(cross[s]),q=half(cross[(s+1)%4]);
  add(Array.from({length:73},(_,i)=>{
    const t=i/72,a=Math.cos(t*Math.PI/2),b=Math.sin(t*Math.PI/2);
    return [p[0]*a+q[0]*b,p[1]*a+q[1]*b,Wt(p[2],q[2],t*t*(3-2*t))];
  }));
 }
}
function posts28(w){
 const paint=new Mn({color:0xffbc40}),metal=new ye({color:0x263743,roughness:.57});
 for(const [i,p] of w.stops.entries()){if(p.kind)continue;
   const ang=Math.atan2(p.x,p.z)+.65;
   const dx=Math.cos(ang),dz=-Math.sin(ang);
   const x=p.x+dx*8,z=p.z+dz*8,y=w.h(x,z);
   const tower=new qe();tower.position.set(x,y,z);
   const post=new qt(new Jt(.13,.23,7,8),metal);post.position.y=2;
   const light=new qt(new Oe(1.06,.13,8,26),paint);light.position.y=5.8;light.rotation.y=ang;
   const band=new qt(new Jt(.22,.22,.52,8),paint);band.position.y=3.8;
   tower.add(post,light,band);w.group.add(tower);
 }
}
function roam28(dt){
 if(!I.tour||!I.go)return;
 if(!ne.big&&Math.abs(F.x)>=480&&Math.abs(F.z)<7.65)cross29();
 I.km28=(I.km28||0)+Math.hypot(F.vx,F.vz)*dt;
 for(const [idx,p] of ne.stops.entries()){
   const d=Math.hypot(Me().x-p.x,Me().z-p.z),R=p.site?p.site.r+9:13;
   if(d>R+8)p.inside=false;
   if(d>R||p.inside)continue;
   p.inside=true;
   const fresh=!p.hit;p.hit=true;
   (I.visits29??={})[I.track]=ne.stops.map(q=>!!q.hit);I.count28=Roam.count();
   const all=ne.big?ne.stops.length:Fe.length*9;
   if(p.kind){
    if(fresh&&!p.site?.city)jn(p.n+' · '+I.count28+'/'+all,2);
    else if(p.kind==='f'||p.kind==='g')jn(p.n+': заедь на площадку',2);
    continue}
   F.nitro=1;if(!idx)F.setHp(100);
   jn(p.n+' · '+(idx?'Нитро пополнено':'Ремонт и нитро')+' · '+I.count28+'/'+all,2);
 }
 Roam.step(dt);ne.big||Orders.step(dt);
}
function pins28(ctx){
 for(const p of ne.pass29){
  ctx.fillStyle='#ffffff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(p.d>0?'←':'→',120-p.d*108,129)
 }
 Roam.pins(ctx);
}
queueMicrotask(()=>{W("#fuel43").checked=!!H.fuel43;W("#fuel43").onchange=e=>{H.fuel43=e.target.checked;fe()}});function guide28(){return (H.fuel43?Math.ceil(I.litres??50)+" л · ":"")+guide43()}function guide43(){
 return Fe[I.track].name+' · '+(I.count28||0)+'/'+(ne?.big?ne.stops.length:Fe.length*9);
}

var Tl = class {
    constructor(t, e = !0,roam=false) {
      this.roam=roam;((this.T = t), (this.group = new qe()));
      let i = (this.n = l_(t.seed)),
        s = (m, p) => {
          let _ =
              i(m / 210 + 7, p / 210 + 3) * 0.62 +
              i(m / 95 + 31, p / 95) * 0.26,
            x = 1 - Math.abs(i(m / 150, p / 150 + 50));
          ((_ += x * x * 0.34 - 0.12),
            (_ += i(m / 34, p / 34) * 0.07 + i(m / 13, p / 13) * 0.018));
          let v = un(330, 480, Math.max(Math.abs(m), Math.abs(p)));
          return ((_ += v * (1.1 + 0.5 * i(m / 70, p / 70))), _ * t.amp);
        },
        r = new Lo(
          t.pts.map((m) => new D(m[0], 0, m[1])),
          !0,
          "centripetal",
        ),
        o = r.getLength(),
        a = (this.M = Math.round(o / 4)),
        l = r.getSpacedPoints(a).slice(0, a),
        c = l.map((m) => s(m.x, m.z)),
        h = (m) => ((m % a) + a) % a;
      for (let m = 0; m < 4; m++) {
        let p = c.slice();
        for (let _ = 0; _ < a; _++) {
          let x = 0;
          for (let v = -7; v <= 7; v++) x += p[h(_ + v)];
          c[_] = x / 15;
        }
      }
      for (let m = 0; m < 400; m++)
        for (let p = 0; p < a; p++) {
          let _ = c[p],
            x = h(p + 1),
            v = c[x] - _,
            A = 0.78;
          if (Math.abs(v) > A) {
            let S = (Math.abs(v) - A) * 0.5 * Math.sign(v);
            ((c[p] += S), (c[x] -= S));
          }
        }
      for (let m = 0; m < a; m++) c[m] = Math.max(c[m], t.water + 3.5);
      ((this.px = l.map((m) => m.x)),
        (this.pz = l.map((m) => m.z)),
        (this.tx = []),
        (this.tz = []),
        (this.curv = []));
      for (let m = 0; m < a; m++) {
        let p = l[h(m - 1)],
          _ = l[h(m + 1)],
          x = Math.hypot(_.x - p.x, _.z - p.z);
        ((this.tx[m] = (_.x - p.x) / x), (this.tz[m] = (_.z - p.z) / x));
      }
      for (let m = 0; m < a; m++) {
        let p = h(m - 2),
          _ = h(m + 2),
          x =
            Math.atan2(this.tx[_], this.tz[_]) -
            Math.atan2(this.tx[p], this.tz[p]);
        ((x = Math.atan2(Math.sin(x), Math.cos(x))), (this.curv[m] = x / 16));
      }
      this.jumps = [];
      for (let m = 30; m < a - 25 && this.jumps.length < 5; m++) {
        let p = 1;
        for (let _ = -6; _ <= 16; _++)
          Math.abs(this.curv[h(m + _)]) > 0.0085 && (p = 0);
        p &&
          (this.jumps.push(m),
          [0.35, 0.95, 1.75, 2.6].forEach((_, x) => (c[h(m + x)] += _)),
          (m += 62));
      }
      this.br = null;
      for (let m = 44; m < a - 40; m++) {
        let p = 0;
        for (let x = -9; x <= 9; x++)
          p = Math.max(p, Math.abs(this.curv[h(m + x)]));
        this.jumps.some((x) => Math.abs(x - m) < 16) && (p = 9);
        let _ = 1e9;
        for (let x = 0; x < a; x++)
          Math.min(Math.abs(x - m), a - Math.abs(x - m)) > 22 &&
            (_ = Math.min(_, Math.hypot(l[x].x - l[m].x, l[x].z - l[m].z)));
        (_ < 62 && (p += 0.05),
          (!this.br || p < this.br.m) && (this.br = { i: m, m: p }));
      }
      {
        let m = this.br,
          p = m.i,
          _ = h(p - 8),
          x = h(p + 8),
          v = l[x].x - l[_].x,
          A = l[x].z - l[_].z,
          S = Math.hypot(v, A);
        Object.assign(m, {
          x: (l[_].x + l[x].x) / 2,
          z: (l[_].z + l[x].z) / 2,
          tx: v / S,
          tz: A / S,
          L: S / 2,
          h0: c[_],
          h1: c[x],
        });
        for (let C = -8; C <= 8; C++) {
          let U = h(p + C),
            T = (C + 8) / 16;
          ((c[U] = Wt(m.h0, m.h1, T)),
            (l[U].x = Wt(l[_].x, l[x].x, T)),
            (l[U].z = Wt(l[_].z, l[x].z, T)),
            (this.px[U] = l[U].x),
            (this.pz[U] = l[U].z),
            (this.tx[U] = m.tx),
            (this.tz[U] = m.tz),
            (this.curv[U] = 0));
        }
      }
      ((this.ph = c), (this.len = a * 4), (this.alts = []));
      {
        let m = this.br.i,
          p = (x) =>
            Math.min(Math.abs(x - m), a - Math.abs(x - m)) > 13 &&
            x > 12 &&
            x < a - 14,
          _ = [];
        for (let x = 16; x < a - 60; x += 3)
          for (let v = 38; v <= 92; v += 6) {
            let A = x + v;
            if (A >= a - 14 || !p(x) || !p(A)) continue;
            let S = 0;
            for (let it = x; it <= A; it++) p(it) || (S = 1);
            if (S) continue;
            let C = l[A].x - l[x].x,
              U = l[A].z - l[x].z,
              T = Math.hypot(C, U);
            if (
              T / (v * 4) > 0.76 ||
              T < 70 ||
              Math.abs(c[A] - c[x]) / T > 0.17
            )
              continue;
            let w = C / T,
              k = U / T;
            if (
              this.tx[x] * w + this.tz[x] * k < 0.45 ||
              this.tx[A] * w + this.tz[A] * k < 0.45
            )
              continue;
            let N = Math.round(T / 4),
              z = [];
            for (let it = 0; it <= N; it++) {
              let ut = it / N,
                _t = ut * ut,
                bt = _t * ut,
                Z = 2 * bt - 3 * _t + 1,
                st = bt - 2 * _t + ut,
                xt = -2 * bt + 3 * _t,
                dt = bt - _t,
                wt = T * 0.75;
              z.push([
                Z * l[x].x +
                  st * this.tx[x] * wt +
                  xt * l[A].x +
                  dt * this.tx[A] * wt,
                Z * l[x].z +
                  st * this.tz[x] * wt +
                  xt * l[A].z +
                  dt * this.tz[A] * wt,
              ]);
            }
            let q = 1e9,
              G = Math.round(N * 0.34),
              rt = Math.round(N * 0.66);
            for (let it = G; it <= rt; it += 2)
              for (let ut = 0; ut < a; ut += 2)
                q = Math.min(
                  q,
                  Math.hypot(z[it][0] - l[ut].x, z[it][1] - l[ut].z),
                );
            if (q < 21) continue;
            let J = 0;
            for (let it = 1; it <= N; it++)
              J += Math.hypot(z[it][0] - z[it - 1][0], z[it][1] - z[it - 1][1]);
            let et = J / (v * 4);
            et > 0.84 ||
              _.push({
                i: x,
                j: A,
                pt: z,
                g: et,
                n: N,
                len: J,
                sc: et - Math.min(q, 40) * 0.003,
              });
          }
        _.sort((x, v) => x.sc - v.sc);
        for (let x of _) {
          if (this.alts.length >= 2) break;
          if (!this.alts.some((v) => x.i < v.j + 22 && v.i < x.j + 22)) {
            ((x.px = x.pt.map((v) => v[0])),
              (x.pz = x.pt.map((v) => v[1])),
              (x.h = x.pt.map((v, A) => {
                let S = A / x.n;
                return Math.max(
                  t.water + 2.2,
                  Wt(c[x.i], c[x.j], un(0, 1, S)) +
                    Math.sin(S * Math.PI) * (Math.sin(A * 0.9) * 0.32 + 0.3),
                );
              })),
              (x.tx = []),
              (x.tz = []));
            for (let v = 0; v <= x.n; v++) {
              let A = x.pt[Math.max(0, v - 1)],
                S = x.pt[Math.min(x.n, v + 1)],
                C = Math.hypot(S[0] - A[0], S[1] - A[1]);
              ((x.tx[v] = (S[0] - A[0]) / C), (x.tz[v] = (S[1] - A[1]) / C));
            }
            ((x.cv = x.tx.map((v, A) => {
              let S = Math.max(0, A - 2),
                C = Math.min(x.n, A + 2),
                U = Math.atan2(x.tx[C], x.tz[C]) - Math.atan2(x.tx[S], x.tz[S]);
              return (
                (U = Math.atan2(Math.sin(U), Math.cos(U))),
                U / ((C - S) * 4)
              );
            })),
              this.alts.push(x));
          }
        }
      }
      if(roam){explore28(this);sites33(this)}
      let u = An + 1,
        d = (this.H = new Float32Array(u * u)),
        f = (this.D = new Float32Array(u * u).fill(1e4)),
        g = new Float32Array(u * u),
        y = new Float32Array(u * u);
      for (let m = 0; m < a; m++) {
        let p = (l[m].x + Be) / Dn,
          _ = (l[m].z + Be) / Dn;
        for (
          let x = Math.max(0, Math.floor(p - 15));
          x <= Math.min(An, p + 15);
          x++
        )
          for (
            let v = Math.max(0, Math.floor(_ - 15));
            v <= Math.min(An, _ + 15);
            v++
          ) {
            let A = Math.hypot(x - p, v - _) * Dn,
              S = v * u + x,
              C = 1 / (A * A + 3) ** 2;
            ((g[S] += C), (y[S] += C * c[m]), A < f[S] && (f[S] = A));
          }
      }
      for (let m of this.alts)
        for (let p = 0; p <= m.n; p++) {
          let _ = (m.px[p] + Be) / Dn,
            x = (m.pz[p] + Be) / Dn;
          for (
            let v = Math.max(0, Math.floor(_ - 14));
            v <= Math.min(An, _ + 14);
            v++
          )
            for (
              let A = Math.max(0, Math.floor(x - 14));
              A <= Math.min(An, x + 14);
              A++
            ) {
              let S = Math.hypot(v - _, A - x) * Dn,
                C = A * u + v,
                U = 0.7 / (S * S + 3) ** 2;
              ((g[C] += U),
                (y[C] += U * m.h[p]),
                S + 2.6 < f[C] && (f[C] = S + 2.6));
            }
        }
      for (let m = 0; m < u; m++)
        for (let p = 0; p < u; p++) {
          let _ = m * u + p,
            x = p * Dn - Be,
            v = m * Dn - Be,
            A = s(x, v);
          if (t.strata && f[_] > 14) {
            let w = A / 9,
              k = Math.floor(w);
            A = Wt(A, (k + un(0.25, 0.75, w - k)) * 9, 0.75);
          }
          if (f[_] < 43) {
            let b = 1 - un(9, 42, f[_]);
            A = Wt(A, y[_] / g[_], b);
          }
          let S = this.br,
            C = (x - S.x) * S.tx + (v - S.z) * S.tz,
            U = -(x - S.x) * S.tz + (v - S.z) * S.tx,
            T = C + Math.sin(U * 0.05) * 5 * un(12, 40, Math.abs(U));
          if (Math.abs(T) < S.L - 1 && Math.abs(U) < 115) {
            let b = 1;
            if (Math.abs(U) > 18) {
              let N = 1e9;
              for (let z = 0; z < a; z += 3)
                Math.min(Math.abs(z - S.i), a - Math.abs(z - S.i)) > 14 &&
                  (N = Math.min(N, Math.hypot(l[z].x - x, l[z].z - v)));
              b = un(14, 46, N);
            }
            let w = Math.min(S.h0, S.h1) - 24 + i(x / 14, v / 14) * 2.5,
              k =
                un(S.L - 2, S.L - 17, Math.abs(T)) *
                b *
                (1 - un(80, 115, Math.abs(U)));
            A = Wt(A, Math.min(A, w), k);
          }
          if(roam&&Math.abs(x)>382&&Math.abs(v)<33){
            const blend=un(382,404,Math.abs(x))*(1-un(10,32,Math.abs(v)));
            A=Wt(A,Math.abs(v)<12?7:7+Math.min(15,(Math.abs(v)-12)*1.45),blend);
          }
          // земля под постройками ровная, к дороге сходит плавно
          if (this.sites)
            for (const q of this.sites) {
              const e = Math.hypot(x - q.x, v - q.z);
              if (e < q.r + 16) A = Wt(A, q.y, 1 - un(q.r + 2, q.r + 16, e));
            }
          d[_] = A;
        }
      (t.real && natureRelief(this, i), (this.gr = t.grip), this.build(e));if(roam){posts28(this);tunnel29(this);places33(this)}
    }
    _s(t, e, i) {
      let s = Lt((e + Be) / Dn, 0, An - 0.001),
        r = Lt((i + Be) / Dn, 0, An - 0.001),
        o = s | 0,
        a = r | 0;
      ((s -= o), (r -= a));
      let l = An + 1,
        c = a * l + o;
      return s + r <= 1
        ? t[c] + (t[c + 1] - t[c]) * s + (t[c + l] - t[c]) * r
        : t[c + l + 1] +
            (t[c + l] - t[c + l + 1]) * (1 - s) +
            (t[c + 1] - t[c + l + 1]) * (1 - r);
    }
    gh(t, e) {
      return this._s(this.H, t, e);
    }
    onBr(t, e) {
      let i = this.br,
        s = (t - i.x) * i.tx + (e - i.z) * i.tz;
      return Math.abs(s) < i.L + 1.5 &&
        Math.abs(-(t - i.x) * i.tz + (e - i.z) * i.tx) < 8.2
        ? Lt((s + i.L) / (2 * i.L), 0, 1)
        : -1;
    }
    h(t, e) {
      if(this.roam&&Math.abs(t)>408&&Math.abs(e)<9)return 7.05;
      let i = this._s(this.H, t, e);
      if ((t - this.br.x) ** 2 + (e - this.br.z) ** 2 > 1700) return i;
      let s = this.onBr(t, e);
      return s < 0 ? i : Math.max(i, Wt(this.br.h0, this.br.h1, s) + 0.06);
    }
    dist(t, e) {
      return this._s(this.D, t, e);
    }
    altAt(t, e) {
      let i = null,
        s = 169;
      for (let h of this.alts)if(!h.roam)
        for (let u = 0; u <= h.n; u++) {
          let d = (h.px[u] - t) ** 2 + (h.pz[u] - e) ** 2;
          d < s && ((s = d), (i = { a: h, k: u }));
        }
      if (!i) return null;
      let r = i.a,
        o = Lt(
          (i.k +
            ((t - r.px[i.k]) * r.tx[i.k] + (e - r.pz[i.k]) * r.tz[i.k]) /
              (r.len / r.n)) /
            r.n,
          0,
          1,
        ),
        a = Wt(r.i, r.j, o),
        l = 1e9,
        c = Math.round(a);
      for (let h = r.i - 3; h <= r.j + 3; h++)
        l = Math.min(l, (this.px[h] - t) ** 2 + (this.pz[h] - e) ** 2);
      return l < s
        ? null
        : { a: r, k: i.k, t: o, s: a * 4, i: Lt(c, r.i, r.j) };
    }
    near(t, e, i, s = 14) {
      let r = i,
        o = 1e9;
      for (let a = -s; a <= s; a++) {
        let l = (((i + a) % this.M) + this.M) % this.M,
          c = (this.px[l] - t) ** 2 + (this.pz[l] - e) ** 2;
        c < o && ((o = c), (r = l));
      }
      return r;
    }
    along(t, e, i) {
      return (
        i * 4 + (t - this.px[i]) * this.tx[i] + (e - this.pz[i]) * this.tz[i]
      );
    }
    build(t) {
      let e = this.T,
        i = An + 1,
        s = this.H,
        r = this.group,
        o = this.n,
        a = 40,
        l = An / a;
      this.lods = [];
      this.tiles = [];
      let c = this.paint(t),
        h = c_(),
        lodIndex = [1, 2, 4].map((step) => terrainIndex(a, step)),
        u = (this.tmat = new ye({ map: c, roughness: 0.96, metalness: 0 }));
      rn(
        u,
        (w) => {
          puddle(w);
          ((w.vertexShader =
            "attribute float roadDist; varying float vRoad;\n" +
            w.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nvRoad=roadDist;",
            )),
            (w.uniforms.cliffTex = { value: mountainMaps.cliffTex }),
            (w.uniforms.turfTex = { value: mountainMaps.turfTex }),
            (w.uniforms.gravelTex = { value: mountainMaps.gravelTex }),
            (w.uniforms.roadNormals = { value: mountainMaps.roadNormals }),
            (w.uniforms.roadRough = { value: mountainMaps.roadRough }),
            (w.uniforms.dt = { value: h }),
            (w.uniforms.uWet = be.wet),
            (w.uniforms.uQ = be.q));
          if (e.real) return natureGround(w, e);
          if (be.tier < 2) {
            w.vertexShader = "varying float vNy;\n" + w.vertexShader.replace(
              "vRoad=roadDist;",
              "vRoad=roadDist;vNy=normal.y;",
            );
            w.fragmentShader = w.fragmentShader
              .replace(
                "#include <common>",
                `#include <common>
varying float vRoad,vNy;uniform sampler2D cliffTex,turfTex,gravelTex,roadNormals,dt;uniform float uWet;float pathK;`,
              )
              .replace(
                "#include <map_fragment>",
                `#include <map_fragment>
{vec3 er=texture2D(dt,vFW.xz*.054).rgb,ag=texture2D(dt,vFW.xz*.41).rgb;
 float lane=vRoad+(er.b-.5)*.56+(er.g-.5)*.22;
 float path=1.-smoothstep(7.45,8.85,lane+(ag.g-.5)*.65+(er.r-.5)*.86),rk=1.-smoothstep(.63,.91,vNy);
 vec3 gv=texture2D(gravelTex,vFW.xz*.24).rgb,tf=texture2D(turfTex,vFW.xz*.113).rgb,cl=texture2D(cliffTex,vec2(vFW.x*.055+vFW.z*.043,vFW.y*.061)+.19*er.gb).rgb;
 cl=mix(cl,vec3(dot(cl,vec3(.3,.55,.15))),.69);
 vec3 k=mix(mix(vec3(1.),clamp(${e.snow ? "vec3(dot(tf,vec3(.3,.55,.15)))" : "tf"}*2.52,.42,1.7),.78),mix(vec3(1.),clamp(gv*1.95,.32,1.6),${e.snow ? ".19" : ".95"}),path);
 k=mix(k,clamp(cl*2.2,.37,1.65)*(.72+.6*er.g),rk);
 float near=1.-smoothstep(14.,70.,vFogDepth),wheel=(1.-smoothstep(.08,.54,min(abs(lane-2.14),abs(lane-4.03))))*path;
 diffuseColor.rgb*=k*(.68+.34*ag.r+.34*er.g)*(1.+near*((ag.g-.5)*.5+(ag.r-.5)*.4*path-wheel*(.14+.22*er.r)));
 float pu=uWet*path*smoothstep(.55,.72,er.b*.7+ag.b*.3+.09*wheel)*(1.-smoothstep(25.,80.,vFogDepth));
 diffuseColor.rgb*=mix(1.,.6,uWet);gPu=pu;pathK=path*(1.-pu)*(1.-smoothstep(30.,90.,vFogDepth));}
`,
              );
            if (be.tier)
              w.fragmentShader = w.fragmentShader.replace(
                "#include <normal_fragment_maps>",
                `#include <normal_fragment_maps>
{vec3 b=texture2D(roadNormals,vFW.xz*.24).rgb*2.-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(b.x,0.,-b.y)*(.12+.34*pathK));}`,
              );
            return;
          }
          (w.fragmentShader = w.fragmentShader
              .replace(
                "#include <common>",
                `#include <common>
varying float vRoad; uniform sampler2D cliffTex;uniform sampler2D turfTex;uniform sampler2D gravelTex;uniform sampler2D roadNormals;uniform sampler2D roadRough;uniform sampler2D dt;uniform float uWet,uQ;`,
              )
              .replace(
                "#include <map_fragment>",
                `#include <map_fragment>
 vec2 q=vMapUv; float d1=mix(texture2D(dt,q*230.).r,.5,.35), d2=texture2D(dt,q*47.).g, d3=texture2D(dt,q*9.).b; diffuseColor.rgb*=.52+.42*d1+.3*d2+.24*d3;
 // Ground detail in metres. Fade fine gravel into the mipmapped base.
 vec3 aggregate=texture2D(dt,vFW.xz*.41).rgb;
 vec3 erosion=texture2D(dt,vFW.xz*.054).rgb;
 float lane=vRoad+(erosion.b-.5)*.56+(erosion.g-.5)*.22;
 float shoulder=lane+(aggregate.g-.5)*.65+(erosion.r-.5)*.86;
 float path=1.-smoothstep(7.45,8.85,shoulder);
 float nearRoad=path*(1.-smoothstep(14.,64.,vFogDepth));
 float wheel=1.-smoothstep(.08,.54,min(abs(lane-2.14),abs(lane-4.03)));
 float chips=smoothstep(.68,.86,aggregate.r*.73+aggregate.g*.27);
 float grit=(aggregate.r-.5)*.54+(aggregate.g-.5)*.37;
 float rim=smoothstep(6.5,8.05,shoulder)*(1.-smoothstep(8.45,9.85,shoulder));
 diffuseColor.rgb*=1.+nearRoad*(grit+chips*.35+(erosion.g-.5)*.42-wheel*(.13+.25*erosion.r));
 diffuseColor.rgb*=1.+rim*((aggregate.r-.5)*.51-.075);
`,
              )
              .replace(
                "#include <normal_fragment_maps>",
                `#include <normal_fragment_maps>
   {vec2 q=vMapUv;vec2 qx=dFdx(q),qy=dFdy(q);
#define HH(u) (texture2D(dt,(u)*150.).r*.07+texture2D(dt,(u)*47.).g*.24)
float hh=HH(q),hx=0.,hy=0.;if(uQ>.5){hx=HH(q+qx)-hh;hy=HH(q+qy)-hh;}float fd=exp(-vFogDepth*.03);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dd=dot(sx,r1);vec3 gr=sign(dd)*(hx*r1+hy*r2);vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 gravelUV=vFW.xz*.24;
 vec3 groundBase=texture2D(gravelTex,gravelUV).rgb;
 float fineTracks=smoothstep(.43,.72,erosion.g)*wheel*nearRoad;
 diffuseColor.rgb*=1.-fineTracks*.17;
 float gravelMask=path*(1.-smoothstep(35.,115.,vFogDepth))*${e.snow ? ".19" : "1."};
 diffuseColor.rgb*=mix(vec3(1.),clamp(groundBase*1.95,.32,1.6),gravelMask*.91);
 vec3 bumpRoad=texture2D(roadNormals,gravelUV).rgb*2.-1.;
 normal=normalize(normal+mat3(viewMatrix)*vec3(bumpRoad.x,0.,-bumpRoad.y)*(.39*gravelMask*(1.-.55*uWet)));
 roughnessFactor=mix(roughnessFactor,texture2D(roadRough,gravelUV).r,gravelMask*.62);
 float relief=(grit+chips*.45)*nearRoad*(1.-.52*wheel);
 gr+=sign(dd)*.006*(dFdx(relief)*r1+dFdy(relief)*r2);
 roughnessFactor=clamp(roughnessFactor+nearRoad*(grit*.13-wheel*.12),.52,1.);
 if(uWet>.01){float fl=smoothstep(.955,.985,wn.y),pn=texture2D(dt,q*15.).b*.65+texture2D(dt,q*37.).b*.35,pu=smoothstep(.57,.74,pn+.095*wheel+.075*(erosion.g-.5)+(uWet-1.)*.2)*fl*uWet*path*.86*(1.-smoothstep(25.,80.,vFogDepth));diffuseColor.rgb*=mix(1.,.6,uWet)*mix(1.,.5,pu);gPu=pu;roughnessFactor=mix(roughnessFactor,mix(.54,.3,pu),uWet);gr*=1.-pu;hx*=1.-pu;hy*=1.-pu;vec2 rp=vec2(sin(vFW.x*7.+uT*9.)*sin(vFW.z*6.3-uT*8.),sin(vFW.z*7.7+uT*8.5)*sin(vFW.x*5.9+uT*7.));vec3 up=(viewMatrix*vec4(normalize(vec3(rp.x*.017,1.,rp.y*.017)),0.)).xyz;normal=normalize(mix(normal,up,pu*.78));}float rk=1.-smoothstep(.63,.91,wn.y);
 vec2 slopeUv=vec2(vFW.x*.055+vFW.z*.043,vFW.y*.061)+.19*erosion.gb;vec3 rockAlbedo=mix(texture2D(cliffTex,slopeUv).rgb,texture2D(cliffTex,slopeUv.yx*2.53).rgb,.32);rockAlbedo=mix(rockAlbedo,vec3(dot(rockAlbedo,vec3(.3,.55,.15))),.69);
 vec3 turf=texture2D(turfTex,vFW.xz*.113).rgb;
 turf*=mix(vec3(.88,.93,.84),vec3(1.13,1.04,.91),smoothstep(.28,.72,erosion.r));
 rockAlbedo*=.86+.24*smoothstep(.22,.71,erosion.g);
 diffuseColor.rgb*=mix(vec3(1.),clamp(turf*2.52,.42,1.7),(1.-path)*(1.-rk)*.78);
 diffuseColor.rgb*=mix(vec3(1.),clamp(rockAlbedo*2.18,.37,1.65),rk);
 float shadeNoise=texture2D(dt,vFW.xz*.0017+vec2(.00092,.00038)*uT).b;
 diffuseColor.rgb*=mix(.78,1.06,smoothstep(.16,.74,shadeNoise));
 float slopeBand=vFW.y*.39+erosion.b*2.9+aggregate.b*.23+vFW.x*.058;
 float strata=abs(fract(slopeBand)-.5);
 float seam=(1.-smoothstep(.012,.08,strata))*(1.-smoothstep(.1,.62,fwidth(slopeBand)));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.94,.90)*(.83+.32*erosion.g-.28*seam+.22*(aggregate.g-.5)),rk);
 diffuseColor.rgb*=1.+(1.-path)*(1.-rk)*(.24*(erosion.b-.5)+.25*(aggregate.r-.5));normal=normalize(abs(dd)*normal-gr*fd*${e.snow ? ".4" : ".6"});
   if(rk>.01){float foot=1.-smoothstep(.05,.42,length(fwidth(vFW.xyz)));vec2 rq=vec2(abs(wn.x)>abs(wn.z)?vFW.z:vFW.x,vFW.y);float w0=(texture2D(dt,rq*.0035).b-.5)*.5;vec2 l1=vec2(rq.x*.009,rq.y*.042+w0*.16),l2=vec2(rq.x*.05,rq.y*.085+w0*.2);
    #define RK(u,v) (texture2D(dt,u).g*.62+texture2D(dt,v).r*.38)
    vec2 dx1=dFdx(l1),dx2=dFdx(l2),dy1=dFdy(l1),dy2=dFdy(l2);float a=RK(l1,l2),ax=0.,ay=0.;if(uQ>.5){ax=RK(l1+dx1,l2+dx2)-a;ay=RK(l1+dy1,l2+dy2)-a;}float cr=(1.-smoothstep(.27,.38,a));float fr=exp(-vFogDepth*.006);
    diffuseColor.rgb*=mix(1.,(.7+.6*a)*(1.-.42*cr*foot),rk*fr);vec3 g2=sign(dd)*(ax*r1+ay*r2);normal=normalize(mix(normal,normalize(abs(dd)*normal-g2*2.1*fr*foot),rk));}}`,
              )
              .replace(
                "#include <roughnessmap_fragment>",
                '#include <roughnessmap_fragment>\n roughnessFactor=${T.id==2?".62":".95"}-.18*d1;'.replace(
                  '${T.id==2?".62":".95"}',
                  e.snow ? ".72" : ".98",
                ),
              ));
        },
        "ter" + e.id + (e.real ? "n" : ""),
      );
      for (let w = 0; w < l; w++)
        for (let k = 0; k < l; k++) {
          let N = a + 1,
            all = N * N + 4 * N,
            z = new Float32Array(all * 3),
            q = new Float32Array(all * 3),
            G = new Float32Array(all * 2),
            roadDist = new Float32Array(all);
          for (let it = 0; it < N; it++)
            for (let ut = 0; ut < N; ut++) {
              let _t = k * a + ut,
                bt = w * a + it,
                Z = bt * i + _t,
                st = it * N + ut;
              ((roadDist[st] = Math.min(18, this.D[Z])),
                (z[st * 3] = _t * Dn - Be),
                (z[st * 3 + 1] = s[Z]),
                (z[st * 3 + 2] = bt * Dn - Be),
                (G[st * 2] = _t / An),
                (G[st * 2 + 1] = 1 - bt / An));
              let xt = s[bt * i + Math.max(0, _t - 1)],
                dt = s[bt * i + Math.min(An, _t + 1)],
                wt = s[Math.max(0, bt - 1) * i + _t],
                It = s[Math.min(An, bt + 1) * i + _t],
                Ut = xt - dt,
                Gt = 2 * Dn,
                tt = wt - It,
                lt = Math.hypot(Ut, Gt, tt);
              ((q[st * 3] = Ut / lt),
                (q[st * 3 + 1] = Gt / lt),
                (q[st * 3 + 2] = tt / lt));
            }
          for (let side = 0; side < 4; side++)
            for (let e = 0; e < N; e++) {
              const from = skirtFrom(side, e, a),
                to = N * N + side * N + e;
              roadDist[to] = roadDist[from];
              for (let c = 0; c < 3; c++) {
                z[to * 3 + c] = z[from * 3 + c] - (c === 1 ? 7 : 0);
                q[to * 3 + c] = q[from * 3 + c];
              }
              G[to * 2] = G[from * 2];
              G[to * 2 + 1] = G[from * 2 + 1];
            }
          let J = new Ce();
          (J.setAttribute("roadDist", new De(roadDist, 1)),
            J.setAttribute("position", new De(z, 3)),
            J.setAttribute("normal", new De(q, 3)),
            J.setAttribute("uv", new De(G, 2)),
            J.setIndex(lodIndex[0]),
            J.computeBoundingSphere());
          const levels = lodIndex.map((index, n) => {
            if (!n) return J;
            const g = new Ce();
            for (const name in J.attributes)
              g.setAttribute(name, J.attributes[name]);
            g.setIndex(index);
            g.boundingSphere = J.boundingSphere;
            return g;
          });
          let et = new qt(J, u);
          ((et.receiveShadow = !0),
            (et.renderOrder = 1),
            r.add(et),
            this.tiles.push({
              m: et,
              g: levels,
              v: 0,
              x: J.boundingSphere.center.x,
              z: J.boundingSphere.center.z,
            }));
        }
      if (e.lava) {
        let w = new qt(
          new Ke(960, 960),
          rn(
            new Mn({ color: "#fff" }),
            (k) => {
              k.fragmentShader = k.fragmentShader.replace(
                "#include <map_fragment>",
                "vec2 p=vFW.xz*.07;float n1=0.,am=.55;for(int i=0;i<4;i++){n1+=am*abs(sin(p.x+uT*.08+sin(p.y*1.3+uT*.06)*1.4)*cos(p.y-uT*.05+sin(p.x*1.1)*1.3));p=mat2(1.6,1.2,-1.2,1.6)*p;am*=.5;}diffuseColor.rgb=mix(vec3(3.2,1.05,.16),vec3(.1,.02,.012),smoothstep(.12,.5,n1));",
              );
            },
            "lava",
          ),
        );
        ((w.rotation.x = -Math.PI / 2), (w.position.y = e.water), r.add(w));
      } else if (e.water > -50) {
        let w = new qt(
          new Ke(960, 960),
          rn(
            new ye({
              color: e.wat[0],
              roughness: e.wat[1],
              metalness: 0.02,
              transparent: !0,
              opacity: e.wat[2],
            }),
            (k) => {
              k.uniforms.dt = { value: h };
              k.fragmentShader = k.fragmentShader
                .replace(
                  "#include <common>",
                  "#include <common>\nuniform sampler2D dt;",
                )
                .replace(
                  "#include <normal_fragment_maps>",
                  `#include <normal_fragment_maps>
{vec2 q=vFW.xz;float far=exp(-vFogDepth*.011);
 vec2 a=texture2D(dt,q*.021+uT*vec2(.006,.004)).rg-.5,b=texture2D(dt,q.yx*.067-uT*vec2(.011,.007)).gb-.5,c=texture2D(dt,q*.19+uT*vec2(-.02,.017)).rb-.5;
 vec2 w=(a*.6+b*.5+c*.4)*${(e.wat[3] * 7).toFixed(3)}*(.25+.75*far);
 normal=normalize((viewMatrix*vec4(normalize(vec3(w.x,1.,w.y)),0.)).xyz);
 float cv=clamp(dot(normalize(vViewPosition),normal),0.,1.);
 diffuseColor.a=mix(diffuseColor.a,1.,pow(1.-cv,3.));
 diffuseColor.rgb*=.8+.5*texture2D(dt,q*.008).b;}`,
                );
            },
            "wat" + e.id,
          ),
        );
        ((w.rotation.x = -Math.PI / 2), (w.position.y = e.water), r.add(w));
      }
      let d = Bn(e.seed + 5),
        f = [],
        g = [],
        y = 0;
      for (; f.length < e.trees && y++ < 4e4;) {
        let w = (d() - 0.5) * 920,
          k = (d() - 0.5) * 920,
          N = this.dist(w, k);
        if (N < 11.5) continue;
        let z = this.gh(w, k);
        z < e.water + 1.2 ||
          (N > 70 && d() < 0.55) ||
          Math.hypot(this.h(w + 2, k) - z, this.h(w, k + 2) - z) / 2 > 0.75 ||
          o(w / 60 + 9, k / 60) < -0.25 + d() * 0.2 ||
          f.push([w, z, k, 0.75 + d() * 0.8, d() * 6.3, N]);
      }
      for (y = 0; g.length < 620 && y++ < 2e4;) {
        let w = (d() - 0.5) * 900,
          k = (d() - 0.5) * 900,
          N = this.dist(w, k);
        N < 11 ||
          (N > 60 && d() < 0.6) ||
          g.push([
            w,
            this.gh(w, k),
            k,
            (N < 16 ? 0.5 : 0.7) +
              d() * d() * (e.id == 1 || e.lava ? 3.4 : 2.2),
            d() * 6.3,
            N,
          ]);
      } // Bake occlusion into the existing terrain map once per track.
      {
        const ctx = c.image.getContext("2d"),
          scale = c.image.width / 960;
        const stamp = document.createElement("canvas");
        stamp.width = stamp.height = 64;
        const brush = stamp.getContext("2d"),
          ramp = brush.createRadialGradient(32, 32, 1, 32, 32, 32);
        ramp.addColorStop(0, "rgba(19,26,34,.72)");
        ramp.addColorStop(0.49, "rgba(23,31,44,.39)");
        ramp.addColorStop(1, "rgba(19,29,38,0)");
        brush.fillStyle = ramp;
        brush.fillRect(0, 0, 64, 64);
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        const shade = (x, z, r, opacity) => {
          if (atSite33(this, x, z, 2)) return;
          ctx.globalAlpha = opacity;
          ctx.drawImage(
            stamp,
            (x + 480 - r) * scale,
            (z + 480 - r) * scale,
            2 * r * scale,
            2 * r * scale,
          );
        };
        for (const [x, , z, size] of f) {
          const h = size * (e.tree === "bush" ? 0.46 : 1);
          shade(x, z, h * 2.36, 0.9);
          if (!e.night)
            shade(
              x - e.sunPos[0] * h * 2.2,
              z - e.sunPos[2] * h * 2.2,
              h * 2.41,
              0.51,
            );
        }
        for (const [x, , z, size] of g) shade(x, z, 1.8 * size, 0.86);
        ctx.restore();
        c.needsUpdate = true;
      }
      let m = new Bt(...e.rock.map((w) => w / 255)).convertSRGBToLinear(),
        p = [18, 30, 45][be.tier],
        _ =
          !e.real && (e.tree == "pine" || e.tree == "snowpine" || e.tree == "leaf")
            ? f.filter((w) => w[5] < p)
            : [],
        x = _.length ? f.filter((w) => w[5] >= p) : f;
      if (_.length) {
        let w = e.tree == "leaf",
          k = w ? rp() : g_(e.tree == "snowpine");
        const nearTrees = [[0, [70, 105, 140][be.tier]], 60];
        (this.inst(
          _,
          w ? op() : x_(e.tree == "snowpine"),
          rn(
            new ye({
              map: k,
              vertexColors: !0,
              alphaTest: 0.24,
              roughness: 0.9,
              side: Ge,
            }),
            (N) => {
              ((N.vertexShader =
                `uniform float uT;
` +
                N.vertexShader.replace(
                  "#include <begin_vertex>",
                  `#include <begin_vertex>
 {float k=length(transformed.xz)*.03;transformed.x+=k*sin(uT*1.6+instanceMatrix[3].x*.2+transformed.y*1.3);transformed.y+=k*sin(uT*2.1+instanceMatrix[3].z*.3+transformed.x*2.);}`,
                )),
                (N.fragmentShader = N.fragmentShader
                  .replace(
                    "#include <normal_fragment_begin>",
                    `#include <normal_fragment_begin>
 normal=normalize(vNormal);`,
                  )
                  .replace(
                    "#include <map_fragment>",
                    `#include <map_fragment>
 diffuseColor.a*=1.+min(vFogDepth*.022,1.6);`,
                  )));
            },
            "tree",
          ),
          !1,
          !1,
          ...nearTrees,
        ),
          this.inst(_, ap(w), Sl(rn, w), !1, !1, ...nearTrees));
      }
      if ((be.tier && this.floor(d, m, rn), e.tree == "leaf")) {
        let w = rn(
          new ye({
            map: rp(),
            vertexColors: !0,
            alphaTest: 0.4,
            roughness: 0.9,
            side: Ge,
          }),
          (k) => {
            k.fragmentShader = k.fragmentShader
              .replace(
                "#include <normal_fragment_begin>",
                `#include <normal_fragment_begin>
 normal=normalize(vNormal);`,
              )
              .replace(
                "#include <map_fragment>",
                `#include <map_fragment>
 diffuseColor.a*=1.+min(vFogDepth*.022,1.6);`,
              );
          },
          "leaffar",
        );
        (this.inst(x, op(26, 1.55), w, !1),
          this.inst(x, ap(!0, 1), Sl(rn, !0), !1));
      } else if (e.real) {
        this.inst(be.tier ? f : f.filter((_, q) => q % 2), ...natureTree(rn, 0), !1, !0);
        const sh = [], sr = Bn(e.seed + 404);
        for (const q of f) if (q[5] < 90 && sr() < 0.62) for (let k = 0; k < 2; k++) { const a = sr() * 6.3, d = 2 + sr() * 5, X = q[0] + Math.cos(a) * d, Z = q[2] + Math.sin(a) * d; this.dist(X, Z) > 11 && sh.push([X, this.gh(X, Z), Z, 0.35 + sr() * 0.55, sr() * 6.3]); }
        this.inst(sh, ...natureTree(rn, 1), !1, !0, [0, [110, 150, 210][be.tier]], 90);
      } else if (e.tree == "pine" || e.tree == "snowpine") {
        let [geo, mat] = alpinePine(e.tree == "snowpine");
        this.inst(
          x.concat(_.map((w) => [w[0], w[1], w[2], w[3] * 0.94, w[4]])),
          geo,
          mat,
          !1,
        );
      } else
        this.inst(
          x,
          e.tree == "bush"
            ? u_()
            : e.tree == "leaf"
              ? p_()
              : e.tree == "dead"
                ? m_()
                : h_(e.tree == "snowpine"),
          rn(new ye({ vertexColors: !0, roughness: 0.95, side: Ge })),
          !1,
        );
      this.inst(g, f_(), e.real ? natureStone(rn) : lp(rn, m, e), !0);
      if (!e.snow && !e.lava) {
        const rocks = [],
          shrubs = [],
          seeded = Bn(e.seed + 977);
        for (let j = 0; j < this.M; j += 2) {
          let sign = seeded() > 0.5 ? 1 : -1,
            offset = (9.7 + seeded() * 4.4) * sign;
          let X = this.px[j] - this.tz[j] * offset,
            Z = this.pz[j] + this.tx[j] * offset,
            Y = this.gh(X, Z);
          if (
            Y < e.water + 1 ||
            this.dist(X, Z) < 9.3 ||
            Math.hypot(X - this.br.x, Z - this.br.z) < this.br.L + 6
          )
            continue;
          if (j % 10 == 0 && rocks.length < 18)
            rocks.push([
              X,
              Y + 0.11,
              Z,
              0.22 + seeded() * 0.33,
              seeded() * 6.28,
            ]);
          else {
            const scale = 0.16 + seeded() * 0.18;
            shrubs.push([X, Y, Z, scale, seeded() * 6.28]);
            if (j % 6 === 0) {
              let px = X + 1.02,
                pz = Z - 0.7;
              if (this.dist(px, pz) > 9.4)
                shrubs.push([
                  px,
                  this.gh(px, pz),
                  pz,
                  scale * 0.63,
                  seeded() * 6.28,
                ]);
            }
          }
        }
        for (const q of rocks) Solid.round(this, q[0], q[2], q[3] * 0.85, "rock", q[1] - 1, q[1] + q[3] * 0.7);
        for (const q of shrubs) Solid.bush(this, q[0], q[2], q[3] * 1.6);
        if (rocks.length)
{
          const stoneMat = rn(
            new ye({ map: mountainMaps.stone, roughness: 0.88 }),
          );
          if (be.tier)
            this.inst(rocks, graniteScan(0), stoneMat, true, true, [0, 62, 1], 48);
          this.inst(
            rocks,
            graniteScan(1),
            stoneMat,
            true,
            true,
            be.tier ? [62, 260, 1] : [0, 150],
            48,
          );
        }
        if (shrubs.length)
          this.inst(
            shrubs,
            bush(e.id === 1),
            rn(
              new ye({
                vertexColors: !0,
                map: rp(),
                side: Ge,
                alphaTest: 0.3,
                roughness: 1,
              }),
              (k) => {
                k.fragmentShader = k.fragmentShader
                  .replace(
                    "#include <normal_fragment_begin>",
                    "#include <normal_fragment_begin>\n normal=normalize(vNormal);",
                  )
                  .replace(
                    "#include <map_fragment>",
                    "#include <map_fragment>\n diffuseColor.a*=1.+min(vFogDepth*.03,1.5);",
                  );
              },
              "bush18",
            ),
            false,
            true,
            [0, 130],
            96,
          );
      }
      this.hash = new Map();
      let v = (w, k, N) => {
        if (atSite33(this, w, k, 2)) return;
        let z = Math.floor(w / 12) * 1e3 + Math.floor(k / 12);
        (this.hash.get(z) || this.hash.set(z, []).get(z)).push([w, k, N]);
      };
      (e.tree != "bush" &&
        f.forEach((w) => w[5] < 80 && v(w[0], w[2], 0.35 * w[3])),
        g.forEach(
          (w) => w[5] < 80 && w[3] > 0.7 && v(w[0], w[2], 0.85 * w[3]),
        ));
      let A = (w) => ((w % this.M) + this.M) % this.M,
        S = [],
        C = [];
      for (let w = 0; w < this.M; w += 5)
        for (let k of [-1, 1]) {
          let N = this.px[w] - this.tz[w] * k * 9.6,
            z = this.pz[w] + this.tx[w] * k * 9.6;
          this.dist(N, z) > 8.6 &&
            !atSite33(this, N, z, 9) &&
            Math.hypot(N - this.br.x, z - this.br.z) > this.br.L + 10 &&
            S.push([N, this.h(N, z), z, 0]);
        }
      for (let w = 0; w < this.M; w += 3)
        if (Math.abs(this.curv[w]) > 0.02) {
          let k = this.curv[w] > 0 ? 1 : -1,
            N = this.px[w] - this.tz[w] * k * 10.6,
            z = this.pz[w] + this.tx[w] * k * 10.6;
          this.dist(N, z) > 9 &&
            C.push([
              N,
              this.h(N, z),
              z,
              Math.atan2(-this.tx[w], -this.tz[w]),
              k,
            ]);
        }
      if (e.tree === "pine" || e.tree === "leaf" || e.tree === "snowpine") {
        const cells = new Map();
        for (let w = 0; w < this.M; w++) {
          if (((w / 26) | 0) % 4 !== 1 || Math.abs(this.curv[w]) > 0.016) continue;
          const k = ((w / 104) | 0) % 2 ? 1 : -1,
            at = (q) => [
              this.px[q] - this.tz[q] * k * 12.6,
              this.pz[q] + this.tx[q] * k * 12.6,
            ],
            a = at(w),
            b = at(A(w + 1)),
            ya = this.gh(...a),
            yb = this.gh(...b);
          if (
            atSite33(this, a[0], a[1], 7) ||
            this.dist(...a) < 11.4 ||
            this.dist(...b) < 11.4 ||
            ya < e.water + 1 ||
            Math.abs(ya - yb) > 1.6 ||
            Math.hypot(a[0] - this.br.x, a[1] - this.br.z) < this.br.L + 14
          )
            continue;
          const key =
            Math.floor((a[0] + Be) / 96) * 40 + Math.floor((a[1] + Be) / 96);
          (cells.get(key) || cells.set(key, []).get(key)).push([a, ya, b, yb]);
          v(a[0], a[1], 0.05);
          v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.05);
        }
        const geo = $e(
            [
              new Jt(0.075, 0.09, 1.35, 7).scale(1, 1, 0.25).translate(0, 0.5, 0),
              new Ze(0.05, 0.13, 1).translate(0.05, 0.95, 0.5),
              new Ze(0.05, 0.13, 1).translate(0.05, 0.52, 0.5),
            ].map(Li),
          ),
          mat = rn(
            new ye({
              color: e.snow ? "#a39a90" : "#a08463",
              map: mountainMaps.bark,
              roughness: 0.95,
            }),
          ),
          o3 = new ze();
        geo.setAttribute(
          "uv",
          new se(
            Array.from({ length: geo.attributes.position.count * 2 }, (_, i) =>
              i % 2
                ? geo.attributes.position.getY(i >> 1) * 0.7
                : geo.attributes.position.getZ(i >> 1) * 1.3 + geo.attributes.position.getX(i >> 1),
            ),
            2,
          ),
        );
        for (const list of cells.values()) {
          const m = new Fr(geo, mat, list.length);
          list.forEach(([a, ya, b, yb], i) => {
            const dx = b[0] - a[0],
              dz = b[1] - a[1],
              len = Math.hypot(dx, dz);
            // Сдвиг по высоте вместо наклона: столбы остаются прямыми.
            o3.matrix.set(
              dz / len, 0, dx, a[0],
              0, 1, yb - ya, ya,
              -dx / len, 0, dz, a[1],
              0, 0, 0, 1,
            );
            m.setMatrixAt(i, o3.matrix);
          });
          m.castShadow = m.receiveShadow = !0;
          m.computeBoundingSphere();
          r.add(m);
          this.lods.push({
            m,
            x: m.boundingSphere.center.x,
            z: m.boundingSphere.center.z,
            r: m.boundingSphere.radius,
            n: 0,
            f: 210,
          });
        }
      }
      this.signsRaw = C;
      this.decor(rn, v, A);
      const barriers = [],
        stakes = [];
      for (let j = 0; j < this.M; j++) {
        if (Math.abs(this.curv[j]) < 0.019) continue;
        const side = this.curv[j] > 0 ? 1 : -1,
          edge = (k) => {
            let x = this.px[k] - this.tz[k] * side * 10.15,
              z = this.pz[k] + this.tx[k] * side * 10.15;
            return [x, this.h(x, z), z];
          };
        const A = edge(j),
          B = edge((j + 1) % this.M);
        if (
          this.dist(A[0], A[2]) < 9.6 ||
          this.dist(B[0], B[2]) < 9.6 ||
          Math.abs(A[1] - B[1]) > 1.7
        )
          continue;
        Solid.wall(this, A[0], A[2], B[0], B[2], 0.1, "rail", Math.min(A[1], B[1]) - 1, Math.max(A[1], B[1]) + 0.9);
        for (let offset of [0.52, 0.69])
          barriers.push(
            $t([A[0], A[1] + offset, A[2]], [B[0], B[1] + offset, B[2]], 0.088),
          );
        stakes.push(new Ze(0.12, 1, 0.12).translate(A[0], A[1] + 0.34, A[2]));
      }
      if (barriers.length) {
        let rails = new qt(
          hp(barriers.concat(stakes)),
          rn(new ye({ color: 0x949c9c, roughness: 0.46, metalness: 0.32 })),
        );
        rails.castShadow = rails.receiveShadow = true;
        r.add(rails);
      }
      let U = xe(
          new Jt(0.074, 0.092, 1.36, 7, 9).translate(0, 0.6, 0),
          (w, k) =>
            k > 1.21
              ? [0.09, 0.09, 0.085]
              : k > 1.06
                ? [1, 0.19, 0.025]
                : k > 0.89
                  ? [0.035, 0.04, 0.047]
                  : k > 0.22
                    ? [0.76, 0.75, 0.68]
                    : [0.23, 0.21, 0.18],
        ),
        b = new ze();
      {
        const postMat = rn(new ye({ vertexColors: !0, roughness: 0.7 })),
          cells = new Map();
        for (const w of S) {
          const key =
            Math.floor((w[0] + Be) / 96) * 40 + Math.floor((w[2] + Be) / 96);
          (cells.get(key) || cells.set(key, []).get(key)).push(w);
        }
        // дорожные столбики лёгкие: от удара отлетают
        Props.add(this, U, postMat, S.map((w) => ({ x: w[0], y: w[1], z: w[2] })), [0.1, 0.1, 1.2], 4, 190);
      }
      if (e.night && S.length) {
        const poles = new Fr(
          new Jt(0.052, 0.097, 4.8, 8),
          rn(new ye({ color: 0x41454b })),
          Math.ceil(S.length / 6),
        );
        const lamps = new Fr(
          new Jt(0.17, 0.14, 0.31, 10),
          new Mn({ color: 0xffe6af }),
          poles.count,
        );
        const pools = new Fr(
          new Ke(8, 8).rotateX(-Math.PI / 2),
          new Mn({
            map: cp((ctx) => {
              const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
              glow.addColorStop(0, "#ffcf80");
              glow.addColorStop(1, "rgba(255,160,50,0)");
              ctx.fillStyle = glow;
              ctx.fillRect(0, 0, 256, 256);
            }),
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
          }),
          poles.count,
        );
        for (let j = 0; j < poles.count; j++) {
          let [x, y, z] = S[j * 6];
          Solid.round(this, x, z, 0.11, "post", y - 1, y + 4.8);
          b.position.set(x, y + 2.33, z);
          b.updateMatrix();
          poles.setMatrixAt(j, b.matrix);
          b.position.y = y + 4.84;
          b.updateMatrix();
          lamps.setMatrixAt(j, b.matrix);
          b.position.y = y + 0.1;
          b.updateMatrix();
          pools.setMatrixAt(j, b.matrix);
        }
        r.add(poles, lamps, pools);
      }
      for (let w of [1, -1]) {
        let k = C.filter((z) => z[4] == w);
        if (!k.length) continue;
        let N = new Fr(
          new Ke(2.6, 1.1).translate(0, 1.5, 0),
          rn(new ye({ map: d_(w), roughness: 0.6, side: Ge })),
          k.length,
        );
        (k.forEach((z, q) => {
          (b.position.set(z[0], z[1], z[2]),
            b.rotation.set(0, z[3], 0),
            b.updateMatrix(),
            N.setMatrixAt(q, b.matrix));
        }),
          r.add(N));
        const supports = new Fr(
          new Jt(0.052, 0.065, 1.56, 7),
          rn(new ye({ color: 0x61646a, metalness: 0.48, roughness: 0.58 })),
          k.length,
        );
        k.forEach((z, q) => {
          b.position.set(z[0], z[1] + 0.68, z[2]);
          b.updateMatrix();
          supports.setMatrixAt(q, b.matrix);
        });
        r.add(supports);
      }
      for (let w of this.alts) {if(w.roam)continue;
        let N = w.px[0] * 0.5 + w.px[3] * 0.5,
          z = w.pz[0] * 0.5 + w.pz[3] * 0.5,
          q = this.tx[w.i] * w.tz[8] - this.tz[w.i] * w.tx[8],
          G = q > 0 ? 1 : -1,
          rt = document.createElement("canvas");
        ((rt.width = 256), (rt.height = 96));
        let J = rt.getContext("2d");
        ((J.fillStyle = "#ffcf1a"),
          J.fillRect(0, 0, 256, 96),
          (J.fillStyle = "#14191c"),
          (J.font = '30px "Russo One",sans-serif'),
          (J.textAlign = "center"),
          J.fillText("\u0421\u0420\u0415\u0417\u041A\u0410", 128, 40),
          J.beginPath());
        for (let bt of G < 0
          ? [
              [60, 70],
              [88, 52],
              [88, 64],
              [196, 64],
              [196, 76],
              [88, 76],
              [88, 88],
            ]
          : [
              [196, 70],
              [168, 52],
              [168, 64],
              [60, 64],
              [60, 76],
              [168, 76],
              [168, 88],
            ])
          J.lineTo(bt[0], bt[1]);
        J.fill();
        let et = new Ln(rt);
        et.colorSpace = Ye;
        let it = new qt(
            new Ke(3.4, 1.3),
            rn(new ye({ map: et, roughness: 0.6, side: Ge })),
          ),
          ut = this.px[w.i] - this.tz[w.i] * -G * -10.8 * -1,
          _t = this.pz[w.i] + this.tx[w.i] * -G * -10.8 * -1;
        for (let bt of [1, -1]) {
          let Z = this.px[w.i] - this.tz[w.i] * bt * 10.8,
            st = this.pz[w.i] + this.tx[w.i] * bt * 10.8;
          (Z - w.px[8]) ** 2 + (st - w.pz[8]) ** 2 <
            (this.px[w.i] + this.tz[w.i] * bt * 10.8 - w.px[8]) ** 2 +
              (this.pz[w.i] - this.tx[w.i] * bt * 10.8 - w.pz[8]) ** 2 &&
            (it.position.set(Z, this.h(Z, st) + 1.9, st),
            (it.rotation.y = Math.atan2(-this.tx[w.i], -this.tz[w.i])));
        }
        ((it.castShadow = !0), r.add(it));
      }
      (this.pavement(rn, e), this.arch(), this.bridge(rn), e.gr && this.grass(d));
    }
    inst(t, e, i, s, r, far, cell = 144, planted=false) {
      !planted && this.sites && (t = t.filter((c) => !atSite33(this, c[0], c[2], 2)));
      let o = new Map();
      for (let c of t) {
        let h =
          Math.floor((c[0] + Be) / cell) * 40 +
          Math.floor((c[2] + Be) / cell);
        (o.get(h) || o.set(h, []).get(h)).push(c);
      }
      let a = new ze(),
        l = new Bt();
      for (let c of o.values()) {
        let h = new Fr(e, i, c.length);
        (c.forEach((u, d) => {
          (a.position.set(u[0], u[1] - (s ? 0.25 * u[3] : 0.15), u[2]),
            a.rotation.set(s ? u[4] : 0, u[4], s ? u[4] * 0.6 : 0),
            a.scale.set(u[3], u[3] * (s ? 0.8 : 0.9 + (u[4] % 0.5)), u[3]),
            a.updateMatrix(),
            h.setMatrixAt(d, a.matrix),
            l.setScalar(0.78 + ((u[4] * 7) % 1) * 0.4),
            h.setColorAt(d, l));
        }),
          (h.castShadow = !r),
          (h.receiveShadow = s || !!r),
          h.computeBoundingSphere(),
          this.group.add(h));
        far &&
          this.lods.push({
            m: h,
            x: h.boundingSphere.center.x,
            z: h.boundingSphere.center.z,
            r: far[2] ? 0 : h.boundingSphere.radius,
            n: far[0],
            f: far[1],
          });
      }
    }
    // Мелочь вдали не видна: её не рисуем. Рельеф вдали упрощаем.
    lod(a, b) {
      const k = [0.72, 1, 1.35][be.tier];
      for (const q of this.lods) {
        let d = Math.hypot(q.x - a.x, q.z - a.z);
        b && (d = Math.min(d, Math.hypot(q.x - b.x, q.z - b.z)));
        q.m.visible = d - q.r < q.f * k && (!q.n || d >= q.n * k);
      }
      for (const q of this.tiles) {
        let d = Math.hypot(q.x - a.x, q.z - a.z);
        b && (d = Math.min(d, Math.hypot(q.x - b.x, q.z - b.z)));
        const v = d < 150 * k ? 0 : d < 300 * k ? 1 : 2;
        q.v !== v && ((q.v = v), (q.m.geometry = q.g[v]));
      }
    }
    floor(t, e, i) {
      let s = this.T,
        r = this.M,
        o = (l, c, h, u, d) => {
          let f = [];
          for (let g = 0; g < l * 3 && f.length < l; g++) {
            let y = (t() * r) | 0,
              m = t() < 0.5 ? -1 : 1,
              p = c + t() * t() * h,
              _ = this.px[y] - this.tz[y] * m * p + t() * 3,
              x = this.pz[y] + this.tx[y] * m * p + t() * 3;
            if (
              this.dist(_, x) < c - 0.6 ||
              Math.hypot(_ - this.br.x, x - this.br.z) < this.br.L + 4
            )
              continue;
            let v = this.gh(_, x);
            v < s.water + 0.6 ||
              Math.hypot(this.gh(_ + 2, x) - v, this.gh(_, x + 2) - v) / 2 >
                0.6 ||
              f.push([_, v, x, u + t() * d, t() * 6.3, p]);
          }
          return f;
        },
        a = new zo(1, 0);
      if (
        (a.deleteAttribute("uv"),
        this.inst(o(1500, 8.7, 16, 0.09, 0.3), a, lp(i, e, s), !0, !0, [0, 62], 60),
        s.gr && s.tree != "dead")
      ) {
        let l = o(70, 14, 26, 0.7, 0.7);
        (this.inst(l.slice(0, 40), v_(), Sl(i, s.tree == "leaf", s.snow), !1),
          this.inst(l.slice(40), y_(), Sl(i, s.tree == "leaf", s.snow), !1));
      }
    }
    // Асфальтовые участки: лента поверх грунтовки, с трещинами, заплатками и разметкой.
    pavement(mat, e) {
      const M = this.M,
        on = (this.pave = new Uint8Array(M)),
        bad = (k) =>
          Math.hypot(this.px[k] - this.br.x, this.pz[k] - this.br.z) < this.br.L + 12 ||
          this.jumps.some((j) => Math.abs(j - k) < 5);
      for (const [a, b] of [[0.06, 0.27], [0.45, 0.7]])
        for (let k = (a * M) | 0; k < b * M; k++) on[k] = bad(k) ? 0 : 1;
      const runs = [];
      for (let k = 0; k < M; k++)
        if (on[k] && !on[(k + M - 1) % M]) {
          let n = 0;
          while (on[(k + n) % M] && n < M) n++;
          n > 9 ? runs.push([k, n]) : on.fill(0, k, k + n);
        }
      const X = [-6.7, -4.5, -2.3, 0, 2.3, 4.5, 6.7],
        SUB = 3,
        W = X.length;
      const m = mat(
        new ye({ color: 0xffffff, roughness: 0.9, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }),
        (w) => {
          puddle(w);
          w.uniforms.dt = { value: c_() };
          w.uniforms.uWet = be.wet;
          w.vertexShader =
            "attribute vec3 pv;varying vec3 vP;\n" +
            w.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=pv;transformed.y+=min(.25,max(0.,distance(position,cameraPosition)-25.)*.0016);");
          w.fragmentShader = w.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec3 vP;uniform sampler2D dt;uniform float uWet;float aH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}")
            .replace(
              "#include <map_fragment>",
              `float x=vP.x,s=vP.y,ax=abs(x),far=1.-smoothstep(35.,120.,vFogDepth),nr=1.-smoothstep(12.,48.,vFogDepth);
 vec3 a1=texture2D(dt,vec2(x,s)*.47).rgb,a2=texture2D(dt,vec2(x,s)*.061+.3).rgb,a3=texture2D(dt,vec2(x,s)*.017+.7).rgb,a4=texture2D(dt,vec2(x,s)*1.9).rgb;
 // край обломан, в начале и в конце участка асфальт расходится островками
 float edge=min(6.4-ax+(a1.g-.5)*.7+(a2.r-.5)*1.5,vP.z*.5-3.+(a2.g-.5)*9.+(a1.r-.5)*2.);if(edge<0.)discard;
 vec3 col=vec3(.135,.137,.142)*(.74+.5*a2.b)*(1.+nr*((a4.r-.5)*.95+(a4.g-.5)*.5)+(a1.b-.5)*.28);
 // накатанные полосы темнее и глаже
 float lane=min(abs(ax-2.1),abs(ax-4.0)),tr=1.-smoothstep(.1,.65,lane);col*=1.-.2*tr;
 // заплатки со швом
 vec2 cell=vec2(floor((x+7.)/3.5),floor(s/11.));float hp=aH(cell);if(hp>.8){vec2 f=vec2(fract((x+7.)/3.5)*3.5,fract(s/11.)*11.);vec2 lo=vec2(.3+.6*aH(cell+3.),1.+4.*aH(cell+5.)),hi=vec2(3.2-.5*aH(cell+7.),lo.y+2.5+3.*aH(cell+9.));
  vec2 dd=min(f-lo,hi-f);float ins=min(dd.x,dd.y)+(a1.r-.5)*.09;col=mix(col,vec3(.066,.068,.072)*(.8+.5*a1.g),smoothstep(-.02,.03,ins)*.86);col*=1.-.55*far*(1.-smoothstep(.0,.055,abs(ins)));}
 // трещины: длинные, сетка у края, залитые битумом
 float q1=abs(a2.r-.5+(a1.g-.5)*.16),q2=abs(a1.r-.5+(a4.b-.5)*.08),mk=smoothstep(.5,.72,a3.g);
 float cr=(1.-smoothstep(.004,.014,q1))*mk,net=(1.-smoothstep(.012,.04,q2))*smoothstep(.5,.66,a3.r+.1*smoothstep(4.,6.3,ax));
 float tar=(1.-smoothstep(.018,.03,abs(a2.b-.47+(a1.b-.5)*.09)))*smoothstep(.6,.72,a3.b);
 col*=1.-far*max(.72*cr,max(.5*net,.55*tar));
 // разметка стёрта колёсами и трещинами
 float ln=(1.-smoothstep(.055,.085,ax))*step(fract(s/9.),.42)+(1.-smoothstep(.06,.09,abs(ax-5.55)));float wear=smoothstep(.2,.52,a1.g*.55+a2.g*.5)*(1.-.6*max(cr,net));
 col=mix(col,vec3(.66,.66,.61)*(.8+.3*a1.r),clamp(ln,0.,1.)*wear*.86);
 // пыль с обочины
 float dust=smoothstep(1.7,0.,edge+(a1.b-.5)*.9)*.75+smoothstep(.58,.8,a2.b*.6+a1.g*.4)*.2;
 col=mix(col,vec3(${new Bt().setRGB(...e.dirt.map((c) => c / 255), Ye).toArray().map((c) => c.toFixed(4))})*(.55+.4*a1.r),clamp(dust,0.,1.)*${e.snow ? "0." : "1."});
 ${e.snow ? "col=mix(col,vec3(.78,.82,.88),clamp(smoothstep(.5,.66,a2.r*.55+a1.b*.45-.22*tr+.14*smoothstep(3.,6.,ax))+dust,0.,1.)*.94);" : ""}
 float pu=uWet*smoothstep(.535,.6,a2.g*.34+a3.b*.56+a1.b*.1+.035*tr)*(1.-smoothstep(60.,150.,vFogDepth))*step(.35,edge);
 col*=mix(1.,.56,uWet);gPu=max(pu,uWet*.34);diffuseColor.rgb=col;`,
            )
            .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(.93-.14*tr+.1*(a4.r-.5),.42,uWet);");
        },
        "pave" + e.id,
      );
      for (const [from, n] of runs) {
        const total = (n - 1) * 4;
        for (let c0 = 0; c0 < n - 1; c0 += 14) {
          const c1 = Math.min(n - 1, c0 + 14),
            rows = (c1 - c0) * SUB + 1,
            pos = [], pv = [], nor = [], ix = [];
          for (let j = 0; j < rows; j++) {
            const t = c0 + j / SUB,
              k = Math.min(n - 2, Math.floor(t)),
              f = t - k,
              A = (from + k) % M,
              B = (A + 1) % M,
              cx = Wt(this.px[A], this.px[B], f), cz = Wt(this.pz[A], this.pz[B], f),
              tx = Wt(this.tx[A], this.tx[B], f), tz = Wt(this.tz[A], this.tz[B], f);
            for (const x of X) {
              const wx = cx - tz * x, wz = cz + tx * x;
              pos.push(wx, this.h(wx, wz) + 0.035, wz);
              pv.push(x, t * 4, Math.min(t * 4, total - t * 4));
              const hx = this.h(wx + 1.5, wz) - this.h(wx - 1.5, wz), hz = this.h(wx, wz + 1.5) - this.h(wx, wz - 1.5), L = Math.hypot(hx, 3, hz);
              nor.push(-hx / L, 3 / L, -hz / L);
            }
            if (j)
              for (let i = 0; i < W - 1; i++) {
                const a = (j - 1) * W + i, b = j * W + i;
                ix.push(a, a + 1, b, b, a + 1, b + 1);
              }
          }
          const g = new Ce();
          g.setAttribute("position", new se(pos, 3));
          g.setAttribute("normal", new se(nor, 3));
          g.setAttribute("pv", new se(pv, 3));
          g.setIndex(ix);
          g.computeBoundingSphere();
          const q = new qt(g, m);
          q.receiveShadow = !0;
          q.renderOrder = 1;
          this.group.add(q);
          const b = g.boundingSphere;
          this.lods.push({ m: q, x: b.center.x, z: b.center.z, r: b.radius, n: 0, f: 330 });
        }
      }
    }
    // Жизнь у трассы: покрышки на крутых поворотах, зрители и флаги у старта, цветы в траве.
    decor(mat, solid, wrap) {
      const e = this.T,
        o = new ze(),
        col = new Bt(),
        seed = (n) => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1,
        at = (q, off) => {
          q = wrap(q);
          const x = this.px[q] - this.tz[q] * off,
            z = this.pz[q] + this.tx[q] * off;
          return [x, this.gh(x, z), z, Math.atan2(this.tx[q], this.tz[q])];
        },
        free = (p, d) =>
          this.dist(p[0], p[2]) > d &&
          !atSite33(this, p[0], p[2], 3) &&
          p[1] > e.water + 0.7 &&
          Math.hypot(p[0] - this.br.x, p[2] - this.br.z) > this.br.L + 8,
        put = (geo, m, list, far, shadow) => {
          const cells = new Map();
          for (const p of list) {
            const k = Math.floor((p.x + Be) / 96) * 40 + Math.floor((p.z + Be) / 96);
            (cells.get(k) || cells.set(k, []).get(k)).push(p);
          }
          for (const l of cells.values()) {
            const q = new Fr(geo, m, l.length);
            l.forEach((p, i) => {
              o.position.set(p.x, p.y, p.z);
              o.rotation.set(0, p.r || 0, 0);
              o.scale.set(p.w || p.s || 1, p.s || 1, p.w || p.s || 1);
              o.updateMatrix();
              q.setMatrixAt(i, o.matrix);
              p.c && q.setColorAt(i, col.set(p.c));
            });
            q.castShadow = !!shadow;
            q.receiveShadow = !0;
            q.computeBoundingSphere();
            this.group.add(q);
            const b = q.boundingSphere;
            this.lods.push({ m: q, x: b.center.x, z: b.center.z, r: b.radius, n: 0, f: far });
          }
        };
      // стопки покрышек на внешней стороне крутых поворотов
      const tyres = [];
      for (let w = 0; w < this.M; w++) {
        if (Math.abs(this.curv[w]) < 0.024) continue;
        const k = this.curv[w] > 0 ? 1 : -1,
          a = at(w, k * 11.5),
          b = at(w + 1, k * 11.5),
          n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 1.15));
        for (let i = 0; i < n; i++) {
          const t = i / n,
            x = a[0] + (b[0] - a[0]) * t,
            z = a[2] + (b[2] - a[2]) * t,
            y = this.gh(x, z);
          if (!free([x, y, z], 10.9)) continue;
          for (let h = 0; h < 3; h++)
            tyres.push({ x, y: y + 0.1 + h * 0.25, z, r: seed(w + i * 7 + h) * 6, c: (w >> 1) % 2 ? "#c9c5ba" : "#8f2a1c", h });
          solid(x, z, 0.5);
        }
      }
      const tyre = new Oe(0.37, 0.15, 6, 12).rotateX(Math.PI / 2);
      put(tyre, mat(new ye({ color: 0x1d1f21, roughness: 0.93 })), tyres.filter((t) => t.h < 2).map((t) => ({ ...t, c: 0 })), 130, 1);
      put(tyre, mat(new ye({ roughness: 0.8 })), tyres.filter((t) => t.h == 2), 130, 1);

      // зрители у старта и в одном месте посреди круга
      const wear = ["#a33a2b", "#c79a3c", "#3b6c92", "#cfcabd", "#3f7359", "#4a545c", "#7b5d46", "#6d5a80"],
        folk = [],
        up = [],
        flags = [],
        fence = [],
        many = [26, 40, 54][be.tier] || 40,
        group = (node, side, count) => {
          const c = at(node, side * 13.3),
            sx = Math.sin(c[3]),
            sz = Math.cos(c[3]),
            ox = -this.tz[wrap(node)] * side,
            oz = this.tx[wrap(node)] * side;
          for (let i = 0; i < count; i++) {
            const per = Math.ceil(count / 2),
              row = (i / per) | 0,
              p = c,
              along = (i % per) * 1.05 + row * 0.5 + seed(i * 3.1 + node) * 0.45,
              back = 0.9 + row * 0.95 + seed(i + node) * 0.35,
              x = c[0] + sx * along + ox * back,
              z = c[2] + sz * along + oz * back,
              y = this.gh(x, z);
            if (!free([x, y, z], 13)) continue;
            (seed(i * 5.7 + node) > 0.55 ? up : folk).push({
              x, y, z,
              r: p[3] + (side * Math.PI) / 2 + (seed(i + 9) - 0.5) * 0.7,
              s: 0.93 + seed(i * 2.3) * 0.16,
              c: wear[(seed(i * 7.7 + node) * wear.length) | 0],
            });
          }
          for (let i = 0; i < Math.ceil(count / 4) + 1; i++) {
            const x = c[0] + sx * i * 2.35,
              z = c[2] + sz * i * 2.35,
              p = [x, this.gh(x, z), z, c[3]];
            if (!free(p, 12)) continue;
            fence.push({ x, y: p[1], z, r: p[3] });
            solid(x, z, 0.35);
            i % 2 == 0 && flags.push({ x, y: p[1], z, r: p[3], c: wear[(i >> 1) % 5] });
          }
        };
      group(2, 1, many >> 1);
      group(2, -1, many >> 1);
      group((this.M >> 1) + 5, 1, many >> 2);
      const body = [
          new Jt(0.21, 0.16, 0.6, 9).translate(0, 1.13, 0),
          new Jt(0.088, 0.075, 0.84, 7).translate(-0.09, 0.42, 0),
          new Jt(0.088, 0.075, 0.84, 7).translate(0.09, 0.42, 0),
          new Xn(0.125, 10, 8).scale(0.92, 1.14, 1).translate(0, 1.61, 0),
          new Xn(0.135, 9, 5, 0, 6.3, 0, 1.5).translate(0, 1.64, 0),
        ],
        arms = (a) => [-1, 1].map((q) =>
          a
            ? new Jt(0.045, 0.055, 0.6, 6).rotateZ(-q * 0.42).translate(q * 0.34, 1.64, 0)
            : new Jt(0.055, 0.045, 0.6, 6).rotateZ(q * 0.16).translate(q * 0.27, 1.1, 0.02)),
        tint = (g) =>
          xe(g, (x, y, z) => {
            const r = Math.hypot(x, y - 1.61, z);
            return y > 1.69 && r < 0.3 && Math.abs(x) < 0.15
              ? [0.12, 0.11, 0.1]
              : (y > 1.45 && Math.abs(x) < 0.15) || (Math.abs(x) > 0.2 && (y > 1.84 || (y < 0.86 && y > 0.7)))
                ? [0.62, 0.44, 0.33]
                : y < 0.06
                  ? [0.08, 0.08, 0.08]
                  : y < 0.85 && Math.abs(y - 0.83) > 0.004
                    ? [0.24, 0.25, 0.29]
                    : [1, 1, 1];
          }),
        cloth = mat(
          new ye({ vertexColors: !0, roughness: 0.86 }),
          (l) => {
            // цвет экземпляра красит только куртку
            l.vertexShader = l.vertexShader.replace(
              "#include <color_vertex>",
              "#include <color_vertex>\n if(color.r<.95)vColor.rgb=color.rgb;",
            );
          },
          "folk",
        );
      put(tint($e([...body, ...arms(0)].map(Li))), cloth, folk, 150, be.tier > 0);
      put(tint($e([...body, ...arms(1)].map(Li))), cloth, up, 150, be.tier > 0);
      const bars = [];
      for (const q of [-1.1, 1.1]) bars.push(new Jt(0.03, 0.03, 1.1, 6).translate(0, 0.5, q));
      for (const q of [0.25, 1.04]) bars.push(new Jt(0.028, 0.028, 2.3, 6).rotateX(Math.PI / 2).translate(0, q, 0));
      for (let q = -4; q < 5; q++) bars.push(new Ze(0.018, 0.78, 0.018).translate(0, 0.65, q * 0.23));
      put($e(bars.map(Li)), mat(new ye({ color: 0xa9b1b5, roughness: 0.4, metalness: 0.5 })), fence, 130, 0);
      put(new Jt(0.03, 0.04, 4.4, 7).translate(0, 2.2, 0), mat(new ye({ color: 0xdfe3e4, roughness: 0.4, metalness: 0.3 })), flags.map((f) => ({ ...f, c: 0 })), 190, 1);
      put(
        new Ke(0.85, 2.7, 4, 6).translate(0.44, 2.95, 0),
        mat(
          new ye({ roughness: 0.8, side: Ge }),
          (l) => {
            l.vertexShader =
              "uniform float uT;\n" +
              l.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\n transformed.z+=position.x*.34*sin(uT*3.4+position.x*3.+position.y*1.6+instanceMatrix[3].x);",
              );
          },
          "flag",
        ),
        flags,
        190,
        0,
      );

      // цветы кучками
      if (e.gr && !e.snow && !e.lava && e.tree != "dead" && e.tree != "bush") {
        const bloom = [],
          tones = ["#f4f1e4", "#f2c53d", "#d95b6a", "#8f7bd6"];
        for (let i = 0; i < [70, 130, 200][be.tier]; i++) {
          const q = (seed(i * 1.7) * this.M) | 0,
            c = at(q, (seed(i * 2.9) < 0.5 ? -1 : 1) * (11.5 + seed(i * 4.3) * 13)),
            tone = tones[(seed(i * 6.1) * 4) | 0];
          for (let j = 0; j < 5; j++) {
            const x = c[0] + (seed(i * 9 + j) - 0.5) * 4,
              z = c[2] + (seed(i * 11 + j * 3) - 0.5) * 4,
              y = this.gh(x, z);
            free([x, y, z], 9.4) && bloom.push({ x, y, z, r: seed(i + j) * 6, s: 0.8 + seed(j + i * 3) * 0.7, c: tone });
          }
        }
        const head = [], stem = [];
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4, r = 0.08 + i * 0.045, h = 0.3 + (i % 3) * 0.08, x = Math.cos(a) * r, z = Math.sin(a) * r;
          head.push(new Bs(0.055, 0.05, 6).rotateX(Math.PI).translate(x, h, z));
          stem.push(new Jt(0.006, 0.009, h, 3, 1, !0).translate(x, h / 2, z));
        }
        const g = xe($e([...head, ...stem].map(Li)), (x, y) => (y > 0.27 ? [1, 1, 1] : [0.16, 0.3, 0.09]));
        put(g, mat(new ye({ vertexColors: !0, roughness: 0.9, side: Ge })), bloom, 75, 0);
      }
    }
    grass(t) {
      let e = this.T,
        i = [],
        s = this.M;
      for (let l = 0; l < e.gr[2] * [0.7, 1.3, 3.4][be.tier]; l++) {
        let c = (t() * s) | 0,
          h = t() < 0.5 ? -1 : 1,
          u = 9.1 + t() * t() * 19,
          d = this.px[c] - this.tz[c] * h * u + t() * 4,
          f = this.pz[c] + this.tx[c] * h * u + t() * 4;
        if (
          this.dist(d, f) < 8.9 ||
          Math.hypot(d - this.br.x, f - this.br.z) < this.br.L + 3
        )
          continue;
        let g = this.gh(d, f);
        g < e.water + 1 || i.push([d, g + 0.15, f, 0.6 + t() * 0.8, t() * 6.3]);
      }
      let r = [],
        o = [];
      for (let l = 0; l < 17; l++) {
        let c = l * 2.399,
          far = 0.06 + 0.3 * Math.sqrt(l / 17),
          h = 0.021 + (l % 3) * 0.006,
          u = 0.2 + ((l * 7) % 5) * 0.075,
          d = Math.cos(c) * far,
          f = Math.sin(c) * far,
          g = Math.cos(c) * 0.2,
          y = Math.sin(c) * 0.2;
        r.push(
          d - h * Math.sin(c),
          0,
          f + h * Math.cos(c),
          d + h * Math.sin(c),
          0,
          f - h * Math.cos(c),
          d + g,
          u,
          f + y,
        );
        let m = e.gr[0],
          p = e.gr[1];
        o.push(...m, ...m, ...p);
      }
      let a = new Ce();
      (a.setAttribute("position", new se(r, 3)),
        a.setAttribute("color", new se(o, 3)),
        a.setAttribute(
          "normal",
          new se(
            r.map((l, c) => (c % 3 == 1 ? 1 : 0)),
            3,
          ),
        ),
        this.inst(
          i,
          a,
          rn(
            new ye({ vertexColors: !0, roughness: 1, side: Ge }),
            (l) => {
              ((l.vertexShader =
                `uniform float uT;
` +
                l.vertexShader.replace(
                  "#include <begin_vertex>",
                  `#include <begin_vertex>
 transformed.x+=position.y*.22*sin(uT*2.1+instanceMatrix[3].x*.3+instanceMatrix[3].z*.21);`,
                )),
                (l.fragmentShader = l.fragmentShader.replace(
                  "#include <normal_fragment_begin>",
                  `#include <normal_fragment_begin>
 normal=normalize(vNormal);`,
                )));
            },
            "gr",
          ),
          !1,
          !0,
          [0, 95],
          60,
        ));
    }
    bridge(t) {
      let e = this.br,
        i = Bn(7),
        s = [],
        r = (g) => {
          let y =
            (this.T.snow ? 0.17 : this.T.lava ? 0.12 : 0.2) *
            (0.65 + i() * 0.7) *
            g;
          return () => [y * 1.12, y * 0.86, y * 0.62];
        },
        o = (g) => Wt(e.h0, e.h1, (g + e.L) / (2 * e.L)),
        a = (g, y, m, p, _ = 1) => {
          let x = new D(...g),
            v = new D(...y),
            A = v.clone().sub(x),
            S = new Ze(m, A.length(), p);
          (S.applyQuaternion(
            new wn().setFromUnitVectors(new D(0, 1, 0), A.normalize()),
          ),
            x.add(v).multiplyScalar(0.5),
            s.push(xe(S.translate(x.x, x.y, x.z), r(_))));
        };
      for (let g = -e.L - 1.5; g < e.L + 1.5; g += 0.52) {
        let y = Lt(g, -e.L, e.L);
        s.push(
          xe(
            new Ze(15.4 + i() * 0.7, 0.16, 0.47)
              .rotateY((i() - 0.5) * 0.012)
              .translate((i() - 0.5) * 0.3, o(y) - 0.03 + i() * 0.025, g),
            r(1.25),
          ),
        );
      }
      for (let g of [-6.4, -3.2, 0, 3.2, 6.4])
        a(
          [g, e.h0 - 0.45, -e.L - 1],
          [g, e.h1 - 0.45, e.L + 1],
          0.7,
          0.45,
          0.8,
        );
      for (let g of [-1, 1]) {
        for (let y of [0.55, 1.05])
          a(
            [g * 7.7, e.h0 + y, -e.L - 1],
            [g * 7.7, e.h1 + y, e.L + 1],
            0.14,
            0.2,
          );
        for (let y = -e.L - 1; y <= e.L + 1; y += 2.6)
          a(
            [g * 7.72, o(y) - 0.5, y],
            [g * 7.72, o(y) + 1.25, y],
            0.2,
            0.2,
            0.9,
          );
      }
      let l = (g, y) =>
          this.gh(e.x + e.tx * y + e.tz * g, e.z + e.tz * y - e.tx * g),
        c = null;
      for (let g = -e.L + 5; g <= e.L - 4; g += 7.2) {
        let y = o(g) - 0.8;
        a([-8, y, g], [8, y, g], 0.5, 0.55, 0.8);
        let m = [];
        for (let [_, x] of [
          [-6.6, 0.2],
          [-2.4, 0.06],
          [2.4, -0.06],
          [6.6, -0.2],
        ]) {
          let A = l(_, g) - 1.5,
            S = _ - x * (y - A);
          (y - A > 1.5 && a([_, y, g], [S, A, g], 0.48, 0.48, 0.85),
            m.push([_, x, y, A]));
        }
        let p = Math.min(...m.map((_) => _[3]));
        for (let _ = y - 1; _ - 6 > p; _ -= 6) {
          let x = (v) => 6.6 + 0.2 * (y - v);
          if (
            (a([-x(_), _, g + 0.3], [x(_ - 6), _ - 6, g + 0.3], 0.2, 0.3),
            a([x(_), _, g - 0.3], [-x(_ - 6), _ - 6, g - 0.3], 0.2, 0.3),
            a(
              [-x(_ - 6) - 0.4, _ - 6, g],
              [x(_ - 6) + 0.4, _ - 6, g],
              0.3,
              0.36,
              0.8,
            ),
            c != null && _ - 6 > c.lo)
          )
            for (let v of [-1, 1])
              a(
                [v * x(_ - 6), _ - 6, g],
                [v * (6.6 + 0.2 * (c.T - _)), _, g - 7.2],
                0.2,
                0.26,
              );
        }
        c = { T: y, lo: p };
      }
      let h = [];
      for (let g = -e.L + 5; g <= e.L - 4; g += 7.2)
        for (let y of [-1, 1]) {
          let m = o(g) - 0.8;
          h.push(new Ze(0.05, 0.75, 0.75).translate(y * 8.03, m, g));
          for (let p of [-1, 1])
            for (let _ of [-1, 1])
              h.push(
                new Jt(0.045, 0.045, 0.06, 6)
                  .rotateZ(Math.PI / 2)
                  .translate(y * 8.07, m + p * 0.25, g + _ * 0.25),
              );
        }
      for (let g = -e.L - 1; g <= e.L + 1; g += 2.6)
        for (let y of [-1, 1])
          for (let m of [0.55, 1.05])
            h.push(
              new Jt(0.04, 0.04, 0.06, 6)
                .rotateZ(Math.PI / 2)
                .translate(y * 7.84, o(g) + m, g),
            );
      let u = new qt(
          $e(
            h.map((g) => {
              let y = g.toNonIndexed();
              return (y.deleteAttribute("uv"), y);
            }),
          ),
          t(new ye({ color: "#4a3b32", roughness: 0.6, metalness: 0.7 })),
        ),
        d = new qt(
          $e(
            s.map((g) => {
              let y = g.toNonIndexed();
              return (y.deleteAttribute("uv"), y);
            }),
          ),
          t(
            new ye({ vertexColors: !0, roughness: 0.88 }),
            (g) => {
              g.fragmentShader = g.fragmentShader
                .replace(
                  "#include <common>",
                  `#include <common>
` + Or,
                )
                .replace(
                  "#include <normal_fragment_maps>",
                  `#include <normal_fragment_maps>
{vec3 wn=inverseTransformDirection(normal,viewMatrix);float gr=vN(vFW*vec3(7.,26.,7.)),kn=smoothstep(.7,.85,vN(vFW*2.7));diffuseColor.rgb*=(.7+.55*gr)*(1.-.45*kn);${this.T.snow ? "float sn=smoothstep(.55,.8,wn.y)*smoothstep(.3,.5,vN(vFW*1.4)*.6+vN(vFW*5.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),sn*.9);" : ""}}`,
                )
                .replace(
                  "#include <color_fragment>",
                  `#include <color_fragment>
   {float g=sin(vFW.x*23.+sin(vFW.z*3.)*2.)*sin(vFW.z*19.+vFW.y*7.);diffuseColor.rgb*=.9+.16*g;}`,
                );
            },
            "wood" + this.T.id,
          ),
        ),
        f = new ve().makeBasis(
          new D(e.tz, 0, -e.tx),
          new D(0, 1, 0),
          new D(e.tx, 0, e.tz),
        );
      (f.setPosition(e.x, 0, e.z),
        d.applyMatrix4(f),
        u.applyMatrix4(f),
        this.group.add(u),
        (d.castShadow = d.receiveShadow = !0),
        this.group.add(d));
    }
    arch() {
      let t = new qe(),
        e = Math.min(
          this.h(this.px[0] - this.tz[0] * 9, this.pz[0] + this.tx[0] * 9),
          this.h(this.px[0] + this.tz[0] * 9, this.pz[0] - this.tx[0] * 9),
        ),
        i = rn(new ye({ color: "#20262a", roughness: 0.5, metalness: 0.4 }));
      for (let l of [-1, 1]) {
        for (let c of [-0.5, 0.5]) {
          let h = new qt(new Jt(0.12, 0.12, 8, 8), i);
          (h.position.set(l * 9.4, 3.6, c), (h.castShadow = !0), t.add(h));
        }
        for (let c = 0; c < 6; c++) {
          let h = new qt(new Jt(0.05, 0.05, 1.5, 5), i);
          (h.position.set(l * 9.4, 0.6 + c * 1.2, 0),
            (h.rotation.x = c % 2 ? 0.75 : -0.75),
            t.add(h));
        }
      }
      let s = document.createElement("canvas");
      ((s.width = 1024), (s.height = 96));
      let r = s.getContext("2d");
      ((r.fillStyle = "#ffcf1a"),
        r.fillRect(0, 0, 1024, 96),
        (r.fillStyle = "#14191c"));
      for (let l = 0; l < 4; l++)
        for (let c = 0; c < 6; c++)
          (l + c) % 2 &&
            (r.fillRect(c * 24, l * 24, 24, 24),
            r.fillRect(880 + c * 24, l * 24, 24, 24));
      ((r.font = '64px "Russo One",sans-serif'),
        (r.textAlign = "center"),
        (r.textBaseline = "middle"),
        r.fillText(
          "\u0421\u0422\u0410\u0420\u0422 \xB7 \u0424\u0418\u041D\u0418\u0428",
          512,
          52,
        ));
      let o = new Ln(s);
      ((o.colorSpace = Ye), (o.anisotropy = AF));
      for (let l of [0, 1]) {
        let c = new qt(
          new Ke(19.4, 1.8),
          rn(new ye({ map: o, roughness: 0.7 })),
        );
        (c.position.set(0, 6.7, l ? 0.62 : -0.62),
          (c.rotation.y = l ? 0 : Math.PI),
          t.add(c));
      }
      let a = new qt(new Ze(19.4, 1.8, 1.2), i);
      ((a.position.y = 6.7),
        (a.castShadow = !0),
        t.add(a),
        t.position.set(this.px[0], e, this.pz[0]),
        (t.rotation.y = Math.atan2(this.tx[0], this.tz[0])),
        this.group.add(t));
    }
    paint(t) {
      let e = this.T,
        i = this.n,
        s = 512,
        r = document.createElement("canvas");
      r.width = r.height = s;
      let o = r.getContext("2d"),
        a = o.createImageData(s, s),
        l = a.data;
      for (let _ = 0; _ < s; _++)
        for (let x = 0; x < s; x++) {
          let v = ((x + 0.5) / s) * 960 - Be,
            A = ((_ + 0.5) / s) * 960 - Be,
            S = this.gh(v, A),
            C =
              Math.hypot(
                this.gh(v + 2.5, A) - this.gh(v - 2.5, A),
                this.gh(v, A + 2.5) - this.gh(v, A - 2.5),
              ) / 5,
            U = i(v / 17, A / 17) * 0.5 + i(v / 6, A / 6) * 0.5,
            T = (_ * s + x) * 4,
            b = un(0.62, 1, C + U * 0.16),
            w = un(e.topH - 6, e.topH + 10, S + U * 14) * (1 - b * 0.6),
            k = un(-0.3, 0.4, i(v / 45, A / 45) + U * 0.4),
            N = un(e.water + 2.4, e.water + 0.8, S + U * 0.5),
            z =
              (this.gh(v + 7, A) +
                this.gh(v - 7, A) +
                this.gh(v, A + 7) +
                this.gh(v, A - 7)) /
                4 -
              S,
            q = Lt(1 - z * 0.085, 0.62, 1.12);
          e.strata && (q *= 0.86 + 0.24 * Math.abs(Math.sin(S * 0.62 + U)));
          for (let G = 0; G < 3; G++) {
            let rt = Wt(e.low[G], e.mid[G], k);
            ((rt = Wt(rt, e.top[G], w)),
              (rt = Wt(rt, e.rock[G], b)),
              (rt = Wt(
                rt,
                [172, 156, 120][G] * (e.snow ? 1.1 : e.lava ? 0.3 : 1),
                N,
              )),
              (l[T + G] = rt * q));
          }
          l[T + 3] = 255;
        }
      o.putImageData(a, 0, 0);
      let c = t ? 2048 : 1024,
        h = document.createElement("canvas");
      h.width = h.height = c;
      let u = h.getContext("2d");
      ((u.imageSmoothingQuality = "high"), u.drawImage(r, 0, 0, c, c));
      let d = c / 960,
        f = this.M,
        g = (_) => {
          u.beginPath();
          for (let x = 0; x <= f; x++) {
            let v = x % f,
              A = _ + (_ ? Math.sin(x * 0.9) * 0.12 : 0);
            u.lineTo(
              (this.px[v] - this.tz[v] * A + Be) * d,
              (this.pz[v] + this.tx[v] * A + Be) * d,
            );
          }
          u.closePath();
        },
        y = (_, x = 1) => `rgba(${e.dirt.map((v) => (v * x) | 0)},${_})`;
      u.lineJoin = "round";
      for (let [_, x] of [
        [21, 0.16],
        [19, 0.25],
        [17, 0.4],
        [15, 0.75],
      ])
        ((u.lineWidth = _ * d), (u.strokeStyle = y(x)), g(0), u.stroke());
      for (let _ of [-4.1, -2.3, 1.9, 3.8])
        ((u.lineWidth = 1.1 * d),
          (u.strokeStyle = y(0.38, 0.62)),
          g(_),
          u.stroke());
      ((u.lineWidth = 1.6 * d),
        (u.strokeStyle = y(0.3, 1.16)),
        g(-0.2),
        u.stroke());
      for (let _ of this.alts) {
        let x = (v) => {
          u.beginPath();
          for (let A = 0; A <= _.n; A++)
            u.lineTo(
              (_.px[A] - _.tz[A] * v + Be) * d,
              (_.pz[A] + _.tx[A] * v + Be) * d,
            );
        };
        u.lineCap = "round";
        for (let [v, A] of [
          [14, 0.16],
          [12, 0.25],
          [10, 0.4],
          [8, 0.6],
        ])
          ((u.lineWidth = v * d),
            (u.strokeStyle = y(A, 0.92)),
            x(0),
            u.stroke());
        for (let v of [-1.9, 1.7])
          ((u.lineWidth = 1.2 * d),
            (u.strokeStyle = y(0.5, 0.55)),
            x(v),
            u.stroke());
      }
      let m = Bn(3);
      for (let _ = 0; _ < 5200; _++) {
        let x = (m() * f) | 0,
          v = (m() - 0.5) * 19;
        u.fillStyle = m() < 0.5 ? y(0.35, 0.6) : y(0.4, 1.2);
        let A = (0.2 + m() * 0.7) * d;
        (u.beginPath(),
          u.ellipse(
            (this.px[x] - this.tz[x] * v + Be) * d + m() * 8,
            (this.pz[x] + this.tx[x] * v + Be) * d + m() * 8,
            A,
            A * 0.6,
            m() * 3,
            0,
            7,
          ),
          u.fill());
      }
      (u.save(),
        u.translate((this.px[0] + Be) * d, (this.pz[0] + Be) * d),
        u.rotate(Math.atan2(this.tz[0], this.tx[0])));
      for (let _ = 0; _ < 2; _++)
        for (let x = 0; x < 14; x++)
          ((u.fillStyle = (_ + x) % 2 ? "#efece4" : "#1b1b1b"),
            u.fillRect(
              (_ - 1) * 1.1 * d,
              (x - 7) * 1.08 * d,
              1.1 * d,
              1.08 * d,
            ));
      u.restore();
      {
        let _ = this.br;
        (u.save(),
          u.translate((_.x + Be) * d, (_.z + Be) * d),
          u.rotate(Math.atan2(_.tz, _.tx)),
          u.beginPath(),
          u.rect(-(_.L - 1.5) * d, -13 * d, 2 * (_.L - 1.5) * d, 26 * d),
          u.restore(),
          u.save(),
          u.clip(),
          u.drawImage(r, 0, 0, c, c),
          u.restore());
      }
      let p = new Ln(h);
      return ((p.colorSpace = Ye), (p.anisotropy = AF), p);
    }
    dispose() {
      this.group.traverse((t) => {
        (t.isInstancedMesh && t.dispose(),
          t.geometry && t.geometry.dispose(),
          t.material &&
            (!Object.values(mountainMaps).includes(t.material.map) &&
              t.material.map?.dispose(),
            t.material.dispose()));
      });
    }
  },
  ci;
function c_() {
  if (ci) return ci;
  let n = 256,
    t = new Uint8Array(n * n * 4),
    e = (o, a) => {
      let l = Bn(o),
        c = new Float32Array(n * n);
      for (let h = 0; h < a.length; h++) {
        let u = a[h],
          d = new Float32Array(u * u).map(() => l());
        for (let f = 0; f < n; f++)
          for (let g = 0; g < n; g++) {
            let y = (g / n) * u,
              m = (f / n) * u,
              p = y | 0,
              _ = m | 0,
              x = un(0, 1, y - p),
              v = un(0, 1, m - _),
              A = (S, C) => d[(C % u) * u + (S % u)];
            c[f * n + g] +=
              Wt(
                Wt(A(p, _), A(p + 1, _), x),
                Wt(A(p, _ + 1), A(p + 1, _ + 1), x),
                v,
              ) / a.length;
          }
      }
      return c;
    },
    i = e(1, [24, 64, 128]),
    s = e(2, [12, 30, 70]),
    r = e(3, [6, 14, 32]);
  for (let o = 0; o < n * n; o++) {
    let a = (l) => Lt((l - 0.5) * 1.9 + 0.5, 0, 1) * 255;
    ((t[o * 4] = a(i[o])),
      (t[o * 4 + 1] = a(s[o])),
      (t[o * 4 + 2] = a(r[o])),
      (t[o * 4 + 3] = 255));
  }
  return (
    (ci = new Po(t, n, n)),
    (ci.wrapS = ci.wrapT = Ao),
    (ci.magFilter = Vn),
    (ci.minFilter = Gn),
    (ci.generateMipmaps = !0),
    (ci.anisotropy = AF),
    (ci.needsUpdate = !0),
    ci
  );
}
function xe(n, t) {
  let e = n.attributes.position,
    i = new Float32Array(e.count * 3);
  for (let s = 0; s < e.count; s++) {
    let r = t(e.getX(s), e.getY(s), e.getZ(s), s);
    ((i[s * 3] = r[0]), (i[s * 3 + 1] = r[1]), (i[s * 3 + 2] = r[2]));
  }
  return (n.setAttribute("color", new De(i, 3)), n);
}
function h_(n) {
  let t = Bn(4),
    e = [
      xe(new Jt(0.13, 0.24, 2.2, 6).translate(0, 1, 0), () => [
        0.09, 0.055, 0.035,
      ]),
    ];
  for (let i = 0; i < 5; i++) {
    let s = 1.75 - i * 0.3,
      r = 2,
      o = 1.5 + i * 1.12,
      a = new Bs(s, r, 11, 1, !0),
      l = a.attributes.position;
    for (let c = 0; c < l.count; c++)
      if (l.getY(c) < 0) {
        let h = 0.78 + (((c * 37 + i * 13) % 11) / 11) * 0.42;
        l.setXYZ(c, l.getX(c) * h, l.getY(c) - (h - 1) * 0.9, l.getZ(c) * h);
      }
    (a.computeVertexNormals(),
      a.rotateY(i * 1.3).translate(0, o + 0.6, 0),
      e.push(
        xe(a, (c, h) => {
          let u = Lt((h - o + 0.6) / 2, 0, 1);
          return n
            ? u > 0.25
              ? [0.72, 0.78, 0.85]
              : [0.05, 0.1, 0.085]
            : [Wt(0.018, 0.06, u), Wt(0.05, 0.13, u), Wt(0.022, 0.04, u)];
        }),
      ));
  }
  return $e(
    e.map((i) => {
      let s = i.index ? i.toNonIndexed() : i;
      return (s.deleteAttribute("uv"), s);
    }),
  );
}
function u_() {
  let n = Bn(9),
    t = [];
  for (let e = 0; e < 16; e++) {
    let i = 0.9 + n() * 0.9,
      s = new Bs(0.09, i, 3, 1, !0)
        .translate(0, i / 2, 0)
        .rotateX((n() - 0.5) * 1.7)
        .rotateZ((n() - 0.5) * 1.7)
        .rotateY(n() * 6);
    t.push(
      xe(s, (r, o) => [Wt(0.12, 0.36, o), Wt(0.1, 0.3, o), Wt(0.05, 0.12, o)]),
    );
  }
  return $e(
    t.map((e) => {
      let i = e.toNonIndexed();
      return (i.deleteAttribute("uv"), i);
    }),
  );
}
const graniteLod = [];
// Клетки рельефа с разной детализацией стыкуются через опущенный край.
const skirtFrom = (side, e, a) => {
  const N = a + 1;
  return side === 0
    ? e
    : side === 1
      ? a * N + e
      : side === 2
        ? e * N
        : e * N + a;
};
function terrainIndex(a, step) {
  const N = a + 1,
    out = [];
  for (let i = 0; i < a; i += step)
    for (let j = 0; j < a; j += step) {
      const s = i * N + j,
        d = step * N;
      out.push(s, s + d, s + step, s + step, s + d, s + d + step);
    }
  for (let side = 0; side < 4; side++)
    for (let e = 0; e < a; e += step) {
      const p = skirtFrom(side, e, a),
        q = skirtFrom(side, e + step, a),
        P = N * N + side * N + e,
        Q = P + step;
      if (side === 0 || side === 3) out.push(p, q, P, q, Q, P);
      else out.push(p, P, q, q, P, Q);
    }
  return new De(new Uint16Array(out), 1);
}
function graniteScan(level) {
  if (!graniteLod.length) {
    const bytes = Uint8Array.from(atob("@@ASSET_03.bin@@"), (v) =>
        v.charCodeAt(0),
      ).buffer,
      [verts, n0, n1] = new Uint32Array(bytes, 0, 3);
    const attr = (at, size) =>
      new De(new Float32Array(bytes, 12 + at * verts * 4, verts * size), size);
    const make = (at, n) => {
      const mesh = new Ce();
      mesh.setAttribute("position", attr(0, 3).clone());
      mesh.setAttribute("normal", attr(3, 3).clone());
      mesh.setAttribute("uv", attr(6, 2).clone());
      mesh.setIndex(new De(new Uint16Array(bytes, at, n).slice(), 1));
      return mesh;
    };
    const base = 12 + verts * 32,
      fine = make(base, n0),
      rough = make(base + n0 * 2, n1);
    fine.computeBoundingBox();
    const mid = fine.boundingBox.getCenter(new D());
    for (const mesh of [fine, rough])
      graniteLod.push(mesh.translate(-mid.x, -mid.y, -mid.z).scale(8, 8, 6));
  }
  return graniteLod[level].clone();
}
function f_() {
  let n = new zo(1, 2),
    t = n.attributes.position;
  for (let e = 0; e < t.count; e++) {
    let i = t.getX(e),
      s = t.getY(e),
      r = t.getZ(e),
      o =
        1 +
        0.24 * Math.sin(i * 3.1 + s * 5) * Math.cos(r * 4 + i * 2) -
        0.16 * Math.abs(Math.sin(i * 6.3 + r * 5.1)) +
        (0.09 * Math.round(Math.sin(s * 7 + i * 2) * 2)) / 2;
    t.setXYZ(e, i * o * 1.15, s * o, r * o);
  }
  return (n.computeVertexNormals(), n.deleteAttribute("uv"), n);
}
function d_(n) {
  let t = document.createElement("canvas");
  ((t.width = 256), (t.height = 108));
  let e = t.getContext("2d");
  ((e.fillStyle = "#f4f1e8"),
    e.fillRect(0, 0, 256, 108),
    (e.fillStyle = "#c8281c"));
  for (let s = 0; s < 3; s++) {
    let r = 28 + s * 72;
    (e.beginPath(),
      (n > 0
        ? [
            [36, 14],
            [68, 14],
            [32, 54],
            [68, 94],
            [36, 94],
            [0, 54],
          ]
        : [
            [0, 14],
            [32, 14],
            [68, 54],
            [32, 94],
            [0, 94],
            [36, 54],
          ]
      ).forEach((a) => e.lineTo(r + a[0], a[1])),
      e.fill());
  }
  let i = new Ln(t);
  return ((i.colorSpace = Ye), i);
}
function p_() {
  let n = Bn(21),
    t = [
      xe(new Jt(0.09, 0.2, 3.4, 7).translate(0, 1.6, 0), (s, r) =>
        Math.sin(r * 9 + s * 8) > 0.55
          ? [0.06, 0.05, 0.045]
          : [0.5, 0.47, 0.42],
      ),
    ];
  for (let s = 0; s < 3; s++) {
    let r = s * 2.1;
    t.push(
      xe(
        new Jt(0.04, 0.08, 1.6, 5)
          .translate(0, 0.8, 0)
          .rotateZ(0.7)
          .rotateY(r)
          .translate(0, 2.1 + s * 0.3, 0),
        () => [0.4, 0.37, 0.33],
      ),
    );
  }
  let e = [
      [0.62, 0.2, 0.03],
      [0.75, 0.36, 0.05],
      [0.5, 0.1, 0.025],
      [0.68, 0.48, 0.08],
    ],
    i = [];
  for (let s = 0; s < 4; s++) {
    let r = s * 2.1,
      o = s ? 0.8 : 0,
      a = s ? 3.1 + s * 0.42 : 4.3,
      l = s ? 1.05 : 1.15,
      c = new Xn(l, 6, 5),
      h = Math.cos(r) * o,
      u = Math.sin(r) * o;
    t.push(
      xe(c.translate(h, a, u), (d, f) =>
        e[s].map((g) => g * Wt(0.22, 0.6, Lt(((f - a) / l) * 0.5 + 0.5, 0, 1))),
      ),
    );
    for (let d = 0; d < 9; d++) {
      let f = n() * 2 - 1,
        g = n() * 6.3,
        y = Math.sqrt(1 - f * f),
        m = new D(y * Math.cos(g), f, y * Math.sin(g)),
        p = new Ke(1.05, 0.85)
          .rotateX(n() * 6)
          .rotateY(n() * 6)
          .translate(
            h + m.x * l * 1.04,
            a + m.y * l * 1.02,
            u + m.z * l * 1.04,
          ),
        _ = e[(n() * 4) | 0],
        x = Wt(0.45, 1.25, f * 0.5 + 0.5) * (0.75 + n() * 0.5),
        v = p.attributes.normal;
      for (let A = 0; A < 4; A++) v.setXYZ(A, m.x, m.y * 0.8 + 0.3, m.z);
      t.push(xe(p, () => _.map((A) => A * x)));
    }
  }
  return $e(
    t.map((s) => {
      let r = s.index ? s.toNonIndexed() : s;
      return (r.deleteAttribute("uv"), r);
    }),
  );
}
function m_() {
  let n = Bn(6),
    t = [],
    e = (i, s, r, o, a) => {
      let l = i.clone().addScaledVector(s, r),
        c = new Jt(o * 0.6, o, r, 5).applyQuaternion(
          new wn().setFromUnitVectors(new D(0, 1, 0), s),
        ),
        h = i.clone().add(l).multiplyScalar(0.5);
      if (
        (t.push(xe(c.translate(h.x, h.y, h.z), () => [0.035, 0.03, 0.028])), a)
      )
        for (let u = 0; u < 3; u++)
          e(
            l.clone().lerp(i, u * 0.22),
            s
              .clone()
              .add(new D((n() - 0.5) * 1.9, 0.2 + n() * 0.3, (n() - 0.5) * 1.9))
              .normalize(),
            r * (0.55 + n() * 0.2),
            o * 0.55,
            a - 1,
          );
    };
  return (
    e(new D(0, -0.3, 0), new D(0.08, 1, 0.04).normalize(), 2.4, 0.2, 2),
    $e(
      t.map((i) => {
        let s = i.toNonIndexed();
        return (s.deleteAttribute("uv"), s);
      }),
    )
  );
}
var xn = (n, t, e) => new D(n, t, e);
function cp(n, t = 256, e = 256) {
  let i = document.createElement("canvas");
  ((i.width = t), (i.height = e), n(i.getContext("2d"), t, e));
  let s = new Ln(i);
  return ((s.colorSpace = Ye), (s.anisotropy = AF), s);
}
function g_(n) {
  return cp((t, e, i) => {
    let s = Bn(3),
      r = (o, a, l, c, h) => {
        ((t.strokeStyle = "#4a3626"),
          (t.lineWidth = c),
          t.beginPath(),
          t.moveTo(o[0], o[1]),
          t.lineTo(a[0], a[1]),
          t.stroke());
        let u = (l / 1.5) | 0;
        for (let d = 0; d < u; d++) {
          let f = d / u,
            g = Wt(o[0], a[0], f),
            y = Wt(o[1], a[1], f),
            m = Math.atan2(a[1] - o[1], a[0] - o[0]);
          for (let p of [-1, 1]) {
            let _ = (13 + s() * 8) * (1 - f * 0.45) * h,
              x = m + p * (0.75 + s() * 0.4),
              v = (95 + s() * 110) | 0;
            ((t.strokeStyle = `rgb(${(v * 0.62) | 0},${v},${(v * 0.58) | 0})`),
              (t.lineWidth = 2.1),
              t.beginPath(),
              t.moveTo(g, y),
              t.lineTo(g + Math.cos(x) * _, y + Math.sin(x) * _),
              t.stroke());
          }
        }
      };
    for (let o = 0; o < 8; o++) {
      let a = i * (0.94 - o * 0.108),
        l = (1 - o / 8.6) * e * 0.43;
      for (let c of [-1, 1])
        r([e / 2, a], [e / 2 + c * l, a - l * 0.62], l * 1.1, 2, 0.95);
    }
    if ((r([e / 2, i], [e / 2, i * 0.04], i, 5, 1.05), n)) {
      t.globalCompositeOperation = "source-atop";
      for (let o = 0; o < 150; o++) {
        let a = s() * e,
          l = s() * i,
          c = 5 + s() * 15,
          h = t.createRadialGradient(a, l, 0, a, l, c);
        (h.addColorStop(0, "rgba(248,251,255,.98)"),
          h.addColorStop(0.6, "rgba(236,243,252,.85)"),
          h.addColorStop(1, "rgba(230,240,250,0)"),
          (t.fillStyle = h),
          t.fillRect(a - c, l - c, c * 2, c * 2));
      }
    }
  });
}
function rp() {
  return cp((n, t, e) => {
    let i = Bn(8);
    for (let s = 0; s < 6; s++)
      ((n.strokeStyle = "#5a4632"),
        (n.lineWidth = 3),
        n.beginPath(),
        n.moveTo(t / 2, e / 2),
        n.lineTo(
          t / 2 + Math.cos(s) * t * 0.42,
          e / 2 + Math.sin(s) * e * 0.42,
        ),
        n.stroke());
    for (let s = 0; s < 190; s++) {
      let r = i() * 6.3,
        o = Math.sqrt(i()) * t * 0.42,
        a = 0.62 + i() * 0.38,
        l = 9 + i() * 8;
      (n.save(),
        n.translate(t / 2 + Math.cos(r) * o, e / 2 + Math.sin(r) * o),
        n.rotate(i() * 6.3),
        (n.fillStyle = `rgb(${(255 * a) | 0},${(245 * a) | 0},${(225 * a) | 0})`),
        n.beginPath(),
        n.moveTo(-l, 0),
        n.quadraticCurveTo(0, -l * 0.75, l, 0),
        n.quadraticCurveTo(0, l * 0.75, -l, 0),
        n.fill(),
        (n.strokeStyle = "rgba(60,35,15,.45)"),
        (n.lineWidth = 1),
        n.beginPath(),
        n.moveTo(-l, 0),
        n.lineTo(l, 0),
        n.stroke(),
        n.restore());
    }
  });
}
var hp = (n) => $e(n.map((t) => (t.index ? t.toNonIndexed() : t))); // Textures and rock_07 from Poly Haven, CC0. Source names in asset manifest.
const mountainMaps = {},
  mountainSources = {
    bark: "data:image/webp;base64,@@ASSET_04.webp@@",
    stone: "data:image/webp;base64,@@ASSET_05.webp@@",
    cliffTex: "data:image/webp;base64,@@ASSET_06.webp@@",
    turfTex: "data:image/webp;base64,@@ASSET_07.webp@@",
    gravelTex: "data:image/webp;base64,@@ASSET_08.webp@@",
    roadNormals: "data:image/webp;base64,@@ASSET_09.webp@@",
    roadRough: "data:image/webp;base64,@@ASSET_10.webp@@",
    natRock: "data:image/webp;base64,@@ASSET_n-rock.webp@@",
    natRockN: "data:image/webp;base64,@@ASSET_n-rockn.webp@@",
    natTrees: "data:image/webp;base64,@@ASSET_n-trees.webp@@",
    cityTrees: "data:image/webp;base64,@@ASSET_n-city.webp@@",
    natRange: "data:image/webp;base64,@@ASSET_n-range.webp@@",
  };
async function decodeMountain() {
  await Promise.all(
    Object.entries(mountainSources).map(async ([key, url]) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      const tex = new Ln(img);
      tex.wrapS = tex.wrapT = Ao;
      tex.anisotropy = AF;
      if (key === "stone") {
        tex.colorSpace = Ye;
        tex.flipY = false;
      }
      if (key === "natRange") ((tex.generateMipmaps = !1), (tex.minFilter = 1006));
      mountainMaps[key] = tex;
      delete mountainSources[key];
    }),
  );
}
function alpinePine(snow) {
  const tex = cp(
    (ctx, w, h) => {
      const rng = Bn(982),
        stroke = (x, y, u, v, color, width) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(u, v);
          ctx.stroke();
        };
      stroke(128, 32, 128, 512, "#463a2d", 7);
      for (let j = 0; j < 150; j++) {
        const f = j / 150,
          y = 9 + f * 420,
          sign = j % 2 ? 1 : -1,
          span = (8 + 104 * Math.pow(f, 0.68)) * (0.42 + 0.58 * rng()),
          bend = span * (0.18 + 0.42 * rng());
        const value = 43 + 54 * rng() + 25 * (1 - f);
        for (let k = 0; k < 38; k++) {
          const t = k / 38,
            x = 128 + span * t * sign,
            Y = y + bend * t * t,
            reach = (5 + 17 * rng()) * (1 - t * 0.48);
          let g = value + 22 * t;
          stroke(
            x,
            Y,
            x + sign * reach,
            Y + reach * (rng() - 0.72),
            snow && k % 3
              ? "#ccdae0"
              : "rgb(" +
                  Math.floor(g * 0.55) +
                  "," +
                  Math.floor(g) +
                  "," +
                  Math.floor(g * 0.76) +
                  ")",
            2 + 3 * rng(),
          );
        }
      }
    },
    256,
    512,
  );
  const planes = [0, 1, 2].map((j) => {
    let g = new Ke([4.15,4.82,3.84][j],7.6).translate(0, 3.6, 0).rotateY((j * Math.PI) / 3);
    let a = g.attributes.normal;
    for (let k = 0; k < a.count; k++) a.setXYZ(k, 0, 1, 0);
    return g;
  });
  return [
    hp(planes),
    rn(
      new ye({
        map: tex,
        alphaTest: 0.31,
        color: snow ? 0xffffff : 0xb9c7a4,
        side: Ge,
        roughness: 1,
      }),
      (shader) => {
        shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
#ifdef USE_INSTANCING
 float pvSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(.51,.72)))*813.2);
 transformed.xz*=.79+.4*pvSeed;
 transformed.x+=(pvSeed-.5)*.07*position.y;
#endif`);
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_begin>",
          "#include <normal_fragment_begin>\n normal=normalize(vNormal);",
        );
      },
      "firCards27",
    ),
  ];
}
function x_(n) {
  let t = Bn(14),
    e = [],
    i = 16;
  for (let s = 0; s < i; s++) {
    let r = s / (i - 1),
      o = 1.35 + r * 5.1,
      a = Wt(2.05, 0.42, Math.pow(r, 0.85)),
      l = Math.round(Wt(10, 5, r));
    for (let c = 0; c < l; c++) {
      let h = (c / l) * 6.283 + s * 1.7 + t() * 0.35,
        u = a * (0.82 + t() * 0.34),
        d = new Ke(u * 1.26, u, 1, 2).translate(0, u / 2, 0),
        f = d.attributes.position,
        g = d.attributes.normal;
      for (let m = 0; m < f.count; m++) {
        let p = f.getY(m) / u,
          _ = f.getX(m);
        f.setXYZ(
          m,
          _,
          -p * p * u * 0.36 - Math.abs(_) * 0.22 + (1 - p) * 0.12,
          p * u,
        );
      }
      d.rotateX(-0.12 + r * -0.35)
        .rotateY(h)
        .translate(Math.sin(h) * 0.05, o + t() * 0.2, Math.cos(h) * 0.05);
      for (let m = 0; m < f.count; m++) {
        let p = xn(
          f.getX(m) * 0.7,
          0.75 + r * 0.3,
          f.getZ(m) * 0.7,
        ).normalize();
        g.setXYZ(m, p.x, p.y, p.z);
      }
      let y = 0.72 + t() * 0.45;
      e.push(
        xe(d, (m, p, _) => {
          let x = Math.min(1, Math.hypot(m, _) / (a + 0.01)),
            v = Wt(0.3, 1, x) * y;
          return n
            ? [v * 0.92, v * 0.98, v * 1.04]
            : [v * 0.32, v * 0.39, v * 0.33];
        }),
      );
    }
  }
  for (let s = 0; s < 3; s++)
    e.push(
      xe(new Ke(0.5, 1.1).translate(0, 6.9, 0).rotateY(s * 1.05), () =>
        n ? [1, 1.02, 1.06] : [0.4, 0.6, 0.36],
      ),
    );
  return hp(e);
}
function op(n = 74, t = 1) {
  let e = Bn(31),
    i = [],
    s = [
      [0.95, 0.36, 0.07],
      [1.02, 0.56, 0.1],
      [0.8, 0.2, 0.06],
      [1, 0.72, 0.16],
    ];
  for (let r = 0; r < n; r++) {
    let o = e() * 2 - 1,
      a = e() * 6.3,
      l = Math.sqrt(1 - o * o),
      c = 0.72 + e() * 0.45,
      h = xn(l * Math.cos(a), o, l * Math.sin(a)),
      u = xn(h.x * 1.65 * c, 4.15 + h.y * 1.55 * c, h.z * 1.65 * c),
      d = (1.05 + e() * 0.55) * t,
      f = new Ke(d, d)
        .rotateZ(e() * 6)
        .rotateX((e() - 0.5) * 2.6)
        .rotateY(e() * 6)
        .translate(u.x, u.y, u.z),
      g = f.attributes.normal,
      y = s[(e() * 4) | 0],
      m =
        Wt(0.5, 1.05, o * 0.5 + 0.5) *
        (0.8 + e() * 0.35) *
        Wt(0.6, 1, (c - 0.72) / 0.45);
    for (let p = 0; p < 4; p++) g.setXYZ(p, h.x, h.y * 0.8 + 0.35, h.z);
    i.push(xe(f, () => y.map((p) => p * m)));
  }
  return hp(i);
}
function bush(dry) {
  const g = op(30, 1.05).translate(0, -2.5, 0),
    C = g.attributes.color,
    P = g.attributes.position,
    rnd = Bn(77);
  for (let i = 0; i < C.count; i += 6) {
    const k = 0.75 + rnd() * 0.6;
    for (let j = i; j < i + 6; j++) {
      const v = k * Wt(0.35, 1.05, Lt((P.getY(j) + 0.4) / 3.4, 0, 1));
      dry
        ? C.setXYZ(j, 0.42 * v, 0.33 * v, 0.17 * v)
        : C.setXYZ(j, 0.2 * v, 0.33 * v, 0.1 * v);
    }
  }
  return g;
}
function ap(n, t) {
  let e = [],
    i = (s, r, o, a, l = 9) => {
      let c = r.clone().sub(s),
        h = new Jt(a, o, c.length(), t ? 5 : l, t ? 1 : 3).applyQuaternion(
          new wn().setFromUnitVectors(xn(0, 1, 0), c.clone().normalize()),
        );
      e.push(h.translate((s.x + r.x) / 2, (s.y + r.y) / 2, (s.z + r.z) / 2));
    };
  if (n) {
    (i(xn(0, -0.3, 0), xn(0.1, 2.2, 0.05), 0.2, 0.14),
      i(xn(0.1, 2.2, 0.05), xn(0, 4.6, 0), 0.14, 0.05));
    for (let s = 0; s < (t ? 0 : 6); s++) {
      let r = s * 1.9,
        o = 2 + s * 0.34;
      i(
        xn(0.08, o, 0.04),
        xn(Math.cos(r) * 1.2, o + 1.1, Math.sin(r) * 1.2),
        0.07,
        0.025,
        5,
      );
    }
  } else {
    i(xn(0, -0.3, 0), xn(0, 6.7, 0), 0.23, 0.03);
    for (let s = 0; s < 6; s++) {
      let r = s * 1.05;
      i(
        xn(Math.cos(r) * 0.12, 0.35, Math.sin(r) * 0.12),
        xn(Math.cos(r) * 0.5, -0.2, Math.sin(r) * 0.5),
        0.11,
        0.04,
        5,
      );
    }
    for (let s = 0; s < 5; s++) {
      let r = s * 2.4;
      i(
        xn(0, 0.8 + s * 0.13, 0),
        xn(Math.cos(r) * 0.7, 0.75 + s * 0.13, Math.sin(r) * 0.7),
        0.03,
        0.01,
        4,
      );
    }
  }
  return $e(
    e.map((s) => {
      let r = s.toNonIndexed();
      return (r.deleteAttribute("uv"), r);
    }),
  );
}
function v_() {
  let n = [
    new Jt(0.26, 0.32, 4.4, 12, 4).rotateZ(Math.PI / 2).translate(0, 0.2, 0),
  ];
  for (let t = 0; t < 5; t++)
    n.push(
      new Jt(0.03, 0.07, 0.5, 5)
        .rotateX(t * 1.3)
        .translate(-1.6 + t * 0.8, 0.35, ((t % 2) - 0.5) * 0.4),
    );
  return $e(
    n.map((t) => {
      let e = t.toNonIndexed();
      return (e.deleteAttribute("uv"), e);
    }),
  );
}
function y_() {
  let n = [new Jt(0.32, 0.44, 0.75, 12).translate(0, 0.25, 0)];
  for (let t = 0; t < 6; t++)
    n.push(
      new Jt(0.03, 0.13, 0.7, 5)
        .rotateZ(-1.25)
        .translate(0.5, 0.02, 0)
        .rotateY(t * 1.05),
    );
  return $e(
    n.map((t) => {
      let e = t.toNonIndexed();
      return (e.deleteAttribute("uv"), e);
    }),
  );
}
function Sl(n, t, e) {
  return n(
    new ye({
      color: t ? "#cfc8ba" : "#806247",
      roughness: 0.95,
      map: mountainMaps.bark,
    }),
    (i) => {
      ((i.vertexShader = i.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec3 vO;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vO=position;`,
        )),
        (i.fragmentShader = i.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
varying vec3 vO;` + Or,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
 {float a=vN(vO*vec3(${t ? "5.,24.,5." : "19.,3.4,19."})),b=vN(vO*vec3(33.,9.,33.));${t ? "diffuseColor.rgb*=mix(1.,.16,smoothstep(.68,.76,a))*(.8+.3*b);" : "diffuseColor.rgb*=.42+.8*a*(.6+.6*b);"}normal=normalize(normal+(vec3(vN(vO*vec3(19.,3.4,19.)+7.),.5,vN(vO*vec3(19.,3.4,19.)+13.))-.5)*${t ? ".25" : ".9"});
 vec3 wn=inverseTransformDirection(normal,viewMatrix);float ms=smoothstep(.35,.8,wn.y)*smoothstep(.35,.6,vN(vFW*3.));diffuseColor.rgb=mix(diffuseColor.rgb,${e ? "vec3(.82,.87,.94)" : "vec3(.09,.14,.03)"},ms*.85);}`,
          )));
    },
    "bark" + (t ? 1 : 0) + (e ? 1 : 0),
  );
}
function lp(n, t, e) {
  return n(
    new ye({ color: t, roughness: 0.93, flatShading: !0 }),
    (i) => {
      i.fragmentShader = i.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
` + Or,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 {vec3 p=vFW;float w=vN(p*.8)*2.;float a=vN(vec3(p.x*1.1,p.y*6.+w,p.z*1.1)),b=vN(p*9.),c=vN(p*2.3);diffuseColor.rgb*=(.55+.6*a)*(.72+.5*b);float cr=1.-smoothstep(.0,.07,abs(c-.5));diffuseColor.rgb*=1.-.45*cr;normal=normalize(normal+(vec3(b,vN(p*9.+4.),vN(p*9.+8.))-.5)*.55);
 vec3 wn=inverseTransformDirection(normal,viewMatrix);float ms=smoothstep(.45,.85,wn.y)*smoothstep(.36,.58,vN(p*1.7));diffuseColor.rgb=mix(diffuseColor.rgb,${e.snow ? "vec3(.82,.87,.94)" : e.id == 1 ? "vec3(.62,.36,.19)" : e.lava ? "vec3(.09,.08,.08)" : "vec3(.12,.16,.05)"},ms*${e.snow ? ".95" : ".6"});}`,
        );
    },
    "rock" + e.id,
  );
}
const PIPES = "@@ASSET_19.bin@@";
var fp = "data:audio/mpeg;base64,@@ASSET_12.mp3@@";
var dp = "data:audio/mpeg;base64,@@ASSET_13.mp3@@";
var pp = "data:audio/mpeg;base64,@@ASSET_14.mp3@@";
var mp = "data:audio/mpeg;base64,@@ASSET_15.mp3@@";
var gp = "data:audio/mpeg;base64,@@ASSET_16.mp3@@";
var xp = "data:audio/mpeg;base64,@@ASSET_17.mp3@@";
var vp = "data:audio/mpeg;base64,@@ASSET_18.mp3@@";
var R_ = {
    skid: fp,
    wind: dp,
    rain: pp,
    storm: mp,
    hit1: gp,
    hit2: xp,
    hit3: vp,
  },
  yp = { skid: 2.4, wind: 11, rain: 11, storm: 23.5 },
  U_ = (n) => {
    let t = atob(n.slice(n.indexOf(",") + 1)),
      e = new Uint8Array(t.length);
    for (let i = 0; i < t.length; i++) e[i] = t.charCodeAt(i);
    return e.buffer;
  },
  Vr = (n, t, e) => (n < t ? t : n > e ? e : n),
  Al = class {
    constructor() {
      ((this.vol = 1), (this.b = {}), (this.l = {}), (this.g = {}));
    }
    async start() {
      if (this.c) {
        this.c.state != "running" && this.c.resume().catch(() => {});
        return;
      }
      let t = window.AudioContext || window.webkitAudioContext;
      if (t)
        try {
          let e = (this.c = new t());
          (e.resume?.().catch(() => {}),
            (this.m = e.createGain()),
            (this.m.gain.value = 0));
          let i = e.createDynamicsCompressor();
          (this.m.connect(i),
            i.connect(e.destination),
            await Promise.all(
              Object.entries(R_).map(async ([s, r]) => {
                this.b[s] = await new Promise((o, a) => {
                  e.decodeAudioData(U_(r), o, a)?.then?.(o, a);
                });
              }),
            ),
            this.noises(),
            this.ch("roll", "roll", 700),
            this.ch("hiss", "roll", 6000),
            this.ch("skid", "skid"),
            this.ch("wind", "wind"),
            this.ch("rain", "rain"),
            this.ch("storm", "storm"),
            (this.ready = !0),
            this.ready4(this.want || [soundOf(H.car, engNo(H.car))]));
        } catch {
          this.ready = !1;
        }
    }
    ch(t, e, i) {
      let s = this.c,
        r = s.createBufferSource(),
        o = s.createGain();
      ((r.buffer = this.b[e]),
        (r.loop = !0),
        (r.loopStart = 0.3),
        (r.loopEnd = 0.3 + yp[e]),
        (o.gain.value = 0));
      let a = r,
        l = { s: r, g: o };
      (i &&
        ((l.f = s.createBiquadFilter()),
        (l.f.type = "lowpass"),
        (l.f.frequency.value = i),
        r.connect(l.f),
        (a = l.f)),
        t == "near" &&
          s.createStereoPanner &&
          ((l.p = s.createStereoPanner()), a.connect(l.p), (a = l.p)),
        a.connect(o),
        o.connect(this.m),
        r.start(0, 0.3),
        (l.t0 = s.currentTime),
        (this.l[t] = l));
    }
    set(t, e, i, s, r) {
      let o = this.l[t],
        a = this.c.currentTime;
      (o.g.gain.setTargetAtTime(e, a, 0.06),
        i && o.s.playbackRate.setTargetAtTime(i, a, 0.05),
        s && o.f && o.f.frequency.setTargetAtTime(s, a, 0.08),
        o.p && r != null && o.p.pan.setTargetAtTime(r, a, 0.08));
    }
    // Шорох грунта под колёсами: ровный шум и редкие камешки.
    noises() {
      const n = Motor.SR * 4,
        d = new Float32Array(n),
        b = this.c.createBuffer(1, n, Motor.SR);
      let low = 0,
        stone = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        low += (w - low) * 0.12;
        Math.random() < 0.0011 && (stone = 0.35 + Math.random() * 0.5);
        stone *= 0.985;
        d[i] = low * 0.9 + w * stone * 0.4 + w * 0.05;
      }
      for (let i = 0; i < 6400; i++) {
        const k = i / 6400;
        d[n - 6400 + i] = d[n - 6400 + i] * (1 - k) + d[i + 3200] * k;
      }
      b.copyToChannel(d, 0);
      this.b.roll = b;
      yp.roll = (n - 9600) / Motor.SR - 0.2;
    }
    // Мотор считается в стороне от игры, чтобы не было рывка.
    lab() {
      if (this.work !== undefined) return this.work;
      this.work = null;
      this.jobs = new Map();
      try {
        const code =
            motorLab.toString() +
            ";const M=motorLab();let irs;onmessage=(e)=>{const d=e.data;irs||=M.pipes(d.ir);const c=M.CARS[d.id];const r=M.STEPS.map((f)=>[M.loop(c,M.rpmAt(c,f),1,irs),M.loop(c,M.rpmAt(c,f),.12,irs)]);postMessage({id:d.id,r,pop:c.pops?M.pop(c,irs):null})}",
          w = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
        w.onmessage = (e) => this.jobs.get(e.data.id)?.(e.data);
        w.onerror = () => {
          this.work = null;
          for (const f of this.jobs.values()) f(null);
        };
        this.work = w;
      } catch {}
      return this.work;
    }
    motor(id) {
      this.eng ||= {};
      return (this.eng[id] ||= (async () => {
        const e = Motor.CARS[id];
        let data = null;
        if (this.lab())
          data = await new Promise((r) => {
            this.jobs.set(id, r);
            this.work.postMessage({ id, ir: PIPES });
          });
        if (!data) {
          const irs = (this.irs ||= Motor.pipes(PIPES));
          data = { r: [], pop: null };
          for (const f of Motor.STEPS) {
            const pair = [];
            for (const load of [1, 0.12]) {
              pair.push(Motor.loop(e, Motor.rpmAt(e, f), load, irs));
              await new Promise((r) => setTimeout(r, 30));
            }
            data.r.push(pair);
          }
          e.pops && (data.pop = Motor.pop(e, irs));
        }
        const buf = (d) => {
          const b = this.c.createBuffer(1, d.length, Motor.SR);
          b.copyToChannel(d, 0);
          return b;
        };
        return { e, r: data.r.map((p) => p.map(buf)), pop: data.pop && buf(data.pop) };
      })());
    }
    // Голос одной машины: пять ступеней оборотов, каждая под газом и без газа.
    voice(slot, id) {
      this.v ||= {};
      const old = this.v[slot];
      if (old?.id === id) return old.on ? old : null;
      if (old) this.hush(old);
      const v = (this.v[slot] = { id, f: 0, L: 0, on: 0 });
      this.motor(id).then((m) => {
        if (this.v[slot] !== v) return;
        const c = this.c;
        v.m = m;
        v.g = c.createGain();
        v.g.gain.value = 0;
        v.lp = c.createBiquadFilter();
        v.lp.type = "lowpass";
        v.lp.frequency.value = 9000;
        v.lp.connect(v.g);
        let end = v.g;
        if (slot === "near" && c.createStereoPanner) {
          v.p = c.createStereoPanner();
          v.g.connect(v.p);
          end = v.p;
        }
        end.connect(this.m);
        v.s = m.r.map((pair) =>
          pair.map((b) => {
            const s = c.createBufferSource(),
              g = c.createGain();
            s.buffer = b;
            s.loop = !0;
            g.gain.value = 0;
            s.connect(g);
            g.connect(v.lp);
            s.start(0, Math.random() * b.duration);
            return { s, g };
          }),
        );
        v.on = 1;
      });
      return null;
    }
    hush(v) {
      if (!v.on) return;
      const t = this.c.currentTime;
      v.on = 0;
      v.g.gain.setTargetAtTime(0, t, 0.08);
      for (const p of v.s) for (const x of p) x.s.stop(t + 0.5);
    }
    drive(slot, car, vol, dt, pan, tone) {
      const v = this.voice(slot, car.eng ?? car.id);
      if (!v) return;
      const t = this.c.currentTime,
        e = v.m.e,
        gas = car.inp?.g && !car.inp?.b && !(car.shift > 0) ? 1 : 0,
        speed = Vr(Math.abs(car.vf) / car.C.top, 0, 1.1);
      let want = Vr(((car.rpm ?? 0.25 + speed * 0.75) - 0.22) / 0.78, 0, 1);
      speed < 0.03 && (want = gas ? 0.5 + 0.09 * Math.sin(t * 9) : 0);
      car.want != null && (want = car.want);
      car.gnd === !1 && gas && (want = Math.min(1.06, want + 0.22));
      car.boost && (want = Math.min(1.08, want + 0.05));
      v.f += (want - v.f) * (1 - Math.exp(-dt / (want > v.f ? 0.075 : 0.13)));
      const was = v.L;
      v.L += (gas - v.L) * (1 - Math.exp(-dt / 0.055));
      const S = Motor.STEPS;
      let k = 0;
      while (k < S.length - 2 && v.f > S[k + 1]) k++;
      const mix = Vr((v.f - S[k]) / (S[k + 1] - S[k]), 0, 1),
        rpm = Motor.rpmAt(e, v.f);
      for (let i = 0; i < S.length; i++) {
        const w = i === k ? Math.cos((mix * Math.PI) / 2) : i === k + 1 ? Math.sin((mix * Math.PI) / 2) : 0,
          r = rpm / Motor.rpmAt(e, S[i]);
        for (let q = 0; q < 2; q++) {
          const x = v.s[i][q],
            g = w * (q ? (1 - v.L) * 0.5 : v.L);
          if (g < 0.002 && !x.a) continue;
          x.a = g >= 0.002;
          x.g.gain.setTargetAtTime(g, t, 0.025);
          x.s.playbackRate.setTargetAtTime(r, t, 0.02);
        }
      }
      v.g.gain.setTargetAtTime(vol * (0.72 + 0.28 * v.f), t, 0.05);
      v.lp.frequency.setTargetAtTime(tone, t, 0.08);
      v.p && v.p.pan.setTargetAtTime(pan, t, 0.08);
      // Отпустил газ на высоких оборотах: пара тихих хлопков в трубе.
      if (slot === "me" && v.m.pop && was > 0.75 && v.L <= 0.75 && v.f > 0.62 && t - (v.pt || 0) > 1.4) {
        v.pt = t;
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const s = this.c.createBufferSource(),
            g = this.c.createGain();
          s.buffer = v.m.pop;
          s.playbackRate.value = 0.8 + Math.random() * 0.4;
          g.gain.value = (0.1 + Math.random() * 0.14) * e.pops;
          s.connect(g);
          g.connect(this.m);
          s.start(t + 0.06 + i * 0.09 + Math.random() * 0.06);
        }
      }
    }
    rev(id) {
      this.ready && (this.rv = { id, at: this.c.currentTime });
    }
    // Моторы участников готовятся заранее, под заставкой.
    ready4(ids) {
      if (this.c) for (const id of new Set(ids)) this.motor(id);
      else this.want = ids;
    }
    frame(t, e, i, s, r) {
      if (!this.ready) return;
      const now = this.c.currentTime,
        dt = Vr(now - (this.at || now), 0.001, 0.1);
      this.at = now;
      let o = [0, 0.4, 0.8, 1.2][this.vol] * (window.__duck ?? 1);
      if (!t && this.rv && o && !document.hidden) {
        // В меню выбранная машина коротко газует, чтобы услышать её мотор.
        const q = now - this.rv.at;
        if (!this.voice("me", this.rv.id)) this.rv.at = now;
        else if (q < 1.7) {
          this.drive(
            "me",
            { id: this.rv.id, vf: 0, C: { top: 1 }, inp: { g: q < 0.6 ? 1 : 0 }, want: q < 0.6 ? 0.72 : 0 },
            0.8, dt, 0, 9000,
          );
          this.v.near?.on && this.v.near.g.gain.setTargetAtTime(0, now, 0.05);
          for (const k of ["roll", "hiss", "wind", "skid", "rain", "storm"]) this.set(k, 0);
          this.m.gain.setTargetAtTime(q > 1.2 ? 0 : o * 0.7, now, q > 1.2 ? 0.15 : 0.03);
          return;
        } else this.rv = null;
      }
      t && (this.rv = null);
      if (
        (this.m.gain.setTargetAtTime(t ? o : 0, now, 0.12),
        !t || !o)
      )
        return;
      let a = Vr(Math.abs(e.vf) / 40, 0, 1.2);
      const cabin = H.view ? 1 : 0;
      this.drive("me", e, 0.85, dt, 0, cabin ? 2600 : 11000);
      this.turbo((e.C.tu || 0) / 0.13, e.tb || 0);
      let c = null,
        h = 60;
      for (let u of i) {
        let d = Math.hypot(u.x - e.x, u.z - e.z);
        // нынешний сосед чуть важнее, иначе голоса скачут
        u === this.pal && (d -= 6);
        d < h && !u.out && !u.left && ((h = d), (c = u));
      }
      this.pal = c;
      if (c) {
        let u = c.x - e.x,
          d = c.z - e.z,
          f = (-u * Math.cos(e.yaw) + d * Math.sin(e.yaw)) / Math.max(h, 1);
        h = Math.max(h, 0);
        this.drive("near", c, 0.5 / (1 + h * h * 0.01), dt, Vr(f * 0.7, -0.7, 0.7), cabin ? 1800 : 6500 - h * 70);
      } else this.v?.near?.on && this.v.near.g.gain.setTargetAtTime(0, now, 0.1);
      const wet = s == 1 || s == 2;
      (this.set(
        "skid",
        e.gnd && e.slide > 3
          ? Vr((e.slide - 3) * 0.022, 0, 0.11) * (wet ? 0.4 : 1)
          : 0,
        0.85 + Vr(e.slide * 0.02, 0, 0.3),
      ),
        this.set("roll", e.gnd ? Math.min(0.3, a * 0.34) * (wet ? 0.6 : 1) : 0, 0.7 + a * 0.5, 350 + a * 1500),
        this.set("hiss", e.boost ? 0.2 : 0, 2.6, 7000),
        this.set(
          "wind",
          a * a * 0.13 + (e.air > 0.2 ? 0.1 : 0),
          0.9 + a * 0.25,
        ),
        this.set("rain", s == 1 ? 0.45 : 0),
        this.set("storm", s == 2 ? 0.7 : 0));
    }
    tap(strong) {
      if (!this.ready || !this.vol) return;
      const c = this.c,
        o = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime;
      o.type = "sine";
      o.frequency.setValueAtTime(strong ? 330 : 520, t);
      o.frequency.setValueAtTime(strong ? 495 : 520, t + 0.07);
      g.gain.setValueAtTime([0, 0.02, 0.04, 0.06][this.vol] * (strong ? 0.8 : 1), t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + (strong ? 0.2 : 0.08));
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + 0.22);
    }
    turbo(level, spin) {
      const c = this.c;
      if (!this.tw) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = "sine";
        g.gain.value = 0;
        o.connect(g);
        g.connect(this.m);
        o.start();
        this.tw = { o, g, was: 0 };
      }
      const w = this.tw;
      w.o.frequency.setTargetAtTime(1500 + spin * 4300, c.currentTime, 0.05);
      w.g.gain.setTargetAtTime(level * spin * spin * 0.007, c.currentTime, 0.06);
      if (level && w.was > 0.7 && spin < w.was - 0.05 && c.currentTime - (w.at || 0) > 0.9) {
        // Сброс давления: короткое «пшш».
        w.at = c.currentTime;
        const src = c.createBufferSource(),
          f = c.createBiquadFilter(),
          g = c.createGain();
        src.buffer = this.b.wind;
        src.playbackRate.value = 2.2;
        f.type = "highpass";
        f.frequency.value = 2400;
        g.gain.setValueAtTime(0.1 + level * 0.16, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.32);
        src.connect(f);
        f.connect(g);
        g.connect(this.m);
        src.start(0, 1 + Math.random() * 4, 0.35);
      }
      w.was = spin;
    }
    hit(t) {
      if (!this.ready || !this.vol || t < 2.5) return;
      let e = this.c.currentTime;
      if (e - (this.ht || 0) < 0.11) return;
      this.ht = e;
      let i = this.c.createBufferSource(),
        s = this.c.createGain();
      ((i.buffer = this.b[t > 11 ? "hit3" : t > 6 ? "hit1" : "hit2"]),
        (i.playbackRate.value = 0.85 + Math.random() * 0.3),
        (s.gain.value = Vr(t * 0.045, 0.1, 0.75)),
        i.connect(s),
        s.connect(this.m),
        i.start());
    }
    stormPos() {
      let t = this.l.storm;
      return this.ready && t ? (this.c.currentTime - t.t0) % yp.storm : -1;
    }
  };
var Rl = class {
  constructor(t = 0.1, e = 6) {
    ((this.maxEdgeLength = t), (this.maxIterations = e));
  }
  modify(t) {
    t.index !== null && (t = t.toNonIndexed());
    let e = this.maxIterations,
      i = this.maxEdgeLength * this.maxEdgeLength,
      s = new D(),
      r = new D(),
      o = new D(),
      a = new D(),
      l = [s, r, o, a],
      c = new D(),
      h = new D(),
      u = new D(),
      d = new D(),
      f = [c, h, u, d],
      g = new Bt(),
      y = new Bt(),
      m = new Bt(),
      p = new Bt(),
      _ = [g, y, m, p],
      x = new pt(),
      v = new pt(),
      A = new pt(),
      S = new pt(),
      C = [x, v, A, S],
      U = new pt(),
      T = new pt(),
      b = new pt(),
      w = new pt(),
      k = [U, T, b, w],
      N = t.attributes,
      z = N.normal !== void 0,
      q = N.color !== void 0,
      G = N.uv !== void 0,
      rt = N.uv1 !== void 0,
      J = N.position.array,
      et = z ? N.normal.array : null,
      it = q ? N.color.array : null,
      ut = G ? N.uv.array : null,
      _t = rt ? N.uv1.array : null,
      bt = J,
      Z = et,
      st = it,
      xt = ut,
      dt = _t,
      wt = 0,
      It = !0;
    function Ut(tt, lt, L) {
      let At = l[tt],
        ct = l[lt],
        B = l[L];
      if (
        (bt.push(At.x, At.y, At.z),
        bt.push(ct.x, ct.y, ct.z),
        bt.push(B.x, B.y, B.z),
        z)
      ) {
        let P = f[tt],
          Q = f[lt],
          Y = f[L];
        (Z.push(P.x, P.y, P.z), Z.push(Q.x, Q.y, Q.z), Z.push(Y.x, Y.y, Y.z));
      }
      if (q) {
        let P = _[tt],
          Q = _[lt],
          Y = _[L];
        (st.push(P.r, P.g, P.b),
          st.push(Q.r, Q.g, Q.b),
          st.push(Y.r, Y.g, Y.b));
      }
      if (G) {
        let P = C[tt],
          Q = C[lt],
          Y = C[L];
        (xt.push(P.x, P.y), xt.push(Q.x, Q.y), xt.push(Y.x, Y.y));
      }
      if (rt) {
        let P = k[tt],
          Q = k[lt],
          Y = k[L];
        (dt.push(P.x, P.y), dt.push(Q.x, Q.y), dt.push(Y.x, Y.y));
      }
    }
    for (; It && wt < e;) {
      (wt++,
        (It = !1),
        (J = bt),
        (bt = []),
        z && ((et = Z), (Z = [])),
        q && ((it = st), (st = [])),
        G && ((ut = xt), (xt = [])),
        rt && ((_t = dt), (dt = [])));
      for (let tt = 0, lt = 0, L = J.length; tt < L; tt += 9, lt += 6) {
        (s.fromArray(J, tt + 0),
          r.fromArray(J, tt + 3),
          o.fromArray(J, tt + 6),
          z &&
            (c.fromArray(et, tt + 0),
            h.fromArray(et, tt + 3),
            u.fromArray(et, tt + 6)),
          q &&
            (g.fromArray(it, tt + 0),
            y.fromArray(it, tt + 3),
            m.fromArray(it, tt + 6)),
          G &&
            (x.fromArray(ut, lt + 0),
            v.fromArray(ut, lt + 2),
            A.fromArray(ut, lt + 4)),
          rt &&
            (U.fromArray(_t, lt + 0),
            T.fromArray(_t, lt + 2),
            b.fromArray(_t, lt + 4)));
        let At = s.distanceToSquared(r),
          ct = r.distanceToSquared(o),
          B = s.distanceToSquared(o);
        At > i || ct > i || B > i
          ? ((It = !0),
            At >= ct && At >= B
              ? (a.lerpVectors(s, r, 0.5),
                z && d.lerpVectors(c, h, 0.5),
                q && p.lerpColors(g, y, 0.5),
                G && S.lerpVectors(x, v, 0.5),
                rt && w.lerpVectors(U, T, 0.5),
                Ut(0, 3, 2),
                Ut(3, 1, 2))
              : ct >= At && ct >= B
                ? (a.lerpVectors(r, o, 0.5),
                  z && d.lerpVectors(h, u, 0.5),
                  q && p.lerpColors(y, m, 0.5),
                  G && S.lerpVectors(v, A, 0.5),
                  rt && w.lerpVectors(T, b, 0.5),
                  Ut(0, 1, 3),
                  Ut(3, 2, 0))
                : (a.lerpVectors(s, o, 0.5),
                  z && d.lerpVectors(c, u, 0.5),
                  q && p.lerpColors(g, m, 0.5),
                  G && S.lerpVectors(x, A, 0.5),
                  rt && w.lerpVectors(U, b, 0.5),
                  Ut(0, 1, 3),
                  Ut(3, 1, 2)))
          : Ut(0, 1, 2);
      }
    }
    let Gt = new Ce();
    return (
      Gt.setAttribute("position", new se(bt, 3)),
      z && Gt.setAttribute("normal", new se(Z, 3)),
      q && Gt.setAttribute("color", new se(st, 3)),
      G && Gt.setAttribute("uv", new se(xt, 2)),
      rt && Gt.setAttribute("uv1", new se(dt, 2)),
      Gt
    );
  }
};
var Qe = [
    {
      id: 0,
      k: 0,
      name: "\u0411\u0430\u0440\u0441",
      perk: "Удача: доход за заезд на 15% выше",
      note: "\u0420\u043E\u0432\u043D\u044B\u0439 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440",
      cost: 0,
      top: 37,
      acc: 12.5,
      grip: 7.4,
      steer: 1,
      off: 0.74,
      wr: 0.47,
      wb: 1.36,
      w: 0.84,
      m: 1,
    },
    {
      id: 1,
      k: 1,
      name: "\u0411\u0443\u0440\u0430\u043D",
      perk: "\u0412\u0435\u0437\u0434\u0435\u0445\u043E\u0434: \u0442\u0440\u0430\u0432\u0430 \u043D\u0435 \u0442\u043E\u0440\u043C\u043E\u0437\u0438\u0442, \u0432\u043E\u0434\u0430 \u043F\u043E\u0447\u0442\u0438 \u043D\u0435 \u0441\u0442\u0440\u0430\u0448\u043D\u0430",
      note: "\u0415\u0434\u0435\u0442 \u0442\u0430\u043C, \u0433\u0434\u0435 \u043D\u0435\u0442 \u0434\u043E\u0440\u043E\u0433\u0438",
      cost: 800,
      top: 37,
      acc: 12.6,
      grip: 7.8,
      steer: 0.96,
      off: 0.9,
      wr: 0.55,
      wb: 1.62,
      w: 0.9,
      m: 1.2,
    },
    {
      id: 2,
      k: 2,
      name: "\u0421\u0442\u0440\u0438\u0436",
      perk: "\u041F\u0440\u044B\u0433\u0443\u043D: \u0432 \u043F\u043E\u043B\u0451\u0442\u0435 \u043D\u0438\u0442\u0440\u043E \u043A\u043E\u043F\u0438\u0442\u0441\u044F \u0432\u0442\u0440\u043E\u0435 \u0431\u044B\u0441\u0442\u0440\u0435\u0435",
      note: "\u0411\u044B\u0441\u0442\u0440\u044B\u0439 \u0438 \u043D\u0435\u0440\u0432\u043D\u044B\u0439",
      cost: 2e3,
      top: 39.5,
      acc: 14,
      grip: 7.2,
      steer: 1.12,
      off: 0.7,
      wr: 0.48,
      wb: 1.38,
      w: 0.95,
      m: 0.8,
    },
    {
      id: 3,
      k: 3,
      name: "\u041C\u043E\u043B\u043D\u0438\u044F",
      perk: "\u0417\u0430\u043D\u043E\u0441: \u043D\u0438\u0442\u0440\u043E \u043E\u0442 \u0437\u0430\u043D\u043E\u0441\u0430 \u0432\u0434\u0432\u043E\u0435 \u0431\u044B\u0441\u0442\u0440\u0435\u0435, \u043E\u0447\u043A\u0438 \u0437\u0430 \u0434\u0440\u0438\u0444\u0442 +25%",
      note: "\u0420\u0430\u043B\u043B\u0438\u0439\u043D\u0430\u044F, \u0446\u0435\u043F\u043A\u0430\u044F \u043D\u0430 \u0434\u043E\u0440\u043E\u0433\u0435",
      cost: 4e3,
      top: 41.5,
      acc: 15,
      grip: 8.4,
      steer: 1.1,
      off: 0.68,
      wr: 0.4,
      wb: 1.3,
      w: 0.84,
      m: 0.9,
    },
    {
      id: 4,
      k: 1,
      name: "\u041C\u0435\u0434\u0432\u0435\u0434\u044C",
      perk: "\u0422\u0430\u0440\u0430\u043D: \u0443\u0434\u0430\u0440\u044B \u043F\u043E\u0447\u0442\u0438 \u043D\u0435 \u0441\u0431\u0438\u0432\u0430\u044E\u0442 \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C",
      note: "\u041E\u0433\u0440\u043E\u043C\u043D\u044B\u0435 \u043A\u043E\u043B\u0451\u0441\u0430, \u0432\u0441\u0435\u0445 \u0442\u043E\u043B\u043A\u0430\u0435\u0442",
      cost: 7e3,
      top: 41,
      acc: 15.6,
      grip: 7.9,
      steer: 0.98,
      off: 0.97,
      wr: 0.86,
      wb: 1.72,
      w: 1.2,
      lift: 0.62,
      m: 2.2,
    },
    {
      id: 5,
      k: 1,
      name: "\u0422\u0438\u0442\u0430\u043D",
      perk: "\u0414\u0432\u043E\u0439\u043D\u043E\u0435 \u043D\u0438\u0442\u0440\u043E: \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u0432\u0434\u0432\u043E\u0435 \u0434\u043E\u043B\u044C\u0448\u0435",
      note: "\u0428\u0435\u0441\u0442\u044C \u043A\u043E\u043B\u0451\u0441, \u0441\u0430\u043C\u044B\u0439 \u0441\u0438\u043B\u044C\u043D\u044B\u0439",
      cost: 12e3,
      top: 42.5,
      acc: 16.7,
      grip: 8.6,
      steer: 1.02,
      off: 0.96,
      wr: 0.62,
      wb: 1.72,
      w: 1.1,
      lift: 0.34,
      m: 2.6,
      six: 1,
    },
    {
      id: 6,
      k: 3,
      name: "Искра",
      perk: "Простая: починка вдвое дешевле",
      note: "Дорожный хэтчбек, лёгкий и юркий",
      cost: 1500,
      top: 38,
      acc: 13.2,
      grip: 7.9,
      steer: 1.12,
      off: 0.68,
      wr: 0.35,
      wb: 1.28,
      w: 0.79,
      m: 0.85,
      road: 1,
    },
    {
      id: 7,
      k: 3,
      name: "Путник",
      perk: "Крепкий кузов: повреждений вдвое меньше",
      note: "Дорожный седан, спокойный и надёжный",
      cost: 3000,
      top: 39.5,
      acc: 13.4,
      grip: 8.1,
      steer: 1.02,
      off: 0.7,
      wr: 0.355,
      wb: 1.38,
      w: 0.81,
      m: 1.1,
      road: 1,
    },
    {
      id: 8,
      k: 3,
      name: "Гром",
      perk: "Рывок: с места до 50 км/ч разгон на четверть сильнее",
      note: "Мощное купе, любит прямые",
      cost: 5500,
      top: 42.8,
      acc: 16.4,
      grip: 7.3,
      steer: 1,
      off: 0.64,
      wr: 0.37,
      wb: 1.42,
      w: 0.85,
      m: 1.15,
      road: 1,
    },
    {
      id: 9,
      k: 3,
      name: "Вихрь",
      perk: "Охотник: в потоке за соперником разгоняется вдвое лучше",
      note: "Спорткар, цепкий и острый",
      cost: 10000,
      top: 44,
      acc: 16.2,
      grip: 9,
      steer: 1.12,
      off: 0.62,
      wr: 0.355,
      wb: 1.32,
      w: 0.84,
      m: 0.85,
      road: 1,
    },
    {
      id: 10,
      k: 3,
      name: "Комета",
      perk: "Прижим: чем выше скорость, тем лучше держит дорогу",
      note: "Суперкар с мотором посередине",
      cost: 0,
      top: 47,
      acc: 18,
      grip: 9.2,
      steer: 1.08,
      off: 0.6,
      wr: 0.36,
      wb: 1.36,
      w: 0.89,
      m: 0.85,
      road: 1,
    },
    {
      id: 11,
      k: 3,
      name: "Сапсан",
      perk: "Форсаж: нитро бьёт на 15% сильнее",
      note: "Гиперкар, самый быстрый в гараже",
      cost: 24000,
      top: 48.5,
      acc: 18.8,
      grip: 9.5,
      steer: 1.1,
      off: 0.58,
      wr: 0.36,
      wb: 1.41,
      w: 0.88,
      m: 0.85,
      road: 1,
      snd: 14,
      nx: 1.15,
    },
    {
      id: 12,
      k: 3,
      name: "Орлан",
      perk: "Мягкий ход: прыжки и кочки почти не сбивают",
      note: "Большой седан, тихий и мощный",
      cost: 9000,
      top: 43,
      acc: 14.8,
      grip: 8.7,
      steer: 0.96,
      off: 0.72,
      wr: 0.37,
      wb: 1.6,
      w: 0.86,
      m: 1.45,
      road: 1,
      snd: 15,
      ld: 0.7,
    },
    {
      id: 13,
      k: 3,
      name: "Кочевник",
      perk: "Большой кузов: за заказы платят на 15% больше",
      note: "Фургон для дальних дорог",
      cost: 500,
      top: 36.5,
      acc: 12.4,
      grip: 7.6,
      steer: 0.98,
      off: 0.78,
      wr: 0.37,
      wb: 1.45,
      w: 0.84,
      m: 1.5,
      road: 1,
      snd: 16,
      cargo: 1.15,
    },
  ],
  // Ступени прокачки: название, что даёт, множитель цены.
  Tp = [
    ["Мотор", "Скорость и разгон", 1],
    ["Шины", "Держит в поворотах", 0.9],
    ["Подвеска", "Бездорожье и мягкие прыжки", 0.8],
    ["Нитро", "Сильнее и дольше", 0.9],
    ["Турбо", "Тяга на высоких оборотах, нужен мотор 2", 1.15],
    ["Коробка", "Быстрее переключает передачи", 0.7],
    ["Тормоза", "Короче тормозной путь", 0.6],
    ["Облегчение", "Разгон, руль и тормоза", 1],
  ],
  $r = [300, 600, 1e3, 1600, 2400],
  upCost = (kind, level) =>
    Math.round(($r[level] * Tp[kind][2]) / 10) * 10,
  STAGES = ["Заводская", "Уличная", "Спортивная", "Гоночная", "Чемпионская", "Предельная"],
  wu = (n, t) => {
    let e = [...(t || []), 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8);
    return {
      ...n,
      pk: n.id,
      // 1.045 и 1.06 возвращают прежнее время круга после правки поворотов
      top: n.top * 1.045 * (1 + 0.016 * e[0] + 0.007 * e[4]),
      acc: n.acc * 1.06 * (1 + 0.034 * e[0]) * (1 + 0.013 * e[7]),
      grip: n.grip * (1 + 0.037 * e[1]) * (1 + 0.006 * e[7]),
      off: Math.min(0.98, n.off + 0.026 * e[2] + 0.004 * e[1]),
      steer: n.steer * (1 + 0.01 * e[7]),
      land: (1 - 0.12 * e[2]) * (n.ld || 1),
      stiff: 1 - 0.06 * e[2],
      nd: 0.3 * (1 - 0.09 * e[3]),
      np: 8 * (1 + 0.09 * e[3]) * (n.nx || 1),
      tu: 0.026 * e[4],
      shiftT: 0.17 - 0.022 * e[5],
      brk: 1 + 0.06 * e[6] + 0.012 * e[7],
      m: n.m * (1 - 0.025 * e[7]),
    };
  },
  // Равные машины: одинаковые мощность, сцепление и вес, без особых умений.
  evenSpec = (C) => ({
    ...C,
    pk: -1,
    top: 45,
    acc: 17,
    grip: 8.8,
    steer: 1.06,
    off: 0.84,
    land: 0.7,
    stiff: 0.85,
    nd: 0.25,
    np: 9.5,
    tu: 0.05,
    shiftT: 0.12,
    brk: 1.15,
    m: 1,
  }),
  // Сила машины одним числом: по нему подбираются соперники.
  rating = (C) =>
    Math.round(
      (C.top - 34) * 14 +
        (C.acc * (1 + C.tu * 0.7) - 11) * 22 +
        (C.grip - 6) * 36 +
        C.off * 110 +
        (C.brk - 1) * 120 +
        (0.17 - C.shiftT) * 260 +
        (0.3 - C.nd) * 160,
    ),
  classOf = (r) => (r < 330 ? "D" : r < 450 ? "C" : r < 590 ? "B" : r < 750 ? "A" : "S"),
  Au = [
    [
      "\u0414\u0438\u0441\u043A\u0438",
      [
        "\u0428\u0435\u0441\u0442\u044C \u0441\u043F\u0438\u0446",
        "\u0427\u0430\u0441\u0442\u044B\u0435 \u0441\u043F\u0438\u0446\u044B",
        "\u0422\u0430\u0440\u0435\u043B\u043A\u0430",
        "\u0411\u0440\u043E\u043D\u0437\u0430",
        "Пять лучей",
        "Сетка",
        "Двойные спицы",
        "Турбина",
      ],
      350,
    ],
    [
      "\u041D\u0430\u043A\u043B\u0435\u0439\u043A\u0438",
      [
        "\u041D\u0435\u0442",
        "\u041F\u043E\u043B\u043E\u0441\u044B",
        "\u0412\u043E\u043B\u043D\u0430",
        "\u0428\u0430\u0448\u043A\u0438",
        "\u041F\u043B\u0430\u043C\u044F",
        "\u041A\u0430\u043C\u0443\u0444\u043B\u044F\u0436",
        "Молния",
        "Соты",
        "Переход цвета",
        "Брызги",
        "Тонкие линии",
      ],
      300,
    ],
    [
      "\u041E\u0431\u0432\u0435\u0441",
      [
        "\u041D\u0435\u0442",
        "\u0421\u043F\u043E\u0439\u043B\u0435\u0440",
        "\u0412\u043E\u0437\u0434\u0443\u0445\u043E\u0437\u0430\u0431\u043E\u0440\u043D\u0438\u043A",
        "\u0412\u0441\u0451 \u0441\u0440\u0430\u0437\u0443",
      ],
      500,
    ],
    [
      "\u041D\u0435\u043E\u043D",
      [
        "\u041D\u0435\u0442",
        "\u0413\u043E\u043B\u0443\u0431\u043E\u0439",
        "\u0420\u043E\u0437\u043E\u0432\u044B\u0439",
        "\u0417\u0435\u043B\u0451\u043D\u044B\u0439",
        "\u0416\u0451\u043B\u0442\u044B\u0439",
        "\u0424\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u044B\u0439",
        "Красный",
        "Белый",
        "Оранжевый",
        "Радуга",
      ],
      600,
    ],
    [
      "\u041A\u0440\u0430\u0441\u043A\u0430",
      [
        "\u0413\u043B\u044F\u043D\u0435\u0446",
        "\u041C\u0430\u0442\u043E\u0432\u0430\u044F",
        "\u041C\u0435\u0442\u0430\u043B\u043B\u0438\u043A",
        "Хамелеон",
        "Хром",
      ],
      400,
    ],
    ["Кузов", ["Заводской", "Хэтчбек", "Седан", "Универсал", "Купе", "Пикап", "Кабриолет"], 1500],
    ["Передний бампер", ["Заводской", "Спорт", "Силовой", "Гоночный"], 500],
    ["Капот", ["Гладкий", "С ноздрями", "С горбом", "Карбоновый", "Нагнетатель"], 450],
    ["Антикрыло", ["Заводское", "Губа", "Спортивное", "Гоночное", "Двойное", "Утиный хвост"], 600],
    ["Крылья", ["Обычные", "Широкие"], 800],
    ["Посадка", ["Обычная", "Низкая", "Высокая"], 300],
    ["Стёкла", ["Светлые", "Тонированные", "Чёрные"], 200],
    ["Свет фар", ["Тёплый", "Белый", "Жёлтый", "Голубой", "Розовый", "Зелёный"], 200],
    ["Цвет дисков", ["Заводской", "Чёрный", "Белый", "Красный", "Золотой", "В цвет кузова", "Синий", "Розовый", "Зелёный", "Хром"], 250],
    ["Выхлоп", ["Заводской", "Двойной", "По центру", "Боковой", "Четыре по центру"], 300],
    ["Крыша", ["В цвет кузова", "Чёрная", "Белая"], 350],
    // 16 и дальше: внешний тюнинг версии 24
    ["Цвет наклеек", ["Сам", "Белый", "Чёрный", "Красный", "Золотой", "Голубой", "Зелёный", "Розовый"], 150],
    ["Пороги", ["Заводские", "Спортивные", "С подсветкой"], 350],
    ["Диффузор", ["Нет", "Спортивный", "Гоночный"], 400],
    ["На крыше", ["Заводская", "Плавник", "Воздухозаборник", "Фары"], 300],
    ["Суппорты", ["Красные", "Жёлтые", "Синие", "Зелёные", "Чёрные"], 200],
    ["Огонь нитро", ["Оранжевый", "Голубой", "Зелёный", "Фиолетовый", "Розовый"], 300],
    ["Дым шин", ["Белый", "Чёрный", "Красный", "Голубой", "Розовый", "Зелёный"], 250],
    ["Задние фонари", ["Заводские", "Тёмные", "Яркие"], 200],
    ["Парашют", ["Нет", "Красный", "Синий", "Шашки"], 700],
    ["Подсветка дисков", ["Нет", "Голубая", "Красная", "Зелёная", "Фиолетовая"], 450],
  ],
  Ru = ["#000", "#19d3ff", "#ff2bd6", "#5dff3a", "#ffb020", "#8a5bff", "#ff2a1c", "#eef4ff", "#ff7a14", "#ff2bd6"],
  STICK = [null, "#f3f1ea", "#101416", "#d6201a", "#e0a526", "#2aa9ee", "#35c24a", "#f24fb0"],
  CALIP = ["#c8281c", "#f0b414", "#1f63d8", "#27ae4a", "#15181a"],
  FLAMES = ["#ffa028", "#3aa8ff", "#4dff5c", "#a866ff", "#ff5fb8"],
  SMOKE = ["#e6e6e2", "#26282a", "#d8574a", "#6fc1ee", "#f08cc4", "#74d488"],
  RIMGLOW = [null, "#19d3ff", "#ff2a1c", "#4dff5c", "#9a5bff"],
  Go = (n) =>
    Au.map((t, e) =>
      Array.isArray(n) &&
      Number.isInteger(n[e]) &&
      n[e] >= 0 &&
      n[e] < t[1].length
        ? n[e]
        : 0,
    ),
  $o = [
    {
      n: "\u0420\u0443\u0441\u0442\u0430\u043C",
      t: "\u0442\u0430\u0440\u0430\u043D\u0438\u0442",
      agg: 0.9,
      def: 0.2,
      err: 0.35,
      ps: 0.5,
    },
    {
      n: "\u0418\u043B\u044C\u044F\u0441",
      t: "\u0435\u0434\u0435\u0442 \u0447\u0438\u0441\u0442\u043E",
      agg: 0,
      def: 0.1,
      err: 0.08,
      ps: 1,
    },
    {
      n: "\u0422\u0438\u043C\u0443\u0440",
      t: "\u043D\u0435 \u043F\u0440\u043E\u043F\u0443\u0441\u043A\u0430\u0435\u0442",
      agg: 0.2,
      def: 0.95,
      err: 0.25,
      ps: 0.5,
    },
    {
      n: "\u0410\u0440\u0441\u0435\u043D",
      t: "\u0440\u0438\u0441\u043A\u0443\u0435\u0442",
      agg: 0.45,
      def: 0.1,
      err: 0.9,
      ps: 1,
    },
    {
      n: "\u0414\u0430\u043C\u0438\u0440",
      t: "\u0431\u0435\u0440\u0435\u0436\u0451\u0442 \u043D\u0438\u0442\u0440\u043E",
      agg: 0.1,
      def: 0.3,
      err: 0.2,
      ps: 0.8,
      nit: 1,
    },
  ],
  Uu = { own: null, none: null },
  Xr = ["#d8421c", "#e9a90f", "#1f6b52", "#2a5f9e", "#e8e6df", "#23282c", "#8c1220", "#e2661a", "#6b7f2a", "#1a9aa8", "#5b3a9c", "#9aa3aa"],
  Li = (n) => {
    let t = n.index ? n.toNonIndexed() : n;
    return (t.deleteAttribute("uv"), t);
  },
  mt = (n, t, e, i, s, r, o = 0) =>
    new Ze(n, t, e).rotateX(o).translate(i, s, r),
  Vo = 0,
  $t = (n, t, e = 0.035) => {
    let i = new D(...n),
      s = new D(...t),
      r = s.clone().sub(i),
      o = new Jt(e, e, r.length(), Vo ? 4 : 7, 1, !!Vo);
    return (
      o.applyQuaternion(
        new wn().setFromUnitVectors(new D(0, 1, 0), r.normalize()),
      ),
      o.translate((i.x + s.x) / 2, (i.y + s.y) / 2, (i.z + s.z) / 2)
    );
  };
function Wn(n, t, e = 0.06, i) {
  let s = new Bo(),
    r = 1;
  for (let o of n)
    (o.length == 4
      ? s.absarc(o[0], o[1], o[2], Math.PI, 0, !0)
      : r
        ? s.moveTo(o[0], o[1])
        : s.lineTo(o[0], o[1]),
      (r = 0));
  return (
    s.closePath(),
    new fl(s, {
      depth: t - e * 2,
      bevelEnabled: !0,
      bevelSize: e,
      bevelThickness: e,
      bevelSegments: Vo ? 2 : 5,
      curveSegments: Vo ? 12 : 28,
    })
      .translate(0, 0, -(t - e * 2) / 2)
      .rotateY(-Math.PI / 2)
  );
}
var Rn = {};
function C_() {
  if (Rn.dark) return Rn;
  let n = (t, e, i, s) =>
    Fn(
      new ye(t),
      (r) => {
        ((r.vertexShader = r.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
varying vec3 vO;`,
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
vO=position;`,
          )),
          (r.fragmentShader = r.fragmentShader
            .replace(
              "#include <common>",
              `#include <common>
varying vec3 vO;float mr,mm;` + Or,
            )
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
 {float a=vN(vO*7.),b=vN(vO*31.),c=vN(vO*vec3(9.,70.,9.));float w=smoothstep(${i},a*.6+b*.4);mr=(b-.5)*.3+(c-.5)*.16;mm=w;diffuseColor.rgb*=.82+.36*b;${s}}`,
            )
            .replace(
              "#include <roughnessmap_fragment>",
              `#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+mr,.08,1.);`,
            )
            .replace(
              "#include <normal_fragment_maps>",
              `#include <normal_fragment_maps>
normal=normalize(normal+(vec3(vN(vO*44.),vN(vO*44.+5.),vN(vO*44.+9.))-.5)*.13);`,
            )));
      },
      e,
    );
  return (
    (Rn.dark = n(
      { color: "#17191b", roughness: 0.56, metalness: 0.25 },
      "mdark",
      ".74,.84",
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.37,.38),w*.22);float ru=smoothstep(.6,.86,vN(vO*6.+9.)*.62+vN(vO*27.)*.38)*(1.-smoothstep(.3,.75,vO.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.075,.045),ru*.6);mr+=ru*.3+.06;",
    )),
    (Rn.chrome = n(
      { color: "#c9ced1", roughness: 0.2, metalness: 1 },
      "mchr",
      ".7,.8",
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.24,.18),w*.5);mr+=w*.3;",
    )),
    (Rn.brass = n(
      { color: "#b98a3a", roughness: 0.3, metalness: 0.95 },
      "mbr",
      ".6,.75",
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.1,.04),w*.7);",
    )),
    (Rn.glass = Fn(
      new ye({ color: "#0b1216", roughness: 0.06, metalness: 0.75 }),
    )),
    (Rn.rub = Fn(new ye({ color: "#101112", roughness: 0.88 }))),
    (Rn.seat = Fn(new ye({ color: "#3b3631", roughness: 0.9 }))),
    (Rn.amber = Fn(
      new ye({
        color: "#ff8a1c",
        emissive: "#ff6a00",
        emissiveIntensity: 0.35,
        roughness: 0.3,
      }),
    )),
    (Rn.calip = Fn(new ye({ color: "#c8281c", roughness: 0.4 }))),
    (Rn.light = Fn(
      new ye({
        color: "#fff6df",
        emissive: "#ffeec2",
        emissiveIntensity: 0.75,
        roughness: 0.2,
      }),
    )),
    (Rn.gloss = Fn(
      new dl({ color: "#07080a", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
    )),
    (Rn.white = Fn(
      new dl({ color: "#e8eae8", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }),
    )),
    [
      ["#f2f7ff", "#dfeaff"],
      ["#ffe9a8", "#ffb826"],
      ["#d9e9ff", "#6fb0ff"],
      ["#ffe0f2", "#ff62b8"],
      ["#e2ffe6", "#52f07a"],
    ].forEach(([color, emissive], i) => {
      Rn["light" + (i + 1)] = Fn(
        new ye({ color, emissive, emissiveIntensity: 0.8, roughness: 0.2 }),
      );
    }),
    (Rn.steel = n(
      { color: "#b3b9bd", roughness: 0.3, metalness: 0.92 },
      "mst",
      ".64,.74",
      "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.24),w*.35);mr+=w*.2;",
    )),
    (Rn.suit = Fn(new ye({ color: "#2f3b46", roughness: 0.92 }))),
    (Rn.helmet = Fn(
      new dl({
        color: "#e9e6dd",
        roughness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
    )),
    // Диски из металла, резина матовая: различаем по светлоте вершин.
    (Rn.wheel = Fn(
      new ye({ vertexColors: !0, roughness: 0.86, metalness: 0 }),
      (r) => {
        r.vertexShader = r.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vO;",
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvO=position;",
          );
        r.fragmentShader = r.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vO;float rimK;" + Or,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
{float lum=dot(vColor,vec3(.33));rimK=smoothstep(.1,.16,lum);float a=vN(vO*11.),b=vN(vO*47.);
 float dust=(1.-rimK)*smoothstep(.35,.8,a*.6+b*.4);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.09,.066),dust*.42);
 diffuseColor.rgb*=mix(1.,.72+.36*a,rimK);}`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            "#include <roughnessmap_fragment>\nroughnessFactor=mix(.88,.27+.2*vN(vO*23.),rimK);",
          )
          .replace(
            "#include <metalnessmap_fragment>",
            "#include <metalnessmap_fragment>\nmetalnessFactor=rimK*.95;",
          );
      },
      "wheel18",
    )),
    Rn
  );
}
var bu = {};
// Дорожное колесо: низкий профиль, три канавки, крупный диск с тормозом внутри.
const roadCache = {};
function roadWheel(n, t, col, lite) {
  const key = "road" + [n, t, col, lite];
  if (bu[key]) return bu[key];
  const w = 0.25,
    parts = [],
    rubber = [0.017, 0.017, 0.019],
    metal = col || (t === 3 ? [0.72, 0.42, 0.17] : [0.52, 0.55, 0.59]),
    dark = metal.map((v) => (col ? v * 0.7 : v * 0.45)),
    lathe = (pts, c, seg) =>
      parts.push(xe(new Do(pts.map(([r, y]) => new pt(r * n, y * w)), seg), () => c));
  const seg = lite ? 22 : 48;
  lathe(
    lite
      ? [[0.72, -0.44], [0.86, -0.5], [0.98, -0.4], [1, 0], [0.98, 0.4], [0.86, 0.5], [0.72, 0.44]]
      : [
          [0.72, -0.44], [0.77, -0.5], [0.87, -0.52], [0.95, -0.47], [0.985, -0.39],
          [1, -0.28], [1, -0.22], [0.978, -0.21], [0.978, -0.16], [1, -0.15],
          [1, -0.03], [0.978, -0.025], [0.978, 0.025], [1, 0.03],
          [1, 0.15], [0.978, 0.16], [0.978, 0.21], [1, 0.22], [1, 0.28],
          [0.985, 0.39], [0.95, 0.47], [0.87, 0.52], [0.77, 0.5], [0.72, 0.44],
        ],
    rubber,
    seg,
  );
  lathe([[0.71, 0.45], [0.66, 0.3], [0.64, 0], [0.66, -0.3], [0.71, -0.45]], dark, seg);
  for (const e of [-1, 1]) {
    const y = e * w;
    parts.push(
      xe(
        new Oe(n * 0.705, 0.0105, lite ? 5 : 8, seg).rotateX(Math.PI / 2).translate(0, y * 0.46, 0),
        () => metal,
      ),
      xe(new Jt(n * 0.5, n * 0.5, 0.022, lite ? 14 : 28).translate(0, y * 0.12, 0), () => [0.3, 0.3, 0.31]),
      xe(new Jt(n * 0.13, n * 0.15, 0.03, 16).translate(0, y * 0.4, 0), () => metal),
    );
    const count = [5, 11, 9, 6, 5, 18, 8, 14][t],
      wide = [0.075, 0.034, 0.15, 0.1, 0.14, 0.02, 0.05, 0.075][t] * (n / 0.36);
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2;
      for (const twin of t === 0 && !lite ? [-0.13, 0.13] : t === 5 ? [-0.24, 0.24] : t === 6 ? [-0.1, 0.1] : [0]) {
        const g = new Ze(n * 0.6, 0.03, t === 0 && !lite ? wide * 0.55 : wide, 3, 1, 1),
          P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const q = P.getX(i) / (n * 0.6) + 0.5;
          P.setZ(i, P.getZ(i) * (0.75 + 0.5 * q));
          P.setY(i, P.getY(i) - e * 0.05 * (1 - q) * q * 2 + e * 0.018 * q);
        }
        g.computeVertexNormals();
        t === 7 && g.rotateX(e * 0.75);
        t === 5 && g.rotateY(twin * 1.7);
        parts.push(
          xe(g.translate(n * 0.39, y * 0.38, 0).rotateY(a + twin), () => metal),
        );
      }
      if (!lite && j < 5)
        parts.push(
          xe(
            new Jt(0.009, 0.009, 0.02, 6).translate(
              Math.cos((j / 5) * 6.283) * n * 0.2,
              y * 0.45,
              Math.sin((j / 5) * 6.283) * n * 0.2,
            ),
            () => [0.35, 0.35, 0.36],
          ),
        );
    }
  }
  return (bu[key] = $e(parts.map(Li)).rotateZ(Math.PI / 2));
}
function H_(n, t = 0, col, road) {
  if (road) return roadWheel(n, t, col, 0);
  let e = n + "_" + t + (col || "");
  if (bu[e]) return bu[e];
  let i = n > 0.75 ? 0.55 : n > 0.58 ? 0.42 : 0.36,
    s = [],
    r = [
      [n * 0.6, -i / 2],
      [n * 0.86, -i / 2],
      [n * 0.97, -i * 0.4],
      [n, -i * 0.2],
      [n, i * 0.2],
      [n * 0.97, i * 0.4],
      [n * 0.86, i / 2],
      [n * 0.6, i / 2],
    ].map((l) => new pt(...l)),
    o = [0.018, 0.018, 0.02],
    a = col || (t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57]);
  s.push(xe(new Do(r, 36), () => o));
  for (let l = 0; l < 22; l++)
    for (let c of [-1, 1])
      s.push(
        xe(
          new Ze(0.042, i * 0.49, n * 0.17)
            .rotateX(c * 0.32)
            .translate(n, c * i * 0.25, 0)
            .rotateY(((l + (c > 0 ? 0.5 : 0)) / 22) * Math.PI * 2),
          () => o,
        ),
      );
  for (let l = 0; l < 40; l++)
    for (let c of [-1, 1])
      s.push(
        xe(
          new Ze(0.09, 0.02, 0.026)
            .translate(n * 0.86, c * i * 0.47, 0)
            .rotateY((l / 40) * Math.PI * 2),
          () => [0.03, 0.03, 0.032],
        ),
      );
  for (let l of [-1, 1])
    for (let c = 0; c < 14; c++) {
      let h = (c / 14) * Math.PI * 2;
      s.push(
        xe(
          new Jt(0.013, 0.013, 0.03, 6).translate(
            Math.cos(h) * n * 0.555,
            l * i * 0.5,
            Math.sin(h) * n * 0.555,
          ),
          () => [0.55, 0.56, 0.57],
        ),
      );
    }
  for (let l of [-1, 1]) {
    (s.push(
      xe(
        new Jt(n * 0.6, n * 0.52, 0.05, 20).translate(0, l * i * 0.3, 0),
        () => [0.07, 0.075, 0.08],
      ),
    ),
      s.push(
        xe(
          new Oe(n * 0.58, 0.022, 6, 24)
            .rotateX(Math.PI / 2)
            .translate(0, l * i * 0.48, 0),
          () => a,
        ),
      ),
      s.push(
        xe(
          new Jt(n * 0.44, n * 0.44, 0.03, 24).translate(0, l * i * 0.12, 0),
          () => [0.3, 0.3, 0.31],
        ),
      ));
    for (let h = 0; h < 6; h++) {
      let u = (h / 6) * Math.PI * 2 + 0.5;
      s.push(
        xe(
          new Jt(0.014, 0.014, 0.03, 6).translate(
            Math.cos(u) * 0.1,
            l * i * 0.45,
            Math.sin(u) * 0.1,
          ),
          () => [0.1, 0.1, 0.1],
        ),
      );
    }
    s.push(
      xe(
        new Oe(n * 0.65, 0.009, 5, 36)
          .rotateX(Math.PI / 2)
          .translate(0, l * i * 0.492, 0),
        () => [0.038, 0.039, 0.04],
      ),
    );
    for (let bolt = 0; bolt < 6; bolt++) {
      let ang = (bolt * Math.PI) / 3;
      s.push(
        xe(
          new Jt(0.013, 0.013, 0.023, 6).translate(
            Math.cos(ang) * n * 0.206,
            l * i * 0.54,
            Math.sin(ang) * n * 0.206,
          ),
          () => [0.63, 0.64, 0.65],
        ),
      );
    }
    let c = [7, 14, 0, 5, 5, 22, 10, 16][t];
    for (let h = 0; h < c; h++)
      s.push(
        xe(
          new Ze(n * 0.49, 0.052, [0.054, 0.029, 0, 0.096, 0.13, 0.018, 0.04, 0.07][t])
            .rotateX(t === 7 ? 0.7 : 0)
            .rotateY(t === 5 ? (h % 2 ? 0.5 : -0.5) : 0.16 * l)
            .translate(n * 0.32, l * i * 0.47, 0)
            .rotateY((h / c) * Math.PI * 2),
          () => a,
        ),
      );
    if (t == 2) {
      s.push(
        xe(
          new Jt(n * 0.56, n * 0.5, 0.05, 28).translate(0, l * i * 0.38, 0),
          () => a,
        ),
      );
      for (let h = 0; h < 9; h++) {
        let u = (h / 9) * Math.PI * 2;
        s.push(
          xe(
            new Jt(0.03, 0.03, 0.012, 10).translate(
              Math.cos(u) * n * 0.42,
              l * (i * 0.38 + 0.03),
              Math.sin(u) * n * 0.42,
            ),
            () => [0.05, 0.05, 0.05],
          ),
        );
      }
    }
    s.push(
      xe(
        new Jt(n * 0.15, n * 0.15, 0.071, 16).translate(0, l * i * 0.51, 0),
        () => a,
      ),
    );
  }
  return (bu[e] = $e(s.map(Li)).rotateZ(Math.PI / 2));
}
var P_ = new Ze(0.09, 0.17, 0.1),
  wp = (() => {
    let n;
    return () => {
      if (n) return n;
      let t = document.createElement("canvas");
      t.width = t.height = 64;
      let e = t.getContext("2d"),
        i = e.createRadialGradient(32, 32, 0, 32, 32, 32);
      return (
        i.addColorStop(0, "rgba(255,255,255,1)"),
        i.addColorStop(0.25, "rgba(255,255,255,.45)"),
        i.addColorStop(1, "rgba(255,255,255,0)"),
        (e.fillStyle = i),
        e.fillRect(0, 0, 64, 64),
        (n = new Ln(t))
      );
    };
  })(),
  _p = (n) =>
    new Is({
      map: wp(),
      color: n,
      blending: Hs,
      depthWrite: !1,
      transparent: !0,
      fog: !1,
    }),
  Eu = {
    g: new Ke(1, 1).rotateX(-Math.PI / 2),
    _: null,
    m() {
      return (
        this._ ||
        (this._ = new Mn({
          color: "#000",
          transparent: !0,
          opacity: 0.71,
          depthWrite: !1,
          polygonOffset: !0,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
          fog: !1,
          map: (() => {
            let n = document.createElement("canvas");
            n.width = n.height = 64;
            let t = n.getContext("2d");
            return (
              (t.filter = "blur(5px)"),
              (t.fillStyle = "#000"),
              t.fillRect(12, 12, 40, 40),
              new Ln(n)
            );
          })(),
        }))
      );
    },
  },
  I_ = new Jt(0.1, 2.1, 15, 20, 1, !0)
    .translate(0, -7.5, 0)
    .rotateX(-Math.PI / 2 + 0.045),
  Mp,
  L_ = () =>
    Mp ||
    (Mp = new hn({
      transparent: !0,
      depthWrite: !1,
      side: Ge,
      blending: Hs,
      vertexShader:
        "varying float z;varying vec3 n,v;void main(){z=position.z/15.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying float z;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(vec3(1.,.9,.7),(1.-z)*(1.-z)*f*.13);}",
    })),
  D_ = new Bs(0.09, 1.1, 10, 1, !0)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -0.55),
  bp,
  B_ = (k = 0) =>
    (bp ||= {})[k] ||
    (bp[k] = new Mn({
      color: FLAMES[k],
      blending: Hs,
      transparent: !0,
      opacity: 0.85,
      depthWrite: !1,
      fog: !1,
    })),
  F_ = [
    [0.013, 0.015, 0.018],
    [0.006, 0.006, 0.007],
    [1, 0.25, 0.01],
    [0.42, 0.44, 0.46],
    [0.03, 0.025, 0.02],
    [0.5, 0.28, 0.06],
    [0.6, 0.62, 0.64],
    [0.008, 0.008, 0.01],
    [0.78, 0.79, 0.78],
  ],
  Ep,
  N_ = () =>
    Ep ||
    (Ep = Fn(new ye({ vertexColors: !0, roughness: 0.6, metalness: 0.35 }))),
  Su = {};
function k_(n, t, col, road) {
  if (road) return roadWheel(n, t, col, 1);
  let e = n + "_" + t + (col || "");
  if (Su[e]) return Su[e];
  let i = 0.36,
    s = [],
    r = [0.016, 0.016, 0.018],
    o = col || (t == 3 ? [0.72, 0.42, 0.17] : [0.5, 0.53, 0.57]),
    a = [
      [n * 0.6, -i / 2],
      [n * 0.95, -i / 2],
      [n, -i * 0.3],
      [n, i * 0.3],
      [n * 0.95, i / 2],
      [n * 0.6, i / 2],
    ].map((l) => new pt(...l));
  s.push(xe(new Do(a, 24), () => r));
  for (let l of [-1, 1]) {
    s.push(
      xe(
        new Jt(n * 0.6, n * 0.6, 0.03, 14).translate(0, l * i * 0.3, 0),
        () => [0.06, 0.065, 0.07],
      ),
    );
    let c = [6, 9, 6, 5, 5, 14, 8, 12][t];
    for (let h = 0; h < c; h++)
      s.push(
        xe(
          new Ze(n * 0.5, 0.04, [0.09, 0.045, 0.09, 0.09, 0.13, 0.02, 0.045, 0.06][t])
            .translate(n * 0.31, l * i * 0.4, 0)
            .rotateY((h / c) * Math.PI * 2),
          () => o,
        ),
      );
  }
  for (let l = 0; l < 18; l++)
    for (let side of [-1, 1])
      s.push(
        xe(
          new Ze(0.046, i * 0.43, 0.084)
            .rotateX(side * 0.32)
            .translate(n, i * 0.23 * side, 0)
            .rotateY(((l + side * 0.12) / 18) * Math.PI * 2),
          () => r,
        ),
      );
  return (Su[e] = $e(s.map(Li)).rotateZ(Math.PI / 2));
}
// Какие кузова встают на какую базу. Багги и шестиколёсный остаются собой.
const bodyFits = (n, style) => !style || (n !== 2 && !Qe[n].six);
function bodyShape(n, style, row) {
  if (!style || !bodyFits(n, style)) return row;
  const q = row.slice(),
    L = q[0],
    tall = q[5] - q[4];
  const [back, top, low, front] = [
    0,
    [0.86, 0.7, 0, 0],
    [0.62, 0.39, 0, 0],
    [0.93, 0.83, 0, 0],
    [0.84, 0.3, 0.13, -0.06],
    [0.42, 0.33, 0, 0],
    [0.6, 0.4, 0.06, 0],
  ][style];
  q[6] = -L * back;
  q[7] = -L * top;
  q[5] -= tall * low;
  q[8] += front;
  return q;
}
const jetVS=`
varying vec3 loc,eye;
void main(){
 loc=position;
 eye=inverse(modelViewMatrix)[3].xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const jetFS=`
varying vec3 loc,eye;
uniform float tm,seed,force,reach;
uniform vec3 tint;
float hash28(vec3 a){a=fract(a*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise28(vec3 p){
 vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 i=vec3(1.,0.,0.),j=i.yxz,k=i.yzx;
 return mix(mix(mix(hash28(a),hash28(a+i),f.x),mix(hash28(a+j),hash28(a+i+j),f.x),f.y),
 mix(mix(hash28(a+k),hash28(a+k+i),f.x),mix(hash28(a+k+j),hash28(a+i+j+k),f.x),f.y),f.z);
}
void main(){
 vec3 rd=normalize(loc-eye);
 vec3 farP=(vec3(.245,.245,.5)*sign(rd)-loc-vec3(0.,0.,.5))/(rd+vec3(1.e-7));
 float dist=min(farP.x,min(farP.y,farP.z));
 float ds=max(0.,dist)/14.;
 vec3 col=vec3(0.);
 for(int i=0;i<14;i++){
  vec3 p=loc+rd*(float(i)+.5)*ds;
  float z=-p.z;
  vec3 flow=vec3(p.xy*16.,z*6.-tm*18.+seed);
  float turb=noise28(flow)*.68+noise28(flow*2.34+seed)*.32;
  vec2 xy=p.xy-vec2(.027*sin(16.*z-tm*16.+seed),.063*z+.031*cos(z*23.-tm*19.+seed))*z;
  float radius=(.045+.06*smoothstep(0.,.3,z))*(1.-.66*z);
  float r=length(xy)/radius;
  float heat=1.-r*.74-z*.77+(turb-.5)*(.48+1.8*z);
  float mask=smoothstep(.0,.28,heat)*(1.-smoothstep(.66,1.,z));
  float core=smoothstep(.42,.98,heat);
  vec3 c=mix(tint*.85,vec3(1.,.67,.21),core);
  c=mix(c,vec3(.28,.56,1.25),1.-smoothstep(.02,.22,z));
  c+=vec3(.9,.91,1.)*core*core;
  col+=(c*mask*4.+tint*.22*exp(-r*r*.36)*(1.-z))*ds;
 }
 gl_FragColor=vec4((1.-exp(-col*6.))*force,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function needles28(u,v,rpm){u.cab.userData.refresh?.(v,rpm)}
function jets28(tips,paint){
 const group=new qe(),geo=new Ze(.49,.49,1).translate(0,0,-.5);
 group.visible=false;group.userData.tips=tips;
 for(const [i,p] of tips.entries()){
  const mat=new hn({vertexShader:jetVS,fragmentShader:jetFS,uniforms:{tm:{value:0},force:{value:0},seed:{value:17.81*i+1.3},tint:{value:new Bt(paint?FLAMES[paint]:"#ff4706")}},transparent:true,depthWrite:false,blending:Hs,toneMapped:false});
  mat.userData.jet28=true;
  const m=new qt(geo,mat);m.position.copy(p);m.renderOrder=7;group.add(m);
 }
 return group;
}
function fire28(g,on,dt,v){
 const u=g.userData;
 if(!on&&!g.visible)return;
 const t=u.t=(u.t||0)+Math.min(.08,dt);
 if(on&&!u.on)u.start=t;
 u.on=on;
 u.f=on?Math.min(1,(u.f||0)+dt*27):Math.max(0,(u.f||0)-dt*8);
 g.visible=u.f>0;
 if(!g.visible)return;
 for(const m of g.children){
  const a=m.material.uniforms,s=a.seed.value;
  const chop=.77+.13*Math.sin(48*t+s)+.1*Math.sin(83*t+s*3);
  a.tm.value=t;a.force.value=u.f*(.78+.18*chop);
  const width=g.children.length>2?.74:1;
  m.scale.set(width,width,Math.max(.02,(.73+Math.min(.48,Math.abs(v)*.008)+.52*Math.exp(-18*(t-u.start)))*chop*u.f));
 }
}
let preview28=0;
document.querySelector("#fire28").onclick=()=>{preview28=performance.now()+4300;Lu=2.67;spinResume=preview28;};

document.querySelector("#portrait28").onclick=document.querySelector("#fire28").onclick;
// Полноценные приборные панели в координатах салона.
const trims29=[
 [0xd49348,0x46392f,.181,0,7,.065,.087,.117],
 [0xffaa53,0x302d2d,.192,1,9,.078,.079,.098],
 [0xe4f459,0x282d2d,.150,2,5,.038,.028,.035],
 [0xff6553,0x3b2325,.161,2,4,.063,.166,.214],
 [0xa3cc9c,0x383c31,.195,0,11,.112,.094,.126],
 [0xff813d,0x303944,.200,1,8,.072,.074,.115],
 [0x3bdac7,0x254044,.161,0,6,.063,.127,.155],
 [0xb0d7ff,0x4a3527,.171,1,12,.056,.137,.154],
 [0xf6c460,0x392c26,.177,0,8,.096,.105,.141],
 [0x7faaff,0x202839,.150,2,5,.100,.185,.216],
 [0xff536c,0x39212b,.145,2,6,.137,.205,.231],
 [0x9fe4ff,0x1f2a33,.145,2,6,.137,.205,.231],
 [0xffe0b0,0x3b2c22,.177,1,12,.056,.137,.154],
 [0xffc27a,0x2f3a38,.171,0,8,.056,.110,.140]
];
let inspection29=false;
function cockpit29(n,dt,xt,s,beam,hub,base,metal,dark,seat,addBox,pad){
 const [B,P,Q]=xt,[accent,leather,R,mode]=trims29[n],Y=Q+.535;
 const bins=[[],[],[],[],[]], [shell,bright,band,soft,black]=bins;
 const box=(a,x,y,z,w,h,d)=>a.push(new Ze(w,h,d).translate(x,y,z));
 const tube=(a,x,y,z,r,l)=>a.push(new Jt(r,r,l,18).rotateX(Math.PI/2).translate(x,y,z));
 const W=beam*1.58;
 box(black,0,P-.73,Q+.24,W+.036,.06,1.16);
 box(black,0,P-.56,Q+.68,W+.05,.46,.078);
 for(const a of [-1,1]){
  box(black,a*(W*.5+.002),P-.522,Q+.225,.049,.446,.94);
 }

 pad(0,P-.414,Y+.14,W,.23,.37,.07,shell);
 pad(0,P-.31,Y+.14,W+.03,.065,.39,.03,soft);
 pad(B,P-.209,Y+.055,.418,.173,.174,-.14,shell);
 pad(B,P-.13,Y+.032,.416,.034,.162,-.14,soft);
 box(band,0,P-.337,Y-.058,W*.96,.008,.01);
 box(bright,0,P-.349,Y-.057,W*.96,.005,.014);
 pad(0,P-.64,Q+.24,.26,.16,.69,-.06,shell);
 pad(0,P-.548,Q+.24,.219,.028,.37,-.06,black);
 box(bright,0,P-.519,Q+.255,.077,.025,.152);
 box(black,0,P-.504,Q+.255,.044,.009,.124);
 shell.push(new Jt(.013,.018,.145,12).rotateX(-.22).translate(0,P-.443,Q+.258));
 soft.push(new Xn(.034,16,12).scale(1,1.21,1.35).translate(0,P-.371,Q+.243));
 for(const side of [-1,1]){
  const x=side*(W*.5-.087);
  if(mode===1){
   box(black,x,P-.388,Y-.047,.121,.076,.022);
   for(let i=-2;i<=2;i++)box(bright,x,P-.388+i*.012,Y-.064,.107,.004,.015)
  }else{
   bright.push(new Oe(.052,.005,6,24).translate(x,P-.39,Y-.055));
   tube(black,x,P-.39,Y-.053,.049,.014);
   for(let i=-2;i<=2;i++)box(shell,x,P-.39+i*.015,Y-.066,.087-Math.abs(i)*.01,.006,.009);
  }
  box(soft,side*(beam*.78),P-.46,Q+.154,.074,.128,.594);
  box(bright,side*(beam*.74),P-.43,Q+.164,.012,.02,.168);
  box(band,side*(beam*.734),P-.414,Q+.163,.012,.005,.173);
 }
 if(!s){
  pad(-.033,P-.351,Y-.038,.31,.21,.082,-.16,black);
  for(let i=-2;i<=2;i++){
   const x=-.033+i*.054;
   tube(bright,x,P-.499,Y-.073,.021,.033);
   tube(black,x,P-.499,Y-.092,.017,.01);
   box(band,x,P-.489,Y-.099,.003,.01,.003)
  }
  for(let i=0;i<13;i++)box(bright,-.29-i*.023,P-.319,Y-.07,.011,.003,.006);
 }
 const materials=[dark,metal,new Mn({color:accent}),new ye({color:leather,roughness:.67}),new ye({color:0x090d11,roughness:.45})];
 bins.forEach((a,i)=>{if(i>=2)materials[i].userData.cab29=true;dt.add(new qt($e(a.map(Li)),materials[i]))});
 const wheel=new qe(),rim=[],spokes=[],trim=[],stripe=[];
 const point=(a)=>[R*Math.sin(a),Math.max(mode===2?-R*.78:-R,R*Math.cos(a)),0];
 for(let i=0;i<44;i++){
  const a=point(i*Math.PI/22),b=point((i+1)*Math.PI/22);
  if(Math.hypot(a[0]-b[0],a[1]-b[1])>.001)rim.push($t(a,b,.0165+.0035*Math.abs(a[0])/R));
 }
 for(const side of [-1,1]){
   spokes.push($t([side*.035,0,0],[side*.98*R,-.009,0],.024));
   trim.push($t([side*.044,-.018,-.016],[side*R*.82,-.028,-.016],.004));
   spokes.push($t([side*.014,-.032,0],[side*(mode===1?.075:.028),-R*(mode===2?.77:.94),0],.012));
   for(let i=-1;i<=1;i++)box(trim,side*(.091+i*.014),0,-.025,.009,.009,.005);
 }
 tube(spokes,0,0,0,.057,.064);tube(trim,0,0,-.034,.025,.004);tube(spokes,0,0,-.038,.022,.004);
 stripe.push($t([-.012,R,0],[.012,R,0],.0185));
 for(const k of [-1,1])stripe.push($t([0,.012,-.041],[k*.012,-.009,-.041],.0027));
 for(const [a,m] of [[rim,materials[3]],[spokes,dark],[trim,metal],[stripe,materials[2]]])wheel.add(new qt($e(a.map(Li)),m));
 wheel.position.set(B,P-.355-Math.max(0,R-.16)*.95,Q+.345);wheel.scale.setScalar(.91);wheel.rotation.x=.38;dt.add(wheel);
 dt.userData.st=wheel;dt.userData.gauges=[];
 if(s)return;
 const color='#'+accent.toString(16).padStart(6,'0');
 const glass=(w,h,x,y,z,tex)=>{
  const m=new Mn({map:tex,toneMapped:false,fog:false});m.userData.cab29=true;
  const screen=new qt(new Ke(w,h).rotateY(Math.PI),m);screen.position.set(x,y,z);screen.rotation.x=.22;dt.add(screen);
 };
 const tex=cp(()=>{},512,160),ctx=tex.image.getContext('2d');
 glass(.377,.124,B,P-.19,Y-.061,tex);
 const paintMap=(c,w,h)=>{
  c.fillStyle='#0b161d';c.fillRect(0,0,w,h);
  c.fillStyle=color;c.font='bold 26px sans-serif';c.fillText(Qe[n].name.toUpperCase(),20,38);
  c.lineWidth=3;c.strokeStyle='#253747';
  for(let j=0;j<16;j++){c.beginPath();c.moveTo(0,j*14+48);c.lineTo(w,95+j*11);c.stroke()}
  if(typeof ne!=="undefined"&&ne){
   const plot=(x,z,col,size)=>{
    c.strokeStyle=col;c.lineWidth=size;c.beginPath();
    for(let j=0;j<x.length;j++)c.lineTo(210-x[j]*.225,139-z[j]*.205);
    c.stroke();
   };
   if(ne.big)return;
   plot(ne.px,ne.pz,color,6);
   for(const a of ne.alts)plot(a.px,a.pz,'#f8d17f',3);
   c.fillStyle='#fff';c.beginPath();c.arc(210-ne.px[0]*.225,139-ne.pz[0]*.205,7,0,Math.PI*2);c.fill()
  }
 };const info=cp(paintMap,420,245);
 glass(.266,.143,-.033,P-.36,Y-.126,info);
 const bg=document.createElement("canvas");bg.width=420;bg.height=245;bg.getContext("2d").drawImage(info.image,0,0);
 dt.userData.region29=()=>{paintMap(bg.getContext("2d"),420,245);dt.userData.navTime=0};
 dt.userData.map29=(car)=>{
   if(performance.now()-(dt.userData.navTime||0)<180)return;
   dt.userData.navTime=performance.now();
   const c=info.image.getContext("2d");c.drawImage(bg,0,0);
   if(car.world!==ne||!I?.tour||car!==F)return;
   if(ne.big){bigNav(c,car,420,245);info.needsUpdate=true;return}
   c.fillStyle="#ffffff";c.beginPath();c.arc(210-car.x*.225,139-car.z*.205,9,0,Math.PI*2);c.fill();info.needsUpdate=true
 };

 dt.userData.refresh=(v,rpm)=>{
   const now=performance.now();if(now-(dt.userData.last29||-100)<65)return;dt.userData.last29=now;
   const speed=Math.round(Math.abs(v)*3.6), rev=Lt(rpm||0,0,1);
   ctx.fillStyle='#071016';ctx.fillRect(0,0,512,160);
   ctx.textAlign='center';ctx.lineCap='round';
   if(mode===2){
    for(let j=0;j<32;j++){ctx.fillStyle=j/32>rev?'#293238':j>25?'#ff4c32':color;ctx.fillRect(14+15.2*j,14,11,18)}
   }else for(const k of [0,1]){
    const x=k?418:94;
    for(let j=0;j<31;j++){
     const a=j*.152-2.28;ctx.lineWidth=j%5?2:4;ctx.strokeStyle=j/30>(k?rev:speed/320)?'#516173':color;
     ctx.beginPath();for(const r of [j%5?55:47,62])ctx.lineTo(x+r*Math.sin(a),85-r*Math.cos(a));ctx.stroke()
    }
    const a=4.56*(k?rev:speed/320)-2.28;ctx.strokeStyle='#ff794f';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,85);ctx.lineTo(x+50*Math.sin(a),85-50*Math.cos(a));ctx.stroke();
    ctx.fillStyle='#aac3cd';ctx.font='14px sans-serif';ctx.fillText(k?'RPM':'KM/H',x,126);
   }
   ctx.fillStyle='#f5fbff';ctx.font='bold 73px sans-serif';ctx.fillText(String(speed),256,103);
   ctx.fillStyle=color;ctx.font='bold 19px sans-serif';ctx.fillText('КМ/Ч',256,130);
   {
    const me=en==="race"&&F?.mesh.userData.cab===dt?F:null;
    if(me){const t=me.limit?"↑":I.t<(I.aidT||-9)?I.aidN:"";ctx.fillStyle='#f5fbff';ctx.font='bold 27px sans-serif';ctx.fillText(me.vf<-.6?"R":String(me.gear||1),mode===2?470:226,mode===2?100:40);
     if(t){ctx.fillStyle='#ffb52e';ctx.font='bold 22px sans-serif';ctx.fillText(t,mode===2?50:280,mode===2?98:38)}}
   }
   if(mode===1){ctx.strokeStyle=color;ctx.strokeRect(172,14,168,132)}
   tex.needsUpdate=true;
 };
 dt.userData.refresh(0,.12);
}

function Cu(n, t, e = 0, i, s = 0) {
  const c = Cu0(n, t, e, i, s);
  return Hero.ready(n) ? Hero.dress(c, n, s, Go(i)) : c;
}
function Cu0(n, t, e = 0, i, s = 0) {
  const outlets28=[];
  Vo = s;
  let r = Go(i),
    o = Qe[n].k,
    l = Qe[n],
    a = l.road ? l : Qe[o],
    c = new qe(),
    h = new qe(),
    u = C_(),
    d = [],
    f = [],
    g = [],
    y = [],
    m = [],
    p = [],
    _ = [],
    x = [],
    v = [],
    A = [],
    S = a.wb,
    C = a.wr + 0.13,
    U = o == 3 ? 0.36 : 0.5,
    T = [],
    K = [],
    WH = [],
    b = (B) => [B, U + 0.02, C, 1]; // Section lofts, in metres in the sprung frame. +Z points forward.
  const [
      rear,
      nose,
      beam,
      sill,
      belt,
      roof,
      back,
      rback,
      rfront,
      screen,
      head,
    ] = bodyShape(n, r[5], [
      [2.19, 2.18, 0.956, 0.45, 1.28, 1.99, -1.99, -1.74, 0.23, 0.89, 1.02],
      [2.59, 2.56, 1.024, 0.5, 1.41, 2.07, -1.13, -0.91, 0.29, 1.1, 1.12],
      [1.93, 2.09, 0.56, 0.48, 0.94, 1.83, -1.08, -0.59, 0.27, 0.94, 0.78],
      [2.14, 2.16, 0.952, 0.31, 1.045, 1.49, -1.75, -0.84, 0.1, 1.15, 0.813],
      [2.8, 2.78, 1.17, 0.37, 1.49, 2.16, -0.94, -0.64, 0.25, 1.14, 1.15],
      [3.38, 2.63, 1.19, 0.43, 1.46, 2.13, -1.39, -1.19, 0.28, 1.08, 1.15],
      [1.98, 2.02, 0.9, 0.27, 0.97, 1.49, -1.72, -1.4, 0.2, 1.0, 0.755],
      [2.36, 2.28, 0.92, 0.27, 0.96, 1.45, -1.4, -0.88, 0.2, 1.05, 0.75],
      [2.3, 2.44, 0.96, 0.27, 0.98, 1.37, -1.62, -0.72, 0.04, 0.8, 0.765],
      [2.14, 2.22, 0.95, 0.22, 0.87, 1.25, -1.6, -0.62, 0.05, 0.96, 0.67],
      [2.14, 2.24, 1.0, 0.19, 0.8, 1.13, -1.42, -0.5, 0.26, 1.28, 0.605],
      [2.2, 2.34, 1.0, 0.19, 0.8, 1.13, -1.42, -0.5, 0.26, 1.28, 0.605],
      [2.6, 2.6, 0.94, 0.27, 0.98, 1.47, -1.5, -0.95, 0.2, 1.1, 0.77],
      [2.3, 2.42, 0.94, 0.3, 1.11, 1.97, -2.3, -2.05, 0.9, 1.7, 0.89],
    ][n]),
    road = !!l.road,
    style = bodyFits(n, r[5]) ? r[5] : 0,
    bare = style === 6,
    wide = r[9] ? 0.07 : 0,
    tail = -rear,
    axles = l.six ? [-2.52, -1.17, 1.72] : [-l.wb, l.wb],
    radius = l.wr + (road ? 0.085 : n === 2 ? 0.119 : 0.165),
    hub = l.wr - (l.lift || 0),
    sports = n === 3 || road,
    open = n === 2,
    truck = o === 1,
    bed = (truck && !style) || style === 5,
    slim = n === 9 || n === 10,
    lowY = sports ? sill + 0.118 : open ? 0.56 : 0.627;
  const sq = (z) => z * z,
    lerp = (a, b, t) => a + (b - a) * t,
    clamp = (t) => Math.max(0, Math.min(1, t)),
    ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
  function patch(bin, nu, nv, point, flip = false) {
    const xyz = [],
      idx = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        xyz.push(...point(i / nu, j / nv));
        if (i && j) {
          const k = j * (nu + 1) + i,
            a = k - nu - 2,
            b = a + 1,
            c = k - 1;
          if (flip) idx.push(a, c, b, b, c, k);
          else idx.push(a, b, c, b, k, c);
        }
      }
    let mesh = new Ce();
    mesh.setAttribute("position", new De(new Float32Array(xyz), 3));
    mesh.setIndex(idx);
    mesh.computeVertexNormals();
    bin.push(mesh);
  }
  const pad = (X, Y, Z, w, h, len, tilt = 0, bin = _) => {
    const k = s ? 2 : 6,
      g = new Ze(1, 1, 1, k, k, k),
      P = g.attributes.position,
      N = g.attributes.normal,
      R = Math.min(Math.min(w, h, len) * 0.46, bin === _ ? 1 : 0.045);
    for (let i = 0; i < P.count; i++) {
      const v = [P.getX(i) * w, P.getY(i) * h, P.getZ(i) * len],
        c = [w, h, len].map((a, j) => clamp((v[j] / (a / 2 - R) + 1) / 2) * 2 - 1),
        q = [w, h, len].map((a, j) => c[j] * (a / 2 - R)),
        d = v.map((a, j) => a - q[j]),
        L = Math.hypot(...d) || 1;
      P.setXYZ(i, ...q.map((a, j) => a + (d[j] / L) * R));
      N.setXYZ(i, d[0] / L, d[1] / L, d[2] / L);
    }
    bin.push(g.rotateX(tilt).translate(X, Y, Z));
  };
  const cuts = (len) => Math.max(1, Math.ceil(len / (s ? 0.6 : 0.24))),
    box = (bin, X, Y, Z, w, h, len) =>
      bin.push(
        new Ze(w, h, len, cuts(w), 1, w > 0.5 ? 1 : cuts(len)).translate(
          X,
          Y,
          Z,
        ),
      ),
    rod = (bin, a, b, r) => bin.push($t(a, b, r));
  const arcDrop = (q) => 1 - Math.sqrt(1 - Math.min(1, Math.max(0, q)) ** 2),
    lipR = open ? 0.03 : 0.05,
    noseR = open ? 0.03 : 0.045,
    endOf = (z) => (z > 0 ? nose : rear);
  const width = (z) =>
    beam *
      (1 -
        (open ? 0.34 : trims29[n][6]) *
          ease((Math.abs(z) - endOf(z) + 0.63) / 0.63)) +
    (open ? 0 : trims29[n][5]) * Math.exp(-sq((Math.abs(z) - l.wb) / (sports?.53:.47))) -
    0.05 * arcDrop((Math.abs(z) - endOf(z) + 0.09) / 0.09);
  const crest = (z) =>
    belt -
    (sports ? 0.145 : open ? 0.15 : 0.089) *
      ease((z - screen) / (nose - screen)) -
    (sports ? 0.076 : 0.026) * ease((back - z) / (back + rear)) -
    noseR * arcDrop((Math.abs(z) - endOf(z) + noseR) / noseR);
  // Нос и корма выгнуты в плане и наклонены: всё навесное гнётся вместе с ними.
  const bow = trims29[n][7],
    lean = open ? 0.03 : sports ? 0.13 : 0.07;
  const bendAt = (x, y, z) => {
    const L = endOf(z),
      zone = road ? Lt(L - l.wb - radius + 0.06, 0.3, 0.8) : 0.8,
      t = ease((Math.abs(z) - L + zone) / zone);
    if (!t) return z;
    const k = Math.min(1.12, Math.abs(x) / (beam * 0.93)),
      front = z > 0 ? 1 : 0.62;
    return (
      z -
      Math.sign(z) *
        t *
        (front * bow * (k * k * 0.7 + k ** 6 * 0.62) +
          front * lean * clamp((y - 0.62) / Math.max(0.3, belt - 0.62)) ** 1.6 +
          (open ? 0 : 0.11) * clamp((0.6 - y) / 0.28) ** 1.5)
    );
  };
  const bend = (geo) => {
    const P = geo.attributes.position,
      N = geo.attributes.normal,
      e = 0.004;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      if (Math.abs(z) < endOf(z) - 0.82) continue;
      const Z = bendAt(x, y, z),
        a = (bendAt(x + e, y, z) - Z) / e,
        b = (bendAt(x, y + e, z) - Z) / e,
        c = Math.max(0.3, (bendAt(x, y, z + e) - Z) / e);
      let nz = N.getZ(i) / c,
        nx = N.getX(i) - a * nz,
        ny = N.getY(i) - b * nz;
      const len = Math.hypot(nx, ny, nz) || 1;
      N.setXYZ(i, nx / len, ny / len, nz / len);
      P.setZ(i, Z);
    }
    return geo;
  };
  const floorAt = (z) =>
    open
      ? sill
      : Math.max(
          sill,
          ...axles.map((a) =>
            Math.abs(z - a) > radius
              ? sill
              : hub + Math.sqrt(Math.max(0, sq(radius) - sq(z - a))),
          ),
        );
  const sideAt = (z, t) => {
    const lo = floorAt(z),
      hi = crest(z),
      y = lerp(lo, hi, t),
      q = (y - sill) / (hi - sill);
    return (
      width(z) *
        (0.915 +
          0.085 * ease(q / 0.52) -
          0.034 * ease((q - 0.76) / 0.24) +
          (s || open
            ? 0
            : (sports?.019:.013) * Math.exp(-sq((q - .735-.035*Math.sin(z*1.4)) / 0.047)) -
              0.012 * Math.exp(-sq((q - 0.4) / 0.13)))) -
      lipR * arcDrop((y - hi + lipR) / lipR)
    );
  };
  const edgeX = (z) => sideAt(z, 1);
  // Сгущаем сетку там, где кузов закругляется.
  const upSide = (z, v, low = floorAt(z)) => {
      const r = Math.min(0.4, lipR / Math.max(0.05, crest(z) - low));
      return v < 0.8
        ? (v / 0.8) * (1 - r)
        : 1 - r + r * Math.sin(((v - 0.8) / 0.2) * Math.PI * 0.5);
    },
    toEnds = (v, L, a, b) => {
      const ra = a ? 0.1 / L : 0,
        rb = b ? 0.1 / L : 0,
        k = 0.13;
      if (a && v < k) return ra * (1 - Math.cos((v / k) * Math.PI * 0.5));
      if (b && v > 1 - k)
        return 1 - rb * (1 - Math.cos(((1 - v) / k) * Math.PI * 0.5));
      const v0 = a ? k : 0,
        v1 = b ? 1 - k : 1;
      return ra + ((v - v0) / (v1 - v0)) * (1 - ra - rb);
    };
  const cabW = open ? 0.61 : Math.min(0.86, beam * 0.901),
    capW = cabW * [.887,.89,.88,.785,.907,.915,.83,.817,.806,.762,.755,.755,.806,.83][n];
  const steps = s ? 60 : 148;
  for (const side of [-1, 1]) {
    patch(
      d,
      steps,
      s ? 9 : 24,
      (u, v) => {
        const z = lerp(tail, nose, toEnds(u, nose + rear, 1, 1)),
          lo = floorAt(z),
          hi = crest(z),
          y = Math.max(lo, lerp(sill, hi, upSide(z, v, sill))),
          t = (y - lo) / (hi - lo);
        return [side * sideAt(z, t), lerp(floorAt(z), crest(z), t), z];
      },
      side > 0,
    );
    patch(
      f,
      steps,
      1,
      (u, t) => {
        let z = lerp(tail, nose, u);
        return [side * lerp(0.32, width(z) * 0.935, t), floorAt(z), z];
      },
      true === side > 0,
    );
    for (const axle of axles) {
      const archR = open ? radius - 0.02 : radius,
        arc = open ? 1.05 : Math.acos(Math.min(0.96, (sill - hub) / archR));
      const edge = (t, R, X) => [
        side * X,
        hub + R * Math.cos(t),
        axle + R * Math.sin(t),
      ];
      const outer = (road ? beam + 0.014 : l.w + (n === 4 ? 0.301 : 0.218)) + wide,
        inside = open ? l.w - 0.17 : beam * 0.9;
      patch(
        open || road ? d : f,
        s ? 18 : 38,
        4,
        (u, t) =>
          edge(
            lerp(-arc, arc, u),
            archR + 0.025 + 0.024 * Math.sin(t * Math.PI),
            lerp(inside, outer, t),
          ),
        side < 0,
      );
      patch(
        open ? f : sports ? d : f,
        32,
        2,
        (u, t) =>
          edge(lerp(-arc, arc, u), archR + 0.025 - 0.048 * t, outer + 0.004),
        side < 0,
      );
      if (!open)
        patch(
          T,
          30,
          1,
          (u, t) =>
            edge(lerp(-arc, arc, u), archR - 0.045, lerp(outer, 0.39, t)),
          side < 0,
        );
      if (open) {
        for (const dz of [-0.23, 0.23])
          rod(
            p,
            [side * 0.37, 0.63, axle + dz],
            [side * 0.93, 0.45, axle],
            0.038,
          );
        rod(
          f,
          [side * 0.52, 0.85, axle * 0.74],
          [side * 0.88, 0.49, axle],
          0.046,
        );
      }
    }
  }
  for (const [z0, z1] of [
    [tail, back],
    [screen, nose],
  ])
    patch(
      d,
      s ? 12 : 26,
      s ? 12 : 26,
      (u, t) => {
        let z = lerp(z0, z1, toEnds(t, z1 - z0, z0 === tail, z1 === nose)),
          r = u * 2 - 1;
        return [
          r * edgeX(z),
          crest(z) +
            (0.047 + 0.027 * Math.exp(-sq((Math.abs(r) - 0.68) * 10))) *
              (1 - r ** 4),
          z,
        ];
      },
      true,
    );
  for (const side of [-1, 1])
    patch(
      d,
      3,
      26,
      (u, t) => {
        let z = lerp(back, screen, t);
        return [
          side * lerp(edgeX(z), cabW * 0.97, u),
          crest(z) + 0.02 * u,
          z,
        ];
      },
      side < 0,
    );
  box(_, 0, sill + 0.03, (screen + back) / 2, beam * 1.65, 0.07, screen - back);
  box(_, 0, belt - 0.198, screen - 0.129, cabW * 2, 0.349, 0.293);

  // outer и inner по четыре угла (против часовой), at переводит точку в объём.
  function windowFrame(outer, inner, radius, at, flip, lift, paintBin) {
    const m = s ? 3 : 7,
      n = s ? 4 : 10,
      rows = [];
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let i = 0; i < 4; i++) {
      const P = inner[i],
        A = inner[(i + 3) % 4],
        B = inner[(i + 1) % 4],
        ra = Math.min(radius, dist(P, A) * 0.42),
        rb = Math.min(radius, dist(P, B) * 0.42),
        a = P.map((v, k) => v + ((A[k] - v) / (dist(P, A) || 1)) * ra),
        b = P.map((v, k) => v + ((B[k] - v) / (dist(P, B) || 1)) * rb);
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        rows.push([
          [0, 1].map(
            (k) =>
              (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * P[k] + t * t * b[k],
          ),
          outer[i],
        ]);
      }
      const O = outer[(i + 1) % 4],
        rn = Math.min(radius, dist(B, inner[(i + 2) % 4]) * 0.42),
        rr = Math.min(radius, dist(P, B) * 0.42),
        next = B.map((v, k) => v + ((P[k] - v) / (dist(P, B) || 1)) * rr);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        rows.push([
          [0, 1].map((k) => lerp(b[k], next[k], t)),
          [0, 1].map((k) => lerp(outer[i][k], O[k], t)),
        ]);
      }
    }
    rows.push(rows[0]);
    const N = rows.length - 1;
    patch(
      paintBin,
      N,
      2,
      (u, t) => {
        const [i, o] = rows[Math.round(u * N)];
        return at(lerp(i[0], o[0], t), lerp(i[1], o[1], t), lift);
      },
      flip,
    );
    if (!s)
      patch(
        _,
        N,
        1,
        (u, t) => {
          const [i, o] = rows[Math.round(u * N)];
          return at(lerp(i[0], o[0], t), lerp(i[1], o[1], t), -0.015);
        },
        !flip,
      );
    // Чёрный уплотнитель: откос проёма и тонкий кант.
    patch(
      T,
      N,
      3,
      (u, t) => {
        const [i, o] = rows[Math.round(u * N)],
          L = dist(i, o) || 1,
          k = t < 0.34 ? 0.016 / L : 0,
          d = t < 0.34 ? lift + 0.004 : t < 0.7 ? lift + 0.004 : -0.014;
        return at(lerp(i[0], o[0], k), lerp(i[1], o[1], k), d);
      },
      !flip,
    );
  }
  function cab(side, u, t) {
    return [
      side * (lerp(cabW, capW, t) + 0.019 * Math.sin(t * Math.PI)),
      lerp(belt + 0.018, roof, t),
      lerp(lerp(back, rback, t), lerp(screen, rfront, t), u),
    ];
  }
  for (const side of [-1, 1]) {
    if (!open) {
      bare || patch(g, 14, 6, (u, t) => cab(side, u, t), side > 0);
      const posts =
          !style && n < 6
            ? n === 4 || sports
              ? [0, 0.38, 1]
              : [0, 0.28, 0.57, 1]
            : style === 5
              ? [0, 0.3, 1]
              : n === 8 || n === 9 || n === 10 || style === 4 || style === 6
                ? [0, 0.4, 1]
                : style === 3 || style === 1
                  ? [0, 0.3, 0.6, 1]
                  : [0, 0.22, 0.56, 1],
        low = belt + 0.018,
        zAt = (U, y) => cab(1, U, (y - low) / (roof - low))[2],
        onSide = (z, y, off) => {
          const t = clamp((y - low) / (roof - low));
          return [
            side *
              (lerp(cabW, capW, t) + 0.019 * Math.sin(t * Math.PI) + off),
            y,
            z,
          ];
        };
      for (let k = 0; k + 1 < posts.length && !bare; k++) {
        const U0 = posts[k],
          U1 = posts[k + 1],
          y0 = belt + 0.05,
          y1 = roof - 0.062;
        const grow = (U) =>
            Math.min(
              1.7,
              Math.hypot(1, (zAt(U, roof) - zAt(U, low)) / (roof - low)),
            ),
          w0 = (U0 === 0 ? 0.085 : 0.036) * grow(U0),
          w1 = (U1 === 1 ? 0.07 : 0.036) * grow(U1);
        const q = [
          [zAt(U0, y0) + w0, y0],
          [zAt(U1, y0) - w1, y0],
          [zAt(U1, y1) - w1, y1],
          [zAt(U0, y1) + w0, y1],
        ];
        for (const [a, b] of [
          [0, 1],
          [3, 2],
        ])
          if (q[b][0] - q[a][0] < 0.06) {
            const mid = (q[a][0] + q[b][0]) / 2;
            q[a][0] = mid - 0.03;
            q[b][0] = mid + 0.03;
          }
        windowFrame(
          [
            [zAt(U0, low), low - 0.02],
            [zAt(U1, low), low - 0.02],
            [zAt(U1, roof), roof],
            [zAt(U0, roof), roof],
          ],
          q,
          0.075,
          onSide,
          side < 0,
          0.02,
          d,
        );
      }
      for (const U of posts) {
        if (U > 0 && U < 1 && !bare)
          patch(
            f,
            1,
            6,
            (u, t) => {
              const y = lerp(belt + 0.045, roof - 0.058, t);
              return onSide(zAt(U, y) + (u - 0.5) * 0.066, y, 0.0245);
            },
            side > 0,
          );
        if (U > 0 && U < 1) {
          let Z = lerp(back, screen, U);
          patch(
            f,
            1,
            16,
            (u, t) => {
              let z = Z + 0.012 * (u - 0.5);
              return [
                side * (sideAt(z, t) + 0.004),
                lerp(floorAt(z), crest(z), t),
                z,
              ];
            },
            side > 0,
          );
          box(
            f,
            side * (width(Z + 0.15) + 0.009),
            belt - 0.144,
            Z + 0.15,
            0.044,
            0.042,
            0.161,
          );
        }
      }
      rod(f, cab(side, 0, 0), cab(side, 1, 0), 0.032);
      const anchor = cab(side, 0.94, 0.12);
      rod(f, anchor, [side * (beam + 0.103), belt + 0.12, anchor[2]], 0.031);
      f.push(
        new Xn(1, s ? 8 : 18, s ? 6 : 12)
          .scale(0.108, 0.072, 0.07)
          .translate(side * (beam + 0.124), belt + 0.146, anchor[2]),
      );
      box(
        v,
        side * (beam + 0.124),
        belt + 0.146,
        anchor[2] - 0.074,
        0.142,
        0.078,
        0.012,
      );
    } else {
      for (const u of [0, 1]) rod(f, cab(side, u, 0), cab(side, u, 1), 0.049);
      rod(f, cab(side, 0, 1), [side * 0.43, 0.83, -1.84], 0.045);
      rod(d, cab(side, 0, 0), cab(side, 1, 0), 0.051);
      rod(f, cab(side, 0, 1), cab(-side, 0, 0), 0.028);
      rod(f, cab(side, 1, 0), [side * 0.38, 0.71, 1.93], 0.037);
    }
    if (!sports && !open) {
      const mid = l.six ? 0.275 : 0,
        span = l.six ? 1.17 : 1.34;
      box(f, side * (beam + 0.018), sill + 0.017, mid, 0.185, 0.083, span);
      box(
        p,
        side * (beam + 0.074),
        sill + 0.059,
        mid,
        0.04,
        0.012,
        span * 0.88,
      );
    }
    pad(side*.349,belt-.27,-.2,.448,.161,.508);
    if(!s){
      for(const j of [-1,1]){
        pad(side*.349+j*.183,belt-.207,-.195,.079,.103,.464,-.045);
        rod(p,[side*.349+j*.091,belt+.041,-.436],[side*.349+j*.091,Math.min(belt+.37,roof-.17),-.47],.012);
      }
      for(let j=-2;j<3;j++)box(T,side*.349,belt-.188,-.201+j*.063,.257,.007,.009);
    }
    pad(side * 0.349, belt + 0.02 - Math.max(0, 0.5 - roof + belt) * 0.5, -0.42, 0.44, Math.min(0.6, (roof - belt) * 1.15), 0.15, -0.15);
    pad(side * 0.349, Math.min(belt + 0.37, roof - 0.17), -0.475, 0.25, Math.min(0.15, (roof - belt) * 0.3), 0.1, -0.1);
    for (const e of [-1, 1])
      pad(side * 0.349 + e * 0.19, belt - Math.max(0, 0.5 - roof + belt) * 0.5, -0.375, 0.08, Math.min(0.5, (roof - belt) * 0.95), 0.15, -0.15);
    if (!open) {
      box(_, side * (cabW - 0.03), belt - 0.2, (back + screen) / 2, 0.03, 0.44, (screen - back) * 0.97);
      if (back < -1.3)
        pad(side * 0.33, belt - 0.06, Math.max(back + 0.5, -1.2), 0.62, 0.46, 0.14, -0.2);
    }
  }
  for (const sign of [1, -1]) {
    const Z = sign === 1 ? nose : tail,
      H = crest(Z),
      W = width(Z);
    patch(
      d,
      16,
      12,
      (u, v) => {
        const t = upSide(Z, v);
        return [(2 * u - 1) * sideAt(Z, t), lerp(floorAt(Z), H, t), Z];
      },
      sign < 0,
    );
    patch(
      d,
      16,
      1,
      (u, t) => {
        let r = 2 * u - 1;
        return [
          r * edgeX(Z),
          H +
            t *
              (0.047 + 0.027 * Math.exp(-sq((Math.abs(r) - 0.68) * 10))) *
              (1 - r ** 4),
          Z,
        ];
      },
      sign < 0,
    );
    if (!open && (sign > 0 || !bare))
      patch(
        g,
        16,
        8,
        (u, t) => {
          let q = cab(1, sign > 0 ? 1 : 0, t);
          return [
            (u * 2 - 1) * q[0],
            q[1],
            q[2] + sign * 0.056 * (1 - sq(2 * u - 1)) * Math.sin(t * Math.PI),
          ];
        },
        sign < 0,
      );
    const height = lowY;
    patch(
      f,
      s ? 12 : 28,
      s ? 6 : 12,
      (u, t) => {
        const r = 2 * u - 1,
          a = t * Math.PI,
          fat = 1 - r ** 12;
        return [
          r * W * 1.012,
          height + 0.098 * Math.cos(a),
          Z + sign * (0.118 * Math.pow(Math.sin(a), 0.55) * fat - 0.012),
        ];
      },
      sign > 0,
    );
    if (!open && !s)
      patch(
        p,
        20,
        4,
        (u, t) => [
          (2 * u - 1) * W * 0.46,
          lerp(height - 0.09, height - 0.215, t),
          Z + sign * (0.085 - 0.13 * t * t),
        ],
        sign > 0,
      );
    box(p, 0, height - 0.06, Z + sign * 0.102, W * 1.22, 0.058, 0.019);
    if (sign < 0) {
      if(!open)box(f, 0, height + 0.165, Z - 0.025, 0.498, 0.151, 0.051);
      if(!open)box(p, 0, height + 0.165, Z - 0.057, 0.398, 0.109, 0.016);
      const pipes = [[0,1,6].includes(n)?[.66]:[-.70,.70],[-.72,.72],[0],[],[-.24,-.08,.08,.24]][r[14]||0];
      for(const a of pipes){
        const x=a*W,y=open?.65:height-.105,z=Z-(open?.32:.18);
        v.push(new Jt(.053,.056,.36,18,1,true).rotateX(Math.PI/2).translate(x,y,z+.18),
          new Oe(.054,.008,6,18).translate(x,y,z));
        f.push(new Jt(.048,.048,.012,16).rotateX(Math.PI/2).translate(x,y,z+.035));
        outlets28.push(new D(x,y,bendAt(x,y,z)-.005));
      }
    }
  }
  if(r[14]===3)for(const side of [-1,1]){
    const x=side*(beam+.08),y=sill+.035,z=-.53;
    v.push(new Jt(.052,.056,.58,18,1,true).rotateX(Math.PI/2).translate(x,y,z+.29),new Oe(.054,.007,6,18).translate(x,y,z));
    f.push(new Jt(.048,.048,.01,16).rotateX(Math.PI/2).translate(x,y,z+.03));
    outlets28.push(new D(x,y,z-.005));
  }
  const roofBin = [d, K, WH][r[15]];
  if (!bare)
  patch(
    roofBin,
    s ? 10 : 16,
    s ? 7 : 12,
    (u, t) => {
      let r = u * 2 - 1;
      return [
        r * (capW + 0.02),
        roof +
          0.012 +
          (open ? 0.05 : 0.078) *
            (1 - Math.abs(r) ** 2.6) *
            (1 - Math.abs(2 * t - 1) ** 3.2),
        lerp(rback - 0.012, rfront + 0.012, t),
      ];
    },
    true,
  );
  if (!bare)
  for (let side of [-1, 1])
    rod(
      roofBin,
      [side * capW, roof, rback],
      [side * capW, roof, rfront],
      0.032,
    );
  for (let z of bare ? [rfront] : [rfront, rback]) {
    rod(z === rfront ? d : roofBin, [-capW, roof, z], [capW, roof, z], 0.032);
    for (const e of [-1, 1])
      d.push(new Xn(0.032, 10, 8).translate(e * capW, roof, z));
  }
  if (!open) {
    // Потолок, чёрная кромка стёкол и нити обогрева.
    bare || box(_, 0, roof - 0.005, (rback + rfront) / 2, capW * 1.96, 0.02, rfront - rback);
    for (const sign of bare ? [1] : [1, -1]) {
      const strip = (bin, a, b, w = 1) =>
        patch(
          bin,
          16,
          1,
          (u, v) => {
            const t = lerp(a, b, v),
              q = cab(1, sign > 0 ? 1 : 0, t),
              r = (u * 2 - 1) * w;
            return [
              r * q[0] * 0.995,
              q[1],
              q[2] +
                sign *
                  (0.004 + 0.056 * (1 - r * r) * Math.sin(t * Math.PI)),
            ];
          },
          sign < 0,
        );
      {
        const U = sign > 0 ? 1 : 0,
          H = Math.hypot(roof - belt, cab(1, U, 1)[2] - cab(1, U, 0)[2]),
          half = (v) => cab(1, U, clamp(v / H))[0],
          a = 0.07,
          b = H - 0.075;
        windowFrame(
          [
            [-half(0), 0],
            [half(0), 0],
            [half(H), H],
            [-half(H), H],
          ],
          [
            [-half(a) + 0.075, a],
            [half(a) - 0.075, a],
            [half(b) - 0.075, b],
            [-half(b) + 0.075, b],
          ],
          0.11,
          (X, v, off) => {
            const t = clamp(v / H),
              q = cab(1, U, t),
              r = X / q[0];
            return [
              X,
              q[1] + off * 0.5,
              q[2] +
                sign *
                  (off + 0.056 * (1 - r * r) * Math.sin(t * Math.PI)),
            ];
          },
          sign > 0,
          0.006,
          T,
        );
      }
      if (sign < 0 && !s)
        for (let k = 1; k < 9; k++) strip(f, 0.12 + k * 0.085, 0.125 + k * 0.085, 0.88);
    }
    for (let side of [-1, 1]) {
      rod(
        f,
        [side * 0.45, belt + 0.066, screen - 0.03],
        [side * 0.094, belt + 0.117, screen - 0.063],
        0.012,
      );
      rod(
        f,
        [side * 0.44, belt + 0.075, screen - 0.04],
        [side * 0.61, belt + 0.099, screen - 0.069],
        0.011,
      );
      box(
        f,
        side * width(nose) * 0.708,
        sports ? lowY + 0.112 : 0.789,
        nose + 0.032,
        0.235,
        0.082,
        0.084,
      );
      box(
        y,
        side * width(nose) * 0.708,
        sports ? lowY + 0.112 : 0.789,
        nose + 0.081,
        0.146,
        0.027,
        0.018,
      );
      box(
        f,
        side * 0.448,
        crest(screen + 0.23) + 0.052,
        screen + 0.23,
        0.226,
        0.022,
        0.055,
      );
    }
    slim || box(f, 0, sports ? lowY + 0.141 : 0.794, nose + 0.029, 0.736, 0.114, 0.068);
    for (let k = -5; k <= 5 && !slim; k++)
      box(
        p,
        k * 0.062,
        sports ? lowY + 0.141 : 0.794,
        nose + 0.068,
        0.011,
        0.089,
        0.012,
      );
  }
  // Edge trim, lighting and model-specific equipment.
  for (const side of [-1, 1]) {
    if (!open) {
      for (const U of bare ? [1] : [0, 1])
        for (let j = 0; j < 5; j++)
          rod(d, cab(side, U, j / 5), cab(side, U, (j + 1) / 5), 0.03);
      const a = cab(side, 0, 0),
        b0 = cab(side, 1, 0);
      rod(p, [a[0], a[1] + 0.014, a[2]], [b0[0], b0[1] + 0.014, b0[2]], 0.012);
      for (let j = 0; j < 6; j++) {
        const hood = (t) => {
          let z = lerp(screen + 0.05, nose - 0.105, t),
            q = 0.633 + 0.1 * t;
          return [
            side * q * edgeX(z),
            crest(z) +
              (0.047 + 0.027 * Math.exp(-sq((q - 0.68) * 10))) * (1 - q ** 4) +
              0.004,
            z,
          ];
        };
        rod(T, hood(j / 6), hood((j + 1) / 6), 0.007);
      }
      if (!sports) {
        box(f, side * 0.692, sill + 0.175, nose + 0.127, 0.187, 0.143, 0.093);
        box(p, side * 0.692, sill + 0.195, nose + 0.182, 0.107, 0.032, 0.016);
        const rearZ = l.six ? -2.52 : -l.wb;
        box(
          T,
          side * l.w,
          Math.max(0.13, sill - 0.12),
          rearZ - radius - 0.04,
          0.308,
          0.316,
          0.034,
        );
      }
    } else {
      rod(f, [side * 0.47, 0.52, 1.42], [side * 0.47, 0.53, -1.49], 0.047);
      rod(f, [side * 0.42, 0.54, 0.86], [side * 0.48, 0.92, -0.69], 0.036);
      for (let ax of axles) {
        const p1 = [side * 0.497, 0.859, ax * 0.74],
          p2 = [side * 0.85, 0.48, ax];
        for (let j = 0; j < 5; j++) {
          const t = (j + 1) / 6;
          A.push(
            new Oe(0.068, 0.014, 6, 12)
              .rotateX(0.78 * Math.sign(ax))
              .translate(...p1.map((v, k) => lerp(v, p2[k], t))),
          );
        }
      }
    }
  }
  if (!open) {
    box(T, 0, belt + 0.038, screen - 0.01, cabW * 1.94, 0.05, 0.055);
    box(T, 0, belt + 0.039, back + 0.012, cabW * 1.94, 0.055, 0.05);
    if (!bare) box(m, 0, roof - 0.041, rback - 0.054, 0.48, 0.032, 0.025);
    else {
      box(_, 0, belt - 0.02, (back - 0.72) / 2, cabW * 1.94, 0.05, Math.max(0.1, -0.72 - back));
      for (const side of [-1, 1]) {
        const x = side * 0.349;
        for (const e of [-0.15, 0.15])
          rod(v, [x + e, belt - 0.05, -0.68], [x + e, belt + 0.4, -0.66], 0.022);
        rod(v, [x - 0.15, belt + 0.4, -0.66], [x + 0.15, belt + 0.4, -0.66], 0.022);
      }
    }
  }
  const rack = n === 0 && (!style || style === 3);
  if (n === 0) {
    for (const side of [-1, 1]) {
      if (rack) box(T, side * 0.582, roof + 0.113, -0.696, 0.059, 0.083, 1.896);
      rod(
        f,
        [side * 0.31, 0.597, nose + 0.174],
        [side * 0.29, 0.877, nose + 0.171],
        0.032,
      );
      rod(
        p,
        [side * 0.303, 0.629, nose + 0.175],
        [side * 0.549, 0.589, nose + 0.134],
        0.021,
      );
      box(f, side * 0.63, 0.641, -0.015, 0.052, 0.181, 1.12);
    }
    box(f, 0, 0.878, nose + 0.171, 0.65, 0.058, 0.064);
    box(p, 0, 0.592, nose + 0.184, 0.454, 0.126, 0.048);
    box(f, 0, 0.592, nose + 0.214, 0.345, 0.046, 0.026);
    if (rack) box(f, 0, roof + 0.167, 0.158, 1.132, 0.135, 0.142);
    for (let j = -5; j <= 5 && rack; j++)
      box(y, j * 0.094, roof + 0.167, 0.237, 0.062, 0.058, 0.016);
  }
  if (n === 1 && bed && !style) {
    box(T, 0, belt + 0.223, -1.863, 1.708, 0.065, 1.31);
    for (let j = 0; j < 6; j++)
      box(p, 0, belt + 0.257, -1.36 - j * 0.2, 1.59, 0.012, 0.019);
    for (const side of [-1, 1])
      box(f, side * 0.834, belt + 0.26, -1.883, 0.038, 0.045, 1.272);
  }
  if (n === 3) {
    box(f, 0, 0.327, nose + 0.066, 1.73, 0.056, 0.28);
    for (const side of [-1, 1]) {
      box(f, side * 0.663, 0.562, nose + 0.031, 0.226, 0.166, 0.054);
      for (let i = 0; i < 3; i++)
        box(
          p,
          side * 0.665,
          0.511 + 0.05 * i,
          nose + 0.065,
          0.205,
          0.011,
          0.019,
        );
      for (let i = 0; i < 3; i++)
        box(
          T,
          side * (0.877 + 0.008 * i),
          0.507,
          tail + 0.25 + i * 0.128,
          0.04,
          0.174,
          0.055,
        );
    }
    for (let i = -3; i <= 3; i++)
      box(T, i * 0.162, 0.331, tail - 0.056, 0.022, 0.157, 0.207);
  }
  if (n === 4) {
    for (const side of [-1, 1]) {
      rod(
        f,
        [side * 0.81, 0.69, nose + 0.17],
        [side * 0.938, 0.67, nose - 0.033],
        0.043,
      );
      rod(
        f,
        [side * 0.837, 1.253, nose + 0.172],
        [side * 0.836, 0.661, nose + 0.172],
        0.043,
      );
      box(x, side * 0.832, 1.265, nose + 0.195, 0.063, 0.048, 0.031);
    }
    box(f, 0, 0.684, nose + 0.18, 1.74, 0.12, 0.084);
  }
  if (l.six) {
    for (let side of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        box(f, side * 0.984, 1.813, -1.866 - 0.445 * j, 0.038, 0.286, 0.044);
      box(T, side * 0.983, 2.064, -2.336, 0.061, 0.074, 1.865);
      box(x, side * 1.154, 0.776, -1.829, 0.049, 0.046, 0.12);
    }
    for (let k = 0; k < 5; k++)
      box(p, 0, 2.061, -1.532 - 0.406 * k, 1.97, 0.041, 0.051);
  }
  const lampX = width(nose) * 0.725,
    backX = width(tail) * 0.733,
    backY = sports ? belt - (n === 10 ? 0.14 : 0.162) : belt - 0.131;
  // У каждой дорожной машины своё лицо.
  if (slim) {
    const W = width(nose);
    for (const side of [-1, 1]) {
      box(K, side * lampX, head + 0.03, nose + 0.012, 0.42, 0.075, 0.06);
      box(K, side * W * 0.66, lowY + 0.05, nose + 0.06, W * 0.5, 0.17, 0.09);
      for (let j = 0; j < 3; j++)
        box(p, side * W * 0.66, lowY + 0.005 + j * 0.045, nose + 0.108, W * 0.46, 0.007, 0.012);
    }
    box(K, 0, lowY + (n === 10 ? 0.02 : 0.06), nose + 0.05, W * (n === 10 ? 0.62 : 0.72), n === 10 ? 0.1 : 0.17, 0.09);
  } else
    box(
      f,
      0,
      head,
      nose + 0.014,
      width(nose) * 1.86,
      open ? 0.142 : n === 8 ? 0.2 : sports ? 0.151 : 0.222,
      0.069,
    );
  for (let side of [-1, 1]) {
    const X = side * lampX;
    if (slim) {
      // Узкая фара: линия света и две линзы.
      for (let j = 0; j < 5; j++)
        box(y, X + side * (j - 2) * 0.075, head + 0.047 + j * 0.005, nose + 0.046 - 0.002 * j, 0.077, 0.013, 0.014);
      for (const j of [-0.5, 0.5]) {
        v.push(new Oe(0.024, 0.006, 6, 16).translate(X + j * 0.13, head + 0.012, nose + 0.045));
        y.push(new Xn(0.018, 10, 8).scale(1, 1, 0.5).translate(X + j * 0.13, head + 0.012, nose + 0.043));
      }
    } else if (n === 8) {
      for (const j of [-0.5, 0.5]) {
        v.push(new Oe(0.066, 0.011, 8, s ? 14 : 26).translate(X + j * 0.17, head, nose + 0.06));
        y.push(new Xn(0.052, 16, 10).scale(1, 1, 0.35).translate(X + j * 0.17, head, nose + 0.05));
      }
    } else if (n === 0 || open || n === 6) {
      const R = open ? 0.077 : n === 6 ? 0.088 : 0.131;
      f.push(
        new Jt(R + 0.032, R + 0.032, 0.078, 28)
          .rotateX(Math.PI / 2)
          .translate(X, head, nose + 0.05),
      );
      y.push(
        new Oe(R * 0.93, 0.011, 7, 32).translate(X, head, nose + 0.096),
        new Xn(R * 0.3, 14, 10)
          .scale(1, 1, 0.6)
          .translate(X, head, nose + 0.094),
      );
      v.push(
        new Jt(R * 0.84, R * 0.4, 0.03, s ? 14 : 28, 1, true)
          .rotateX(Math.PI / 2)
          .translate(X, head, nose + 0.1),
        new Jt(R * 0.42, R * 0.42, 0.012, 20)
          .rotateX(Math.PI / 2)
          .translate(X, head, nose + 0.088),
      );
    } else {
      const len = sports ? 0.364 : 0.39;
      box(y, X, head + 0.05, nose + 0.062, len, 0.031, 0.021);
      box(
        y,
        X + side * (len / 2 - 0.016),
        head + 0.005,
        nose + 0.062,
        0.033,
        0.102,
        0.023,
      );
      for (let j = -1; j <= 1; j++) {
        if (s) {
          box(y, X + j * 0.084, head - 0.018, nose + 0.06, 0.052, 0.043, 0.02);
          continue;
        }
        v.push(
          new Oe(0.031, 0.008, 8, 20).translate(
            X + j * 0.09,
            head - 0.018,
            nose + 0.062,
          ),
        );
        y.push(
          new Xn(0.024, 12, 8)
            .scale(1, 1, 0.5)
            .translate(X + j * 0.09, head - 0.018, nose + 0.058),
        );
      }
    }
    slim || box(x, X, head - 0.087, nose + 0.061, open ? 0.068 : 0.144, 0.026, 0.02);
    box(
      f,
      side * backX,
      backY,
      tail - 0.024,
      open ? 0.175 : 0.363,
      0.177,
      0.069,
    );
    if([2,6,8].includes(n)){
      for(const dx of (open?[0]:[-.078,.078])){
        m.push(new Oe(open?.061:.055,.014,6,20).translate(side*backX+dx,backY,tail-.077));
        f.push(new Jt(.039,.039,.018,16).rotateX(Math.PI/2).translate(side*backX+dx,backY,tail-.07))
      }
    }else if([3,9,10].includes(n)){
      for(let i=0;i<6;i++){
        const cx=side*(backX-.132+i*.052);
        box(m,cx,backY+i*.005,tail-.073,.043,n===9?.072:.034,.019);
      }
      if(n!==3)box(m,side*backX*.43,backY+.007,tail-.068,backX*.86,.016,.02)
    }else{
      for(let j of [-1,1])box(m,side*backX,backY+j*.042,tail-.066,.305,.026,.021);
      for(let j=-3;j<=3;j++)box(m,side*backX+j*.039,backY,tail-.07,.009,.091,.013)
    }
    if (truck || n === 0)
      box(m, side * (backX + 0.141), backY, tail - 0.067, 0.034, 0.127, 0.019);
    if (!open && !sports)
      box(x, side * backX, backY - 0.006, tail - 0.069, 0.136, 0.018, 0.018);
  }
  if(!slim){
    const bars=trims29[n][4],bw=lampX*(open?.9:1.16);
    for(let j=0;j<bars;j++){
      const h0=j/(bars-1)-.5;
      if([0,2,4,6].includes(n))box(p,h0*bw,head,nose+.067,.019,open?.094:.153,.032);
      else box(n===3?K:p,0,head+h0*(sports?.127:.17),nose+.064,bw,.008,.024)
    }
  }
  slim || box(f, 0, head, nose + 0.075, 0.153, 0.103, 0.023);
  for (let sign of [-1, 1])
    rod(
      v,
      [0, head + 0.034, nose + 0.094],
      [sign * 0.052, head - 0.025, nose + 0.094],
      0.012,
    );
  if (bed) {
    const end = back - 0.08,
      deep = end - tail - 0.14;
    box(f, 0, belt + 0.064, (end + tail) / 2, beam * 1.68, 0.084, deep);
    for (let j = -4; j <= 4; j++)
      box(
        p,
        j * 0.16,
        belt + 0.11,
        (end + tail) / 2,
        0.031,
        0.024,
        deep * 0.96,
      );
    for (let side of [-1, 1]) {
      box(
        d,
        side * beam * 0.874,
        belt + 0.113,
        (end + tail) / 2,
        0.134,
        0.227,
        deep + 0.109,
      );
      box(
        f,
        side * beam * 0.874,
        belt + 0.24,
        (end + tail) / 2,
        0.149,
        0.048,
        deep + 0.114,
      );
      rod(
        f,
        [side * 0.69, belt + 0.205, end],
        [side * 0.64, roof - 0.02, end - 0.089],
        0.051,
      );
      rod(
        f,
        [side * 0.64, roof - 0.02, end - 0.089],
        [side * 0.77, belt + 0.204, Math.max(tail + 0.12, end - 0.81)],
        0.05,
      );
    }
    box(d, 0, belt + 0.085, tail + 0.029, beam * 1.67, 0.21, 0.104);
    box(f, 0, belt + 0.074, tail - 0.032, 0.297, 0.069, 0.042);
    box(f, 0, roof, end - 0.089, 1.4, 0.099, 0.12);
    for (let j = -4; j <= 4; j++)
      box(y, j * 0.134, roof, end - 0.023, 0.103, 0.053, 0.029);
  }
  if (rack) {
    for (let side of [-1, 1])
      rod(
        f,
        [side * 0.599, roof + 0.122, -1.68],
        [side * 0.599, roof + 0.122, 0.21],
        0.037,
      );
    for (let j = 0; j < 5; j++)
      box(f, 0, roof + 0.1, -1.56 + 0.404 * j, 1.24, 0.057, 0.058);
  }
  if (open) {
    box(f, 0, roof + 0.103, 0.185, 0.949, 0.166, 0.139);
    for (let j = -2; j <= 2; j++)
      y.push(
        new Jt(0.067, 0.067, 0.09, 16)
          .rotateX(Math.PI / 2)
          .translate(0.18 * j, roof + 0.103, 0.273),
      );
    box(p, 0, 0.991, -1.434, 0.689, 0.388, 0.661);
    for (let j = 0; j < 6; j++)
      box(f, 0, 1.02 + j * 0.04, -1.435, 0.738, 0.019, 0.675);
  }
  if (sports) {
    if (n === 3 && !r[8] && !bed) {
      box(f, 0, 1.365, -1.878, 1.835, 0.056, 0.335);
      for (let side of [-1, 1]) {
        box(f, side * 0.537, 1.198, -1.851, 0.044, 0.333, 0.125);
        box(d, side * 0.918, 1.37, -1.874, 0.036, 0.183, 0.374);
      }
    }
    for (let side of [-1, 1]) {
      box(f, side * (beam - 0.122), sill + 0.017, 0, 0.156, 0.093, l.wb * 1.075);
      if (n !== 3) continue;
      for (let j = 0; j < 3; j++)
        box(
          f,
          side * 0.528,
          1.046 - 0.016 * j,
          1.461 + 0.081 * j,
          0.23,
          0.024,
          0.047,
        );
    }
    box(m, 0, backY + 0.042, tail - 0.069, backX * 1.83, 0.024, 0.017);
  }
  // ---------- детали из мастерской
  const hoodY = (X, z) => {
    const q = Math.min(1, Math.abs(X) / edgeX(z));
    return crest(z) + (0.047 + 0.027 * Math.exp(-sq((q - 0.68) * 10))) * (1 - q ** 4);
  };
  if(!s){
    for(const side of [-1,1]){
      if(!open){
        const z0=screen+.12,z1=nose-.14;
        const line=t=>{const z=lerp(z0,z1,t),x=side*edgeX(z)*(.49+.086*t);return [x,hoodY(x,z)+.008,z]};
        for(let k=0;k<12;k++)rod(d,line(k/12),line((k+1)/12),sports?.011:.014);
        if(!r[7]&&[1,3,4,5,8,9,10].includes(n)){
          const count=trims29[n][4]%4+3;
          for(let k=0;k<count;k++){
            const z=lerp(z0,z1,.29+.061*k),x=side*edgeX(z)*.342;
            box(K,x,hoodY(x,z)+.012,z,.154,.016,.036);
            box(p,x,hoodY(x,z)+.022,z-.014,.148,.006,.008)
          }
        }
        const A=side*(beam+.126),az=cab(side,.94,.12)[2];
        box(x,A,belt+.146,az+.067,.132,.011,.012);
      }
      const zz=l.six?.28:0,span=Math.max(.54,Math.min(l.six?1.22:1.66,2*(l.wb-radius)-.1));
      if(sports){
        box(K,side*beam*.97,sill+.033,zz,.118,.088,span);
        box(p,side*(beam+.028),sill+.032,zz,.012,.012,span*.92);
        for(let i=0;i<3;i++)box(f,side*(beam+.007),sill+.18+i*.043,-span*.31,.034,.018,.23-i*.025)
      }else{
        for(let i=-3;i<=3;i++)box(T,side*(beam+.066),sill+.066,zz+i*span/8,.092,.014,.038);
        for(const a of axles)for(let k=-3;k<=3;k++){
          const ang=k*.365;
          p.push(new Jt(.013,.013,.017,6).rotateZ(Math.PI/2).translate(side*(open?l.w+.223:l.w+(n===4?.309:.225)+wide),hub+radius*Math.cos(ang),a+radius*Math.sin(ang)))
        }
      }
    }
    if(sports){
      for(let j=-3;j<=3;j++)if(Math.abs(j)!==1)box(f,j*.142,lowY-.091,tail-.044,.017,.097,.224);
      box(K,0,lowY-.031,tail-.069,beam*1.61,.024,.119);
    }
  }
  const overHood = (bin, x0, x1, z0, z1, up) =>
    patch(
      bin,
      s ? 6 : 12,
      s ? 6 : 14,
      (u, t) => {
        const z = lerp(z0, z1, t),
          X = lerp(x0, x1, u) * edgeX(z);
        return [X, hoodY(X, z) + up(u, t), z];
      },
      true,
    );
  if (!open) {
    const front = nose - 0.12,
      mid = (screen + nose) / 2;
    if (r[7] === 1)
      for (const side of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const z = mid + 0.22 - k * 0.13,
            X = side * 0.3;
          K.push(new Ze(0.24, 0.018, 0.07).rotateX(-0.35).translate(X, hoodY(X, z) + 0.012, z));
        }
    if (r[7] === 2) {
      overHood(d, -0.36, 0.36, screen + 0.12, front - 0.05, (u, t) => 0.075 * Math.sin(u * Math.PI) ** 0.6 * Math.sin(Math.min(1, t * 1.5 + 0.02) * Math.PI * 0.5) * (1 - ease((t - 0.72) / 0.28)));
      box(K, 0, hoodY(0, front - 0.3) + 0.045, front - 0.27, 0.34, 0.034, 0.05);
    }
    if (r[7] === 3) overHood(K, -0.61, 0.61, screen + 0.07, front, () => 0.005);
    if (r[7] === 4) {
      const y0 = hoodY(0, mid),
        z = mid + 0.02;
      box(f, 0, y0 + 0.015, z, 0.5, 0.05, 0.62);
      box(v, 0, y0 + 0.1, z - 0.04, 0.32, 0.15, 0.42);
      for (let k = -3; k <= 3; k++) box(p, 0, y0 + 0.1, z - 0.04 + k * 0.058, 0.345, 0.165, 0.014);
      v.push(new Jt(0.075, 0.075, 0.05, 20).rotateX(Math.PI / 2).translate(0, y0 + 0.1, z + 0.2));
      box(K, 0, y0 + 0.235, z - 0.01, 0.36, 0.13, 0.3);
      for (const x of [-0.115, 0, 0.115]) v.push(new Jt(0.05, 0.05, 0.02, 18).rotateX(Math.PI / 2).translate(x, y0 + 0.235, z + 0.145));
    }
    const bY = lowY,
      W = width(nose);
    if (r[17]) {
      for (const side of [-1, 1]) {
        box(K, side * (beam + 0.03), sill - 0.015, 0, 0.15, 0.055, l.wb * 1.12);
        for (const q of [-1, 1]) box(K, side * (beam + 0.09), sill + 0.05, q * l.wb * 0.52, 0.02, 0.15, 0.16);
      }
    }
    if (r[18]) {
      const T = width(tail) * 0.72,
        z = tail - 0.02;
      box(K, 0, bY - 0.13, z - 0.02, T * 2, 0.035, 0.34);
      const fins = r[18] === 2 ? 7 : 4;
      for (let k = 0; k < fins; k++) {
        const x = ((k / (fins - 1)) * 2 - 1) * T * 0.82;
        K.push(new Ze(0.018, 0.15, 0.36).rotateX(0.16).translate(x, bY - 0.09, z - 0.05));
      }
      if (r[18] === 2) box(m, 0, bY - 0.07, z - 0.2, 0.16, 0.06, 0.02);
    }
    if (r[19] && !bare) {
      const top = roof + 0.07;
      if (r[19] === 1) K.push(new Bs(0.07, 0.17, 4).scale(0.35, 1, 1.9).rotateX(-0.5).translate(0, top + 0.05, rback + 0.16));
      if (r[19] === 2) {
        const z = rfront - 0.34;
        box(K, 0, top + 0.05, z, 0.42, 0.11, 0.5);
        box(f, 0, top + 0.055, z + 0.245, 0.36, 0.075, 0.03);
      }
      if (r[19] === 3) {
        const z = rfront - 0.12;
        box(f, 0, top + 0.05, z, capW * 1.5, 0.05, 0.08);
        for (let k = 0; k < 6; k++) box(y, (k / 5 - 0.5) * capW * 1.36, top + 0.075, z + 0.045, 0.13, 0.085, 0.03);
      }
    }
    if (r[24]) {
      const y0 = bY + 0.16,
        z = tail - 0.2;
      box([null, K, K, WH][r[24]], 0, y0, z, 0.3, 0.2, 0.22);
      box(v, 0, y0, z - 0.115, 0.17, 0.02, 0.02);
      for (const side of [-1, 1]) rod(f, [side * 0.16, y0 - 0.06, z], [side * 0.3, y0 - 0.1, tail + 0.12], 0.022);
    }
    if (r[6] === 1 || r[6] === 3) {
      const out = r[6] === 3 ? 0.17 : 0.09;
      patch(
        K,
        s ? 10 : 24,
        3,
        (u, t) => {
          const e = u * 2 - 1;
          return [e * W * 1.03, bY - 0.115 - (t > 0.5 ? 0.022 : 0), nose - 0.1 + (t > 0.2 && t < 0.8 ? out + 0.12 : 0) * (1 - 0.35 * e ** 6)];
        },
        true,
      );
      for (const side of [-1, 1]) {
        box(K, side * W * 0.7, bY + 0.02, nose + 0.1, W * 0.36, 0.12, 0.05);
        for (let k = -1; k <= 1; k++) box(p, side * W * 0.7, bY + 0.02 + k * 0.035, nose + 0.127, W * 0.33, 0.007, 0.012);
        if (r[6] === 3)
          for (const k of [0, 1])
            K.push(new Ze(0.17, 0.012, 0.16).rotateZ(side * 0.3).rotateX(0.25).translate(side * W * 0.97, bY + 0.1 + k * 0.11, nose + 0.02 - k * 0.03));
        box(K, side * (beam + 0.01), sill - 0.005, 0, 0.09, 0.05, l.wb * 1.05);
      }
    }
    if (r[6] === 2) {
      const top = head - 0.02,
        z = nose + 0.2;
      rod(f, [-W * 0.62, bY + 0.02, z], [W * 0.62, bY + 0.02, z], 0.036);
      rod(f, [-W * 0.42, top, z - 0.03], [W * 0.42, top, z - 0.03], 0.033);
      for (const side of [-1, 1]) {
        rod(f, [side * W * 0.62, bY + 0.02, z], [side * W * 0.42, top, z - 0.03], 0.033);
        rod(f, [side * W * 0.3, bY - 0.06, z - 0.02], [side * W * 0.3, top, z - 0.03], 0.028);
        rod(f, [side * W * 0.5, bY, z], [side * W * 0.5, bY, nose - 0.05], 0.03);
      }
    }
    if (r[8]) {
      const high = rback < tail * 0.6 && !bare && !bed,
        z = high ? rback - 0.1 : tail + 0.2,
        base = high ? roof + 0.02 : bed ? belt + 0.2 : hoodY(0, z),
        span = r[8] === 3 || r[8] === 4 ? beam * 0.99 : high ? capW : W * 0.84,
        up = [0, 0.03, 0.17, 0.33, 0.3, 0.075][r[8]],
        depth = [0, 0.13, 0.2, 0.3, 0.26, 0.26][r[8]],
        blade = r[8] === 1 || r[8] === 5 ? d : K;
      patch(
        blade,
        s ? 8 : 16,
        s ? 6 : 10,
        (u, t) => {
          const e = u * 2 - 1,
            q = t * Math.PI * 2;
          return [
            e * span,
            base + up + 0.018 * Math.sin(q) - 0.022 * Math.cos(q) * (r[8] > 1 ? 1 : 0.7) - 0.02 * e * e,
            z - 0.05 + (depth / 2) * Math.cos(q),
          ];
        },
        true,
      );
      if (r[8] === 4) box(d, 0, base + up + 0.17, z - 0.1, span * 1.96, 0.024, 0.2);
      if (r[8] > 1 && r[8] < 5)
        for (const side of [-1, 1]) {
          box(K, side * span * 0.55, base + up / 2, z - 0.03, 0.028, up, 0.12);
          if (r[8] === 3 || r[8] === 4) box(K, side * span, base + up + (r[8] === 4 ? 0.07 : 0), z - 0.05, 0.02, r[8] === 4 ? 0.29 : 0.17, depth * 1.12);
        }
    }
  }
  if (n === 4 && !bare) {
    for (let side of [-1, 1])
      rod(
        f,
        [side * 0.73, 0.55, nose + 0.18],
        [side * 0.62, 1.259, nose + 0.166],
        0.051,
      );
    box(f, 0, 1.259, nose + 0.166, 1.342, 0.078, 0.078);
    box(f, 0, roof + 0.135, 0, 1.447, 0.145, 0.144);
    for (let j = -5; j <= 5; j++)
      box(y, j * 0.121, roof + 0.134, 0.082, 0.084, 0.073, 0.024);
  }
  if (l.six) {
    box(d, 0, 1.827, -2.363, 1.91, 0.345, 1.781);
    box(f, 0, 2.019, -2.363, 1.957, 0.056, 1.837);
    for (let side of [-1, 1]) {
      box(g, side * 0.96, 1.827, -2.33, 0.023, 0.241, 1.508);
      for (let j = 0; j < 4; j++)
        box(p, side * 0.988, 1.813, -1.66 - j * 0.437, 0.029, 0.39, 0.039);
    }
    box(f, 0, 1.824, -3.269, 1.49, 0.213, 0.054);
  }
  if (r[2] & 1) {
    for (let side of [-1, 1])
      box(f, side * 0.52, backY + 0.34, tail + 0.144, 0.057, 0.611, 0.113);
    box(d, 0, backY + 0.628, tail + 0.128, 1.59, 0.061, 0.296);
  }
  if (r[2] & 2)
    box(f, 0, crest(nose - 0.56) + 0.095, nose - 0.56, 0.466, 0.122, 0.452);
  let N = {
      h: { value: 100 },
      s: { value: r[1] },
      s2: {
        value: new Bt(
          STICK[r[16]] || (r[1] == 4
            ? "#ffb020"
            : (() => {
                let B = new Bt(t);
                return B.r * 0.3 + B.g * 0.6 + B.b * 0.1 > 0.32
                  ? "#14191c"
                  : "#f3efe4";
              })()),
        ),
      },
      k: { value: 0 },
      rb: { value: 1 },
      g: { value: 0 },
      c: { value: Uu.none },
      d: { value: Array.from({ length: 8 }, () => new Le(0, 0, 0, 0)) },
    },
    z = (B, P) => {
      ((B.uniforms.uC = N.c),
        (B.uniforms.uCk = N.k),
        (B.uniforms.uRb = N.rb),
        (B.fragmentShader = B.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
uniform samplerCube uC;uniform float uCk,uRb;`,
          )
          .replace(
            "#include <opaque_fragment>",
            `{vec3 wn=inverseTransformDirection(normal,viewMatrix),rr=reflect(normalize(vFW-cameraPosition),wn);float fr=${P}+(1.-${P})*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);${P > 0.1 ? "" : "fr*=1.-dirt;"}float ribbon=exp(-abs(rr.y-.49)*22.)*.49+exp(-abs(rr.y-.18)*46.)*.12;
 outgoingLight+=vec3(.77,.89,1.)*(ribbon+smoothstep(.08,.92,rr.y)*.24)*(.12+fr)*uRb;
 if(uCk>0.)outgoingLight=mix(outgoingLight,min(textureCube(uC,rr).rgb,vec3(4.)),fr*uCk);}
 #include <opaque_fragment>`,
          )));
    },
    q = Fn(
      new ye({
        color: "#000000",
        roughness: 0.035,
        metalness: 0,
        transparent: !0,
        premultipliedAlpha: !0,
        depthWrite: !1,
      }),
      (B) => {
        ((B.uniforms.uHp = N.h),
          (B.uniforms.uC = N.c),
          (B.uniforms.uCk = N.k),
          (B.uniforms.uRb = N.rb),
          (B.uniforms.uDir = be.dir),
          (B.uniforms.uWet = be.wet),
          (B.uniforms.uTint = { value: [1, 0.5, 0.14][r[11]] }),
          (B.uniforms.uTop = {
            value: new Le(belt, roof, back + 0.62 * (screen - back) * 0.45, s ? 0.34 : 1),
          }),
          (B.vertexShader = B.vertexShader
            .replace(
              "#include <common>",
              `#include <common>
varying vec3 vO,vNO;`,
            )
            .replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
vO=position;vNO=normal;`,
            )),
          (B.fragmentShader = B.fragmentShader
            .replace(
              "#include <common>",
              `#include <common>
varying vec3 vO,vNO;uniform float uHp,uCk,uRb,uDir,uWet;uniform vec4 uTop;uniform float uTint;uniform samplerCube uC;float gCrack,gDust,gDrop;` +
                Or,
            )
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
{gCrack=0.;float br=clamp((62.-uHp)/45.,0.,1.);if(br>0.){vec3 p=vO*5.+vN(vO*3.)*2.;float c=min(abs(vN(p)-.5),min(abs(vN(p*1.7+4.)-.5),abs(vN(p*2.6+9.)-.5)));gCrack=(1.-smoothstep(.0,.03,c))*br;}
 float hy=(vO.y-uTop.x)/(uTop.y-uTop.x);gDust=(1.-smoothstep(0.,.42,hy+.25*(vN(vO*4.)-.5)))*(.35+.65*vN(vO*31.))*.17;
 diffuseColor.rgb=mix(vec3(.3,.25,.19)*gDust,vec3(.75,.82,.86),gCrack);}`,
            )
            .replace(
              "#include <normal_fragment_maps>",
              `#include <normal_fragment_maps>
 normal=normalize(normal+(vec3(vN(vO*1.9),vN(vO*1.9+5.),vN(vO*1.9+9.))-.5)*.012);
 gDrop=0.;if(uWet>.01){vec2 g=vec2(vO.x+vO.z,vO.y*1.4)*26.;vec2 c=floor(g),l=fract(g)-.5;float r=hN(vec3(c,3.));l-=vec2(r-.5,fract(r*7.)-.5)*.5;float rad=.1+.2*fract(r*13.);gDrop=(1.-smoothstep(rad*.7,rad,length(l)))*step(.45,r)*uWet;normal=normalize(normal+vec3(l*2.6,0.)*gDrop);}`,
            )
            .replace(
              "#include <opaque_fragment>",
              `float cv=clamp(dot(normalize(vViewPosition),normal),.06,1.);
 float fr=.055+.945*pow(1.-cv,5.);
 vec3 wn=inverseTransformDirection(normal,viewMatrix),rr=reflect(-normalize(cameraPosition-vFW),wn);
 vec3 mir=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*2.1;
 // Земля и склоны отражаются темнее неба.
 float hill=.05+.11*vN(vec3(rr.xz*6.,1.));mir*=mix(1.,mix(.3,1.,smoothstep(hill-.03,hill+.05,rr.y)),uRb);
 if(uCk>0.)mir=mix(mir,min(textureCube(uC,rr).rgb,vec3(5.))*fr*1.35,min(1.,uCk*1.35));
 float side=abs(vNO.x),priv=step(.6,side)*step(vO.z,uTop.z)+step(vNO.z,-.3)*step(side,.6);
 float T=mix(.66,.3,priv)*uTop.w * uTint;
 T*=1.-.55*smoothstep(.8,.97,(vO.y-uTop.x)/(uTop.y-uTop.x))*step(.35,vNO.z);
 T=pow(T,mix(1.,1./cv,.55))*(1.-fr);
 float solid=clamp(gCrack*.8+gDust,0.,.9);
 T*=1.-solid;
 outgoingLight=mir+reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
 // Лёгкая зелень толщи стекла.
 outgoingLight+=vec3(.004,.011,.009)*(1.-T);
 diffuseColor.a=1.-T;
 #include <opaque_fragment>`,
            )
            .replace(
              "#include <fog_fragment>",
              `{float fk=smoothstep(fogNear,fogFar,vFogDepth);gl_FragColor.rgb*=1.-fk;gl_FragColor.a*=1.-fk*.6;}`,
            )
            .replace(
              "#include <premultiplied_alpha_fragment>",
              // Без промежуточного кадра смешивание идёт в sRGB: поправляем обе части.
              `if(uDir>.5){float l=dot(gl_FragColor.rgb,vec3(.3,.6,.1));gl_FragColor.rgb*=mix(.62,1.,smoothstep(.1,.7,l));gl_FragColor.a=1.-pow(max(0.,1.-gl_FragColor.a),.4545);}`,
            )));
      },
      "glass18" + (s ? "l" : ""),
    ),
    G = Fn(
      be.tier || !s
        ? new dl({
            color: t,
            roughness: 0.29,
            metalness: 0.51,
            clearcoat: 1,
            clearcoatRoughness: 0.045,
          })
        : new ye({ color: t, roughness: 0.2, metalness: 0.4 }),
      (B) => {
        let P = Fe[e].mud;
        ((B.uniforms.uD = N.d),
          (B.uniforms.uG = N.g),
          (B.uniforms.uS = N.s),
          (B.uniforms.uS2 = N.s2),
          (B.vertexShader = B.vertexShader
            .replace(
              "#include <common>",
              `#include <common>
attribute vec3 aAt;varying vec3 vO,vNO;varying float vDn;uniform vec4 uD[8];`,
            )
            .replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
vO=position+aAt;vNO=normal;vDn=0.;for(int i=0;i<8;i++){if(uD[i].w>.3){vec3 e=vO-uD[i].xyz;float f=exp(-dot(e,e)*3.4)*uD[i].w;vec3 n=abs(uD[i].x)*2.4>abs(uD[i].z)?vec3(sign(uD[i].x),0.,0.):vec3(0.,0.,sign(uD[i].z));transformed-=n*f*.17*(.55+.9*fract(sin(dot(floor(position*6.+.01),vec3(12.9,7.2,31.7)))*43.7));vDn=max(vDn,f);}}`,
            )),
          (B.fragmentShader = B.fragmentShader
            .replace(
              "#include <common>",
              `#include <common>
varying vec3 vO,vNO;varying float vDn;uniform float uS,uG;uniform vec3 uS2;uniform vec4 uD[8];float dirt,scr,bare;` + Or,
            )
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
{float q=vN(vO*5.)*.55+vN(vO*17.)*.45;dirt=(1.-smoothstep(.34,.92+uG*.75,vO.y+(q-.5)*(.55+uG*.5)))*(.3+uG*.62)*step(-.6,vNO.y);${Fe[e].snow ? "dirt=max(dirt*.7,smoothstep(.62,.95,normalize(vNO).y)*smoothstep(.4,.62,q));" : "dirt=max(dirt,smoothstep(.6,1.,vNO.y)*q*.07);"}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${P})*(.75+.5*q),dirt);
scr=0.;bare=0.;for(int i=0;i<8;i++){if(uD[i].w>0.){vec3 e=vO-uD[i].xyz;e.z*=.55;float m=(1.-smoothstep(.1,.34+.3*uD[i].w,length(e)))*min(1.,.45+uD[i].w);float a=vN(vec3(vO.x*5.,vO.y*62.+vO.z*5.,vO.z*2.6+float(i)*7.)),b=vN(vec3(vO.x*7.,vO.y*21.-vO.z*3.,vO.z*3.4+float(i)*3.));scr=max(scr,m*smoothstep(.52,.6,a));bare=max(bare,m*smoothstep(.66,.74,b));}}
{float st=0.;float ax=abs(vO.x);if(uS>.5){if(uS<1.5)st=step(.09,ax)*step(ax,.27)*step(.35,abs(vNO.y)+abs(vNO.z)*.9);else if(uS<2.5){float d=fract((vO.z+vO.y*.9)*.62);st=step(.55,abs(vNO.x))*(step(.1,d)*step(d,.3)+step(.36,d)*step(d,.42));}else if(uS<3.5)st=step(vO.z,-.25)*mod(floor(vO.z*5.)+floor(vO.y*5.)+floor((vO.x+3.)*5.*step(abs(vNO.x),.6)),2.);else if(uS<4.5){float w=abs(fract(vO.y*3.2+vO.x*2.1)-.5)*2.;st=smoothstep(0.,.04,vO.z-(-.1+w*1.15+.25*vN(vO*3.)));}else if(uS<5.5)st=smoothstep(.52,.54,vN(vO*2.4));
 else if(uS<6.5){float q=abs(fract(vO.z*.85)-.5)*4.-1.,d=abs(vO.y-.82-.13*q);st=max(step(d,.05),step(abs(d-.1),.012))*step(.45,abs(vNO.x));}
 else if(uS<7.5){vec2 h=vec2(vO.z,vO.y+vO.x*.6)*5.5;h.x*=1.1547;h.y+=mod(floor(h.x),2.)*.5;h=abs(fract(h)-.5);float d=abs(max(h.x*1.5+h.y,h.y*2.)-1.);st=(1.-smoothstep(.12,.17,d))*smoothstep(1.1,-1.2,vO.z);}
 else if(uS<8.5)st=smoothstep(1.3,-1.5,vO.z+.25*(vN(vO*2.)-.5));
 else if(uS<9.5)st=smoothstep(.0,.03,vN(vO*vec3(4.,8.,1.6))-.52+.16*vO.z*step(vO.z,.4)-.5*step(.4,vO.z)*(vO.z-.4));
 else{float q=fract((vO.y+vO.z*.16)*7.);st=step(q,.16)*step(.35,abs(vNO.x))*step(vO.y,1.05);}}diffuseColor.rgb=mix(diffuseColor.rgb,uS2,st*.94);}
{float fk=hN(vO*230.);diffuseColor.rgb*=.975+.05*fk;}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.05,.05),bare*.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.57,.58),scr*.88);dirt*=1.-max(scr,bare);}`,
            )
            .replace(
              "#include <normal_fragment_maps>",
              `#include <normal_fragment_maps>
if(vDn>.1){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fn,min(1.,vDn*2.2)));}normal=normalize(normal+(vec3(vN(vO*9.),vN(vO*9.+5.),vN(vO*9.+11.))-.5)*max(scr,bare)*.7+(vec3(vN(vO*3.1),vN(vO*3.1+5.),vN(vO*3.1+9.))-.5)*.05);`,
            )
            .replace(
              "#include <roughnessmap_fragment>",
              `#include <roughnessmap_fragment>
roughnessFactor=mix(mix(roughnessFactor,.95,dirt),.55,max(scr,bare));`,
            )
            .replace(
              "#include <lights_physical_fragment>",
              `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=(1.-dirt)*(1.-max(scr,bare));
#endif`,
            )),
          z(B, 0.05));
      },
      "paint" + e,
    );
  (r[4] == 1 &&
    ((G.roughness = 0.78), (G.metalness = 0.1), (G.clearcoat = 0.002)),
    r[4] == 2 &&
      ((G.roughness = 0.24),
      (G.metalness = 0.85),
      G.color.multiplyScalar(1.25)),
    r[4] == 3 &&
      ((G.roughness = 0.22),
      (G.metalness = 0.7),
      be.tier || !s
        ? ((G.iridescence = 1), (G.iridescenceIOR = 2.1), (G.iridescenceThicknessRange = [260, 620]))
        : G.color.offsetHSL(0.06, 0.2, 0.05)),
    r[4] == 4 && ((G.roughness = 0.05), (G.metalness = 1), G.color.lerp(new Bt("#ffffff"), 0.5)),
    (N.mk = r[4] == 1 ? 0.12 : 1));
  const lampMat = r[12] ? u["light" + r[12]] : u.light,
    lampCol = ["#fff0cc", "#e6f0ff", "#ffc53a", "#7fb8ff", "#ff7fc8", "#7dff9a"][r[12]],
    linear = new Bt(t),
    rimCol = [
      undefined,
      [0.05, 0.05, 0.055],
      [0.82, 0.83, 0.84],
      [0.55, 0.03, 0.025],
      [0.78, 0.5, 0.16],
      [linear.r, linear.g, linear.b],
      [0.03, 0.16, 0.62],
      [0.85, 0.12, 0.42],
      [0.06, 0.5, 0.12],
      [0.93, 0.94, 0.96],
    ][r[13]];
  let rt = Fn(
      new ye({ color: ["#7a0c08", "#240504", "#ff2a18"][r[23]], emissive: "#ff1a08", emissiveIntensity: [0.5, 0.18, 1.7][r[23]] }),
    ),
    J = [null];
  for (let B = 0; B < 4; B++) {
    let P = new qe();
    (J.push(P), h.add(P));
  }
  let et = new In(),
    it = new D(),
    ut = new D(),
    _t = [1.98, 2.4, 9, 1.9][o],
    bt = [-2, -2.45, -9, -1.9][o],
    Z = [0.92, 0.98, 9, 0.87][o],
    st = (B, P) =>
      P === G || P === q || P === rt || P === lampMat || P === u.amber
        ? 0
        : (B.computeBoundingBox(),
          et.copy(B.boundingBox),
          et.getCenter(it),
          et.getSize(ut),
          it.z > _t && it.y < 0.94 && ut.z < 0.6
            ? 1
            : it.z < bt && it.y < 0.73 && ut.z < 0.6
              ? 2
              : Math.abs(it.x) > Z && it.y > 1 && ut.z < 0.3 && ut.x < 0.3
                ? it.x > 0
                  ? 3
                  : 4
                : 0);
  const xt = [
      open ? 0.27 : 0.34,
      roof - (sports ? 0.197 : 0.237),
      sports ? -0.125 : -0.153,
    ],
    crew = [];
  const ride = [0, road ? -0.045 : -0.07, road ? 0.09 : 0.11][r[10]];
  h.position.y = (l.lift || 0) + ride;
  const pilot = new qe();
  {
    const [X, Y, Z] = xt,
      suit = [],
      hand = [];
    suit.push(
      new Xn(0.2, s ? 8 : 18, s ? 6 : 12)
        .scale(1.06, 1.35, 0.72)
        .translate(X, Y - 0.42, Z - 0.08),
    );
    for (const side of [-1, 1]) {
      const elbow = [X + side * 0.27, Y - 0.46, Z + 0.13];
      suit.push(
        $t([X + side * 0.19, Y - 0.26, Z - 0.07], elbow, 0.05),
        $t(elbow, [X + side * 0.15, Y - 0.29, Z + 0.32], 0.04),
        new Xn(0.05, 8, 6).translate(...elbow),
        new Xn(0.062, 8, 6).translate(X + side * 0.19, Y - 0.26, Z - 0.07),
      );
      hand.push(
        new Xn(0.047, 8, 6).translate(X + side * 0.15, Y - 0.28, Z + 0.33),
      );
    }
    const shell = new Xn(0.142, s ? 12 : 26, s ? 8 : 18)
        .scale(0.94, 1, 1.08)
        .translate(X, Y - 0.02, Z - 0.03),
      visor = new Xn(0.146, s ? 10 : 22, 8, Math.PI * 0.18, Math.PI * 0.64, 1.18, 0.62)
        .rotateY(0)
        .scale(0.94, 1, 1.08)
        .translate(X, Y - 0.02, Z - 0.03);
    if (s === 2)
      for (const [list, col] of [
        [suit, [0.03, 0.045, 0.06]],
        [hand, [0.01, 0.01, 0.011]],
        [[shell], [0.7, 0.68, 0.62]],
        [[visor], [0.008, 0.01, 0.012]],
      ])
        for (const g of list) crew.push(Li(xe(g, () => col)));
    else for (const [list, mat] of [
      [suit, u.suit],
      [hand, u.rub],
      [[shell], u.helmet],
      [[visor], u.glass],
    ])
      pilot.add(new qt($e(list.map(Li)), mat));
    h.add(pilot);
  }
  if (s) {
    let B = [crew, [], [], [], []];
    ([f, T, x, p, _, A, v, K, WH].forEach((P, Q) => {
      for (let Y of P) {
        let E = st(Y, u.dark);
        (Y.boundingBox || Y.computeBoundingBox(), Y.boundingBox.getSize(ut));
        let M = (Y.index ? Y.index.count : Y.attributes.position.count) / 3,
          V = Math.max(ut.x, ut.y, ut.z);
        V < 0.16 || (M > 90 && V < 0.45) || B[E].push(Li(xe(bend(Y), () => F_[Q])));
      }
    }),
      B.forEach((P, Q) => {
        if (!P.length) return;
        let Y = new qt($e(P), N_());
        ((Y.castShadow = !Q), (Q ? J[Q] : h).add(Y));
      }));
    for (let [P, Q] of [
      [d, G],
      [g, q],
      [y, lampMat],
      [m, rt],
    ])
      if (P.length) {
        let Y = new qt($e(P.map((g) => Li(bend(g)))), Q);
        ((Y.castShadow = Q === G), h.add(Y));
      }
  } else
    for (let [B, P] of [
      [d, G],
      [f, u.dark],
      [_, u.seat],
      [x, u.amber],
      [T, u.rub],
      [v, u.chrome],
      [K, u.gloss],
      [WH, u.white],
      [A, u.brass],
      [g, q],
      [y, lampMat],
      [m, rt],
      [p, u.steel],
    ]) {
      let Q = [[], [], [], [], []];
      for (let Y of B) Q[st(Y, P)].push(Li(bend(Y)));
      Q.forEach((Y, E) => {
        if (!Y.length) return;
        let M = $e(Y);
        let V = new qt(M, P);
        ((V.castShadow = P !== lampMat), (E ? J[E] : h).add(V));
      });
    }
  if (r[3]) {
    let B = new qt(
      Eu.g,
      new Mn({
        map: wp(),
        color: Ru[r[3]],
        blending: Hs,
        transparent: !0,
        opacity: Fe[e].night ? 1 : 0.75,
        depthWrite: !1,
        polygonOffset: !0,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
        fog: !1,
      }),
    );
    (B.scale.set(l.w * 2 + 2.6, 1, a.wb * 2 + 3.4),
      (B.position.y = 0.1),
      (B.renderOrder = 2),
      c.add(B));
    r[3] === 9 &&
      (B.onBeforeRender = () => B.material.color.setHSL((performance.now() / 5000) % 1, 1, 0.5));
  }
  if (r[17] === 2 && !open) {
    const strip = new qt(
      $e([-1, 1].map((side) => Li(new Ze(0.02, 0.022, l.wb * 1.1).translate(side * (beam + 0.1), sill - 0.045, 0)))),
      new Mn({ color: r[3] ? Ru[r[3]] : "#19d3ff", fog: !1 }),
    );
    h.add(strip);
  }
  if ((c.add(h), l.lift)) {
    let B = [],
      P = l.wr;
    for (let Y of l.six ? [l.wb, -l.wb + 0.55, -l.wb - 0.8] : [l.wb, -l.wb]) {
      B.push(
        $t([-l.w, P, Y], [l.w, P, Y], 0.09),
        new Xn(0.24, 14, 10).translate(0, P, Y),
        $t([0, P, Y], [0, P + l.lift * 0.7, Y * 0.3], 0.05),
      );
      for (let E of [-1, 1]) {
        for (let M of [-0.22, 0.22])
          B.push(
            $t(
              [E * l.w * 0.72, P, Y + M * 0.4],
              [E * 0.62, 0.55 + l.lift, Y + M * 1.6],
              0.045,
            ),
          );
        B.push(
          $t([E * l.w * 0.6, P, Y], [E * 0.5, 0.5 + l.lift, Y * 0.55], 0.05),
        );
        for (let M = 0; M < 7; M++)
          B.push(
            new Oe(0.085, 0.016, 5, 12)
              .rotateX(Math.PI / 2)
              .translate(
                E * l.w * 0.66,
                P + 0.12 + (M * (l.lift * 0.62 + 0.04)) / 7 + 0.05,
                Y,
              ),
          );
      }
    }
    let Q = new qt($e(B.map(Li)), u.steel);
    ((Q.castShadow = !0), c.add(Q));
  }
  let dt = new qe();
  if(s===2)dt.userData.st=new qe();
  else cockpit29(n,dt,xt,s===2,beam,hub,u,u.steel,u.dark,u.seat,box,pad);
  if(!s)h.add(dt);
  if (n === 0 && !bed) {
    const spare = new qt(s ? k_(l.wr, r[0], rimCol) : H_(l.wr, r[0], rimCol), u.wheel);
    spare.name = "spare";
    spare.rotation.y = -Math.PI / 2;
    spare.scale.set(0.72, 0.9, 0.9);
    spare.position.set(0, 1.12, tail - 0.13);
    spare.castShadow = true;
    h.add(spare);
  }
  let wt = [];
  for (let B of l.six ? [l.wb, -l.wb + 0.55, -l.wb - 0.8] : [l.wb, -l.wb])
    for (let P of [1, -1]) {
      let Q = new qe(),
        Y = new qt(
          s ? k_(l.wr, r[0], rimCol, road) : H_(l.wr, r[0], rimCol, road),
          u.wheel,
        );
      if (((Y.castShadow = !0), Q.add(Y), !s)) {
        let E = new qt(P_, r[20] ? Fn(new ye({ color: CALIP[r[20]], roughness: 0.35, metalness: 0.2 })) : u.calip);
        (E.position.set(-P * 0.02, (0.12 * l.wr) / 0.47, B > 0 ? -0.14 : 0.14),
          Q.add(E));
      }
      if (r[25]) {
        const ring = new qt(
          new Oe(l.wr * (road ? 0.72 : 0.62), 0.012, 6, s ? 20 : 40).rotateY(Math.PI / 2),
          new Mn({ color: RIMGLOW[r[25]], fog: !1 }),
        );
        ring.position.x = P * (road ? 0.128 : 0.175);
        Q.add(ring);
      }
      (Q.position.set(P * (l.w + wide * 0.7), l.wr, B),
        c.add(Q),
        wt.push({ h: Q, w: Y, s: P, z: B }));
    }
  let It = new qt(Eu.g, Eu.m());
  It.name = "groundShade";
  (It.scale.set(l.w * 2 + 1.8, 1, a.wb * 2 + 3.1),
    (It.position.y = 0.065),
    (It.renderOrder = 1),
    c.add(It));
  let Ut = nose + 0.074,
    Gt = head,
    tt = lampX,
    lt = tail - 0.086,
    L = Fe[e].night,
    At = [],
    beams = [];
  for (let B of [-1, 1]) {
    let P = new Ls(_p(lampCol));
    (P.scale.setScalar(L ? 0.89 : 0.29),
      P.position.set(B * tt, Gt, bendAt(tt, Gt, Ut) + 0.1),
      (P.material.opacity = L ? 0.68 : 0.14));
    let Q = new Ls(_p("#ff2a14"));
    if (
      (Q.scale.setScalar(L ? 0.48 : 0.28),
      (Q.material.opacity = L ? 0.42 : 0.07),
      Q.position.set(B * backX, backY, bendAt(backX, backY, lt)),
      (P.userData.facing = 1),
      (Q.userData.facing = -1),
      h.add(P, Q),
      At.push(Q),
      beams.push(P),
      L)
    ) {
      let Y = new qt(I_, L_());
      (Y.position.set(B * tt, Gt, bendAt(tt, Gt, Ut)), h.add(Y));
    }
  }
  const sig = [1, -1].map((side) => {
    const g = new qe(),
      bulbs = [
        [side * (tt + 0.1), Gt - 0.085, 1],
        [side * (backX + 0.03), backY - 0.085, -1],
      ].map(([x, y, d]) => new Ze(0.1, 0.035, 0.03).translate(x, y, bendAt(x, y, d > 0 ? Ut : lt) + d * 0.012));
    g.add(new qt($e(bulbs.map(Li)), new Mn({ color: "#ffa21c", fog: !1 })));
    for (const d of [1, -1]) {
      const q = new Ls(_p("#ff9416")),
        x = d > 0 ? side * (tt + 0.1) : side * (backX + 0.03),
        y = (d > 0 ? Gt : backY) - 0.085;
      q.scale.setScalar(0.72);
      q.material.opacity = 0.95;
      q.position.set(x, y, bendAt(x, y, d > 0 ? Ut : lt) + d * 0.08);
      g.add(q);
    }
    g.visible = !1;
    h.add(g);
    return g;
  });
  const ct=jets28(outlets28,r[21]);
  return (
    (ct.visible = !1),
    h.add(ct),
    (c.userData = {
      modelIndex: n,
      ride,
      shade: It,
      parts: J,
      cab: dt,
      pilot,
      eye: xt,
      body: h,
      wheels: wt,
      paint: G,
      red: rt,
      own: N,
      glow: At,
      hero: { rim: rimCol, cal: CALIP[r[20]], lamp: r[12] ? lampCol : null },
      beams,
      sig,
      flame: ct,
      night: L,
    }),
    c
  );
}
// Пять передач: обороты падают при переключении, тяга зависит от оборотов.
const GEARS = [0, 0.17, 0.34, 0.54, 0.76, 1.2];
// Привод: a полный, r задний, f передний.
const DRIVE = ["a", "a", "f", "r", "a", "a", "r", "f", "r", "r", "r", "a", "r", "r"],
  DRIVES = { a: "полный", r: "задний", f: "передний" };
const byHand = (car) => car === F && Zt.gb === 1 && !Zt.td && !Ot && !(car.fin > 0);
// Передача g держит скорость до GEARS[g] от предельной. Обороты мотора жёстко связаны с колёсами: rpm = скорость / предел передачи.
// Тяга на передаче: выше середины оборотов полная, на слишком высокой передаче мотор не тянет.
function wheelPull(car, g, e) {
  const lo = GEARS[g - 1], q = (e - lo) / (GEARS[g] - lo), turbo = 1 + car.C.tu * car.tb * Math.min(1, car.rpm * 1.3);
  return turbo * (car.shift > 0 ? 0.35 : q >= 0 ? 0.9 + 0.3 * Math.sin(Math.PI * (0.18 + Math.min(1, q) * 0.72)) : Math.max(0.3, 1.08 * (e / lo) ** 1.3));
}
function gearbox(car, t) {
  const e = Math.min(1.15, Math.abs(car.vf) / car.C.top), s = car.inp, load = s.g && !s.b ? s.ga ?? 1 : 0, hand = byHand(car);
  let g = car.gear || 1, want;
  car.limit = 0;
  car.shift = Math.max(0, (car.shift || 0) - t);
  car.sT = Math.max(0, (car.sT || 0) - t);
  const spin = (v, k = 16) => (car.rpm = Wt(car.rpm ?? 0.2, v, 1 - Math.exp(-k * t)));
  if (s.nu) {
    // нейтраль: мотор крутится сам по себе
    car.tb = Lt((car.tb || 0) - 2.6 * t, 0, 1);
    spin(0.2 + 0.72 * (s.rev || 0), s.rev ? 5 : 3);
    car.gear = 1;
    return 0;
  }
  if (car.vf < -0.6 || s.rv) {
    car.gear = 0;
    spin(Math.min(1, 0.24 + e * 4 + (s.rv ? 0.12 * s.ga : 0)));
    return 1;
  }
  if (hand) {
    const w = car.wantG || 0;
    car.wantG = 0;
    if (w > 0 && g < 5) (g++, (car.shift = car.C.shiftT * 0.7));
    // вниз не даёт, если мотор раскрутится выше предела
    else if (w < 0 && g > 1) e < GEARS[g - 1] * 1.1 ? (g--, (car.shift = 0.1)) : (car.deny = 1);
  } else {
    // под полным газом тянет до отсечки, на лёгком газу переключается раньше; в гору и при резком газе спускается
    const up = -(car.nx * Math.sin(car.yaw) + car.nz * Math.cos(car.yaw)), k = Lt(load + Math.max(0, up) * 2.5, 0, 1);
    if (g < 5 && e > GEARS[g] * Wt(0.66, 1.02, k) && !(car.sT > 0)) (g++, (car.shift = car.C.shiftT), (car.sT = 0.45));
    else if (g > 1 && e < GEARS[g - 1] * Wt(0.5, 0.86, k)) { g--; car.sT = 0.45; load > 0.6 && (car.shift = 0.08); }
  }
  car.gear = g;
  car.tb = Lt((car.tb || 0) + t * (load ? 0.5 + 1.5 * (car.rpm || 0) : -2.6), 0, 1);
  want = e / GEARS[g];
  if (hand && want > 1.03) {
    // отсечка: мотор упёрся, дальше только следующая передача
    car.limit = 1;
    car.rpm = 0.97 + 0.03 * Math.sin(performance.now() / 22);
    return -0.12 - (want - 1.03) * 2;
  }
  // на месте сцепление проскальзывает: обороты держит газ, а не колёса
  spin(Lt(Math.max(want, 0.2 + 0.2 * load), 0.2, 1), car.shift > 0 ? 9 : 18);
  return wheelPull(car, g, e);
}
const AIDS = { abs: 1, esp: 1, tcs: 1 };
var Gr = new D(),
  Tu = new D(),
  zs = new D(),
  Sp = new ve(),
  Os = class {
    constructor(t, e, i, s, r, o, a = 0) {
      (Object.assign(this, {
        world: t,
        id: e,
        C: wu(Qe[e], r),
        name: s,
        color: i,
        score: 0,
        out: 0,
        gm: 1,
        dn: 0,
        hp: 100,
        lost: 0,
        look: o,
      }),
        (this.mesh = Cu(e, i, t.T.id, o, a)),
        (this.up = new D(0, 1, 0)),
        (this.inp = { s: 0, g: 0, b: 0, n: 0 }),
        (this.nitro = 0.5),
        this.reset(0, 0));
    }
    reset(t, e = 0) {
      let i = this.world,
        s = i.M;
      ((t = ((t % s) + s) % s),
        (this.i = t),
        (this.x = i.px[t] - i.tz[t] * e),
        (this.z = i.pz[t] + i.tx[t] * e),
        (this.yaw = Math.atan2(i.tx[t], i.tz[t])),
        (this.y = i.h(this.x, this.z) + 0.4),
        (this.vx = this.vy = this.vz = 0),
        (this.reverseWait = 0),
        (this.gear = 1),
        (this.rpm = 0.2),
        (this.yr = 0),
        (this.st = 0),
        (this.vf = 0),
        (this.air = 0),
        (this.off = 0),
        (this.stuck = 0),
        (this.spin = 0),
        (this.sus = 0),
        (this.sv = 0),
        (this.roll = 0),
        (this.dive = 0),
        this.up.set(0, 1, 0),this.nx=0,this.ny=1,this.nz=0,
        this.s == null && ((this.s = 0), (this.lap = 0)));
    }
    place(t, e) {
      (this.reset(t, e),
        (this.y = this.world.h(this.x, this.z) + 0.025),
        (this.s = this.world.along(this.x, this.z, this.i)),
        this.s > this.world.len / 2 && (this.s -= this.world.len),
        (this.fin = 0));
    }
    setHp(t) {
      ((this.hp = Lt(t, 5, 100)), (this.mesh.userData.own.h.value = this.hp));
    }
    drop(t) {
      let e = this.mesh.userData.parts[t];
      !e ||
        !e.visible ||
        !e.children.length ||
        ((this.lost |= 1 << t), this.onDrop?.(e), (e.visible = !1));
    }
    dent(t, e, i) {
      let s = performance.now();
      if (s - (this.dT || 0) < 130) return;
      this.dT = s;
      let r = Math.sin(this.yaw),
        o = Math.cos(this.yaw),
        a = t * o - e * r,
        l = t * r + e * o,
        c = this.C.k == 2 ? 0.62 : this.C.k == 1 ? 0.88 : 0.82,
        h = this.C.k == 2 ? 1.7 : this.C.k == 1 ? 2.44 : 2.04,
        u = Math.min(
          c / Math.max(0.02, Math.abs(a)),
          h / Math.max(0.02, Math.abs(l)),
        ),
        d = this.mesh.userData.own.d.value,
        f = d.find((g) => g.w === 0);
      (f || (f = d[this.dn % 8]),
        this.dn++,
        f.set(
          a * u,
          (this.C.k > 1 ? 0.74 : 0.88) + (Math.random() - 0.5) * 0.36,
          Lt(l * u + (Math.random() - 0.5) * 0.7, -h, h),
          Lt(i * 0.075, 0.22, 1),
        ),
        i > 5 &&
          !this.soft &&
          this.setHp(
            this.hp - (Math.min(14, (i - 4) * (Math.abs(l)>.75?1.13:.96)) / Math.sqrt(this.C.m)) * (this.C.pk === 7 ? 0.5 : 1),
          ),
        i > 6.5 &&
          this.hp < 82 &&
          (f.z > h * 0.72
            ? this.drop(1)
            : f.z < -h * 0.72
              ? this.drop(2)
              : this.drop(f.x > 0 ? 3 : 4)));
    }
    respawn() {
      let t = this.s;
      if (this !== F && !this.hum && I) {
        // Соперник застрял повторно: ставим дальше и без срезки.
        if (I.t - (this.lastRe ?? -99) < 9) {
          this.i = (this.i + 6) % this.world.M;
          t += 24;
          this.noCut = 1;
          this.cut = null;
        }
        this.lastRe = I.t;
      }
      (this.reset(this.i, 0), (this.s = t), (this.ghost = 2));
    }
    step(t) {
      let e = this.world,
        i = this.C,
        s = this.inp,
        r = e.T,
        o = Math.sin(this.yaw),
        a = Math.cos(this.yaw),
        l = i.wb,
        c = i.w,
        h = (et, it) => e.h(this.x + o * it + a * et, this.z + a * it - o * et, this.y),
        u = h(c, l),
        d = h(-c, l),
        f = h(c, -l),
        g = h(-c, -l),
        y = (u + d + f + g) / 4,
        m = (u + d - f - g) / (4 * l),
        p = (u + f - d - g) / (4 * c),
        _ = -(m * o + p * a),
        x = -(m * a - p * o),
        v = Math.hypot(_, 1, x);
      ((this.nx = _ / v), (this.ny = 1 / v), (this.nz = x / v));
      let A = this.vx * o + this.vz * a,
        S = this.vx * a - this.vz * o,
        C = this.y - y < 0.22;
      this.dist = e.dist(this.x, this.z);
      const paved44=e.urban44?.(this.x,this.z);let U = paved44||this.dist < 8.6;
      this.tar = paved44||U && e.pave?.[this.i] && this.dist < 6.4 ? 1 : 0;
      ((this.road = U),
        (this.gnd = C),
        (this.st += Lt(s.s - this.st, -t * 6, t * 6) * (this === F && Math.abs(s.s) < Math.abs(this.st) ? [0.5, 1, 1.9][Zt.rs] : 1)));
      const driver = this === F || this.hum;
      if (!s.b || !C || (this===F && I?.tour && (I.service43||I.hold46||!W("#wmap").hidden))) this.reverseWait = 0;
      const onTrack = paved44?1:1 - un(7.55, 9.55, this.dist);
      const traction = Wt(0.74, 1, onTrack);
      const pull = gearbox(this, t);
      const drive = DRIVE[this.id] || "a",
        aid = this === F ? Zt : AIDS;
      let lock = 0,
        wheelspin = 0;
      this.aid = 0;
      let T = 0;
      if (C) {
        let et =
          i.top * (1 + (this.draft || 0) * (i.pk === 9 ? 0.06 : 0.03)) *
          (1 - 0.17 * Math.max(0, (60 - this.hp) / 60)) *
          Wt(i.off, 1, onTrack) *
          (s.n && !s.b && this.nitro > 0 ? 1.24 : 1);
        (s.g &&
          !s.b &&
          // Ведущие колёса держат не больше, чем позволяет дорога.
          ((() => {
            const hold = (drive === "a" ? 25 : drive === "r" ? 17.5 : 15.5) * e.gr * Wt(0.62, 1, onTrack) * (1 - 0.25 * Math.abs(this.st)),
              need = i.acc * (s.ga ?? 1) * Math.max(0, pull) * 1.15 * Math.max(0, 1 - A / et);
            if (need > hold && A > -0.5)
              aid.tcs ? (this.aid |= 1) : (wheelspin = Math.min(1, (need / hold - 1) * 2.2 + 0.25));
          })(),
          A += i.acc * pull * (s.ga ?? 1) * (1 - 0.3 * wheelspin) * (aid.tcs || wheelspin ? 1 : 1.03) * (drive === "a" ? 1 : Wt(0.93, 1, onTrack)) * (i.pk === 8 && A < 14 ? 1.25 : 1) * (1 + (this.draft || 0) * (i.pk === 9 ? 0.2 : 0.1)) * Math.max(-0.6, 1 - A / et) * t * (A < 8 ? 1.15 : 1)),
          s.n && !s.b && this.nitro > 0 && s.g
            ? ((A += i.np * Math.max(0, 1 - A / (et * 1.05)) * t),
              (this.nitro = Math.max(
                0,
                this.nitro - t * i.nd * (i.pk == 5 ? 0.5 : 1),
              )),
              (this.boost = 1))
            : (this.boost = 0),
          void 0);
        if (s.b) {
          if (A > 0.14) {
            // Колёса тормозят не сильнее, чем держит дорога: сухой асфальт около 1,4 g для спортивных шин, грунт меньше.
            const ask = 21 * i.brk * (s.ba ?? 1), hold = 14 * i.brk ** 0.5 * e.gr * traction * (1 - 0.2 * Math.abs(this.st)), slip = A > 6 && ask > hold;
            slip && (aid.abs ? (this.aid |= 2) : (lock = 1));
            A = Math.max(0, A - Math.min(ask, hold) * (lock ? 0.8 : 1) * (driver ? Lt(0.4 + A * 0.3, 0.4, 1) : 1) * t);
            this.reverseWait = 0;
          } else if (s.nr) {
            A = Math.min(0, A + 16 * (s.ba ?? 1) * t);
            this.reverseWait = 0;
          } else if (driver && A > -0.45 && this.reverseWait < 0.31) {
            A = 0;
            this.reverseWait += t;
          } else A = Math.max(-9, A - 7 * (1 + A / 9) * t);
        }
        if (s.rv) A = A > 0.3 ? Math.max(0, A - 14 * t) : Math.max(-9, A - 7 * (1 + A / 9) * s.ga * t);
        if (s.hb) A -= Math.sign(A) * Math.min(Math.abs(A), 8.5 * traction * t);
        ((A -=
          A * (i.pk === 1 ? 0.05 : Wt(0.16, 0.05, onTrack)) * t +
          (s.g || s.b || s.rv ? 0 : Math.sign(A) * Math.min(Math.abs(A), (driver ? 0.35 + (s.nu || A < 0 ? 0 : (0.25 + 1.7 * this.rpm) * (GEARS[1] / GEARS[this.gear || 1]) ** 0.5) + 2.2 * (1 - onTrack) : 1.8) * t))),
          A > et && (A += (et - A) * Math.min(1, t * 1.1)));
        let it = (s.b && Math.abs(this.st) > 0.4 && A > 11) || (s.hb && A > 4),
          ut = Math.abs(A),
          _t =
            ((this.st * Math.sign(A) * Math.min(ut * 0.13, 1.62)) /
              (1 + ut * 0.0135)) *
            i.steer *
            (s.pk ? 1.4 : 1) *
            (it ? 1.35 : 1) *
            (lock ? 0.34 : 1) *
            (drive === "f" ? 1 - 0.3 * wheelspin - (s.g && ut > 9 ? 0.035 : 0) : 1);
        let safeTurn =
          this.hum || this === F
            ? Lt(1 - Math.max(0, ut - 16) * 0.008, 0.72, 1)
            : 1;
        this.yr += (_t * safeTurn - this.yr) * (1 - Math.exp(-8.3 * t));
        const over = un(2.6, 8.5, Math.abs(S)),
          load = 1 + Lt((this.gAcc || 0) * -0.006, -0.06, 0.08);
        let bt =
            (this.tar ? 1.06 : 1) *
            i.grip * (i.pk === 10 ? 1 + 0.14 * Math.min(1, Math.abs(A) / i.top) : 1) *
            this.gm *
            e.gr *
            traction *
            (it ? 0.37 : 1) *
            (1 - (driver ? 0.36 : 0.16) * over) *
            (s.g && !s.b && A < 13 && Math.abs(this.st) > 0.55 ? (drive === "r" ? 0.8 : drive === "f" ? 0.94 : 0.88) : 1) *
            (drive === "f" ? 1 : 1 - (drive === "r" ? 0.5 : 0.25) * wheelspin) *
            (aid.esp || A < 7 ? 1 : 1 - Math.max(over, un(0.35, 0.8, Math.abs(this.st))) * (drive === "r" ? (s.g ? 0.5 : 0.3) : drive === "a" ? (s.g ? 0.36 : 0.24) : 0.15)),
          Z = S;
        // Тормоз грузит перед: руль острее. Задняя ось в заносе помогает доворачивать.
        this.yr *= 1 + (load - 1) * Math.min(1, t * 9);
        // Без ESP корма продолжает уходить, руль надо ловить самому.
        if (Math.abs(S) > 3.2 && ut > 8)
          aid.esp
            ? over > 0.3 && (this.aid |= 4)
            : (this.yr -= Lt(S, -14, 14) * (drive === "r" ? 0.2 : drive === "a" ? 0.13 : 0.07) * (s.g ? 1 : 0.6) * t);
        ((S *= Math.exp(-bt * t)),
          (T = Math.abs(Z)),
          // Шины только поворачивают скорость: часть уходит в тепло, лишняя не берётся.
          (A =
            Math.sign(A || 1) *
            Math.sqrt(A * A + 0.94 * Math.max(0, Z * Z - S * S))),
          T > 3 &&
            A > 9 &&
            (this.nitro = Math.min(
              1,
              this.nitro + t * (i.pk == 3 ? 0.27 : 0.13),
            )));
      } else
        ((this.yr *= Math.exp(-1.2 * t)),
          (this.yr += this.st * t * 0.7),
          (this.nitro = Math.min(
            1,
            this.nitro + t * (i.pk == 2 ? 0.48 : 0.16),
          )),
          (this.boost = 0));
      if (C && Math.abs(A) > 3) {
        const rough = Math.min(1, Math.abs(A) / 28) * (onTrack > 0.5 ? 0.55 : 1.9);
        this.sv += (Math.random() - 0.5) * rough * 0.17;
        this.pw = (this.pw || 0) + (Math.random() - 0.5) * rough * 0.11;
        this.rw = (this.rw || 0) + (Math.random() - 0.5) * rough * 0.11;
      }
      if (
        ((this.nitro = Math.min(1, this.nitro + t * 0.022)),
        (this.slide = Math.max(T, lock ? 5.5 : 0, wheelspin > 0.3 ? 2 + 4 * wheelspin : 0)),
        (this.lock = lock),
        (this.wspin = wheelspin),
        (this.vx = o * A + a * S),
        (this.vz = a * A - o * S),
        C)
      ) {
        let et = 16 * this.ny * t * 0.62;
        ((this.vx += this.nx * et), (this.vz += this.nz * et));
        if (s.hold && Math.abs(A) < 0.7) { A = 0; this.vx = this.vz = this.yr = 0; }
      }
      this.vf = A;
      Solid.move(this, t);
      let b =
        e.h(this.x, this.z, this.y) * 0.5 +
        y * 0.5 +
        ((this.vx * -this.nx - this.vz * this.nz) / this.ny) * t * 0.5;
      ((this.vy -= 19 * t), (this.y += this.vy * t));
      let w = -(this.nx * this.vx + this.nz * this.vz) / this.ny;
      if (this.y <= b) {
        let et = w - this.vy;
        (et > 3 &&
          ((this.sv -= Math.min(et, 16) * 0.28 * i.land),
          (this.hit = Math.max(this.hit || 0, et))),
          (this.y = b),
          (this.vy = w),
          (this.air = 0));
      } else this.y - b > 0.3 && (this.air += t);
      {
        let et = e.br,
          it = this.x - et.x,
          ut = this.z - et.z,
          _t = it * et.tx + ut * et.tz;
        if (Math.abs(_t) < et.L) {
          let bt = -it * et.tz + ut * et.tx;
          if (
            Math.abs(bt) > 6.55 &&
            Math.abs(bt) < 9 &&
            this.y > e.gh(this.x, this.z) + 1.5
          ) {
            let Z = Math.sign(bt),
              st = Math.abs(bt) - 6.55;
            ((this.x += et.tz * Z * st), (this.z -= et.tx * Z * st));
            let xt = (-this.vx * et.tz + this.vz * et.tx) * Z;
            xt > 0 &&
              (xt > 1.2 && this.dent(-et.tz * Z, et.tx * Z, xt + 1),
              (this.vx += et.tz * Z * xt * 1.25),
              (this.vz -= et.tx * Z * xt * 1.25),
              (this.hit = Math.max(this.hit || 0, xt)));
          } else
            Math.abs(bt) >= 9 &&
              Math.abs(bt) < 115 &&
              this.dist > 14 &&
              this.y < Math.min(et.h0, et.h1) - 9 &&
              ((this.pit = (this.pit || 0) + t),
              this.pit > 1.2 && ((this.pit = 0), this.respawn()));
        }
      }
      const sea = e.waterAt ? e.waterAt(this.x, this.z) : r.water;
      if (sea > -50 && this.y < sea - 0.3) {
        let et = Math.exp(-(i.pk == 1 ? 0.6 : 2.4) * t);
        ((this.vx *= et),
          (this.vz *= et),
          (this.wet = (this.wet || 0) + t),
          (this.wet > (i.pk == 1 ? 4 : 1.6) || this.y < sea - 2.2) &&
            ((this.wet = 0), this.respawn()));
      } else this.wet = 0;
      if (this.ghost > 0) this.ghost -= t;
      const roamDriver=e.roam&&this===F;let k = roamDriver?null:e.altAt(this.x,this.z);
      this.al = k;
      let N = k ? k.i : e.near(this.x, this.z, this.i,roamDriver&&this.dist<12&&Math.hypot(this.x-e.px[this.i],this.z-e.pz[this.i])>32?Math.floor(e.M/2):14),
        z = k ? k.s : e.along(this.x, this.z, N),
        q = e.len,
        G = z - (((this.s % q) + q) % q);
      (G > q / 2 && (G -= q),
        G < -q / 2 && (G += q),
        Math.abs(G) < 60 && (this.s += G),
        (this.i = N));
      let rt = k ? 0 : Math.hypot(this.x - e.px[N], this.z - e.pz[N]);
      if(roamDriver&&!e.big&&Math.abs(this.x)>406&&Math.abs(this.z)<10&&Math.abs(this.z)>6.64){this.z=Math.sign(this.z)*6.64;this.vz*=-.14}
      ((this.off = rt > 48 ? this.off + t : 0),
        (!roamDriver&&(this.off > 3 || rt > 150) ||
          Math.abs(this.x) > (e.big?7900:roamDriver&&Math.abs(this.z)<7.65?510:470) ||
          Math.abs(this.z) > (e.big?7900:470)) &&
          this.respawn());
      let J = k ? k.a.tx[k.k] * o + k.a.tz[k.k] * a : e.tx[N] * o + e.tz[N] * a;
      ((this.wrong = J < -0.35 && A > 4 ? (this.wrong || 0) + t : 0),
        this.pose(t));
    }
    pose(t) {
      let e = Math.sin(this.yaw),
        i = Math.cos(this.yaw),
        s = this.up;
      (this.air > 0.08
        ? Tu.set(
            -e * Lt(this.vy * 0.018, -0.35, 0.3),
            1,
            -i * Lt(this.vy * 0.018, -0.35, 0.3),
          )
        : Tu.set(this.nx, this.ny, this.nz),
        s.lerp(Tu, 1 - Math.exp(-(this.air > 0.08 ? 2.2 : 11) * t)).normalize(),
        zs.set(e, 0, i),
        Gr.crossVectors(s, zs).normalize(),
        zs.crossVectors(Gr, s),
        Sp.makeBasis(Gr, s, zs));
      let r = this.mesh;
      (r.quaternion.setFromRotationMatrix(Sp),
        r.position.set(this.x, this.y, this.z),
        (this.sv = (this.sv - this.sus * (this.C.lift||this.C.big?112:158) * t) / (1 + (this.C.lift||this.C.big?12:16) * t + (this.C.lift||this.C.big?112:158) * t * t)),
        (this.sus = Lt(this.sus + this.sv * t, -0.18, 0.15)));
      // Крен и клевки: пружины с амортизаторами, а не плавная подгонка.
      const raw = (this.vf - (this.pv ?? this.vf)) / Math.max(t, 0.004),
        soft = (this.C.lift || this.C.big ? 1.5 : this.C.id === 3 || this.C.road ? 0.7 : 1) * this.C.stiff;
      this.pv = this.vf;
      this.gAcc = (this.gAcc || 0) + (Lt(raw, -30, 24) - (this.gAcc || 0)) * Math.min(1, t * 14);
      const rollTo = Lt(this.yr * this.vf * 0.0044 * soft, -0.13, 0.13),
        pitchTo = Lt(-this.gAcc * 0.0043 * soft, -0.06, 0.085),
        kS = 105,
        cS = 9.5;
      this.rw =
        ((this.rw || 0) - (this.roll - rollTo) * kS * t) /
        (1 + cS * t + kS * t * t);
      this.roll = Lt(this.roll + this.rw * t, -0.19, 0.19);
      this.pw =
        ((this.pw || 0) - (this.dive - pitchTo) * kS * t) /
        (1 + cS * t + kS * t * t);
      this.dive = Lt(this.dive + this.pw * t, -0.11, 0.13);
      let l = r.userData;
      l.shade.position.y =
        0.065 - Lt(this.y - this.world.h(this.x, this.z, this.y), 0, 2);
      l.shade.visible = this.air < 0.35;
      ((l.body.position.y =
        (this.C.lift || 0) + (l.ride || 0) + this.sus - (this.air > 0.05 ? -0.07 : 0)),
        l.body.rotation.set(this.dive, 0, this.roll * -1),
        (this.spin += this.lock ? 0 : ((this.vf + (this.wspin && DRIVE[this.id] !== "r" ? 13 * this.wspin : 0)) * t) / this.C.wr),
        (this.spinB = (this.spinB || 0) + (this.lock ? 0 : ((this.vf + (this.wspin && DRIVE[this.id] !== "f" ? 13 * this.wspin : 0)) * t) / this.C.wr)));
      {
        // Кузов пачкается на бездорожье и отмывается дождём.
        const g = l.own?.g;
        if (g && t) {
          const v = Math.min(1, Math.abs(this.vf) / 20),
            rain = (Zn === 1 || Zn === 2) && !this.world.T.snow;
          g.value = Lt(g.value + t * v * (this.gnd ? (this.road ? 0.006 : 0.05) : 0) - (rain ? t * 0.012 : 0), 0, 1);
        }
      }
      for (let h of l.wheels) {
        let u = this.C.wr;
        if (this.air > 0.05) u -= 0.1;
        else {
          let d = h.s * this.C.w,
            f = this.x + Gr.x * d + zs.x * h.z,
            g = this.z + Gr.z * d + zs.z * h.z,
            y = this.y + Gr.y * d + zs.y * h.z;
          u += Lt(this.world.h(f, g, this.y) - y, -0.16, 0.17);
        }
        ((h.h.position.y += (u - h.h.position.y) * (1 - Math.exp(-28 * t))),
          (h.h.rotation.y =
            h.z > 0
              ? Math.atan2(
                  Math.sin(this.st * 0.48),
                  Math.cos(this.st * 0.48) -
                    ((h.s * this.C.w) / (2 * this.C.wb)) *
                      Math.sin(this.st * 0.48),
                )
              : 0),
          (h.w.rotation.x = h.z > 0 ? this.spin : this.spinB));
      }
      let c = this.inp.b;
      l.red.emissiveIntensity = c ? 3 : 0.5;
      for (let h of l.glow)
        h.material.opacity = c ? 0.72 : l.night ? 0.42 : 0.07;
      if((this===F||this.hum)&&H.view){needles28(l,this.vf,this.rpm);l.cab.userData.map29?.(this)}
      ((l.cab.userData.st.rotation.z = -this.st * 1.9), l.cab.userData.tick?.(),
        fire28(l.flame,!!this.boost,t,this.vf));
    }
  };
function Cl(n, t, e, i, s = []) {
  let r = n.world,
    o = n.inp,
    a = Math.max(0, n.vf),
    l = n.tr || $o[1],
    c = (U) => -(U.x - r.px[U.i]) * r.tz[U.i] + (U.z - r.pz[U.i]) * r.tx[U.i];
  (n.fin && (n.lat = 0),
    (n.lt = (n.lt || 0) - i),
    n.lt < 0 &&
      ((n.lt = 2 + Math.random() * 3), (n.lat = (Math.random() - 0.5) * 6)));
  let h = c(n),
    u = 99;
  if (!n.fin)
    for (let U of s) {
      if (U === n || U.out || U.left) continue;
      let T = U.s - n.s;
      if (T > 18 || T < -15) continue;
      let b = c(U),
        w = Math.abs(b - h);
      T > 2 && T < 8 + a * 0.28 && w < 2.7 && U.vf < a + 2
        ? ((n.lat = b > 0 ? b - 3.9 : b + 3.9),
          (n.lt = 0.7),
          T < 6 && l.agg < 0.6 && (u = U.vf + 1.5))
        : Math.abs(T) < 3.6 &&
            w < 4.6 &&
            l.agg > 0.3 &&
            a > 9 &&
            (n.rt = (n.rt || 0) - i) < 0
          ? ((n.lat = b), (n.lt = 0.55), w < 2.6 && (n.rt = 2.5 / l.agg))
          : T < -3 &&
            T > -14 &&
            U.vf > a - 1 &&
            l.def > 0.5 &&
            w < 5 &&
            ((n.lat = b * 0.85), (n.lt = 0.5));
    }
  let d = r.onBr(n.x, n.z) >= 0 ? 4.6 : 5.9;
  ((n.lat = Lt(n.lat, -d, d)),
    (n.et = (n.et ?? 6 + Math.random() * 8) - i),
    n.et < 0 &&
      (n.er > 0
        ? ((n.er = 0), (n.et = 5 + Math.random() * 9))
        : Math.random() < l.err * (1.25 - t) * 1.6
          ? ((n.er = 1), (n.et = 0.9))
          : (n.et = 4 + Math.random() * 6)),
    (n.la = (n.la || 0) + (n.lat - (n.la || 0)) * Math.min(1, i * 1.7)));
  for (let U of r.alts)if(!U.roam)
    n.i >= U.i - 7 && n.i < U.i - 1 && n.ai !== U
      ? ((n.ai = U),
        (n.cut = !n.fin && !n.noCut && Math.random() < 0.34 ? U : null))
      : n.ai === U &&
        (n.i > U.j || n.i < U.i - 8) &&
        ((n.ai = null), (n.cut = null));
  let f = n.i + Math.round((7 + a * 0.52) / 4),
    g = f % r.M,
    y = r.px[g] - r.tz[g] * n.la,
    m = r.pz[g] + r.tx[g] * n.la,
    p = -1;
  if (n.cut && f >= n.cut.i) {
    let U = n.cut,
      T =
        n.al?.a === U
          ? n.al.k
          : Math.max(0, ((n.i - U.i) * U.n) / (U.j - U.i)) | 0,
      b = T + Math.round((6 + a * 0.42) / 4);
    b <= U.n && ((y = U.px[b]), (m = U.pz[b]), (p = T));
  }
  let _ = Math.atan2(y - n.x, m - n.z) - n.yaw;
  ((_ = Math.atan2(Math.sin(_), Math.cos(_))),
    (o.s = Lt(_ * 2.6 + (n.er ? Math.sin(n.et * 9) * 0.35 : 0), -1, 1)));
  let x = 99,
    v = Math.round((a * 1.5) / 4) + 3;
  for (let U = 1; U < v; U++) {
    let T =
        p >= 0
          ? Math.max(0.012, Math.abs(n.cut.cv[Math.min(n.cut.n, p + U)]))
          : Math.abs(r.curv[(n.i + U) % r.M]),
      b =
        Math.sqrt((25 * r.gr * t) / Math.max(T, 0.002)) +
        Math.max(0, U * 4 - 12) * 0.32;
    b < x && (x = b);
  }
  (n.er && (x *= 1.28), (x = Math.min(x, u < x ? Math.max(u, 8) : x)));
  if(I?.tour)x=Math.min(x,12+t*14);
  let A = e - n.s;
  x *= Lt(1 + A * 0.0011, 0.9, 1.1);
  let S = n.C.top * (0.8 + 0.2 * t) * Lt(1 + A * 9e-4, 0.9, 1.08);
  (n.fin && (x = Math.min(x, 16)),
    (o.g = a < Math.min(x, S) ? 1 : 0),
    (o.b = a > x + 2.5 ? 1 : 0));
  let C = l.nit ? A < 20 : 0;
  ((o.n =
    (t > 0.8 && !C && n.nitro > 0.7 && x > 50) ||
    (o.n && n.nitro > 0.15 && x > 45)
      ? 1
      : 0),
    (n.stuck = a < 2 ? n.stuck + i : Math.max(0, n.stuck - i * 2)),
    // упёрся: сдаёт назад и объезжает, а не ждёт переноса
    n.stuck > 0.9 && !(n.backT > 0) && ((n.backT = 1.15), (n.tries = (n.tries || 0) + 1), (n.stuck = 0)),
    a > 9 && (n.tries = 0),
    n.tries > 3 && ((n.stuck = n.backT = n.tries = 0), n.respawn()));
  if (n.backT > 0) ((n.backT -= i), (o.g = o.n = 0), (o.b = 1), (o.s = -o.s));
}
var Ul = class {
  constructor(t, e, i, s, r) {
    ((this.car = new Os(t, e, i, s, 0, r, 2)),
      (this.buf = []),
      (this.last = 0));
  }
  push(t) {
    let e = performance.now();
    if (
      !Array.isArray(t) ||
      t.length < 9 ||
      t.some((r) => typeof r != "number" || !isFinite(r)) ||
      Math.abs(t[1]) > (this.car.world.big ? 8000 : 500) ||
      Math.abs(t[3]) > (this.car.world.big ? 8000 : 500)
    )
      return;
    let i = e - t[0];
    ((this.o =
      this.o == null || Math.abs(this.o - i) > 2500
        ? i
        : this.o + (i - this.o) * (i < this.o ? 0.4 : 0.04)),
      this.buf.push(t),
      this.buf.length > 20 && this.buf.shift(),
      (this.last = e));
    let s = this.car;
    ((s.sN = t[7]),
      t[8] > 0 && !s.fin && (s.fin = t[8]),
      t[9] >= 0 && (s.score = Math.min(t[9], 1e6)),
      t[10] > 0 && !s.out && (s.out = t[10]));
  }
  update(t) {
    let e = this.car,
      i = this.buf;
    if (!i.length) return;
    let s = performance.now() - this.o - 170,
      r = i.length - 1;
    for (; r > 0 && i[r][0] > s;) r--;
    let o = i[r],
      a = i[r + 1] || null,
      l,
      c,
      h,
      u,
      d;
    if (a && s > o[0]) {
      let x = Lt((s - o[0]) / (a[0] - o[0] || 1), 0, 1);
      ((l = Wt(o[1], a[1], x)),
        (h = Wt(o[2], a[2], x)),
        (c = Wt(o[3], a[3], x)));
      let v = a[4] - o[4];
      ((v = Math.atan2(Math.sin(v), Math.cos(v))),
        (u = o[4] + v * x),
        (e.vf = Wt(o[5], a[5], x)),
        (d = o[6]));
    } else {
      let x = Lt((s - o[0]) / 1e3, 0, 0.5);
      ((l = o[1] + Math.sin(o[4]) * o[5] * x),
        (c = o[3] + Math.cos(o[4]) * o[5] * x),
        (h = o[2]),
        (u = o[4]),
        (e.vf = o[5]),
        (d = o[6]),
        x && (h = Math.max(h, e.world.h(l, c, h))));
    }
    ((e.st = d), (e.yr = 0), (e.x = l), (e.z = c), (e.yaw = u));
    let f = e.world,
      g = f.h(l, c, h);
    ((e.y = Math.max(h, g - 0.1)),
      (e.air = e.y - g > 0.5 ? 0.2 : 0),
      (e.gnd = !e.air),
      (e.slide = 0));
    let y = 1.4,
      m = (f.h(l + y, c, h) - f.h(l - y, c, h)) / (2 * y),
      p = (f.h(l, c + y, h) - f.h(l, c - y, h)) / (2 * y),
      _ = Math.hypot(m, 1, p);
    ((e.nx = -m / _),
      (e.ny = 1 / _),
      (e.nz = -p / _),
      (e.vx = Math.sin(u) * e.vf),
      (e.vz = Math.cos(u) * e.vf),
      (e.road = f.dist(l, c) < 8.6),
      (e.s = e.sN),(e.boost=o[11]===1&&performance.now()-this.last<450),
      (e.vy = 0),
      e.pose(t));
  }
};
var z_ = () =>
    window.__BROKERS || [
      "wss://broker.emqx.io:8084/mqtt",
      "wss://broker.hivemq.com:8884/mqtt",
    ],
  Rp = new TextEncoder(),
  Ap = new TextDecoder(),
  Xo = (n) => {
    let t = Rp.encode(n);
    return [t.length >> 8, t.length & 255, ...t];
  },
  Hl = (n, t) => {
    let e = [],
      i = t.length;
    do {
      let s = i % 128;
      ((i = i >> 7), e.push(i ? s | 128 : s));
    } while (i);
    return new Uint8Array([n, ...e, ...t]);
  },
  Hu = class {
    constructor(t, e, i, s) {
      (Object.assign(this, { url: t, cid: e, on: i, up: s }),
        (this.subs = new Set()),
        this.open());
    }
    open() {
      if (this.dead) return;
      let t;
      try {
        t = this.w = new WebSocket(this.url, "mqtt");
      } catch {
        return this.retry();
      }
      ((t.binaryType = "arraybuffer"), (this.b = new Uint8Array()));
      let e = setTimeout(() => {
        this.ok || t.close();
      }, 9e3);
      ((t.onopen = () =>
        t.send(
          Hl(16, [
            ...Xo("MQTT"),
            4,
            2,
            0,
            40,
            ...Xo(this.cid + Math.random().toString(36).slice(2, 6)),
          ]),
        )),
        (t.onmessage = (i) => {
          let s = new Uint8Array(i.data),
            r = new Uint8Array(this.b.length + s.length);
          (r.set(this.b), r.set(s, this.b.length), (this.b = r), this.parse());
        }),
        (t.onclose = () => {
          (clearTimeout(e), clearInterval(this.pi));
          let i = this.ok;
          ((this.ok = !1), i && this.up(), this.retry());
        }),
        (t.onerror = () => {}));
    }
    retry() {
      this.dead ||
        (this.rt = setTimeout(
          () => this.open(),
          (this.fail = Math.min(8e3, (this.fail || 800) * 1.7)),
        ));
    }
    parse() {
      for (;;) {
        let t = this.b;
        if (t.length < 2) return;
        let e = 0,
          i = 1,
          s = 1,
          r;
        do {
          if (s >= t.length) return;
          ((r = t[s++]), (e += (r & 127) * i), (i *= 128));
        } while (r & 128 && s < 5);
        if (t.length < s + e) return;
        let o = t[0] >> 4,
          a = t.subarray(s, s + e);
        if (((this.b = t.slice(s + e)), o == 2))
          if (a[1] === 0) {
            ((this.ok = !0),
              (this.fail = 0),
              (this.pi = setInterval(() => this.raw([192, 0]), 15e3)));
            for (let l of this.subs) this.sub(l);
            this.up();
          } else this.w.close();
        if (o == 3 && e < 9e3) {
          let l = (a[0] << 8) | a[1];
          try {
            this.on(
              Ap.decode(a.subarray(2, 2 + l)),
              a.length===2+l?null:JSON.parse(Ap.decode(a.subarray(2 + l))),
            );
          } catch {}
        }
      }
    }
    raw(t) {
      this.w?.readyState == 1 && this.w.send(new Uint8Array(t));
    }
    sub(t) {
      (this.subs.add(t), this.ok && this.w.send(Hl(130, [0, 1, ...Xo(t), 0])));
    }
    uns(t) {
      (this.subs.delete(t), this.ok && this.w.send(Hl(162, [0, 2, ...Xo(t)])));
    }
    pub(t, e, i) {
      this.ok &&
        this.w.bufferedAmount < 2e4 &&
        this.w.send(Hl(i ? 49 : 48, [...Xo(t), ...Rp.encode(e)]));
    }
    close() {
      ((this.dead = !0), clearTimeout(this.rt), clearInterval(this.pi));
      try {
        (this.raw([224, 0]), this.w.close());
      } catch {}
    }
  },
  Vs = (n = 5) => {
    let t = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    return [...crypto.getRandomValues(new Uint8Array(n))]
      .map((i) => t[i % t.length])
      .join("");
  },
  Pl = class {
    constructor() {
      ((this.id = null),
        (this.n = 0),
        (this.seen = new Map()),
        (this.ears = new Map()),
        (this.on = () => {}),
        (this.st = () => {}));
    }
    get ok() {
      return !!this.c?.some((t) => t.ok);
    }
    start() {
      this.c ||
        (this.c = z_().map(
          (t, e) =>
            new Hu(
              t,
              "pg" + Vs(8),
              (i, s) => this.recv(i, s),
              () => this.st(this.ok),
            ),
        ));
    }
    join(t, e) {
      (this.start(),
        this.leave(),
        (this.id = (e ? "0" : "1") + Vs(9)),
        (this.n = 0),
        this.seen.clear(),
        (this.room = t),
        this.c.forEach((i) => i.sub(this.tp("#"))));
    }
    tp(t) {
      return "perevalgo/v5/" + this.room + "/" + t;
    }
    leave() {
      this.room &&
        (this.send("bye"),
        this.c?.forEach((t) => t.uns(this.tp("#"))),
        (this.room = null));
    }
    send(t, e) {
      if (!this.room || !this.c) return;
      let i = JSON.stringify({ i: this.id, n: ++this.n, t, d: e });
      this.c.forEach((s) => s.pub(this.tp(this.id), i));
    }
    recv(t, e) {
      if (this.lb && t.startsWith(this.lb)) {
        this.lbc?.(t.slice(this.lb.length), e);
        return;
      }
      for (const [prefix, cb] of this.ears)
        if (t.startsWith(prefix)) return void cb(t.slice(prefix.length), e);
      !this.room ||
        !t.startsWith("perevalgo/v5/" + this.room + "/") ||
        !e ||
        typeof e.i != "string" ||
        e.i.length > 12 ||
        e.i === this.id ||
        typeof e.n != "number" ||
        (t.split("/").pop() === e.i &&
          (e.n <= (this.seen.get(e.i) || 0) ||
            (this.seen.size > 60 && !this.seen.has(e.i)) ||
            (this.seen.set(e.i, e.n), this.on(e.i, e.t, e.d))));
    }
    lbOpen(t, e) {
      (this.start(),
        this.lb && this.c.forEach((i) => i.uns(this.lb + "#")),
        (this.lb = "perevalgo/v5/lb/" + t + "/"),
        (this.lbc = e),
        this.c.forEach((i) => i.sub(this.lb + "#")));
    }
    // Подписка вне комнаты: ящик игрока и поиск по нику.
    hear(prefix, cb) {
      (this.start(), this.ears.set(prefix, cb), this.c.forEach((i) => i.sub(prefix + "#")));
    }
    deaf(prefix) {
      this.ears.delete(prefix) && this.c?.forEach((i) => i.uns(prefix + "#"));
    }
    post(t, e, keep) {
      this.c?.forEach((i) => i.pub(t, e == null ? "" : JSON.stringify(e), keep));
    }
    lbSend(t, e) {
      this.c?.forEach((i) => i.pub(this.lb + t, JSON.stringify(e), !0));
    }
    stop() {
      (this.leave(), this.c?.forEach((t) => t.close()), (this.c = null));
    }
  };
var W = (n) => document.querySelector(n),
  Ae = (n) => [...document.querySelectorAll(n)],
  ee = (n, t, e) => {
    let i = document.createElement(n);
    return (t && (i.className = t), e != null && (i.textContent = e), i);
  },
  H = Object.assign(
    {
      name: "",
      car: 0,
      color: 0,
      track: 0,
      laps: 2,
      skill: 1,
      best: {},
      swap: 0,
      q: 1,
      gm: 0,
      pts: 300,
      up: {},
    },
    (() => {
      try {
        return JSON.parse(localStorage.pereval || "{}");
      } catch {
        return {};
      }
    })(),
  ),
  fe = () => {
    try {
      localStorage.pereval = JSON.stringify(H);
    } catch {}
  };
H.view = H.view ? 1 : 0;
H.car = Lt(H.car | 0, 0, Qe.length - 1);
Array.isArray(H.own) || (H.own = [0]);
// «Комета» теперь у всех сразу; кто её купил, получает очки назад, остальным один раз ставим её первой
if (!H.k38) { H.k38 = 1; if (!(H.ver >= 38)) { H.own.includes(10) ? (H.pts = (+H.pts || 0) + 20000) : (H.car = 10); } }
H.own = [...new Set([0, 10, ...H.own.filter((n) => Qe[n])])];
var ys = (n) => H.own.includes(n);
// Порядок в гараже: от слабых и дешёвых к сильным и дорогим. Номер машины (id) в сохранениях и сети не меняется.
var ORD = Qe.map((_, i) => i).sort((a, b) => rating(wu(Qe[a])) - rating(wu(Qe[b])) || Qe[a].cost - Qe[b].cost),
  bestCar = () => ORD.filter(ys).pop() ?? 0;
ys(H.car) || (H.car = 0);
H.color = Lt(H.color | 0, 0, Xr.length - 1);
H.track = Lt(H.track | 0, 0, Fe.length - 1);
H.gm = Lt(H.gm | 0, 0, 3);
H.pts = Math.max(0, Math.floor(+H.pts || 0));
(!H.up || typeof H.up != "object") && (H.up = {});
(!H.best || typeof H.best != "object") && (H.best = {});
var to = (n) => {
    let t = H.up[n];
    return cleanUp(t);
  },
  // Старые сохранения хранили четыре ступени, новые восемь.
  cleanUp = (t) =>
    Array.from({ length: 8 }, (_, k) =>
      Array.isArray(t) ? Lt(t[k] | 0, 0, 5) : 0,
    ),
  We = (n) => Math.round(n).toLocaleString("ru-RU"),
  rub51 = (n) => We(n) + " ₽",
  Yl = (n, t) => ((!H[n] || typeof H[n] != "object") && (H[n] = t), H[n]);
Yl("lk", {});
Yl("hpc", {});
Yl("gh", {});
Yl("cup", { done: [], cur: null });
Array.isArray(H.cup.done) || (H.cup = { done: [], cur: null });
H.wx = Lt(H.wx | 0, 0, 6);
H.vol = Number.isInteger(H.vol) ? Lt(H.vol, 0, 3) : 2;
H.two = H.two ? 1 : 0;
H.ghon = H.ghon === 0 ? 0 : 1;
var eo = (n) => Go(H.lk[n]?.v),
  Yo = (n) => Lt(Number.isFinite(H.hpc[n]) ? H.hpc[n] : 100, 5, 100),
  ms = new Al();
ms.vol = H.vol;
for (let n of ["pointerdown", "keydown", "touchend"])
  addEventListener(
    n,
    () => {
      H.vol && ms.start();
    },
    { passive: !0 },
  );
var ql = [
    "\u041E\u0431\u044B\u0447\u043D\u0430\u044F",
    "\u0414\u043E\u0436\u0434\u044C",
    "\u0413\u0440\u043E\u0437\u0430",
    "\u0417\u0430\u043A\u0430\u0442",
    "\u0421\u043B\u0443\u0447\u0430\u0439\u043D\u0430\u044F",
    "Туман",
    "Сутки",
  ],
  ro = [
    {
      n: "\u041A\u0443\u0431\u043E\u043A \u043D\u043E\u0432\u0438\u0447\u043A\u0430",
      d: 0,
      p: 500,
      e: [
        [0, 0, 1, 0],
        [1, 0, 1, 0],
        [0, 1, 1, 1],
      ],
    },
    {
      n: "\u0413\u043E\u0440\u043D\u044B\u0439 \u043A\u0443\u0431\u043E\u043A",
      d: 1,
      p: 900,
      e: [
        [2, 0, 1, 0],
        [0, 2, 1, 3],
        [1, 0, 2, 0],
      ],
    },
    {
      n: "\u041A\u0443\u0431\u043E\u043A \u0431\u0443\u0440\u0438",
      d: 1,
      p: 1400,
      e: [
        [3, 0, 2, 1],
        [2, 1, 1, 1],
        [0, 0, 2, 2],
      ],
    },
    {
      n: "\u041D\u043E\u0447\u043D\u043E\u0439 \u043A\u0443\u0431\u043E\u043A",
      d: 1,
      p: 2e3,
      e: [
        [4, 0, 2, 0],
        [3, 2, 1, 3],
        [4, 1, 1, 1],
      ],
    },
    {
      n: "\u041A\u0443\u0431\u043E\u043A \u043E\u0433\u043D\u044F",
      d: 2,
      p: 3e3,
      e: [
        [5, 0, 2, 0],
        [1, 1, 1, 3],
        [4, 0, 2, 2],
      ],
    },
    {
      n: "\u041A\u0443\u0431\u043E\u043A \u041F\u0435\u0440\u0435\u0432\u0430\u043B\u0430",
      d: 2,
      p: 5e3,
      e: [
        [2, 0, 2, 1],
        [5, 1, 1, 0],
        [3, 0, 3, 2],
        [5, 0, 3, 3],
      ],
    },
  ],
  O_ = [10, 8, 6, 5, 4, 3],
  qu = (n) =>
    n < 2 ||
    H.cup.done.length >= n - 1 ||
    Object.keys(H.best).some((t) => t.match(/\d/)?.[0] == n),
  qp = (n) => ro[n - 2]?.n,
  Zr = [
    [
      "win",
      "\u041F\u043E\u0431\u0435\u0434\u0438 \u0432 \u0433\u043E\u043D\u043A\u0430\u0445",
      [1, 2, 3],
      250,
    ],
    [
      "race",
      "\u041F\u0440\u043E\u0435\u0434\u044C \u0437\u0430\u0435\u0437\u0434\u043E\u0432",
      [3, 4, 5],
      150,
    ],
    [
      "drift",
      "\u041D\u0430\u0431\u0435\u0440\u0438 \u043E\u0447\u043A\u043E\u0432 \u0437\u0430 \u0437\u0430\u043D\u043E\u0441\u044B",
      [1500, 3e3, 5e3],
      200,
    ],
    [
      "air",
      "\u041F\u0440\u043E\u0431\u0443\u0434\u044C \u0432 \u0432\u043E\u0437\u0434\u0443\u0445\u0435, \u0441\u0435\u043A\u0443\u043D\u0434",
      [5, 8, 12],
      180,
    ],
    [
      "over",
      "\u041E\u0431\u0433\u043E\u043D\u0438 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u043E\u0432",
      [8, 12, 18],
      200,
    ],
    [
      "clean",
      "\u0424\u0438\u043D\u0438\u0448\u0438\u0440\u0443\u0439 \u043F\u043E\u0447\u0442\u0438 \u0431\u0435\u0437 \u043F\u043E\u0432\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0439",
      [1, 2, 2],
      220,
    ],
    [
      "km",
      "\u041F\u0440\u043E\u0435\u0434\u044C \u043A\u0438\u043B\u043E\u043C\u0435\u0442\u0440\u043E\u0432",
      [8, 12, 18],
      200,
    ],
  ];
function Zl() {
  let n = new Date(),
    t = n.getFullYear() + "-" + (n.getMonth() + 1) + "-" + n.getDate();
  if (H.day?.d !== t || !Array.isArray(H.day.t)) {
    let e = [...t].reduce((r, o) => (r * 31 + o.charCodeAt(0)) >>> 0, 7),
      i = [...Zr.keys()],
      s = [];
    for (let r = 0; r < 3; r++) {
      e = (e * 1103515245 + 12345) >>> 0;
      let o = i.splice((e >>> 8) % i.length, 1)[0],
        a = (e >>> 16) % 3;
      s.push({ k: o, g: Zr[o][2][a], p: 0, r: Zr[o][3] + a * 80, ok: 0 });
    }
    H.day = { d: t, t: s };
  }
  return H.day;
}
function Gs(n, t) {
  for (let e of Zl().t)
    Zr[e.k][0] == n &&
      !e.ok &&
      ((e.p = Math.min(e.g, e.p + t)),
      e.p >= e.g - 1e-6 &&
        ((e.ok = 1), (H.pts += e.r), I?.tasks?.push(Zr[e.k][1])));
}
var Ys = [
    [
      "\u0413\u043E\u043D\u043A\u0430",
      "\u041A\u0442\u043E \u043F\u0435\u0440\u0432\u044B\u0439 \u0434\u043E\u0435\u0434\u0435\u0442 \u0434\u043E \u0444\u0438\u043D\u0438\u0448\u0430",
    ],
    [
      "\u041D\u0430 \u0432\u044B\u0431\u044B\u0432\u0430\u043D\u0438\u0435",
      "\u041A\u0430\u0436\u0434\u044B\u0435 20 \u0441\u0435\u043A\u0443\u043D\u0434 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u0432\u044B\u043B\u0435\u0442\u0430\u0435\u0442",
    ],
    [
      "\u0414\u0440\u0438\u0444\u0442",
      "90 \u0441\u0435\u043A\u0443\u043D\u0434, \u043E\u0447\u043A\u0438 \u0437\u0430 \u0437\u0430\u043D\u043E\u0441\u044B",
    ],
    [
      "\u0423\u0441\u043F\u0435\u0439",
      "\u041F\u0440\u043E\u0435\u0437\u0436\u0430\u0439 \u0432\u043E\u0440\u043E\u0442\u0430, \u043F\u043E\u043A\u0430 \u0435\u0441\u0442\u044C \u0432\u0440\u0435\u043C\u044F",
    ],
  ],
  zi = (n) => {
    if (!(n > 0)) return "\u2013";
    let t = Math.floor(n / 60),
      e = n - t * 60;
    return t + ":" + (e < 10 ? "0" : "") + e.toFixed(1).replace(".", ",");
  },
  ti = matchMedia("(pointer:coarse)").matches;
document.body.classList.toggle("touch", ti);
var fn = 1,
  Ve = 1,
  Di = !1,
  zl = () => (Ot ? fn / 2 / Ve : fn / Ve);
function Zp() {
  let n = innerWidth,
    t = innerHeight;
  ((Di = ti && t > n), (fn = Di ? t : n), (Ve = Di ? n : t));
  let e = W("#app").style,
    i = document.documentElement.classList;
  ((e.width = fn + "px"),
    (e.height = Ve + "px"),
    (e.transform = Di ? `translateX(${n}px) rotate(90deg)` : "none"),
    i.toggle("rot", Di),
    i.toggle("wide", fn / Ve > 1.15),
    i.toggle("tall", fn <= Ve),
    i.toggle("low", Ve <= 460));
}
Zp();
function Ql() {
  if (!ti) return;
  let n = document.documentElement;
  try {
    (document.fullscreenElement ? Promise.resolve() : n.requestFullscreen?.())
      ?.then?.(() => screen.orientation?.lock?.("landscape"))
      .catch(() => {});
  } catch {}
}
var he = new nl({
  canvas: W("#c"),
  antialias: !0,
  powerPreference: "high-performance",
});
he.debug.checkShaderErrors = !!window.__noadapt;
var ku = (() => {
    try {
      let n = he.getContext(),
        t = n.getExtension("WEBGL_debug_renderer_info");
      return String(n.getParameter(t ? t.UNMASKED_RENDERER_WEBGL : n.RENDERER));
    } catch {
      return "";
    }
  })(),
  Zu = /swiftshader|llvmpipe|basic render|software/i.test(ku);
H.gq = Lt(H.gq | 0, 0, 3);
// С версии 21 обработка картинки другая: старый автоматический выбор больше не подходит.
H.q21 || ((H.q21 = 1), delete H.aq, matchMedia("(pointer:coarse)").matches && (H.gq = 0));
var Qp = () =>
    H.gq
      ? H.gq - 1
      : Number.isInteger(H.aq)
        ? Lt(H.aq, 0, 2)
        : Zu
          ? 0
          : ti
            ? 0
            : 2,
  Ee = Qp();
be.tier = Ee;
be.q.value = Ee ? 1 : 0;
he.toneMapping = cu;
const pvKeys=['sh','cap','scale','look','view'];
for(const k of pvKeys){
 const el=W('#pv'+k);
 el.value=String(H['pv'+k]||0);
 if(el.selectedIndex<0)el.value='0';
 H['pv'+k]=+el.value;
 el.onchange=()=>{H['pv'+k]=+el.value;pvApply()};
}
function pvShadow(){return Math.min(he.capabilities.maxTextureSize,H.pvsh||[0,1024,2048][Ee])}
function pvApply(){
 half=halfN=0;
 he.toneMappingExposure=1.07*(1+H.pvlook*.1);
 fe();Dm();yi();df();
}
W('#pvreset').onclick=()=>{for(const k of pvKeys){H['pv'+k]=0;W('#pv'+k).value='0'}pvApply()};
he.toneMappingExposure=1.07*(1+H.pvlook*.1);
he.shadowMap.enabled = !0;
he.shadowMap.type = lu;
var V_ = matchMedia("(pointer:coarse)").matches,
  te = new Br(),
  Xt = new cn(62, 1, 0.3, 1500),
  an = new vl("#fff", 3);
an.castShadow = pvShadow()>0;
an.shadow.mapSize.setScalar(Math.max(512,pvShadow()));
Object.assign(an.shadow.camera, {
  left: -48,
  right: 48,
  top: 48,
  bottom: -48,
  near: 10,
  far: 320,
});
an.shadow.bias = -0.0012;
an.shadow.normalBias = 0.25;
te.add(an, an.target);
var Qr = new ml("#fff", "#555", 1.1);
te.add(Qr);
var kn = new xl("#ffeccb", 0, 95, 0.62, 1, 1.05);
kn.visible = !1;
te.add(kn, kn.target);
var Bl = new Ir(V_ ? 96 : 192, {
    type: os,
    generateMipmaps: !0,
    minFilter: Gn,
  }),
  qo = new Uo(0.4, 420, Bl);
qo.coordinateSystem = he.coordinateSystem;
qo.updateCoordinateSystem();
Uu.none = new Ir(4).texture;
var Up = 0,
  zu = Ee > 1;
function Cp(n, t, e, i, s) {
  if (!zu || !n) return;
  let r = n.userData.own;
  ((r.c.value = Bl.texture), (n.visible = !1));
  let o = ds.visible,
    a = Zo.visible,
    l = he.shadowMap.autoUpdate,
    c = Xt.position.clone();
  ((ds.visible = Zo.visible = !1),
    (he.shadowMap.autoUpdate = !1),
    qo.position.set(t, e + 1.1, i),
    qo.updateMatrixWorld(!0),
    qs.position.set(t, e, i),
    qs.updateMatrixWorld());
  for (let h = 0; h < (s ? 6 : 1); h++) {
    let u = (Up = (Up + 1) % 6);
    ((Bl.texture.generateMipmaps = u == 5 || (s && h == 5)),
      he.setRenderTarget(Bl, u),
      he.render(te, qo.children[u]));
  }
  (he.setRenderTarget(null),
    (he.shadowMap.autoUpdate = l),
    (ds.visible = o),
    (Zo.visible = a),
    (n.visible = !0),
    (r.k.value = 0.7 * (r.mk ?? 1)));
}
var hi = new hn({
    side: gn,
    depthWrite: !1,
    fog: !1,
    uniforms: {
      a: { value: new Bt() },
      b: { value: new Bt() },
      s: { value: new Bt() },
      d: { value: new D() },
      n: { value: 0 },
      fl: { value: 0 },
      mi: { value: 0 },
      cl: { value: 1 },
    },
    vertexShader:
      "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform vec3 a,b,s,d;uniform float n,fl,mi,cl;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.68,y),.57));float u=max(dot(q,d),0.);c+=s*(pow(u,900.)*4.+pow(u,75.)*.16*(1.-n)+pow(u,14.)*mix(.22,.07,n));
 if(q.y>.03){vec2 p=q.xz/(q.y+.12)*1.4;p+=.28*vec2(nz(p*2.),nz(p*2.3+7.));float f=nz(p)*.46+nz(p*2.1+4.)*.27+nz(p*4.7)*.15+nz(p*9.)*.08+nz(p*20.)*.04;
 vec3 cloud=mix(b*.64,vec3(1.09,1.07,1.03)*cl,smoothstep(.40,.74,f)*(1.-n));
 c=mix(c,cloud,smoothstep(.44,.67,f)*smoothstep(.02,.21,q.y)*(.86-.71*n)*(1.-mi));}
 {vec2 m=normalize(q.xz+1e-4);for(int i=0;i<2;i++){float f=float(i),r=1.-abs(2.*nz(m*(2.6+f*1.9)+vec2(3.1,7.7)*(f+1.))-1.),H=.045+(.105-.03*f)*(r*.62+.27*nz(m*9.+f*5.)+.11*nz(m*27.+f));
 float in_=1.-smoothstep(H-.0025,H+.0025,q.y);vec3 rc=mix(b,a*.5+b*.12,.5-.2*f);rc=mix(rc,b*1.02+.06*(1.-n),smoothstep(.6,.95,q.y/H)*step(.075,H)*.45*nz(m*60.+q.y*90.));
 rc=mix(b,rc,smoothstep(-.01,H*.9,q.y));c=mix(c,rc,in_*(f<.5?1.:.0)+in_*(f<.5?0.:.9)*step(.0,H));}}
 if(n>.5&&q.y>0.){vec3 g=q*170.;vec3 id=floor(g);float r=fract(sin(dot(id,vec3(12.9,78.2,37.7)))*43758.5);if(r>.9935)c+=vec3(.9,.95,1.)*(1.-smoothstep(.05,.45,length(fract(g)-.5)))*smoothstep(0.,.25,q.y)*(r-.99)*160.;c+=s*smoothstep(.9992,.99945,u)*1.6;}
 c+=vec3(.7,.75,.9)*fl;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  }),
  skyRT = new Ir(V_ ? 640 : 1024, { type: os }),
  skyBox = new Br(),
  skyEye = new Uo(1, 200, skyRT),
  qs = new qt(
    new Xn(1300, 24, 16),
    new hn({
      side: gn,
      depthWrite: !1,
      fog: !1,
      uniforms: { s: { value: skyRT.texture }, fl: hi.uniforms.fl },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform samplerCube s;uniform float fl;void main(){gl_FragColor=vec4(textureCube(s,v).rgb+vec3(.7,.75,.9)*fl,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
skyBox.add(new qt(new Xn(50, 24, 16), hi));
skyEye.coordinateSystem = he.coordinateSystem;
skyEye.updateCoordinateSystem();
skyEye.updateMatrixWorld(!0);
let skySide = 0;
// Небо неподвижно, поэтому его тяжёлый расчёт делается заранее, а не в каждом кадре.
function bakeSky(sides) {
  const fl = hi.uniforms.fl.value;
  hi.uniforms.fl.value = 0;
  for (let k = 0; k < sides; k++) {
    skySide = (skySide + 1) % 6;
    he.setRenderTarget(skyRT, skySide);
    he.render(skyBox, skyEye.children[skySide]);
  }
  he.setRenderTarget(null);
  hi.uniforms.fl.value = fl;
}
qs.frustumCulled = !1;
qs.renderOrder = 9;
te.add(qs);
var Kp = new Dr(he),
  ne = null,
  Kr = null,
  Ol = null;
function oo(n,roam=false,travel=false) {
  if(!travel)flush29();
  if (ne?.roam===roam && ne?.T.id === n && ne.tier === Ee) {
    if(roam)for(const p of ne.stops){p.hit=false;p.inside=false}
    Vl(0);
    return;
  }
  if(ne){te.remove(ne.group);if(travel)queue29.set(ne.T.id,ne);else ne.dispose()}
  be.tier=Ee;
  let t = Fe[n];
  ((ne = (travel&&queue29.get(n))||new (t.big ? Big : Tl)(t, Ee > 0,roam)),queue29.delete(n), (ne.tier = Ee), te.add(ne.group));
  let e = (o) => new Bt(o);
  ((hi.uniforms.a.value = e(t.sky[0])),
    (hi.uniforms.b.value = e(t.sky[1])),
    (hi.uniforms.s.value = e(t.sun)),
    (hi.uniforms.n.value = t.night ? 1 : 0),
    hi.uniforms.d.value.set(...t.sunPos).normalize(),
    (te.fog = new il(t.fog, ...t.fr)),
    be.sun.value.set(...t.sunPos).normalize(),
    be.sc.value.set(t.sun),
    t.night && be.sc.value.multiplyScalar(0.25),
    (be.hb.value = [...ne.H].sort((o, a) => o - a)[(ne.H.length * 0.16) | 0]),
    (be.hd.value = t.hd),
    (ds.visible = !!t.fl),
    t.fl &&
      (bn.uniforms.c.value.set(t.fl[0]),
      (bn.uniforms.o.value = t.fl[1]),
      bn.uniforms.w.value.set(...t.fl[2]),
      (bn.uniforms.z.value = t.flS || 1)),
    (kn.visible = !!t.night),
    (kn.intensity = t.night ? 700 : 0),
    (an.color = e(t.sun)),
    (an.intensity = t.sunI),
    (Qr.color = e(t.hemi[0])),
    (Qr.groundColor = e(t.hemi[1])),
    (Qr.intensity = t.hemiI));
  ne.big && ne.settle(...ne.start());
  let i = new Br(),
    s = new qt(new Xn(50, 16, 12), hi),
    r = new qt(new ul(49, 24), new Mn({ color: e(t.hemi[1]) }));
  ((r.rotation.x = -Math.PI / 2),
    (r.position.y = -1),
    i.add(s, r),
    Kr?.dispose(),
    (Kr = Kp.fromScene(i, 0.03)),
    (te.environment = Kr.texture),
    (te.environmentIntensity = t.night ? 0.75 : 0.95),
    (jp = i),
    (Ol = {
      a: e(t.sky[0]),
      b: e(t.sky[1]),
      s: e(t.sun),
      f: e(t.fog),
      fr: t.fr,
      si: t.sunI,
      hi: t.hemiI,
      sc: be.sc.value.clone(),
      d: new D(...t.sunPos).normalize(),
      ei: te.environmentIntensity,
      hd: t.hd,
      li: kn.intensity,
    }),
    (Zn = -1),
    Vl(0),
    _M());
}
var jp = null,
  Zn = -1,
  Hp = 0,
  jr = 0,
  $s = 0,
  Pp = 0,
  Qo = 0,
  Ou = 0,
  nightK = 0,
  lampK = 0,
  Xs = new Bt(),
  Pu = (n, t, e, i) => n.copy(t).lerp(Xs.set(e), i);
function Vl(n) {
  let t = ne.T;
  if (
    ((kn.visible = !!t.night || n == 3 || n >= 5),
    t.night || (kn.intensity = 0),
    n === Zn && !Qo)
  )
    return;
  Zn = n;
  let e = n == 1 || n == 2;
  ((Qo = 0), ($s = 0), (nightK = 0), (envAt = 0));
  let i = e && t.snow;
  ((jr = e && !i ? 1 : 0),
    (Hp = jr),
    (be.wet.value = Hp),
    (ne.gr = t.grip * (jr ? 0.85 : i ? 0.94 : 1)),
    (ds.visible = !!t.fl || e));
  let s = t.fl;
  (e && !i
    ? (bn.uniforms.c.value.set(t.lava ? "#d8b8a8" : "#c9d8e4"),
      (bn.uniforms.o.value = 0.5),
      bn.uniforms.w.value.set(-3, -26, 2),
      (bn.uniforms.z.value = 0.55))
    : s &&
      (bn.uniforms.c.value.set(s[0]),
      (bn.uniforms.o.value = s[1]),
      bn.uniforms.w.value.set(...s[2]).multiplyScalar(i ? 1.9 : 1),
      (bn.uniforms.z.value = (t.flS || 1) * (i ? 1.25 : 1))),
    Vu(0),
    tm(),
    Lm());
}
function tm() {
  (Kr?.dispose(),
    (Kr = Kp.fromScene(jp, 0.03)),
    (te.environment = Kr.texture),
    (Ou = 0));
  bakeSky(6);
}
const AMB = 2,
  ambGrey = new Bt();
function Vu(n) {
  let t = ne.T,
    e = Zn == 1 || Zn == 2,
    mist = Zn == 5,
    i = e ? (Zn == 2 ? 0.85 : 0.7) : mist ? 0.82 : 0,
    s = hi.uniforms,
    r = Ol;
  Qo = n;
  n > 0 && bakeSky(1);
  let o = t.night;
  (Pu(s.a.value, r.a, o ? "#0a0f18" : Zn == 2 ? "#3b434d" : "#5d6872", i),
    Pu(s.b.value, r.b, o ? "#1a2430" : Zn == 2 ? "#7b858c" : "#a3adb3", i),
    s.b.value.lerp(Xs.set(o ? "#e8a070" : "#ff9457"), n * 0.85),
    s.a.value.lerp(Xs.set(o ? "#3a5a8c" : "#2c3a72"), n * 0.8),
    Pu(
      te.fog.color,
      r.f,
      o ? "#141d2a" : Zn == 2 ? "#767f86" : "#9aa4aa",
      i * 0.9,
    ),
    te.fog.color.lerp(Xs.set(o ? "#b08070" : "#d98a62"), n * 0.7),
    (te.fog.near = r.fr[0] * (e ? (t.snow ? 0.3 : 0.6) : 1)),
    (te.fog.far = r.fr[1] * (e ? (t.snow ? 0.5 : 0.72) : 1) * (Ee ? 1 : 0.72)),
    s.s.value
      .copy(r.s)
      .multiplyScalar(1 - i)
      .lerp(Xs.set("#ff7a3a"), n * 0.8 * (1 - i)),
    s.d.value.copy(r.d),
    (s.d.value.y = Wt(r.d.y, o ? 0.12 : 0.055, n)),
    o && (s.d.value.y = r.d.y),
    s.d.value.normalize(),
    be.sun.value.copy(s.d.value),
    be.sc.value
      .copy(r.sc)
      .multiplyScalar(1 - i * 0.8)
      .lerp(Xs.set("#ff8a4a"), n * 0.7),
    an.color.copy(r.s).lerp(Xs.set("#ff8040"), n * 0.8),
    (an.intensity = r.si * (1 - i * 0.72) * (o ? 1 + n * 0.6 : 1 - n * 0.45)),
    (Qr.intensity = r.hi * (1 + i * 0.12) * (o ? 1 + n * 0.7 : 1 - n * 0.35)),
    (te.environmentIntensity = r.ei * (1 - i * 0.15)),
    be.amb.value
      .copy(s.a.value)
      .lerp(s.b.value, 0.55)
      .lerp(
        ambGrey.setScalar((s.a.value.g + s.b.value.g + s.b.value.b) / 3),
        0.3,
      )
      .multiplyScalar(te.environmentIntensity * AMB),
    (s.n.value = o ? Math.max(0, 1 - n * 1.3) * (e ? 0.35 : 1) : 0),
    !o && kn.visible && (kn.intensity = 700 * un(0.55, 0.95, n)));
  s.mi.value = mist ? 0.93 : 0;
  // в дождь и грозу тучи тяжёлые и тёмные
  s.cl.value = Zn == 2 ? 0.34 : Zn == 1 ? 0.62 : 1;
  skyLeft = 7;
  be.hd.value = mist ? Math.max(0.75, r.hd) : r.hd;
  if (mist) {
    // густой туман: дали нет, свет ровный
    const c = o ? "#1b242e" : t.lava ? "#8f8078" : "#b9c3c8";
    te.fog.color.set(c);
    s.b.value.set(c);
    s.a.value.lerp(Xs.set(c), 0.75);
    te.fog.near = 6;
    te.fog.far = o ? 150 : 185;
    kn.intensity = o ? r.li : 180;
  }
  if (nightK > 0 && !o) {
    // После заката темнеет до звёзд, вместо солнца появляется луна.
    const k = nightK,
      moon = k > 0.5;
    s.a.value.lerp(Xs.set("#050a16"), k);
    s.b.value.lerp(Xs.set("#16233a"), k);
    te.fog.color.lerp(Xs.set("#101a2a"), k);
    if (moon) {
      s.d.value.set(-r.d.x, 0.62, -r.d.z).normalize();
      be.sun.value.copy(s.d.value);
      an.color.set("#a9c0ea");
      s.s.value.set("#8fa6cc").multiplyScalar(k);
      be.sc.value.set("#2a3d5e");
      an.intensity = r.si * 0.3 * (k * 2 - 1);
    } else {
      an.intensity *= 1 - k * 2;
      s.s.value.multiplyScalar(1 - k * 2);
      be.sc.value.multiplyScalar(1 - k);
    }
    Qr.intensity *= 1 - 0.62 * k;
    te.environmentIntensity *= 1 - 0.6 * k;
    s.n.value = k;
    kn.intensity = 700;
    be.amb.value
      .copy(s.a.value)
      .lerp(s.b.value, 0.55)
      .multiplyScalar(te.environmentIntensity * AMB)
      .addScalar(0.012 * k);
  }
  lampK = o ? 1 : Math.max(un(0.5, 0.9, n), nightK, mist ? 0.55 : Zn == 2 ? 0.4 : Zn == 1 ? 0.25 : 0);
}
// Сутки за четыре минуты с небольшим: день, закат, ночь, рассвет. У друзей в комнате время одно.
function dayCycle(sec) {
  const c = ((sec / 255) % 1 + 1) % 1,
    up = (a, b) => un(a, b, c);
  return { n: up(0.24, 0.42) - up(0.86, 0.99), k: up(0.42, 0.52) - up(0.76, 0.86) };
}
// Молния: ломаная линия с ветками вдали, видна только во время вспышки.
const bolt = (() => {
  const pos = [],
    seg = (x, y, x2, y2, w) => pos.push(x - w, y, 0, x + w, y, 0, x2 - w * 0.8, y2, 0, x + w, y, 0, x2 + w * 0.8, y2, 0, x2 - w * 0.8, y2, 0);
  let x = 0, y = 230, q = 7;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  while (y > 0) {
    const nx = x + (rnd() - 0.5) * 26, ny = y - 9 - rnd() * 12;
    seg(x, y, nx, ny, 2.6);
    if (rnd() > 0.68) {
      let bx = nx, by = ny;
      const d = rnd() > 0.5 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        const cx = bx + d * (5 + rnd() * 12), cy = by - 6 - rnd() * 9;
        seg(bx, by, cx, cy, 1.3 - i * 0.22);
        ((bx = cx), (by = cy));
      }
    }
    ((x = nx), (y = ny));
  }
  const g = new Ce();
  g.setAttribute("position", new se(pos, 3));
  const m = new qt(g, new Mn({ color: new Bt(9, 10, 13), fog: !1, side: Ge }));
  m.visible = !1;
  m.frustumCulled = !1;
  te.add(m);
  return m;
})();
let boltAt = 0,
  skyLeft = 0,
  skyTick = 0,
  envAt = 0;
window.__bolt = bolt;
var G_ = [2.2, 4.6, 13.1, 21.8];
function $_(n) {
  if (!(!ne || !Ol)) {
    if (Zn == 3 && I?.go && !fs) {
      let t = Lt(I.t / (I.gm == 0 ? Math.max(60, I.lapsN * 85) : 90), 0, 1);
      (t - Qo > 0.004 && (Vu(t), (Ou += n)),
        (Ou += n) > 10 && Ee > 1 && tm());
    }
    if (Zn == 2 && en == "race") {
      let t = ms.stormPos(),
        e = H.vol && t >= 0 ? t : be.t.value % 23.5;
      for (let i of G_)
        e >= i &&
          e < i + 0.4 &&
          be.t.value - Pp > 1.2 &&
          ((Pp = be.t.value), ($s = 1), (boltAt = Math.random()));
    }
    // небо дорисовывается по одной стороне за кадр
    if (Zn == 6 && skyLeft > 0 && (skyTick = (skyTick + 1) % 5) == 0) (skyLeft--, bakeSky(1));
    if (Zn == 6 && I && en == "race" && !fs) {
      const c = dayCycle(Math.max(0, I.t));
      // ночные карты начинают с ночи и встречают рассвет
      const day = ne.T.night ? 1 - Math.abs(1 - c.n * 2) : c.n,
        dark = ne.T.night ? 0 : c.k;
      if (Math.abs(day - Qo) > 0.0025 || Math.abs(dark - nightK) > 0.0025) {
        nightK = dark;
        Vu(day);
      }
      (Ou += n) > 12 && Ee > 1 && tm();
      // отражения на машинах темнеют вместе с небом
      const sum = day + dark;
      if (Math.abs(sum - envAt) > 0.14) ((envAt = sum), tm());
    }
    {
      const b = $s > 0.45 && Zn == 2 && en == "race" && !hs;
      if (b && !bolt.visible) {
        const a = (Xt.rotation.order && F ? F.yaw : 0) + (boltAt - 0.5) * 1.1;
        bolt.position.set(Xt.position.x + Math.sin(a) * Math.min(300, Xt.far * 0.7), F.y, Xt.position.z + Math.cos(a) * Math.min(300, Xt.far * 0.7));
        bolt.rotation.y = a + Math.PI;
        bolt.scale.set(boltAt > 0.5 ? 0.62 : -0.55, 0.72, 1);
      }
      bolt.visible = b;
    }
    if ($s > 0) {
      $s -= n * 2.6;
      let t = hs ? 0 : Math.max(0, $s) * (Math.sin($s * 31) > -0.3 ? 1 : 0.25);
      ((Qr.intensity = Ol.hi * (1.1 + t * 5)),
        (hi.uniforms.fl.value = t * 0.8),
        $s <= 0 && ((hi.uniforms.fl.value = 0), Vu(Qo)));
    }
  }
}
var Kl = 1500,
  X_ = new Float32Array(Kl * 3).map(() => Math.random()),
  W_ = new Float32Array(Kl * 3).map((n, t) => X_[t - (t % 3) + (t % 3)]),
  ao = new yl();
ao.setAttribute(
  "position",
  new se([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
);
ao.setIndex([0, 1, 2, 0, 2, 3]);
ao.setAttribute("q", new Ds(W_, 3));
ao.instanceCount = Kl;
var bn = new hn({
    side: Ge,
    transparent: !0,
    depthWrite: !1,
    uniforms: {
      t: be.t,
      c: { value: new Bt() },
      o: { value: 1 },
      w: { value: new D() },
      v: { value: new D() },
      z: { value: 1 },
    },
    vertexShader: `attribute vec3 q;uniform float t,z;uniform vec3 w,v;varying vec2 p;varying float a;
void main(){p=position.xy;float s=.6+fract(q.x*17.)*.8;vec3 B=vec3(46.,22.,46.);vec3 P=q*B+w*t*s;P.x+=sin(t*1.7+q.y*40.)*.6;P.z+=cos(t*1.3+q.x*40.)*.6;P=mod(P-cameraPosition,B)-B*.5;vec4 m=viewMatrix*vec4(P+cameraPosition,1.);vec3 d=mat3(viewMatrix)*(w*s-v);vec2 e=d.xy;float l=length(e);e=l>.01?e/l:vec2(0,1);float r=.03+.035*fract(q.z*31.);r*=z;float st=r+min(l*.011,.3);m.xy+=e*position.y*st+vec2(-e.y,e.x)*position.x*r;a=smoothstep(.8,3.,-m.z)*(1.-smoothstep(15.,24.,-m.z))*min(1.,.35+r/st);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 p;varying float a;uniform vec3 c;uniform float o;void main(){float f=smoothstep(1.,.1,length(p))*a*o;if(f<.01)discard;gl_FragColor=vec4(c,f);
#include <colorspace_fragment>
}`,
  }),
  ds = new qt(ao, bn);
ds.frustumCulled = !1;
ds.renderOrder = 5;
te.add(ds);
var ea = 260,
  Js = new Float32Array(ea * 3),
  qr = new Float32Array(ea * 3),
  em = Array.from({ length: ea }, () => ({
    l: 0,
    m: 1,
    x: 0,
    y: 0,
    z: 0,
    s: 1,
  })),
  Ip = 0,
  Ko = new Ce();
Ko.setAttribute("position", new De(Js, 3));
Ko.setAttribute("q", new De(qr, 3));
var Qu = new hn({
    transparent: !0,
    depthWrite: !1,
    uniforms: { c: { value: new Bt() }, k: { value: 500 } },
    vertexShader:
      "attribute vec3 q;varying float a,ty;uniform float k;void main(){a=q.y;ty=q.z;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(q.x*k/max(-m.z,.5),420.);gl_Position=projectionMatrix*m;}",
    fragmentShader: `varying float a,ty;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float f=smoothstep(1.,.1,r)*a;if(f<.01)discard;vec3 o=ty>3.5?.5+.5*cos(6.283*(ty*7.3+vec3(0.,.33,.67))):ty>2.5?vec3(3.2,1.5,.35):ty<.5?c:ty<1.5?vec3(.035,.035,.04):vec3(.72,.79,.85);gl_FragColor=vec4(o,ty>2.5?min(1.,f*3.4):ty>.5&&ty<1.5?min(1.,f*1.7):f);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }),
  Zo = new rl(Ko, Qu);
Zo.frustumCulled = !1;
te.add(Zo);
function jl(n, t, e, i, s, r, o, a = 0) {
  let l = (Ip = (Ip + 1) % ea),
    c = em[l];
  if (
    ((Js[l * 3] = n),
    (Js[l * 3 + 1] = t),
    (Js[l * 3 + 2] = e),
    (c.l = c.m = o),
    (c.x = i + (Math.random() - 0.5) * 1.6),
    (c.y = 0.6 + Math.random() * 1.3),
    (c.z = s + (Math.random() - 0.5) * 1.6),
    (c.s = r),
    (qr[l * 3 + 2] = a),
    a == 1 && (c.y += 1.4),
    a == 2 && (c.y += 1.6),
    a >= 3)
  ) {
    let h = a == 3 ? 7 : 5;
    ((c.x += (Math.random() - 0.5) * h),
      (c.z += (Math.random() - 0.5) * h),
      (c.y = 2 + Math.random() * (a == 3 ? 4 : 6)));
  }
}
function J_(n, t) {
  let e = Math.min(16, (3 + t) | 0);
  for (let i = 0; i < e; i++)
    jl(
      n.x + (Math.random() - 0.5) * 1.6,
      n.y + 0.7,
      n.z + (Math.random() - 0.5) * 1.6,
      n.vx * 0.6,
      n.vz * 0.6,
      0.07,
      0.35 + Math.random() * 0.4,
      3,
    );
}
function Y_(n) {
  for (let t = 0; t < ea; t++) {
    let e = em[t];
    if (e.l > 0) {
      e.l -= n;
      let i = qr[t * 3 + 2];
      (i >= 3 && (e.y -= (i > 3.5 ? 5 : 15) * n),
        (Js[t * 3] += e.x * n),
        (Js[t * 3 + 1] += e.y * n),
        (Js[t * 3 + 2] += e.z * n));
      let s = 1 - e.l / e.m;
      ((qr[t * 3] = e.s * (i >= 3 ? 1 : 0.7 + s * 3)),
        (qr[t * 3 + 1] = Math.max(0, (1 - s) * 0.34 * Math.min(1, s * 7))));
    } else qr[t * 3 + 1] = 0;
  }
  Ko.attributes.position.needsUpdate = Ko.attributes.q.needsUpdate = !0;
}
function Lp(n, t) {
  // На сухом асфальте пыли нет, только дым из-под шин в заносе.
  if (n.tar && !jr && !(n.slide > 3)) return;
  if (!(!n.gnd || Math.abs(n.vf) < 5))
    for (
      n.dt =
        (n.dt || 0) +
        t * (Math.min(1, Math.abs(n.vf) / 24) + (n.slide > 3 ? 1 : 0)) * 13;
      n.dt > 1;
    ) {
      n.dt--;
      let e = Math.random() < 0.5 ? 1 : -1,
        i = Math.sin(n.yaw),
        s = Math.cos(n.yaw);
      jl(
        n.x - i * n.C.wb + s * e * n.C.w,
        n.y + 0.25,
        n.z - s * n.C.wb - i * e * n.C.w,
        n.vx * 0.22,
        n.vz * 0.22,
        jr ? 0.55 : 0.8,
        jr ? 0.5 : 0.8 + Math.random() * 0.6,
        jr || n.tar ? 2 : 0,
      );
    }
}
const TRACKS = 1500,
  trackPos = new Float32Array(TRACKS * 12),
  trackCol = new Float32Array(TRACKS * 16),
  trackGeo = new Ce();
let trackAt = 0,
  trackFrom = -1;
trackGeo.setAttribute("position", new De(trackPos, 3));
trackGeo.setAttribute("color", new De(trackCol, 4));
{
  const ix = [];
  for (let k = 0; k < TRACKS; k++) {
    const b = k * 4;
    ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  trackGeo.setIndex(ix);
}
const trackMesh = new qt(
  trackGeo,
  new Mn({
    vertexColors: !0,
    transparent: !0,
    depthWrite: !1,
    polygonOffset: !0,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: Ge,
  }),
);
trackMesh.frustumCulled = !1;
trackMesh.renderOrder = 1;
te.add(trackMesh);
function clearTracks() {
  trackCol.fill(0);
  trackPos.fill(0);
  trackGeo.attributes.color.needsUpdate = !0;
  trackGeo.attributes.position.needsUpdate = !0;
}
function rut(car) {
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  if (!car.gnd || Math.abs(car.vf) < 1.5 || (car.tar && !(car.slide > 2.4) && !car.lock)) {
    car.tk = null;
    return;
  }
  const bx = car.x - s * car.C.wb,
    bz = car.z - c * car.C.wb;
  if (car.tk && Math.hypot(bx - car.tk[0], bz - car.tk[1]) < 0.75) return;
  const half = 0.1 + car.C.wr * 0.13,
    w = car.C.w,
    row = [];
  for (const e of [-1, 1])
    for (const q of [-1, 1]) {
      const o = e * w + q * half,
        X = bx + c * o,
        Z = bz - s * o;
      row.push(X, ne.h(X, Z, car.y) + (car.tar ? 0.06 : 0.035), Z);
    }
  const strong = Lt(0.085 + (car.slide || 0) * 0.07 + (car.inp?.b ? 0.12 : 0), 0, 0.62),
    old = car.tk;
  car.tk = [bx, bz, row, strong];
  if (!old || Math.hypot(bx - old[0], bz - old[1]) > 4) return;
  const tone = ne.T.snow ? [0.2, 0.23, 0.28] : [0.035, 0.024, 0.016];
  for (const e of [0, 1]) {
    const k = trackAt;
    trackAt = (trackAt + 1) % TRACKS;
    trackPos.set(old[2].slice(e * 6, e * 6 + 6), k * 12);
    trackPos.set(row.slice(e * 6, e * 6 + 6), k * 12 + 6);
    for (let v = 0; v < 4; v++)
      trackCol.set([...tone, v < 2 ? old[3] : strong], k * 16 + v * 4);
    for (const [attr, n] of [
      [trackGeo.attributes.position, 12],
      [trackGeo.attributes.color, 16],
    ]) {
      attr.addUpdateRange(k * n, n);
      attr.needsUpdate = !0;
    }
  }
}
function q_(n, t) {
  if (!(n.hp > 48 || n.out))
    for (n.sm = (n.sm || 0) + t * (3 + (48 - n.hp) * 0.28); n.sm > 1;) {
      n.sm--;
      let e = n.C.k == 2 ? -1.3 : 1.4,
        i = Math.sin(n.yaw),
        s = Math.cos(n.yaw);
      jl(
        n.x + i * e,
        n.y + (n.C.lift || 0) + 1.15,
        n.z + s * e,
        n.vx * 0.55,
        n.vz * 0.55,
        0.5,
        1 + Math.random() * 0.7,
        1,
      );
    }
}
var ki = [];
function Z_(n, t) {
  let e = t.clone();
  (t.updateWorldMatrix(!0, !1),
    t.matrixWorld.decompose(e.position, e.quaternion, e.scale));
  let i = new In().setFromObject(t),
    s = i.getCenter(new D()),
    r = new qe();
  (r.position.copy(s),
    e.position.sub(s),
    r.add(e),
    te.add(r),
    ki.push({
      h: r,
      v: new D(
        n.vx * 0.7 + (Math.random() - 0.5) * 5,
        3 + Math.random() * 3,
        n.vz * 0.7 + (Math.random() - 0.5) * 5,
      ),
      r: new D(
        Math.random() * 9 - 4,
        Math.random() * 6 - 3,
        Math.random() * 9 - 4,
      ),
      t: 9,
    }),
    ki.length > 10 && te.remove(ki.shift().h),
    n === F &&
      jn(
        "\u041E\u0442\u043B\u0435\u0442\u0435\u043B\u0430 \u0434\u0435\u0442\u0430\u043B\u044C",
        1,
      ));
}
function Q_(n) {
  for (let t = ki.length; t--;) {
    let e = ki[t],
      i = e.h.position;
    if ((e.t -= n) < 0) {
      (te.remove(e.h), ki.splice(t, 1));
      continue;
    }
    ((e.v.y -= 16 * n),
      i.addScaledVector(e.v, n),
      (e.h.rotation.x += e.r.x * n),
      (e.h.rotation.y += e.r.y * n),
      (e.h.rotation.z += e.r.z * n));
    let s = ne.h(i.x, i.z) + 0.14;
    i.y < s &&
      ((i.y = s),
      (e.v.y = Math.abs(e.v.y) * 0.32),
      (e.v.x *= 0.7),
      (e.v.z *= 0.7),
      e.r.multiplyScalar(0.62));
  }
}
var Wo = new ai(4, 4, {
    type: os,
    samples: 4,
    generateMipmaps: !0,
    minFilter: Gn,
  }),
  K_ = new Lr(-1, 1, 1, -1, 0, 1),
  nm = new hn({
    depthTest: !1,
    depthWrite: !1,
    uniforms: { t: { value: Wo.texture }, k: { value: 0 }, v: { value: 1 } },
    vertexShader:
      "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,v;void main(){vec2 d=u-.5;float r=length(d*vec2(1.,.82)),e=smoothstep(.2,.72,r);vec3 c=texture2D(t,u).rgb;if(k*e>.01){float w=1.;for(int i=1;i<7;i++){c+=texture2D(t,u-d*e*k*float(i)*.022).rgb;w+=1.;}c/=w;}
 vec3 b=textureLod(t,u,3.).rgb*.5+textureLod(t,u,4.6).rgb*.35+textureLod(t,u,6.).rgb*.25;c+=max(b-vec3(1.),0.)*.3;c*=1.-.2*e;float l=dot(c,vec3(.21,.71,.08));c=mix(vec3(l),c,1.07);gl_FragColor=vec4(max(c,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=mix(gl_FragColor.rgb,smoothstep(0.,1.,gl_FragColor.rgb),.16);}`,
  }),
  im = new Br();
im.add(new qt(new Ke(2, 2), nm));
function j_() {
  if (en === "race") {
    for (let car of Oi()) faceLamps(car.mesh, Xt);
  } else if (Nn?.userData.live) faceLamps(Nn, Xt);
  else if (Nn) {
    faceLamps(Nn, Xt);
    be.dir.value = 1;
    Hall.render();
    return;
  }
  be.dir.value = Ee < 2 || (Zu && !window.__post) || Ot ? 1 : 0;
  if (Ee < 2 || (Zu && !window.__post)) {
    he.render(te, Xt);
    return;
  }
  let n = he.domElement.width,
    t = he.domElement.height;
  ((Wo.width !== n || Wo.height !== t) && Wo.setSize(n, t),
    he.setRenderTarget(Wo),
    he.render(te, Xt),
    he.setRenderTarget(null),
    (nm.uniforms.k.value =
      en == "race" && !hs
        ? Ws * 0.6 + Lt((Math.abs(F?.vf || 0) - 30) / 40, 0, 0.18)
        : 0),
    he.render(im, K_));
}
var en = "menu",
  F = null,
  Fi = [],
  Qn = new Map(),
  I = null,
  Nn = null,
  fs = !1,
  Yn = new D(),
  as = new D(),
  xi = 0,
  Wr = 62,
  Oi = () => [F, ...Fi, ...[...Qn.values()].map((n) => n.car)].filter(Boolean);
function Dp(n) {
  if (!n.name) return;
  let t = document.createElement("canvas");
  ((t.width = 256), (t.height = 56));
  let e = t.getContext("2d");
  ((e.font = '30px "Russo One",sans-serif'),
    (e.textAlign = "center"),
    (e.lineWidth = 7),
    (e.strokeStyle = "#0d1315cc"),
    e.strokeText(n.name, 128, 38),
    (e.fillStyle = "#f3efe4"),
    e.fillText(n.name, 128, 38));
  let i = new Ln(t);
  i.colorSpace = Ye;
  let s = new Ls(new Is({ map: i, depthWrite: !1, fog: !1, transparent: !0 }));
  (s.scale.set(2.7, 0.59, 1),
    (s.position.y = 2.75 + (n.C.lift || 0)),
    n.mesh.add(s),
    (n.tag = s));
}
var Ot = null,
  vn = null;
function Ku() {
  I?.tour && (Roam.save(), Orders.Team.hide(), Orders.off(), Roam.off());
  ((Xe = null), (W("#rpb").hidden = !0));
  for (let n of ki) te.remove(n.h);
  ((ki.length = 0),
    vn && (te.remove(vn.m), (vn = null)),
    (Ot = null),
    (W("#h2").hidden = !0),
    document.documentElement.classList.remove("two"),
    (Ni.visible = !1));
  for (let n of Oi()) releaseVehicle(n.mesh);
  ((F = null), (Fi = []), Qn.clear(), (I = null));
}
var tM = (n) => [-3 - Math.floor(n / 2) * 2, n % 2 ? -2.9 : 2.9];
// Прогрев: вся обработка готовится под заставкой, чтобы не было рывков на старте.
let warming = 0;
const waitBox = W("#wait");
function warmUp(online) {
  if (window.__noadapt) {
    try {
      he.compile(te, Xt);
    } catch {}
    return;
  }
  const my = ++warmId,
    from = performance.now();
  warming = 1;
  waitBox.hidden = !1;
  half = halfN = 0;
  he.setRenderTarget(Ee > 1 ? Wo : null);
  let ready;
  try {
    ready = he.compileAsync(te, Xt);
  } catch {}
  he.setRenderTarget(null);
  Promise.race([
    Promise.resolve(ready).catch(() => {}),
    new Promise((r) => setTimeout(r, 5000)),
  ]).then(() => {
    if (my !== warmId) return;
    warming = 0;
    if (online && I) I.t += (performance.now() - from) / 1e3;
    // первые кадры отправляют текстуры в видеопамять, их тоже прячем
    let left = 3;
    const hide = () =>
      my === warmId && (left-- > 0 ? requestAnimationFrame(hide) : (waitBox.hidden = !0));
    hide();
  });
}
let warmId = 0;
// Сначала показать заставку, потом делать тяжёлую работу.
function heavy(f) {
  if (window.__noadapt) return f();
  waitBox.hidden = !1;
  requestAnimationFrame(() => setTimeout(() => {
    try {
      f();
    } finally {
      warming || (waitBox.hidden = !0);
    }
  }, 20));
}
function sm(n, t, e, i, s, r = 0, o = 0, a = {}) {
 W("#srv43").hidden=true;
  queueMicrotask(() => { Pilot.reset(1); js(); });
  Drag.stop();
  (Ku(),
    Nn && (releaseVehicle(Nn), (Nn = null)),
    // Качество меняется между заездами: посреди гонки это дало бы рывок.
    !H.gq && !window.__noadapt && Qp() !== Ee && Bm(Qp()),
    oo(n,!!a.tour),
    Vl(o),
    Vu(0),
    Qu.uniforms.c.value.set(ne.T.dust));
  clearTracks();
  for (let l of i) {
    let c = ne.big ? ne.slot(l.k) : tM(l.k),
      h = Xr[l.color];
    if (l.me) {
      ((F = new Os(ne, l.car, h, l.name, to(l.car), eo(l.car), Ee ? 0 : 1)),
        Spray.apply(F.mesh, l.car),
        (F.C = withEngine(F.C, engNo(l.car))),
        (F.eng = soundOf(l.car, engNo(l.car))),
        !F.mesh.userData.cab.parent &&
          F.mesh.userData.body.add(F.mesh.userData.cab));
      F.place(...c);
      let u = Yo(l.car);
      if ((F.setHp(Math.max(60, u)), u < 85))
        for (let d = 0; d < Math.min(5, (100 - u) / 11); d++) {
          let f = F.hp;
          ((F.dT = 0),
            F.dent(Math.sin(d * 2.4 + 1), Math.cos(d * 1.7), 3),
            F.setHp(f));
        }
      te.add(F.mesh);
    } else if (l.bot) {
      let u = new Os(
        ne,
        l.car,
        h,
        l.name,
        l.up,
        l.look,
        l.hum && Ee > 1 ? 0 : 2,
      );
      (u.place(...c),
        (u.skill = l.skill),
        (u.tr = l.tr),
        l.hum && ((u.hum = !0), (Ot = u)),
        te.add(u.mesh),
        Fi.push(u),
        Dp(u));
    } else {
      let u = new Ul(ne, l.car, h, l.name, l.look);
      (u.car.place(...c),
        u.car.pose(0.016),
        (u.id = l.id),
        Qn.set(l.id, u),
        te.add(u.car.mesh),
        (u.last = performance.now() + 8e3),
        Dp(u.car));
    }
  }
  for (let l of Oi())
    (a.fair && (l.C = evenSpec(l.C)),
      r == 2 && (l.gm = 0.5),
      (l.onDrop = (c) => Z_(l, c)));
  ((I = {
    track: n,
    tour: !!a.tour, laps: a.tour ? Infinity : r == 0 ? t : 1e6,
    lapsN: t,
    gm: r,
    wx: o,
    cup: a.cup || null,
    day: a.day || null,
    sk: a.sk ?? H.skill,
    tasks: [],
    kt: 25,
    left: r == 3 ? ne.len / 8 / 21.6 + 3 : 90,
    gate: 1,
    gates: 0,
    chain: 0,
    combo: 1,
    bon: { air: 0, over: 0, drift: 0 },
    pl: 9,
    n: i.length,
    t: -e,
    online: s,
    fair: a.fair ? 1 : 0,
    lapT: 0,
    best: 0,
    fin: 0,
    go: !1,
    cd: 9,
    endAt: 0,
    rec1: [],
    recT: 0,
  }),
    (I.t0 = e),
    (I.fly = !s && e > 5 ? 1 : 0),
    (Xe = null),
    (W("#rpb").hidden = !0),
    (F.s0 = F.s),
    (I.hp0 = F.hp),I.tour&&warm29(),
    Ot &&
      (document.documentElement.classList.add("two"),
      (W("#h2").hidden = !1),
      fM()),
    yi(),
    js(),
    !a.tour && !s && r == 0 && !Ot && H.ghon && rm(),
    (fs = !1),
    (en = "race"),
    En(null),
    (W("#hud").hidden = !1),
    am(),
    (W("#res").hidden = !0),
    (W("#pause").hidden = !0),
    ta(),
    gm(0.016),
    Dm());
  ms.ready4([F.eng ?? F.id, ...LM().map((c) => c.eng ?? c.id)]);
  warmUp(s);
  ((Xu = 9),
    heldCodes.clear(),
    Ks.clear(),
    gs.clear(),
    (on = null),
    (Vi = 0),
    tc(),
    jn(""));
}
function rm() {
  let n = H.gh[I.track];
  if (!n || !Array.isArray(n.d) || n.d.length < 40 || !Qe[n.c]) return;
  let t = Cu(n.c, "#bfe8ff", I.track, 0, 1),
    e = new Mn({
      color: "#9fdcff",
      transparent: !0,
      opacity: 0.2,
      depthWrite: !1,
    });
  (t.traverse((i) => {
    (i.isMesh && ((i.material = e), (i.castShadow = i.receiveShadow = !1)),
      i.isSprite && (i.visible = !1));
  }),
    (t.visible = !1),
    te.add(t),
    (vn = { m: t, d: n.d, t: n.t }));
}
function eM(n) {
  if (I.tour || !I.go || I.gm != 0 || I.online || Ot) return;
  let t = I.t - I.lapT;
  if (
    (!F.fin &&
      (I.recT -= n) <= 0 &&
      ((I.recT += 0.1),
      I.rec1.push(
        Math.round(F.x * 10),
        Math.round(F.y * 10),
        Math.round(F.z * 10),
        Math.round(F.yaw * 100),
      )),
    vn)
  ) {
    let e = vn.d,
      i = Math.floor(t * 10),
      s = e.length / 4;
    if (((vn.m.visible = i < s - 1 && !F.fin), vn.m.visible)) {
      let r = t * 10 - i,
        o = i * 4,
        a = o + 4,
        l = (h) => Wt(e[o + h], e[a + h], r) / 10,
        c = (e[a + 3] - e[o + 3]) / 100;
      ((c = Math.atan2(Math.sin(c), Math.cos(c))),
        vn.m.position.set(l(0), l(1), l(2)),
        (vn.m.rotation.y = e[o + 3] / 100 + c * r),
        (vn.m.visible = Math.hypot(l(0) - F.x, l(2) - F.z) > 2.2));
    }
  }
}
function om(n, t) {
  let e = H.gh[I.track];
  (!I.online &&
    I.gm == 0 &&
    !Ot &&
    I.rec1.length > 40 &&
    (!e || n < e.t) &&
    ((H.gh[I.track] = { t: +n.toFixed(2), c: F.id, d: I.rec1 }),
    (I.gnew = 1),
    fe(),
    (vn || H.ghon) &&
      (vn && te.remove(vn.m), (vn = null), H.ghon && !t && rm())),
    (I.rec1 = []),
    (I.recT = 0));
}
var nM = (n) => {
    let t = (n + 1) * 7919,
      e = (i) => ((t = (t * 16807) % 2147483647), t % i);
    return [e(4), e(6), e(4), ne?.T.night || e(3) == 0 ? 1 + e(5) : 0, e(3), e(3) ? 0 : 1 + e(6), e(4), e(4), e(4), e(2), 0, e(3), 0, e(5), e(3), e(3)];
  },
  ju = {};
// Берём машины, которые какой-то ступенью прокачки дотягиваются до силы игрока.
function pickRivals(target, day) {
  const list = Qe.map((car, id) => {
    let best = null;
    for (let L = 0; L < 6; L++) {
      const up = Array(8).fill(L),
        d = Math.abs(rating(wu(car, up)) - target);
      if (!best || d < best.d) best = { car: id, up, d };
    }
    best.k = Math.max(0, best.d - 14) + Math.random() * 30;
    return best;
  }).sort((a, b) => a.k - b.k);
  return list.slice(0, 5).sort(() => Math.random() - 0.5);
}
function Qs(n) {
  ((!n || n.type) && (n = {}), (ju = n));
  let t = n.track ?? (n.tour && Fe[H.roam?.t] ? H.roam.t : H.track),
    e = n.gm ?? H.gm,
    i = n.sk ?? H.skill,
    s = !n.tour && !!H.two && !n.cup && !n.day,
    r = n.wx ?? H.wx,
    o = r == 4 ? [0, 1, 2, 3, 5, 6][Math.floor(Math.random() * 6)] : n.tour && !r ? 6 : r,
    a = s && e == 3 ? 0 : e,
    l = [],
    rivals = pickRivals(rating(mine()) * [0.9, 0.97, 1.03][i], n.day),
    h = Xr.map((f, g) => g).filter((f) => f != H.color),
    u = [0.72, 0.86, 1][i],
    d = n.tour ? (t < 0 ? 0 : 3) : a == 3 ? 0 : s ? 4 : 5;
  for (let f = 0; f < d; f++)
    l.push({
      bot: 1,
      up: rivals[f].up,
      k: f,
      name: $o[f].n,
      tr: $o[f],
      look: nM(f),
      car: rivals[f].car,
      color: h[f],
      skill: n.tour ? .49+f*.09 : u + (2 - f) * 0.022,
    });
  (s &&
    l.push({
      bot: 1,
      hum: 1,
      up: to(H.car),
      k: 4,
      name: "\u0418\u0433\u0440\u043E\u043A 2",
      tr: $o[1],
      look: eo(H.car),
      car: H.car,
      color: h[4],
      skill: 0.9,
    }),
    l.push({
      me: 1,
      k: a == 3 ? 0 : 5,
      name: H.name || (s ? "\u0418\u0433\u0440\u043E\u043A 1" : "\u0422\u044B"),
      car: H.car,
      color: H.color,
    }),
    sm(t, n.laps ?? H.laps, n.tour ? 1 : s ? 3.6 : 6, l, !1, a, o, {
      tour: n.tour, cup: n.cup,
      sk: i,
      day: n.day,
      fair: n.day ? 1 : 0,
    }));
}
var Ni = new qe();
{
  let n = new Mn({ color: "#ffcf1a", fog: !1 }),
    t = new Mn({
      color: "#ffcf1a",
      transparent: !0,
      opacity: 0.16,
      side: Ge,
      depthWrite: !1,
    });
  for (let s of [-1, 1]) {
    let r = new qt(new Jt(0.16, 0.16, 6, 10), n);
    (r.position.set(s * 8.6, 3, 0), Ni.add(r));
  }
  let e = new qt(new Ze(17.4, 0.32, 0.32), n);
  e.position.y = 6;
  let i = new qt(new Ke(17, 6), t);
  ((i.position.y = 3), Ni.add(e, i), (Ni.visible = !1), te.add(Ni));
}
function am() {
  if (((Ni.visible = I?.gm == 3), !Ni.visible)) return;
  let n = ne,
    t = Math.round((I.gate * n.M) / 8) % n.M;
  (Ni.position.set(n.px[t], n.h(n.px[t], n.pz[t]) - 0.2, n.pz[t]),
    (Ni.rotation.y = Math.atan2(n.tx[t], n.tz[t])));
}
var lm = {
    td: 0,
    mp: 0,
    st: 0,
    gas: 1,
    sen: 1,
    cs: 1,
    as: ti ? 1 : 0,
    sz: 1,
    op: 0,
    hd: 0,
    inv: 0,
    gb: 0,
    gasc: 1,
    gasw: 1,
    gs: 1,
    bs: 2,
    rs: 1,
    rev: 1,
    ha: 1,
    lim: 0,
    abs: 1,
    esp: 1,
    tcs: 1,
    mi: 1,
    seh: 1,
    sed: 1,
    pos: {},
  },
  Bp = {
    td: 1,
    mp: 1,
    st: 3,
    gas: 2,
    gasc: 3,
    gasw: 3,
    gs: 2,
    bs: 2,
    rs: 2,
    rev: 1,
    ha: 1,
    lim: 3,
    sen: 2,
    cs: 2,
    as: 1,
    sz: 2,
    op: 2,
    hd: 1,
    inv: 1,
    gb: 1,
    abs: 1,
    esp: 1,
    tcs: 1,
    mi: 2,
    seh: 2,
    sed: 2,
  },
  cm = {
    ArrowLeft: "l",
    KeyA: "l",
    ArrowRight: "r",
    KeyD: "r",
    ArrowUp: "g",
    KeyW: "g",
    ArrowDown: "b",
    KeyS: "b",
    Space: "b",
    ShiftLeft: "n",
    ShiftRight: "n",
    KeyC: "v",
    KeyR: "x",
    KeyE: "u",
    KeyQ: "d",
    KeyH: "h",
    KeyX: "k",
    KeyB: "w",
    Escape: "p",
  },
  iM = [
    ["l", "\u0412\u043B\u0435\u0432\u043E"],
    ["r", "\u0412\u043F\u0440\u0430\u0432\u043E"],
    ["g", "\u0413\u0430\u0437"],
    [
      "b",
      "Тормоз",
    ],
    ["n", "\u041D\u0438\u0442\u0440\u043E"],
    ["v", "\u0421\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u0438\u0434"],
    [
      "x",
      "\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F \u043D\u0430 \u0442\u0440\u0430\u0441\u0441\u0443",
    ],
    ["u", "Передача выше, к D"],
    ["d", "Передача ниже, к R"],
    ["h", "Аварийка"],
    ["k", "Ручник"],
    ["w", "Взгляд назад"],
    ["p", "\u041F\u0430\u0443\u0437\u0430"],
  ],
  Zt = (H.ctl = (() => {
    let n = H.ctl && typeof H.ctl == "object" ? H.ctl : {},
      t = { ...lm, pos: {} };
    for (let e in Bp) Number.isInteger(n[e]) && (t[e] = Lt(n[e], 0, Bp[e]));
    if (n.pos && typeof n.pos == "object")
      for (let e in n.pos) {
        let i = n.pos[e];
        Array.isArray(i) &&
          i.every(Number.isFinite) &&
          (t.pos[e] = [Lt(i[0], 0, 1), Lt(i[1], 0, 1), Lt(i[2] ?? 1, 0.6, 1.7)]);
      }
    // Стрелками неудобно: по умолчанию теперь ползунок под пальцем, выбор спрашиваем один раз.
    ti && !H.steer23 && !t.st && (t.st = 2);
    // 48: газ только педалью. Старое «сам» снимаем один раз, вернуть можно в настройках.
    if (H.gas48 !== 1) { H.gas48 = 1; t.gas ||= 1; t.gasc ||= 1; t.pos = {}; }
    return t;
  })());
(!H.keys ||
  typeof H.keys != "object" ||
  !Object.values(H.keys).includes("p")) &&
  (H.keys = { ...cm });
// Новые клавиши добавляем и тем, у кого уже есть свои настройки.
for (const [k, a] of [["KeyE", "u"], ["KeyQ", "d"], ["KeyH", "h"], ["KeyX", "k"], ["KeyB", "w"]])
  Object.values(H.keys).includes(a) || H.keys[k] || (H.keys[k] = a);
H.haz = 0;
var sM = (n) =>
    ({
      ArrowLeft: "\u2190",
      ArrowRight: "\u2192",
      ArrowUp: "\u2191",
      ArrowDown: "\u2193",
      Space: "\u041F\u0440\u043E\u0431\u0435\u043B",
      ShiftLeft: "Shift",
      ShiftRight: "Shift",
      ControlLeft: "Ctrl",
      ControlRight: "Ctrl",
      Escape: "Esc",
      Enter: "Enter",
      Tab: "Tab",
    })[n] ||
    n
      .replace(/^(Key|Digit)/, "")
      .replace("Numpad", "\u0426\u0438\u0444\u0440. "),
  vi = (n) =>
    [
      ...new Set(
        Object.keys(H.keys)
          .filter((t) => H.keys[t] == n)
          .map(sM),
      ),
    ].join(", ") || "\u043D\u0435 \u0437\u0430\u0434\u0430\u043D\u043E",
  Ks = new Set(),
  gs = new Map(),
  rM = {
    get(n) {
      if (Ot) return Nl[n] || null;
      let t = H.keys[n];
      return t && "lrgbnudkw".includes(t) ? t : null;
    },
  },
  ps = null;
const heldCodes = new Set();
addEventListener("keydown", (n) => {
  if (ps) {
    n.preventDefault();
    let e = ps;
    if (((ps = null), n.code != "Escape" || e == "p")) {
      for (let i in H.keys) H.keys[i] == e && delete H.keys[i];
      ((H.keys[n.code] = e), fe());
    }
    lo();
    return;
  }
  if (n.target.closest?.("input,textarea,select,[contenteditable=true]") || en != "race") return;
  if (H.keys[n.code] === "p" && !n.repeat && W("#ctl").hidden) { n.preventDefault(); sa(); return; }
  if (driveModal59() || window.__foot?.on || (n.code==="KeyE"&&window.__foot?.mesh&&!W("#f56go").hidden)) return;
  heldCodes.add(n.code);
  let t = H.keys[n.code];
  (Ot && (Nl[n.code] || af[n.code]) && (t = Nl[n.code]),
    !(!t || (Ot && "lrgbnudkw".includes(t) && !Nl[n.code])) &&
      (n.preventDefault(),
      "lrgbnudkw".includes(t)
        ? Ks.add(t)
        : n.repeat ||
          (t == "x" && of(),
          t == "v" && hf(H.view ? 0 : 1),
          t == "h" && (H.haz = H.haz ? 0 : 1),
          t == "p" && sa())));
});
addEventListener("keyup", (n) => {
  heldCodes.delete(n.code);
  let action = rM.get(n.code);
  for (let code of heldCodes) if (rM.get(code) === action) return;
  Ks.delete(action);
});
addEventListener("blur", () => { Kn = null; cancelDrive59(); });
let edLast = null;
var jo = W("#pad"),
  hm = (n, t, target = null) => {
    // Прямое касание прямоугольной педали важнее соседнего элемента.
    const direct=target?.closest?.("[data-k]");
    if(direct&&jo.contains(direct)&&!direct.hidden&&direct.getBoundingClientRect().width>0)return direct.dataset.k;
    let e=null,best=Infinity;
    for(const el of jo.querySelectorAll("[data-k]")){
      if(el.hidden)continue;const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
      const dx=Math.max(r.left-n,0,n-r.right),dy=Math.max(r.top-t,0,t-r.bottom),outside=Math.hypot(dx,dy);
      if(outside>10)continue;
      const score=outside*10+Math.hypot((n-r.x-r.width/2)/r.width,(t-r.y-r.height/2)/r.height);
      if(score<best){best=score;e=el.dataset.k;}
    }
    return e;
  },
  on = null,
  Vi = 0,
  Kn = null,
  oM = () =>
    Zt.td ? null : Zt.st == 1 ? W("#whl") : Zt.st == 2 ? W("#jst") : null,
  um = (n) => (Di ? n.clientY : n.clientX),
  Fp = (n) => {
    let t = n.getBoundingClientRect();
    return [t.x + t.width / 2, t.y + t.height / 2, Math.max(t.width, t.height)];
  };
// Диалог/магазин/карта не должны оставлять газ или руление нажатыми.
function driveModal59(){return ["#ctl","#pause","#res","#wmap","#shop49","#tune51","#jobs53>section"].some(q=>{const e=W(q);return e&&!e.hidden;});}
function cancelDrive59(){
  const ids=[...gs.keys(),on?.id].filter(v=>v!=null);gs.clear();heldCodes.clear();Ks.clear();on=null;Vi=0;W("#jst").classList.remove("on");
  for(const id of ids)try{if(jo.hasPointerCapture?.(id))jo.releasePointerCapture(id);}catch{}
  rf();tc();ef();window.__pilot?.reset();window.__foot?.cancelInput?.();
}
function tc() {
  ((W("#whl svg").style.transform = `rotate(${(-Vi * 105).toFixed(1)}deg)`),
    (W("#jst i").style.transform =
      `translateX(${(-Vi * 54 * tf()).toFixed(1)}px)`));
}
function fm(n) {
  if (Zt.st == 1) {
    let t = Math.atan2(n.clientY - on.y, n.clientX - on.x),
      e = t - on.a;
    ((e = Math.atan2(Math.sin(e), Math.cos(e))),
      (on.a = t),
      (on.v = Lt(on.v + e, -1.9, 1.9)),
      (Vi = Lt(-on.v / 1.75, -1, 1)));
  } else {
    const R = 62 * tf(),
      d = um(n) - on.x;
    // палец ушёл дальше края: основание едет следом, обратный поворот сразу отзывается
    Math.abs(d) > R && (on.x += d - Math.sign(d) * R);
    Vi = Lt(-d / R, -1, 1);
  }
  tc();
}
var tf = () => [0.84, 1, 1.22][Zt.sz] * (Ot ? 0.7 : 1) * Lt(Ve / 390, 0.8, 1.12),
  dm = (n) => {
    if (on && on.id === n.pointerId) return fm(n);
    if(n.type === "pointerdown"){
      const k=hm(n.clientX,n.clientY,n.target);gs.set(n.pointerId,k);rf();
      if(k==="g")Pilot.force(n);else if(k==null)Pilot.grab(n);return;
    }
    if(!gs.has(n.pointerId))return;
    const k=gs.get(n.pointerId);
    // У пальца одна роль до отрыва. Камера не превращается в газ, а тормоз — в газ.
    if(k==="g")Pilot.force(n);
    else if(k==="l"||k==="r"){const q=hm(n.clientX,n.clientY);if((q==="l"||q==="r")&&q!==k){gs.set(n.pointerId,q);rf();}}
  };
jo.addEventListener("pointerdown", (n) => {
  if(Kn===null&&(en!=="race"||driveModal59()||window.__foot?.on))return;
  if(n.pointerType==='mouse'&&n.button!==0)return;
  try {jo.setPointerCapture(n.pointerId);} catch {}
  if ((n.preventDefault(), Kn !== null)) {
    let e = n.target.closest("#pad>*");
    if (e) {
      let [i, s] = Fp(e);
      edLast = e;
      Kn = { b: e, id: n.pointerId, dx: n.clientX - i, dy: n.clientY - s };
    }
    return;
  }
  if (n.target.closest("#prnd")) return Pilot.lever48(n.target.closest("button"));
  {
    // короткое касание тоже переключает передачу
    const k = hm(n.clientX, n.clientY,n.target);
    F && (k === "u" || k === "d") && Pilot.gear((F.gearKey = k === "u" ? 1 : -1));
  }
  let t = oM();
  if (t && !on && Zt.st == 2) {
    // Ползунок появляется под пальцем в любом месте своей половины экрана.
    const x = Di ? n.clientY : n.clientX,
      y = Di ? innerWidth - n.clientX : n.clientY;
    if ((n.target.closest?.("#jst")||(Zt.hd == 1 ? x > fn * 0.52 : x < fn * 0.48) && y > Ve * 0.24) && hm(n.clientX, n.clientY,n.target) == null) {
      on = { id: n.pointerId, x: um(n), y: 0, a: 0, v: 0 };
      const w = t.offsetWidth / 2,
        q = t.offsetHeight / 2;
      t.style.cssText = `left:${Lt(x, w + 4, fn - w - 4)}px;top:${Lt(y, q + 4, Ve - q - 4)}px;right:auto;bottom:auto;transform:translate(-50%,-50%)`;
      t.classList.add("on");
      fm(n);
      return;
    }
  } else if (t && !on) {
    let [e, i, s] = Fp(t);
    if (
      Math.hypot(n.clientX - e, n.clientY - i) < s / 2 + 30 &&
      hm(n.clientX, n.clientY,n.target) == null
    ) {
      ((on = {
        id: n.pointerId,
        x: Zt.st == 1 ? e : um(n),
        y: i,
        a: Math.atan2(n.clientY - i, n.clientX - e),
        v: 0,
      }),
        fm(n));
      return;
    }
  }
  dm(n);
});
addEventListener("pointermove", (n) => {
  if (Kn && Kn.id === n.pointerId) {
    let t = n.clientX - Kn.dx,
      e = n.clientY - Kn.dy,
      i = Di ? e : t,
      s = Di ? innerWidth - t : e,
      r = Kn.b,
      o = r.offsetWidth / 2,
      a = r.offsetHeight / 2;
    ((Zt.pos[r.id] = [
      Lt(i, o + 4, fn - o - 4) / fn,
      Lt(s, a + 4, Ve - a - 4) / Ve,
      Zt.pos[r.id]?.[2] ?? 1,
    ]),
      ef());
    return;
  }
  dm(n);
});
for (let n of ["pointerup", "pointercancel", "lostpointercapture"])
  addEventListener(n, (t) => {
    if (Kn && Kn.id === t.pointerId) {
      ((Kn = 0), fe());
      return;
    }
    if (on && on.id === t.pointerId) {
      ((on = null), (Vi = 0), tc(), W("#jst").classList.remove("on"), ef());
      return;
    }
    (gs.delete(t.pointerId), Pilot.release(t.pointerId), rf());
  });
function ef() {
  for (let n of jo.children) {
    let t = Zt.pos[n.id];
    n.style.cssText = t
      ? `left:${t[0] * 100}%;top:${t[1] * 100}%;right:auto;bottom:auto;transform:translate(-50%,-50%) scale(${t[2] ?? 1})`
      : "";
  }
}
function js() {
  cancelDrive59();
  let n = document.body.classList;
  (n.toggle("ped", Pilot.pedal()),
    n.toggle("lefty", Zt.hd == 1),
    n.toggle("hand", Zt.gb == 1 && !Zt.td),
    jo.style.setProperty("--k", tf()),
    jo.style.setProperty("--op", [1, 0.7, 0.42][Zt.op]));
  let t = !!Zt.td;
  (n.toggle("td", t),
    n.toggle("ped", Pilot.pedal() && !t),
    n.toggle("ana", Pilot.mode() == 2),
    (W("#bl").hidden = W("#br").hidden = Zt.st != 0 && !t),
    (W("#whl").hidden = Zt.st != 1 || t),
    (W("#jst").hidden = Zt.st != 2 || t),
    (W("#gs").hidden = !Pilot.pedal() || t),
    Pilot.paint(),
    (W("#gup").hidden = W("#gdn").hidden = Zt.gb != 1 || t),
    (W("#rvw").hidden = !!t),
    (W("#bk span").textContent = t
      ? "\u0417\u0430\u043D\u043E\u0441"
      : "\u0422\u043E\u0440\u043C\u043E\u0437"),
    ef(),
    (Vi = 0),
    (on = null),
    tc(),
    pe(
      "#kb",
      "\u0412\u043B\u0435\u0432\u043E \u0438 \u0432\u043F\u0440\u0430\u0432\u043E: " +
        vi("l") +
        " \u0438 " +
        vi("r") +
        ". \u0413\u0430\u0437: " +
        vi("g") +
        ". \u0422\u043E\u0440\u043C\u043E\u0437: " +
        vi("b") +
        ". \u041D\u0438\u0442\u0440\u043E: " +
        vi("n") +
        ". \u041A\u043B\u0430\u0432\u0438\u0448\u0438 \u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F \u0432 \xAB\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0438\xBB.",
    ));
}
var Gl = 0,
  Fl = !1,
  Gu = 0,
  aM =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform == "MacIntel" && navigator.maxTouchPoints > 1);
function Np(n) {
  let t = n.accelerationIncludingGravity;
  if (!t || t.x == null) return;
  Gu = performance.now();
  let e = aM ? -1 : 1,
    i = t.x * e,
    s = t.y * e,
    r = Di
      ? 90
      : ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360,
    o = r == 90 ? -s : r == 270 ? s : r == 180 ? -i : i,
    a = r == 90 ? i : r == 270 ? -i : r == 180 ? -s : s,
    l = Math.atan2(-o, Math.hypot(a, t.z || 0));
  Gl += (l * (Zt.inv ? -1 : 1) - Gl) * 0.35;
}
async function na() {
  if (!Fl)
    try {
      let n = window.DeviceMotionEvent;
      if (
        !n ||
        (n.requestPermission && (await n.requestPermission()) != "granted") ||
        (addEventListener("devicemotion", Np),
        (Fl = !0),
        (Gu = 0),
        await new Promise((t) => setTimeout(t, 1200)),
        !Gu)
      )
        throw 0;
      return !0;
    } catch {
      (removeEventListener("devicemotion", Np),
        (Fl = !1),
        Zt.st == 3 &&
          ((Zt.st = 0),
          fe(),
          js(),
          lo(
            "\u0417\u0434\u0435\u0441\u044C \u043D\u0430\u043A\u043B\u043E\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D, \u0432\u0435\u0440\u043D\u0443\u043B \u043A\u043D\u043E\u043F\u043A\u0438. \u0412 \u0438\u0433\u0440\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u043E\u043D \u043E\u0431\u044B\u0447\u043D\u043E \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442.",
          )));
    }
}
var nf = "menu",
  lM = [
    "\u0414\u0432\u0435 \u0431\u043E\u043B\u044C\u0448\u0438\u0435 \u043A\u043D\u043E\u043F\u043A\u0438. \u041F\u0430\u043B\u0435\u0446 \u043C\u043E\u0436\u043D\u043E \u043D\u0435 \u043E\u0442\u0440\u044B\u0432\u0430\u0442\u044C, \u0430 \u043F\u0440\u043E\u0441\u0442\u043E \u0441\u0434\u0432\u0438\u043D\u0443\u0442\u044C.",
    "\u041A\u0440\u0443\u0442\u0438 \u0440\u0443\u043B\u044C \u043F\u0430\u043B\u044C\u0446\u0435\u043C, \u043E\u0442\u043F\u0443\u0441\u0442\u0438\u043B \u0438 \u043E\u043D \u0432\u044B\u0440\u043E\u0432\u043D\u044F\u043B\u0441\u044F.",
    "\u041A\u043E\u0441\u043D\u0438\u0441\u044C \u0438 \u0432\u0435\u0434\u0438 \u043F\u0430\u043B\u0435\u0446 \u0432\u043B\u0435\u0432\u043E \u0438\u043B\u0438 \u0432\u043F\u0440\u0430\u0432\u043E.",
    "\u041D\u0430\u043A\u043B\u043E\u043D\u044F\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D, \u043A\u0430\u043A \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0438\u0439 \u0440\u0443\u043B\u044C.",
  ];
function lo(n) {
  for (let e of Ae("[data-s]"))
    [...e.children].forEach((i, s) =>
      i.setAttribute("aria-pressed", Zt[e.dataset.s] == s),
    );
  (pe("#stn", n || lM[Zt.st]), (W("#tz").hidden = Zt.st != 3));
  let t = W("#kl");
  t.replaceChildren();
  for (let [e, i] of iM) {
    let s = ee("div"),
      r = ee(
        "button",
        ps == e ? "w" : "",
        ps == e
          ? "\u041D\u0430\u0436\u043C\u0438 \u043A\u043B\u0430\u0432\u0438\u0448\u0443"
          : vi(e),
      );
    ((r.onclick = () => {
      ((ps = e), r.blur(), lo());
    }),
      s.append(ee("span", 0, i), r),
      t.append(s));
  }
}
for (let n of Ae("[data-s]"))
  [...n.children].forEach(
    (t, e) =>
      (t.onclick = () => {
        let i = n.dataset.s;
        ((Zt[i] = e),
          i == "gasc" && e && (Zt.gasw = e),
          (i == "hd" || i == "gas" || i == "gasc" || i == "st") && (Zt.pos = {}),
          fe(),
          js(),
          lo(),
          i == "st" && e == 3 && na());
      }),
  );
function sf(n) {
  ((nf = n), df(), lo(), (W("#pause").hidden = !0), En("ctl"));
}
W("#cti").onclick = () => sf("menu");
W("#pct").onclick = () => sf("race");
W("#tz").onclick = () => {
  ((Zt.inv = 1 - Zt.inv), fe());
};
W("#cbk").onclick = () => {
  ((ps = null),
    nf == "race" && en == "race"
      ? (En(null),
        (W("#hud").hidden = !1),
        I.resAt && I.t > I.resAt
          ? (W("#hud").hidden = !0)
          : (W("#pause").hidden = !1))
      : (En("menu"), ln()));
};
W("#crs").onclick = () => {
  (Object.assign(Zt, lm, { pos: {} }),
    (H.keys = { ...cm }),
    (ps = null),
    fe(),
    js(),
    lo(
      "\u0412\u0441\u0451 \u0432\u0435\u0440\u043D\u0443\u043B\u043E\u0441\u044C \u043A\u0430\u043A \u0431\u044B\u043B\u043E.",
    ));
};
W("#edt").onclick = () => {
  ((Kn = 0),
    document.body.classList.add("edit"),
    En(null),
    (W("#hud").hidden = !1),
    (W("#edb").hidden = !1),
    js());
};
W("#edr").onclick = () => {
  ((Zt.pos = {}), fe(), ef());
};
for (const [id, k] of [["#edm", 0.88], ["#edp", 1.14]])
  W(id).onclick = () => {
    const e = edLast;
    if (!e) return pe("#edh", "Сначала коснись кнопки");
    const [x, y] = Fp(e), q = Zt.pos[e.id] || [(Di ? y : x) / fn, (Di ? innerWidth - x : y) / Ve, 1];
    Zt.pos[e.id] = [q[0], q[1], Lt((q[2] ?? 1) * k, 0.6, 1.7)];
    (fe(), ef());
  };
W("#edk").onclick = () => {
  ((Kn = null),
    document.body.classList.remove("edit"),
    (W("#edb").hidden = !0),
    fe(),
    sf(nf));
};
var rf = () => {
  let n = new Set(gs.values());
  Ae("[data-k]").forEach((t) => t.classList.toggle("on", n.has(t.dataset.k)));
};
document.addEventListener(
  "touchmove",
  (n) => {
    // Блокируем прокрутку экрана игры, не прокручиваемые панели и ввод текста.
    en == "race" && !n.target.closest?.(".sheet,.scr,#jobs53>section,#shop49,#tune51,#talk input,#talk textarea,input,textarea,select") && n.preventDefault();
  },
  { passive: !1 },
);
for (const q of ["touchend", "touchcancel"])
  document.addEventListener(q, (n) => {
    if (n.touches?.length) return;
    if(gs.size||on)cancelDrive59();else if(window.__foot?.input&&(window.__foot.input.move!==null||window.__foot.input.look!==null))window.__foot.cancelInput();
  });
for (const q of ["contextmenu", "selectstart", "dragstart"])
  document.addEventListener(q, (n) => /^(INPUT|TEXTAREA)$/.test(n.target?.tagName || "") || n.preventDefault());
document.addEventListener("gesturestart", (n) => n.preventDefault());
var Jr = (n) => {
    if (Ks.has(n)) return 1;
    for (let t of gs.values()) if (t === n) return 1;
    return 0;
  },
  $u = () => {
    try {
      for (let n of navigator.getGamepads?.() || [])
        if (n && n.connected) return n;
    } catch {}
    return null;
  },
  kp = 0;
function cM(n) {
  if(driveModal59()){
    if(gs.size||on||Ks.size||Pilot.state.ga||Pilot.state.cruise)cancelDrive59();
    Object.assign(F.inp,{s:0,raw:0,g:0,ga:0,b:1,ba:1,n:0,rv:0,rev:0,nu:0,hb:0,hold:1,nr:1});return;
  }
  let t = F.inp,
    e = [0.72, 1, 1.3][Zt.sen],
    i = Jr("l") - Jr("r"),
    s;
  if (
    (i
      ? (s = Lt(
          (t.raw || 0) * i > 0
            ? t.raw + i * n * [3.6, 5.5, 9][Zt.sen]
            : i * 0.3,
          -1,
          1,
        ))
      : (s = 0),
    on)
  )
    s = Math.sign(Vi) * Math.pow(Math.abs(Vi), [1.7, 1.3, 1][Zt.sen]);
  else if (ti && Zt.st == 3 && Fl) {
    let a = Math.abs(Gl) - 0.035;
    a > 0 && (s = -Math.sign(Gl) * Lt((a * e) / 0.42, 0, 1));
  }
  ((t.b = Jr("b")), (t.n = Jr("n")));
  {
    const p = $u(),
      w = (Jr("u") || (!Ot && p?.buttons[12]?.pressed) ? 1 : 0) - (Jr("d") || (!Ot && p?.buttons[13]?.pressed) ? 1 : 0);
    w && w !== F.gearKey && Pilot.gear(w);
    F.gearKey = w;
  }
  let r = Jr("g"),
    o = Ot ? null : $u();
  if (o) {
    let a = o.axes[0] || 0,
      l = (u) => o.buttons[u]?.pressed;
    (Math.abs(a) > 0.12 &&
      (s = -Math.sign(a) * Math.pow((Math.abs(a) - 0.12) / 0.88, 1.4)),
      l(14) && (s = 1),
      l(15) && (s = -1),
      (l(7) || l(0)) && (r = 1),
      (l(6) || l(1)) && (t.b = 1),
      (l(5) || l(2)) && (t.n = 1));
    let c = (l(3) ? 1 : 0) | (l(9) ? 2 : 0) | (l(8) ? 4 : 0),
      h = c & ~kp;
    ((kp = c), h & 1 && hf(H.view ? 0 : 1), h & 4 && of(), h & 2 && sa());
  }
  if (
    ((t.g = r || t.n || (ti && !Pilot.pedal() && !t.b) ? 1 : 0),
    Pilot.apply(t, n, r || (ti && !Pilot.pedal() && !t.b), { g: !Ot && o ? o.buttons[7]?.value : 0, b: !Ot && o ? o.buttons[6]?.value : 0 }),
    (I.tour&&(I.service43||I.hold46||Police58.locked(ne)||!W("#wmap").hidden)&&(t.g=t.n=t.rv=0,t.b=t.ba=t.nr=1)),
    (t.raw = s),
    !I.tour && Zt.as && !Zt.td && F.gnd && F.vf > 7 && F.dist < 13 && !t.b && I.gm != 2)
  ) {
    let a = ne,
      l = (F.i + Math.round((7 + F.vf * 0.5) / 4)) % a.M,
      c = Math.atan2(a.px[l] - F.x, a.pz[l] - F.z) - F.yaw;
    ((c = Math.atan2(Math.sin(c), Math.cos(c))),
      Math.abs(c) < 1 &&
        (s = Lt(
          s + Lt(c * 1.5, -0.42, 0.42) * (1 - Math.abs(s) * 0.75),
          -1,
          1,
        )));
  }
  if (((t.s = F.fin ? 0 : s), Zt.td && !F.fin && I.go)) {
    let a = t.n,
      l = Jr("b") || (!Ot && $u()?.buttons[6]?.pressed ? 1 : 0);
    ((F.tr = hM),
      (F.noCut = !0),
      (F.lt = 9),
      (F.lat = Lt(
        (F.lat || 0) -
          (i || Math.sign(s) * (Math.abs(s) > 0.3 ? 1 : 0)) * n * 7,
        -5.6,
        5.6,
      )));
    let c = F.lat;
    (Cl(F, 0.95, F.s, n, []),
      (F.lat = c),
      (t.n = a),
      l
        ? ((t.b = 1), (t.g = 0), (t.s = Lt(t.s * 1.6, -1, 1)))
        : a && (t.g = 1));
  }
}
var hM = { agg: 0, def: 0, err: 0, ps: 1 };
function of() {
  F && I.go && !F.fin && !(F.ghost > 0) && !Police58.locked(ne) && (F.respawn(), Pilot.home(), ta());
}
W("#rsp").onclick = of;
var af = {
    ArrowLeft: "l",
    ArrowRight: "r",
    ArrowUp: "g",
    ArrowDown: "b",
    ShiftRight: "n",
    Enter: "n",
    Slash: "n",
  },
  Nl = {
    KeyA: "l",
    KeyD: "r",
    KeyW: "g",
    KeyS: "b",
    Space: "b",
    ShiftLeft: "n",
    KeyQ: "n",
  },
  ia = new Set(),
  Zs = new Map();
addEventListener("keydown", (n) => {
  let t = Ot && en == "race" && af[n.code];
  t && (ia.add(t), n.preventDefault());
});
addEventListener("keyup", (n) => ia.delete(af[n.code]));
addEventListener("blur", () => {
  (ia.clear(), Zs.clear());
});
var lf = W("#pad2"),
  pm = (n, t) => {
    let e = null,
      i = 22;
    for (let s of lf.children) {
      let r = s.getBoundingClientRect(),
        o =
          Math.hypot(n - r.x - r.width / 2, t - r.y - r.height / 2) -
          r.width / 2;
      o < i && ((i = o), (e = s.dataset.q));
    }
    return e;
  },
  cf = () => {
    let n = new Set(Zs.values());
    for (let t of lf.children) t.classList.toggle("on", n.has(t.dataset.q));
  };
lf.addEventListener("pointerdown", (n) => {
  try {
    n.target.releasePointerCapture(n.pointerId);
  } catch {}
  (n.preventDefault(), Zs.set(n.pointerId, pm(n.clientX, n.clientY)), cf());
});
addEventListener("pointermove", (n) => {
  Zs.has(n.pointerId) && (Zs.set(n.pointerId, pm(n.clientX, n.clientY)), cf());
});
for (let n of ["pointerup", "pointercancel"])
  addEventListener(n, (t) => {
    Zs.delete(t.pointerId) && cf();
  });
function uM(n) {
  let t = Ot.inp,
    e = (a) => {
      if (ia.has(a)) return 1;
      for (let value of Zs.values()) if (value === a) return 1;
      return 0;
    },
    i = e("l") - e("r"),
    s = i ? Lt((t.raw || 0) * i > 0 ? t.raw + i * n * 5.5 : i * 0.3, -1, 1) : 0;
  ((t.b = e("b")), (t.n = e("n")));
  let r = e("g"),
    o = $u();
  if (o) {
    let a = o.axes[0] || 0,
      l = (c) => o.buttons[c]?.pressed;
    (Math.abs(a) > 0.12 &&
      (s = -Math.sign(a) * Math.pow((Math.abs(a) - 0.12) / 0.88, 1.4)),
      (l(7) || l(0)) && (r = 1),
      (l(6) || l(1)) && (t.b = 1),
      (l(5) || l(2)) && (t.n = 1));
  }
  ((t.raw = t.s = s), (t.g = r || t.n || (ti && !t.b) ? 1 : 0));
}
var Bi = new cn(64, 1, 0.3, 1500),
  qn = new D(),
  ls = new D();
function fM() {
  let n = [Math.sin(Ot.yaw), Math.cos(Ot.yaw)];
  (qn.set(Ot.x - n[0] * 8, Ot.y + 3.4, Ot.z - n[1] * 8),
    ls.set(Ot.x, Ot.y + 1.4, Ot.z));
}
function dM(n) {
  let t = Ot,
    e = Lt(t.vf / 38, 0, 1.3),
    i = 8.4 + e * 1.3,
    s = t.yaw,
    r = t.x - Math.sin(s) * i,
    o = t.z - Math.cos(s) * i,
    a = Math.max(t.y + 3, ne.h(r, o, t.y + 1) + 1.5);
  ((qn.x += (r - qn.x) * (1 - Math.exp(-n * 12))),
    (qn.z += (o - qn.z) * (1 - Math.exp(-n * 12))),
    (qn.y += (a - qn.y) * (1 - Math.exp(-n * 6.5))),
    (qn.y = Math.max(qn.y, ne.h(qn.x, qn.z) + 0.9)),
    (ls.x += (t.x + Math.sin(s) * 3 - ls.x) * (1 - Math.exp(-n * 20))),
    (ls.z += (t.z + Math.cos(s) * 3 - ls.z) * (1 - Math.exp(-n * 20))),
    (ls.y += (t.y + 1.35 - ls.y) * (1 - Math.exp(-n * 9))),
    Bi.position.copy(qn),
    Bi.lookAt(ls),
    (Bi.fov = 64 + e * 9),
    (Bi.aspect = zl()),
    Bi.updateProjectionMatrix());
}
function pM() {
  let n = I.t0,
    t = un(-n, -0.95, I.t),
    e = F.yaw + 3.5 - t * 3.5,
    i = ne,
    s = F.x + Math.sin(F.yaw) * Wt(9, 2, t),
    r = F.z + Math.cos(F.yaw) * Wt(9, 2, t),
    o = Wt(15, 8.6, t),
    a = s - Math.sin(e) * o,
    l = r - Math.cos(e) * o;
  (Xt.position.set(
    a,
    Math.max(
      F.y + Wt(3.45, 3.4, t) + Math.sin(t * Math.PI) * 2.4,
      i.h(a, l) + 2.55,
    ),
    l,
  ),
    Xt.lookAt(s, F.y + 1.2, r),
    (Xt.fov = Wt(48, 60, t)),
    Xt.updateProjectionMatrix());
}
function mM(n) {
  if (I.tour || !I.go || (I.online && !F) || I.rp || (I.rcT = (I.rcT || 0) - n) > 0)
    return;
  I.rcT = 0.05;
  let t = [];
  for (let e of Oi())
    t.push(
      (e.out && e !== F) || e.left
        ? null
        : [e.mesh, e.x, e.y, e.z, e.mesh.quaternion.clone(), e.vf,!!e.boost],
    );
  ((I.buf ||= []).push(t),
    I.buf.length > 150 && I.buf.shift(),
    F.air > 0.7 &&
      F.air > (I.bestAir || 0.7) &&
      ((I.bestAir = F.air), (I.airAt = I.t)),
    I.airAt &&
      !I.airBuf &&
      I.t - I.airAt > 1.6 &&
      (I.airBuf = I.buf.slice(-75)),
    I.bestAir && I.airBuf && F.air > I.bestAir - 0.01 && (I.airBuf = null));
}
var Xe = null;
function gM() {
  if (!I?.finBuf) return;
  let n = [I.airBuf, I.finBuf].filter((t) => t && t.length > 20);
  n.length &&
    ((Xe = { L: n, n: 0, t: 0, c: null }),
    (W("#res").hidden = !0),
    (W("#rpb").hidden = !1));
}
function mm() {
  ((Xe = null), (W("#rpb").hidden = !0), (W("#res").hidden = !1));
}
function xM(n) {
  let t = Xe.L[Xe.n],
    e = Xe.t / 0.05,
    i = Math.floor(e);
  if (i >= t.length - 1) {
    (Xe.n++, (Xe.t = 0), (Xe.c = null), Xe.n >= Xe.L.length && mm());
    return;
  }
  Xe.t += n * (Xe.n == 0 && Xe.L.length > 1 ? 0.6 : 0.85);
  let s = t[i],
    r = t[i + 1],
    o = e - i,
    a = null;
  for (let l = 0; l < s.length; l++) {
    let c = s[l],
      h = r[l];
    !c ||
      !h ||
      (c[0].position.set(
        Wt(c[1], h[1], o),
        Wt(c[2], h[2], o),
        Wt(c[3], h[3], o),
      ),
      c[0].quaternion.copy(c[4]).slerp(h[4], o), fire28(c[0].userData.flame,c[6],n,c[5]),
      c[0] === F.mesh && (a = c[0].position));
  }
  if (a) {
    if (!Xe.c || Xe.c.distanceTo(a) > 44) {
      let l =
          t[Math.min(t.length - 1, i + 26)].find((g) => g && g[0] === F.mesh) ||
          s[0],
        c = new D(l[1] - a.x, 0, l[3] - a.z),
        h = c.length() || 1,
        u = Math.random() < 0.5 ? 1 : -1,
        d = l[1] - (c.z / h) * 7 * u,
        f = l[3] + (c.x / h) * 7 * u;
      Xe.c = new D(d, ne.h(d, f) + 1.3 + Math.random() * 2.4, f);
    }
    (Xt.position.copy(Xe.c),
      Xt.lookAt(a.x, a.y + 0.8, a.z),
      (Xt.near = 0.3),
      (Xt.fov = Lt(62 - Xe.c.distanceTo(a) * 0.7, 30, 60)),
      Xt.updateProjectionMatrix());
  }
}
function ta() {
  let n = [Math.sin(F.yaw), Math.cos(F.yaw)];
  (Yn.set(F.x - n[0] * 8, F.y + 3.4, F.z - n[1] * 8),
    as.set(F.x, F.y + 1.4, F.z));
}
function hf(n) {
  ((H.view = n),
    fe(),
    F && ((Yu = 0), ta()),
    W("#vw").setAttribute("aria-pressed", !!n));
}
W("#vw").onclick = () => hf(H.view ? 0 : 1);
var zp = new D(),
  Op = new D(),
  Iu = 0,
  Ws = 0;
function gm(n) {
  if (Tune.cam(n)) return;
  if (Foot.cam(n)) return;
  if (
    (document.documentElement.classList.toggle("fly", !!(I.fly && I.t < -0.9)),
    I.fly && I.t < -0.9)
  ) {
    pM();
    return;
  }
  if (
    (I.fly && ((I.fly = 0), ta(), Xt.updateProjectionMatrix()),
    (F.mesh.userData.pilot.visible = !!F.mesh.userData.man || !(H.view && !F.fin && !Pilot.back())),
    F.mesh.userData.man?.head(!(H.view === 1 && !F.fin && !Pilot.back())),
    H.view && !F.fin && !Pilot.back())
  ) {
    let f = F.mesh.userData,
      g = f.seatCam || f.eye,
      y = F.C.lift || 0,
      m = F.mesh.quaternion,
      p = zl();
    ((Iu += ((F.sus || 0) * 0.6 - Iu) * Math.min(1, n * 14)),
      zp
        .set(g[0], g[1] + y + Iu + (Zt.seh - 1) * 0.055 + Lt(F.dive,-.08,.08)*.32, g[2] - 0.05 + (Zt.sed - 1) * 0.085 +Lt(F.gAcc||0,-12,12)*.004)
        .applyQuaternion(m)
        .add(F.mesh.position),
      Xt.position.copy(zp),
      xi > 0 &&
        (hs || (Xt.position.y += (Math.random() - 0.5) * xi * 0.06),
        (xi -= n * 2.4)),
      Op.set(g[0] + F.st * 1.6 - F.roll * 4 + Math.sin(Pilot.look(n)) * 14, g[1] + y - (f.seatCam ? 0.85 : 1.5) + (Zt.seh - 1) * 0.055, g[2] + 12 * Math.cos(Pilot.look(0)))
        .applyQuaternion(m)
        .add(F.mesh.position),
      Xt.up.set(0, 1, 0).applyQuaternion(m),
      Xt.lookAt(Op),
      Xt.up.set(0, 1, 0));
    let _ =
      (p < 0.8 ? 84 : 68) +
      Lt(F.vf / 38, 0, 1.3) * 5 +
      (F.boost && !hs ? 6 : 0);
    ((Wr += (_ - Wr) * Math.min(1, n * 4)),
      (Xt.fov = Wr + H.pvview),
      Xt.near !== 0.12 && (Xt.near = 0.12),
      Xt.updateProjectionMatrix());
    return;
  }
  Xt.near !== 0.3 && ((Xt.near = 0.3), ta());
  let t = zl(),
    e = t < 0.8 ? 9.6 : 7.2,
    i = Lt(F.vf / 38, 0, 1.3),
    r = (Math.hypot(F.vx, F.vz) > 4 ? Math.atan2(F.vx, F.vz) : F.yaw) - F.yaw;
  ((r = Math.atan2(Math.sin(r), Math.cos(r))), Math.abs(r) > 1.6 && (r = 0));
  const turnCam = Pilot.look(n);
  Pilot.jump() && ((Yn.x = F.x - Math.sin(F.yaw + turnCam) * 8), (Yn.z = F.z - Math.cos(F.yaw + turnCam) * 8), (as.x = F.x), (as.z = F.z));
  let o = F.yaw + r * 0.45 + turnCam + (F.fin ? I.t * 0.25 : 0);
  ((Ws += ((F.boost ? 1 : 0) - Ws) * Math.min(1, n * (F.boost ? 7 : 2.5))),
    Ws > 0.05 && xi < 0.12 && !hs && (xi = 0.12 * Ws));
  let a = Solid.sight(ne, F.x, F.z, o, e + i * 1.3 + Ws * 1.5),
    l = F.x - Math.sin(o) * a,
    c = F.z - Math.cos(o) * a,
    h = Math.max(F.y + 2.7 + (t < 0.8 ? 1.1 : 0), ne.h(l, c, F.y + 1) + 1.5),
    u = 1 - Math.exp(-n * 9);
  ((Yn.x += (l - Yn.x) * (1 - Math.exp(-n * 13))),
    (Yn.z += (c - Yn.z) * (1 - Math.exp(-n * 13))),
    (Yn.y += (h - Yn.y) * (1 - Math.exp(-n * 6.5))),
    (Yn.y = Math.max(Yn.y, ne.h(Yn.x, Yn.z, F.y + 1) + 0.9)),
    (as.x += (F.x + Math.sin(o) * 3 - as.x) * (1 - Math.exp(-n * 20))),
    (as.z += (F.z + Math.cos(o) * 3 - as.z) * (1 - Math.exp(-n * 20))),
    (as.y += (F.y + 1.35 - as.y) * u),
    Xt.position.copy(Yn),
    xi > 0 &&
      !hs &&
      ((Xt.position.x += (Math.random() - 0.5) * xi * 0.22),
      (Xt.position.y += (Math.random() - 0.5) * xi * 0.22),
      (xi -= n * 2.4)),
    Xt.lookAt(as));
  let d = (t < 0.8 ? 74 : 60) + i * 9 + (hs ? 0 : Ws * 13);
  ((Wr += (d - Wr) * Math.min(1, n * 6)),
    (Xt.fov = Wr + H.pvview),
    Xt.updateProjectionMatrix());
}
var hs = matchMedia("(prefers-reduced-motion:reduce)").matches,
  Lu = 0.87;
const showroom = new Br(),
  canvasCar = W("#c");
{
  const hall = new qt(
    new Xn(78, 32, 20),
    new hn({
      side: gn,
      depthWrite: !1,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);float y=max(d.y,0.);
 vec3 c=mix(vec3(.02,.037,.053),vec3(.045,.075,.1),smoothstep(0.,.22,y));c=mix(c,vec3(.012,.02,.03),smoothstep(.2,.75,y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  hall.renderOrder = -1;
  showroom.add(hall);
}
showroom.fog = te.fog;
{
  const studio = new Br(),
    glow = (w, h, x, y, z, power, col = "#ffffff") => {
      const m = new qt(
        new Ke(w, h),
        new Mn({ color: new Bt(col).multiplyScalar(power), side: Ge }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0.6, 0);
      studio.add(m);
    };
  studio.add(
    new qt(
      new Xn(30, 24, 16),
      new hn({
        side: gn,
        vertexShader:
          "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 v;void main(){float y=normalize(v).y;vec3 c=mix(vec3(.36,.41,.46),vec3(.035,.05,.07),smoothstep(-.05,.5,y));c=mix(c,vec3(.2,.22,.24),smoothstep(0.,-.35,y));gl_FragColor=vec4(c,1.);}",
      }),
    ),
  );
  glow(3.2, 13, 0, 9, 0, 7, "#fff8ee");
  glow(1.5, 11, -7.4, 6, 0, 2.8, "#dcecff");
  glow(1.5, 11, 7.4, 6, 0, 2.8, "#fff1dc");
  glow(9, 2.4, 0, 3.4, 13, 3.2, "#fff4e2");
  glow(7, 3.4, 1.5, 4, -13, 4.2, "#c9e2ff");
  glow(1, 4.6, -11, 2.4, 8, 5);
  glow(1, 4.6, 11, 2.4, 8, 5);
  showroom.environment = Kp.fromScene(studio, 0.012).texture;
  showroom.environmentIntensity = 0.92;
}
const skyFill = new ml(0xe7f2ff, 0xb8a79a, 0.32);
showroom.add(skyFill);
for (const [x, y, z, power, col] of [
  [4, 7, 5, 1.5, 0xfff4df],
  [-4, 3, -5, 1.7, 0xc4e3ff],
  [1, 3, -6, 0.6, 0xfff2dd],
]) {
  const light = new vl(col, power);
  light.position.set(x, y, z);
  showroom.add(light);
}
const sweep = new qt(
  new Ke(160, 160).rotateX(-Math.PI / 2),
  new hn({
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;void main(){
 float r=length(p.xz);
 float a=atan(p.x,p.z);
 float fade=exp(-.046*r*r);
 float marks=(1.-smoothstep(.018,.051,abs(r-3.79)))*smoothstep(.961,.987,cos(60.*a));
 float reflections=exp(-abs(abs(p.x)-3.12)*3.2)*exp(-.035*r*r);
 vec3 color=mix(vec3(.020,.037,.053),vec3(.285,.343,.385),fade);
 float rim=1.-smoothstep(.008,.012+fwidth(r),abs(r-3.62));
 float stripe=1.-smoothstep(.02,.025+fwidth(r),abs(r-3.53));
 color+=vec3(.46,.61,.7)*marks+.23*vec3(.47,.70,.97)*reflections+vec3(.20,.28,.32)*rim+vec3(.89,.47,.095)*stripe*step(.88,cos(a*4.));
 color*=1.-.34*exp(-pow(r-3.8,2.)*14.);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`.replace("pow(r-3.8,2.)", "(r-3.8)*(r-3.8)"),
  }),
);
showroom.add(sweep);
let orbitDrag = null,
  spinResume = 0,
  inspectionZoom = 1,
  rotationEnabled = !hs,
  viewIndex = 0;
function inspect29(value){
 inspection29=value;document.body.classList.toggle("cab29",value);
 for(const b of [W("#inside29"),W("#pcab29")]){b.textContent=value?"Кузов":"Салон";b.setAttribute("aria-pressed",String(value))}
 if(value)preview28=0;
}
W("#inside29").onclick=W("#pcab29").onclick=()=>inspect29(!inspection29);
for(const id of ["#fire28","#portrait28","#preset","#zoomCar","#autoCar"])W(id).addEventListener("click",()=>inspect29(false));
function showSpin() {
  const button = W("#autoCar");
  button.setAttribute("aria-pressed", String(rotationEnabled));
  button.textContent = rotationEnabled ? "Пауза" : "Вращать";
}
showSpin();
W("#preset").onclick = () => {
  viewIndex = (viewIndex + 1) % 4;
  Lu = [0.87, Math.PI * 0.5, Math.PI - 0.73, 0][viewIndex];
  rotationEnabled = false;
  showSpin();
};
W("#autoCar").onclick = () => {
  rotationEnabled = !rotationEnabled;
  spinResume = 0;
  showSpin();
};
W("#zoomCar").onclick = (ev) => {
  inspectionZoom = inspectionZoom === 1 ? 0.815 : 1;
  ev.currentTarget.textContent = inspectionZoom === 1 ? "Ближе" : "Дальше";
  ev.currentTarget.setAttribute("aria-pressed", String(inspectionZoom !== 1));
};
Xr.forEach((color, idx) => {
  const b = document.createElement("button");
  b.type = "button";
  b.style.setProperty("--paint", color);
  b.setAttribute(
    "aria-label",
    ["Красный", "Золотой", "Зелёный", "Синий", "Белый", "Графитовый", "Вишнёвый", "Оранжевый", "Оливковый", "Бирюзовый", "Фиолетовый", "Серебристый"][idx],
  );
  b.onclick = () => {
    if (H.color === idx && !H.pt?.[H.car]?.b) return;
    H.color = idx;
    Spray.clear(H.car);
    fe();
    const a = Lu;
    Gi();
    Lu = a;
    ln();
  };
  W("#quickPaint").append(b);
});

canvasCar.addEventListener("pointerdown", (ev) => {
  if (en !== "menu" || !Nn || orbitDrag) return;
  dragFar = 0;
  canvasCar.setPointerCapture(ev.pointerId);
  orbitDrag = { id: ev.pointerId, x: Di ? ev.clientY : ev.clientX, angle: Lu };
});
canvasCar.addEventListener("pointermove", (ev) => {
  if (ev.pointerId !== orbitDrag?.id) return;
  Lu = orbitDrag.angle - ((Di ? ev.clientY : ev.clientX) - orbitDrag.x) * 0.012;
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  canvasCar.addEventListener(event, (ev) => {
    if (ev.pointerId === orbitDrag?.id) {
      orbitDrag = null;
      spinResume = performance.now() + 6000;
    }
  });
let dragFar = 0,
  menuShade = 0,
  menuTime = 0;
// Ищем на трассе место, откуда видно далеко, а солнце светит на машину.
function scenicSpot(w) {
  if (w.spot != null) return w.spot;
  const sun = hi.uniforms.d.value,
    sl = Math.hypot(sun.x, sun.z) || 1;
  let best = -1e9;
  for (let k = 6; k < w.M; k += 6) {
    const y = w.gh(w.px[k], w.pz[k]);
    if (w.onBr(w.px[k], w.pz[k]) >= 0 || w.altAt(w.px[k], w.pz[k])) continue;
    const a = Math.atan2(w.tx[k], w.tz[k]) + 0.16 + 0.87,
      cx = Math.sin(a),
      cz = Math.cos(a);
    let score = ((sun.x * cx + sun.z * cz) / sl) * 9 - Math.abs(w.curv[k]) * 60 -
      Math.abs(w.gh(w.px[k + 2] ?? w.px[k], w.pz[k + 2] ?? w.pz[k]) - w.gh(w.px[k - 2], w.pz[k - 2])) * 4;
    for (const spread of [-0.45, 0, 0.45])
      for (const d of [18, 35, 60, 95, 140, 200]) {
        const X = w.px[k] - Math.sin(a + spread) * d,
          Z = w.pz[k] - Math.cos(a + spread) * d,
          up = (w.gh(X, Z) - y) / d;
        score -= Math.max(0, up - 0.04) * 26;
        if (d > 90 && up > 0.02 && up < 0.2) score += 0.8;
        if (d < 100 && w.gh(X, Z) < w.T.water) score += 0.9;
      }
    for (const d of [4, 7, 10])
      score -= Math.max(0, w.gh(w.px[k] + cx * d, w.pz[k] + cz * d) - y - 0.8) * 5;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const t of w.hash.get((Math.floor((w.px[k] + cx * 8) / 12) + i) * 1e3 + Math.floor((w.pz[k] + cz * 8) / 12) + j) || [])
          if (Math.hypot(t[0] - w.px[k] - cx * 7, t[1] - w.pz[k] - cz * 7) < 5) score -= 8;
    if (score > best) ((best = score), (w.spot = k));
  }
  return w.spot ?? 8;
}
// В меню машина стоит на выбранной трассе, в гараже в студии.
function placeCar(live) {
  const D0 = Nn.userData;
  if (D0.live === live && Nn.parent) return;
  D0.live = live;
  menuTime = 0;
  if (!live) {
    showroom.add(Nn);
    Nn.position.set(0, 0, 0);
    Nn.quaternion.identity();
    D0.shade.position.y = 0.009;
    D0.own.k.value = D0.own.rb.value = 0;
    return;
  }
  const w = ne,
    k = scenicSpot(w),
    x = w.px[k] - w.tz[k] * 1.2,
    z = w.pz[k] + w.tx[k] * 1.2,
    yaw = Math.atan2(w.tx[k], w.tz[k]) + 0.16,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    at = (side, front) =>
      w.h(x + s * front + c * side, z + c * front - s * side),
    slope = (at(0, 1.4) - at(0, -1.4)) / 2.8,
    bank = (at(0.9, 0) - at(-0.9, 0)) / 1.8,
    up = new D(-(slope * s + bank * c), 1, -(slope * c - bank * s)).normalize(),
    ahead = new D(s, 0, c),
    right = new D().crossVectors(up, ahead).normalize();
  ahead.crossVectors(right, up);
  Nn.position.set(x, (at(0.8, 1.3) + at(-0.8, 1.3) + at(0.8, -1.3) + at(-0.8, -1.3)) / 4, z);
  Nn.quaternion.setFromRotationMatrix(new ve().makeBasis(right, up, ahead));
  Nn.userData.yaw = yaw;
  D0.shade.position.y = 0.065;
  D0.own.rb.value = 1;
  te.add(Nn);
  menuShade = 0;
  Vu(0);
  w.T.night && ((Qr.intensity *= 2.1), (te.environmentIntensity *= 2.2));
  zu && Cp(Nn, x, Nn.position.y, z, !0);
}
function vM(n) {
  if (!Nn) return;
  const live = false,
    lobby = !W("#menu").hidden;
  placeCar(live);
  if(live&&inspection29)inspect29(false);
  Nn.userData.pilot.visible=false;
  if(inspection29&&!live){
    const u=Nn.userData,[x,y,z]=u.eye,m=u.body.position.y;
    Xt.near=.029;Xt.fov=80;Xt.position.set(x-.047,y+m-.023,z-.064);Xt.up.set(0,1,0);
    Xt.lookAt(x-.245,y+m-.395,z+1);
    const wide=fn/Ve>1.15;
    Xt.setViewOffset(fn,Ve,wide?-Math.min(390,fn*.46)*.5:0,wide?0:Ve*.22,fn,Ve);
    Xt.updateProjectionMatrix();return
  }
  fire28(Nn.userData.flame,!live&&performance.now()<preview28,n,38);
  menuTime += n;
  if (rotationEnabled && !orbitDrag && performance.now() > spinResume)
    Lu += live ? n * 0.035 * Math.cos(menuTime * 0.16) : n * 0.095;
  const wide = fn / Ve > 1.15,
    spray = document.body.classList.contains("spray"),
    sidebar = wide && !lobby ? (spray ? -Math.min(300, fn * 0.36) : Ui42.wide ? 0 : Math.min(372, fn * 0.44)) : 0,
    model = Nn.userData.modelIndex,
    zoom = [1.025, 1.17, 0.98, 0.99, 1.34, 1.43, 0.92, 0.98, 1, 0.92, 0.92, 0.92, 1.04, 1.1][model] ?? 1,
    swoop = hs ? 0 : Math.exp(-menuTime * 2.1),
    radius =
      (live ? 0.94 : inspectionZoom) *
      zoom *
      (wide
        ? Math.max(8.3, (8.75 * Ve) / (fn - sidebar))
        : Math.max(10, (8.7 * Ve) / fn)) *
      (1 + swoop * 0.55),
    center = model === 5 ? -0.33 : 0;
  Xt.near = 0.25;
  if (live) {
    const q = Nn.position,
      a = Lu + (Nn.userData.yaw || 0) - swoop * 0.7,
      X = q.x + Math.sin(a) * radius,
      Z = q.z + Math.cos(a) * radius,
      lift = zoom * (1.55 + 0.35 * Math.sin(menuTime * 0.23)) + swoop * 3;
    Xt.position.set(X, Math.max(q.y + lift, ne.h(X, Z) + 1.1), Z);
    Xt.fov = 40;
    Xt.up.set(0, 1, 0);
    Xt.lookAt(q.x, q.y + zoom * 1.05, q.z);
    Xt.setViewOffset(fn, Ve, -sidebar * 0.5, Ve * (wide ? 0.09 : 0.25), fn, Ve);
  } else {
    // в главном меню камера ближе и ниже и медленно дышит, в гараже машина стоит справа от панели
    const asp = fn / Ve,
      hero = model === 10 ? 1 : 1.06,
      R = (lobby ? 6.35 * Math.max(1, 1.95 / asp) : inspectionZoom * 8.3 * Math.max(1, 1.9 / Math.max(0.5, (fn - Math.abs(sidebar)) / Ve) * 0.62)) * zoom * hero * (1 + swoop * 0.3),
      r0 = Math.min(R, 9.7),
      el = (lobby ? 0.155 + 0.03 * Math.sin(menuTime * 0.21) : 0.215) + swoop * 0.12;
    Xt.position.set(Math.sin(Lu) * r0 * Math.cos(el), Math.max(0.5, zoom * 0.55 + Math.sin(el) * r0), center + Math.cos(Lu) * r0 * Math.cos(el));
    Xt.fov = (performance.now() < preview28 ? 24 : 31) * (R > r0 ? (2 * Math.atan((Math.tan(0.27) * R) / r0) * 180) / Math.PI / 31 : 1);
    Xt.lookAt(0, zoom * (lobby ? 0.60 : 0.66), center);
    Xt.setViewOffset(fn, Ve, -sidebar * 0.5, lobby ? (wide ? Ve * 0.045 : 0) : wide ? 0 : Ve * 0.25, fn, Ve);
  }
  Xt.updateProjectionMatrix();
  if (!live) return;
  be.t.value += n;
  bn.uniforms.v.value.set(0, 0, 0);
  ne.lod(Xt.position, null);
  Jp({ x: Nn.position.x, y: Nn.position.y, z: Nn.position.z, yaw: Nn.userData.yaw }, Nn);
  qs.position.copy(Xt.position);
  Ee == 1 && menuShade++ % 40 == 0 && (he.shadowMap.needsUpdate = !0);
}
// Keep global materials, wheel buffers and sprite textures alive across car swaps.
function releaseVehicle(root) {
  if (!root) return;
  const shared = new Set([
    Eu.g,
    P_,
    I_,
    D_,
    ...Object.values(Su),
    ...Object.values(bu),
  ]);
  const materials = new Set(Object.values(Rn));
  materials.add(Eu._);
  materials.add(Ep);
  const disposed = new Set();
  root.traverse((part) => {
    if (
      part.isMesh &&
      part.geometry &&
      !shared.has(part.geometry) &&
      !disposed.has(part.geometry)
    ) {
      disposed.add(part.geometry);
      part.geometry.dispose();
    }
    const mat = part.material;
    if (
      mat &&
      !materials.has(mat) &&
      !disposed.has(mat) &&
      (mat === root.userData.paint ||
        mat === root.userData.red || mat.userData?.cab29 || mat.userData?.jet28 ||
        (mat.transparent && mat.isMeshStandardMaterial))
    ) {
      disposed.add(mat);if(mat.userData?.cab29)mat.map?.dispose();
      mat.dispose();
    }
  });
  root.removeFromParent();
}
let revved = -1;
function Gi() {
  revved !== H.car && revved >= 0 && ms.rev(soundOf(H.car, engNo(H.car)));
  revved = H.car;
  showroom.fog = te.fog;
  if (Nn) releaseVehicle(Nn);
  Hero.garage = 1;
  Nn = Cu(H.car, Xr[H.color], H.track, wornLook(), 0);
  trying || Spray.apply(Nn, H.car);
  Hero.garage = 0;
  placeCar(false);
  Lu = 0.87;
  spinResume = performance.now() + 2600;
  orbitDrag = null;
}
var yM = W("#map"),
  jt = yM.getContext("2d"),
  Jo = null;
function _M() {
  let n = ne.big ? { M: 1, px: [1e6], pz: [1e6], alts: [], roam: 1 } : ne,
    t = 240;
  ((Jo = document.createElement("canvas")), (Jo.width = Jo.height = t));
  let e = Jo.getContext("2d"),
    i = (s) => ((s + (ne.roam?500:400)) / (ne.roam?1000:800)) * t;
  e.lineJoin = "round";
  for (let [s, r] of [
    [11, "rgba(12,18,20,.75)"],
    [5, "#f3efe4"],
  ]) {
    ((e.lineWidth = s), (e.strokeStyle = r), e.beginPath());
    for (let o = 0; o <= n.M; o += 2)
      e.lineTo(i(-n.px[o % n.M]), i(-n.pz[o % n.M]));
    (e.closePath(), e.stroke());
  }
  for (let s of n.alts) {
    ((e.lineWidth = 3), (e.strokeStyle = "#c3ccd4"), e.beginPath());
    for (let r = 0; r <= s.n; r++) e.lineTo(i(-s.px[r]), i(-s.pz[r]));
    e.stroke();
  }
  ((e.fillStyle = "#e0202f"),
    e.fillRect(i(-n.px[0]) - 5, i(-n.pz[0]) - 5, 10, 10));
}
let mapSkip = 0;
function MM() {
  if (ne.big) return bigMini(jt);
  if ((jt.clearRect(0, 0, 240, 240), I.tour||Zt.mp == 1)) {
    (jt.fillStyle="#0b0e13a6",jt.beginPath(),jt.arc(120,120,119,0,7),jt.fill());jt.drawImage(Jo, 0, 0);if(I.tour)pins28(jt);
    let l = (c) => ((c + (I.tour?500:400)) / (I.tour?1000:800)) * 240;
    for (let c of Oi().reverse())
      (c.out && c !== F) ||
        c.left ||
        ((jt.fillStyle = c === F ? "#ffffff" : c.color),
        (jt.strokeStyle = "#0d1315"),
        (jt.lineWidth = 3),
        jt.beginPath(),
        jt.arc(l(-c.x), l(-c.z), c === F ? 10 : 7, 0, 7),
        jt.fill(),
        jt.stroke());
    return;
  }
  let n = ne,
    t = 1.12,
    e = Math.sin(F.yaw),
    i = Math.cos(F.yaw),
    s = (l, c) => 120 - ((l - F.x) * i - (c - F.z) * e) * t,
    r = (l, c) => 158 - ((l - F.x) * e + (c - F.z) * i) * t;
  (jt.save(),
    jt.beginPath(),
    jt.arc(120, 120, 117, 0, 7),
    (jt.fillStyle = "rgba(16,22,25,.62)"),
    jt.fill(),
    jt.clip(),
    (jt.lineJoin = jt.lineCap = "round"));
  let o = (l, c, h, u, d) => {
    ((jt.strokeStyle = u), (jt.lineWidth = d), jt.beginPath());
    let f = 0;
    for (let g = 0; g < l; g++) {
      let y = g % c.length;
      Math.abs(c[y] - F.x) + Math.abs(h[y] - F.z) < 230
        ? (f
            ? jt.lineTo(s(c[y], h[y]), r(c[y], h[y]))
            : jt.moveTo(s(c[y], h[y]), r(c[y], h[y])),
          (f = 1))
        : (f = 0);
    }
    jt.stroke();
  };
  for (let l of n.alts) o(l.n + 1, l.px, l.pz, "#aeb8c2", 7);
  (o(n.M + 1, n.px, n.pz, "#f2f5f8", 14), (jt.fillStyle = "#e0202f"));
  let a = [s(n.px[0], n.pz[0]), r(n.px[0], n.pz[0])];
  jt.fillRect(a[0] - 9, a[1] - 4, 18, 8);
  for (let l of Oi())
    l === F ||
      l.out ||
      l.left ||
      ((jt.fillStyle = l.color),
      (jt.strokeStyle = "#0d1315"),
      (jt.lineWidth = 3),
      jt.beginPath(),
      jt.arc(s(l.x, l.z), r(l.x, l.z), 8, 0, 7),
      jt.fill(),
      jt.stroke());
  (jt.restore(),
    (jt.fillStyle = "#ffffff"),
    (jt.strokeStyle = "#0d1315"),
    (jt.lineWidth = 3),
    jt.beginPath(),
    jt.moveTo(120, 142),
    jt.lineTo(132, 170),
    jt.lineTo(120, 163),
    jt.lineTo(108, 170),
    jt.closePath(),
    jt.fill(),
    jt.stroke());
}
var Xu = 9,
  Du = 0,
  Bu = 0,
  $l = 0,
  jn = (n, t = 1.6) => {
    let e = W("#msg");
    ((e.textContent = n),
      e.classList.remove("pop"),
      e.offsetWidth,
      n && e.classList.add("pop"),
      ($l = t));
  },
  no = (n) => {
    try {
      navigator.vibrate?.(n);
    } catch {}
  };
function tr() {
  let n = Oi().filter((t) => !t.left || t.fin || t.out);
  return I.gm == 1
    ? n.sort((t, e) =>
        t.out && e.out ? e.out - t.out : t.out ? 1 : e.out ? -1 : e.s - t.s,
      )
    : I.gm == 2
      ? n.sort((t, e) => e.score - t.score)
      : I.gm == 3
        ? n.sort((t, e) => e.s - t.s)
        : n.sort((t, e) =>
            t.fin && e.fin ? t.fin - e.fin : t.fin ? -1 : e.fin ? 1 : e.s - t.s,
          );
}
function cs(n, t) {
  if (n === F) {
    let r = () => {
      I && (I.finBuf = I.buf?.slice(-130));
    };
    ((I.finB = r), (I.finAt = I.t + 1.3));
  }
  if (((n.fin = Math.max(0.1, I.t)), n === Ot)) {
    (vm(t || "\u0424\u0438\u043D\u0438\u0448!"), Xl());
    return;
  }
  if (n !== F) return;
  (ym(), jn(t || "\u0424\u0438\u043D\u0438\u0448!", 2.5), no(80));
  let e = I.gm,
    i = e ? ["", "k", "d", "t"][e] + I.track : I.track + "-" + I.laps,
    s = e == 0 ? n.fin : e == 2 ? n.score : e == 3 ? Math.round(n.s) : 0;
  (e == 0 && om(I.t - I.lapT, 1),
    (I.rec = s > 0 && (!H.best[i] || (e ? s > H.best[i] : s < H.best[i]))),
    I.rec && (H.best[i] = s),
    fe(),
    I.online && Im(!0),
    Xl());
}
var xm = () => F.fin && (!Ot || Ot.fin || Ot.out);
function Xl() {
  xm() &&
    !I.resAt &&
    ((I.resAt = I.t + 3.4),
    tr().indexOf(F) < 3 && I.n > 1 && !F.out && (I.conf = 2.6));
}
var Wu = 0;
function vm(n) {
  (pe("#m2", n), (Wu = 2));
}
function ym() {
  (I.chain > 0 &&
    ((F.score += Math.round(I.chain * I.combo)),
    (I.bon.drift += I.chain * I.combo)),
    (I.chain = 0),
    (I.combo = 1),
    (I.cl = 0));
}
function bM(n) {
  let t = I.gm;
  if (!F.fin) {
    (F.gnd && F.slide > 3.2 && F.vf > 9
      ? ((I.chain += F.slide * F.vf * n * (F.id == 3 ? 0.35 : 0.28)),
        (I.combo = Math.min(5, I.combo + n * 0.4)),
        (I.cl = 0.9))
      : I.cl > 0 && (I.cl -= n) <= 0 && ym(),
      (F.hit || 0) > 6 &&
        I.chain > 0 &&
        ((I.chain = 0),
        (I.combo = 1),
        (I.cl = 0),
        t == 2 &&
          jn(
            "\u0417\u0430\u043D\u043E\u0441 \u0441\u043E\u0440\u0432\u0430\u043D",
            1,
          )),
      F.air > 0.1
        ? (I.at = F.air)
        : I.at &&
          (I.at > 0.55 &&
            ((I.bon.air += I.at),
            t != 2 &&
              jn(
                "\u041F\u0440\u044B\u0436\u043E\u043A " +
                  I.at.toFixed(1).replace(".", ",") +
                  " \u0441",
                1,
              )),
          (I.at = 0)));
    let i = tr().indexOf(F) + 1;
    (I.t > 7 && i < I.pl && t != 2 && (I.bon.over += I.pl - i), (I.pl = i));
  }
  for (let e of Fi)
    !e.out &&
      !e.fin &&
      (e.score += e.hum
        ? e.gnd && e.slide > 3.2 && e.vf > 9
          ? e.slide * e.vf * n * 0.62
          : 0
        : Math.abs(e.yr) * Math.max(0, e.vf) * n * 3.1 * (e.skill || 1));
  if (t == 1 && !xm()) {
    I.kt -= n;
    let e = Oi().filter((i) => !i.out && !i.left);
    if (e.length < 2 && I.t > 1) {
      let i = e[0];
      return (
        i === Ot && !Ot.fin && cs(Ot, "\u041F\u043E\u0431\u0435\u0434\u0430!"),
        i === F && !F.fin && cs(F, "\u041F\u043E\u0431\u0435\u0434\u0430!"),
        F.fin || cs(F, "\u041A\u043E\u043D\u0435\u0446"),
        Xl()
      );
    }
    if (I.kt <= 0) {
      I.kt = 20;
      let i = e.sort((s, r) => s.s - r.s)[0];
      i === F
        ? ((F.out = I.t), cs(F, "\u0422\u044B \u0432\u044B\u0431\u044B\u043B"))
        : I.online ||
          (Vp(i),
          e.length == 2 &&
            !F.fin &&
            e.includes(F) &&
            cs(F, "\u041F\u043E\u0431\u0435\u0434\u0430!"),
          Xl());
    }
  }
  for (let e of Qn.values()) e.car.out && !e.gone && ((e.gone = 1), Vp(e.car));
  if (
    (t == 2 &&
      !F.fin &&
      (I.left -= n) <= 0 &&
      ((I.left = 0),
      Ot && (Ot.fin = I.t),
      cs(F, "\u0412\u0440\u0435\u043C\u044F!")),
    t == 3 && !F.fin)
  ) {
    if (((I.left -= n), F.s >= (I.gate * ne.len) / 8)) {
      (I.gate++, I.gates++);
      let e = (ne.len / 8 / 21.6) * Math.pow(0.945, I.gates);
      ((I.left = Math.min(I.left + e, 32)),
        jn("+" + e.toFixed(1).replace(".", ",") + " \u0441", 1),
        am());
    }
    I.left <= 0 &&
      ((I.left = 0),
      cs(F, "\u0412\u0440\u0435\u043C\u044F \u0432\u044B\u0448\u043B\u043E"));
  }
}
function Vp(n) {
  ((n.out = n.out || I.t),
    n === Ot && vm("\u0422\u044B \u0432\u044B\u0431\u044B\u043B"),
    te.remove(n.mesh),
    jn(n.name + " \u0432\u044B\u043B\u0435\u0442\u0435\u043B", 1.6));
}
function EM() {
  if (I.paid) return I.paid;
  let n = tr().indexOf(F),
    t = I.gm,
    e = I.online ? 1.3 : [0.7, 1, 1.4][I.sk],
    i = [];
  ((H.hpc[F.id] = Math.round(F.hp)),
    n === 0 && t < 3 && I.n > 1 && Gs("win", 1),
    Gs("race", 1),
    Gs("drift", I.bon.drift),
    Gs("air", I.bon.air),
    Gs("over", I.bon.over),
    F.hp >= I.hp0 - 6 && Gs("clean", 1),
    Gs("km", Math.max(0, F.s) / 1e3));
  let s = [500, 350, 250, 180, 120, 80][n] || 60;
  (t == 0 &&
    i.push([
      n + 1 + "-\u0435 \u043C\u0435\u0441\u0442\u043E",
      s * (0.7 + I.lapsN * 0.3) * (I.n > 1 ? 1 : 0.4) * e,
    ]),
    t == 1 &&
      i.push([n + 1 + "-\u0435 \u043C\u0435\u0441\u0442\u043E", s * 1.2 * e]),
    t == 2 &&
      i.push(["\u0417\u0430\u043D\u043E\u0441\u044B", (F.score / 9) * e]),
    t == 3 &&
      i.push([
        "\u0412\u043E\u0440\u043E\u0442\u0430: " + I.gates,
        I.gates * 42,
      ]));
  let r = I.bon;
  (t != 2 &&
    r.drift > 50 &&
    i.push([
      "\u0417\u0430\u043D\u043E\u0441\u044B",
      Math.min(250, r.drift / 14),
    ]),
    r.air > 0.5 &&
      i.push([
        "\u041F\u0440\u044B\u0436\u043A\u0438",
        Math.min(200, r.air * 22),
      ]),
    r.over &&
      t < 2 &&
      i.push([
        "\u041E\u0431\u0433\u043E\u043D\u044B: " + r.over,
        Math.min(200, r.over * 15),
      ]),
    I.rec && i.push(["\u0420\u0435\u043A\u043E\u0440\u0434", 100]),
    I.day &&
      F.fin &&
      (H.dd.d !== I.day &&
        ((H.dd = { d: I.day, b: 0 }),
        i.push(["\u0413\u043E\u043D\u043A\u0430 \u0434\u043D\u044F", 400])),
      (!H.dd.b || F.fin < H.dd.b) &&
        ((H.dd.b = +F.fin.toFixed(2)), (I.dnew = 1))));
  let o = i.map(([l, c]) => [l, Math.max(5, Math.round(c / 5) * 5)]);
  if (F.id == 0) {
    let l = Math.round(o.reduce((c, h) => c + h[1], 0) * 0.03) * 5;
    l &&
      o.push([
        "\u0423\u0434\u0430\u0447\u0430 \u0411\u0430\u0440\u0441\u0430",
        l,
      ]);
  }
  let a = o.reduce((l, c) => l + c[1], 0);
  return ((H.pts += a), I.cup && CM(), fe(), (I.paid = { r: o, sum: a }));
}
function SM(n) {
  roam28(n);
  if (Xe) {
    xM(n);
    return;
  }
  (I.finB && I.t > I.finAt && (I.finB(), (I.finB = null)),
    mM(n),
    I.conf > 0 &&
      ((I.conf -= n),
      (I.cfT = (I.cfT || 0) - n) < 0 &&
        ((I.cfT = 0.03),
        jl(
          F.x + (Math.random() - 0.5) * 7,
          F.y + 4 + Math.random() * 2,
          F.z + (Math.random() - 0.5) * 7,
          F.vx * 0.9,
          F.vz * 0.9,
          0.16,
          1.6,
          4 + Math.floor(Math.random() * 9) * 0.1,
        ))),
    (I.t += n));
  let t = Math.ceil(-I.t);
  (t !== Xu &&
    t <= 3 &&
    (t > 0
      ? jn(String(t), 1)
      : I.go || jn("\u0412\u043F\u0435\u0440\u0451\u0434!", 1),
    (Xu = t)),
    I.t >= 0 && (I.go = !0),
    cM(n), Foot.step(n));
  let e = Oi();
  if (I.go) {
    F.fin && Cl(F, 0.6, F.s, n);
    for (let o of Fi)
      o.out ||
        (o.hum && !o.fin
          ? uM(n)
          : Cl(o, o.skill, Ot ? Math.max(F.s, Ot.s) : F.s, n, e));
    for (let o of e) o.soft = I.t < 5;
    for (const car of e) {
      let best = 0;
      const s0 = Math.sin(car.yaw),
        c0 = Math.cos(car.yaw);
      for (const q of e) {
        if (q === car || q.out || q.left) continue;
        const dx = q.x - car.x,
          dz = q.z - car.z,
          ahead = dx * s0 + dz * c0,
          off = Math.abs(dx * c0 - dz * s0);
        if (ahead > 3 && ahead < 19 && off < 2.3 && q.vf > 14)
          best = Math.max(best, (1 - ahead / 19) * 1.5);
      }
      car.draft = (car.draft || 0) + (Math.min(1, best) - (car.draft || 0)) * Math.min(1, n * 3);
    }
    let s = [F, ...Fi.filter((o) => !o.out)],
      r = Math.max(1, Math.ceil(n / 0.0112));
    for (let o = 0; o < r; o++) {
      for (let a of s) a.step(n / r);
      TM(s);
    }
    Props.step(n);
    bM(n);
  } else
    for (let s of [F, ...Fi]) {
      let r = s.inp;
      ((s.inp = { s: s === F ? r.s : 0, g: 0, b: 0, n: 0 }), (s.vx = s.vz = 0));
      let o = Math.max(1, Math.ceil(n / 0.0112));
      for (let a = 0; a < o; a++) (s.step(n / o), (s.vx = s.vz = 0));
      s.inp = r;
    }
  for (let s of Qn.values()) s.update(n);
  if (I.go && Qn.size)
    for (let s of Qn.values()) !s.car.left && !s.car.out && _m(F, s.car, !1);
  for (let s of [F, ...Fi]) {
    let r = I.laps * ne.len;
    (!s.fin && s.s >= r && cs(s), (!s.out || s === F) && Lp(s, n));
  }
  for (let s of Qn.values()) Lp(s.car, n);
  for (let s of [F, ...Fi]) (Ee || s === F || s.hum) && !s.out && rut(s);
  let i = Math.floor(Math.max(0, F.s) / ne.len);
  if(!I.tour && i > (F.lap || 0) && !F.fin && I.gm < 2) {
    let s = I.t - I.lapT;
    (om(s),
      (I.lapT = I.t),
      (F.lap = i),
      jn(
        I.gm == 0 && i == I.laps - 1
          ? "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439 \u043A\u0440\u0443\u0433"
          : "\u041A\u0440\u0443\u0433 " + zi(s),
        2,
      ));
  }
  for (let s of e)
    if (s.tag) {
      let r = Math.hypot(s.x - Xt.position.x, s.z - Xt.position.z);
      s.tag.visible = r > 10 && r < 75;
    }
  (eM(n), Q_(n));
  for (let s of e) q_(s, n);
  if (
    (Ot && ((Wu -= n) < 0 && Wu > -1 && pe("#m2", ""), (Ot.hit = 0)),
    F.hit &&
      (ms.hit(F.hit),
      F.hit > 3.5 && J_(F, F.hit),
      F.hit > 4 && ((xi = Math.min(1, F.hit * 0.055)), F.hit > 7 && no(25)),
      (F.hit = 0)),
    I.online)
  ) {
    ((Du -= n), Du <= 0 && ((Du = 0.1), Im()));
    for (let [s, r] of Qn)
      !r.car.left &&
        performance.now() - r.last > 9e3 &&
        ((r.car.left = !0),
        te.remove(r.car.mesh),
        jn(
          r.car.name +
            ": \u0441\u0432\u044F\u0437\u044C \u043F\u0440\u043E\u043F\u0430\u043B\u0430",
          2,
        ));
  }
  (I.resAt &&
    I.t > I.resAt &&
    (W("#res").hidden && !I.shown
      ? ((I.shown = 1), UM())
      : (I.rt = (I.rt || 0) - n) < 0 && ((I.rt = 0.6), Sm())),
    gm(n), Foot.draw(n),
    Ot && dM(n),
    (Bu -= n),
    Bu < 0 && ((Bu = 0.08), RM()),
    $l > 0 && ($l -= n) <= 0 && (W("#msg").textContent = ""));
}
function _m(n, t, e) { Solid.pair(n, t, e); }
function TM(n) {
  for (let t = 0; t < n.length; t++)
    for (let e = t + 1; e < n.length; e++) _m(n[t], n[e], !0);
}
var pe = (n, t) => {
    let e = W(n);
    e.textContent !== t && (e.textContent = t);
  },
  Gp = () => [
    [
      0,
      Zt.td
        ? "\u041C\u0430\u0448\u0438\u043D\u0430 \u0440\u0443\u043B\u0438\u0442 \u0441\u0430\u043C\u0430. \u0412\u043B\u0435\u0432\u043E \u0438 \u0432\u043F\u0440\u0430\u0432\u043E \u043C\u0435\u043D\u044F\u044E\u0442 \u043F\u043E\u043B\u043E\u0441\u0443"
        : ti
          ? (Pilot.pedal()
              ? "\u041F\u0440\u0430\u0432\u0430\u044F \u043F\u0435\u0434\u0430\u043B\u044C: \u0433\u0430\u0437. "
              : "\u0413\u0430\u0437 \u0436\u043C\u0451\u0442\u0441\u044F \u0441\u0430\u043C. ") +
            (Zt.st == 0
              ? "\u0420\u0443\u043B\u0438 \u043A\u043D\u043E\u043F\u043A\u0430\u043C\u0438 \u0441\u043B\u0435\u0432\u0430"
              : "\u0420\u0443\u043B\u0438 \u0441\u043B\u0435\u0432\u0430")
          : "\u0413\u0430\u0437: " +
            vi("g") +
            ". \u0420\u0443\u043B\u0438: " +
            vi("l") +
            " \u0438 " +
            vi("r"),
    ],
    [
      6,
      "\u0416\u0451\u043B\u0442\u0430\u044F \u043F\u043E\u043B\u043E\u0441\u043A\u0430 \u044D\u0442\u043E \u043D\u0438\u0442\u0440\u043E. " +
        (ti
          ? "\u0416\u043C\u0438 \xAB\u041D\u0438\u0442\u0440\u043E\xBB \u043D\u0430 \u043F\u0440\u044F\u043C\u043E\u0439"
          : "\u041D\u0438\u0442\u0440\u043E: " + vi("n")),
    ],
    [
      13,
      Zt.td
        ? "\xAB\u0417\u0430\u043D\u043E\u0441\xBB \u0432 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u0435 \u043A\u043E\u043F\u0438\u0442 \u043D\u0438\u0442\u0440\u043E. \u041F\u0440\u044B\u0436\u043A\u0438 \u0442\u043E\u0436\u0435"
        : "\u0422\u043E\u0440\u043C\u043E\u0437 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u0440\u0443\u043B\u0451\u043C \u0434\u0430\u0451\u0442 \u0437\u0430\u043D\u043E\u0441. \u0417\u0430\u043D\u043E\u0441 \u0438 \u043F\u0440\u044B\u0436\u043A\u0438 \u043A\u043E\u043F\u044F\u0442 \u043D\u0438\u0442\u0440\u043E",
    ],
    [
      21,
      "\u0417\u0430\u0441\u0442\u0440\u044F\u043B? \u041A\u0440\u0443\u0433\u043B\u0430\u044F \u0441\u0442\u0440\u0435\u043B\u043A\u0430 \u0432\u0435\u0440\u043D\u0451\u0442 \u043D\u0430 \u0434\u043E\u0440\u043E\u0433\u0443. \u0413\u043B\u0430\u0437 \u043C\u0435\u043D\u044F\u0435\u0442 \u0432\u0438\u0434. \u0416\u0451\u043B\u0442\u0430\u044F \u0434\u043E\u0440\u043E\u0436\u043A\u0430 \u043D\u0430 \u043A\u0430\u0440\u0442\u0435 \u044D\u0442\u043E \u0441\u0440\u0435\u0437\u043A\u0430",
    ],
  ];
function wM() {
  let n = W("#hint");
  if (H.hn >= 2 || Ot || I.t < -1.5 || F.fin || I.t > 27) {
    ((n.hidden = !0),
      I.t > 27 &&
        !I.hd &&
        !(H.hn >= 2) &&
        ((I.hd = 1), (H.hn = (H.hn | 0) + 1), fe()));
    return;
  }
  let t = Gp()
    .filter((e) => I.t >= e[0] - 1.5)
    .at(-1);
  t && ((n.hidden = I.t > t[0] + 4.4), pe("#hint", t[1]));
}
function AM() {
  let n = W("#turn");
  if (I.tour || F.fin || !I.go || Ot) {
    n.hidden = !0;
    return;
  }
  let t = ne,
    e = 0,
    i = 0,
    s = 2,
    r = Math.round((30 + Math.max(0, F.vf) * 2.6) / 4),
    o = 0,
    a = 0,
    l = 0;
  for (let d = s; d < r + 14; d++) {
    let f = t.curv[(F.i + d) % t.M];
    if (Math.abs(f) > 0.011 && (!a || Math.sign(f) == a))
      (a || ((a = Math.sign(f)), (l = d)),
        (o += f * 4),
        Math.abs(f) > e && (e = Math.abs(f)),
        (i = 0));
    else if (a && ++i > 3) break;
  }
  let c = Math.abs(o);
  if (!a || c < 0.42 || l > r || F.al) {
    n.hidden = !0;
    return;
  }
  n.hidden = !1;
  let h = c > 1.9 || e > 0.045 ? 2 : c > 1 || e > 0.03 ? 1 : 0;
  n.className = "o t" + h;
  let u = a > 0 ? -1 : 1;
  ((W("#turn svg").style.transform = `scaleX(${u})`),
    W("#tp").setAttribute(
      "d",
      [
        "M8 34C8 20 14 13 28 11",
        "M8 34C8 16 14 13 30 13",
        "M10 34V16C10 6 28 6 28 16V22",
      ][h],
    ),
    W("#th").setAttribute(
      "d",
      ["M23 4 34 10 25 18z", "M25 5 36 13 25 21z", "M20 20H36L28 32z"][h],
    ),
    pe(
      "#td",
      l * 4 < 12
        ? "\u0441\u0435\u0439\u0447\u0430\u0441"
        : Math.round((l * 4) / 10) * 10 + " \u043C",
    ));
}
function RM() {
  (wM(), AM());
  let n = tr(),
    t = I.gm;
  (document.documentElement.classList.toggle("free46", !!I.tour),pe("#pos", I.tour?"":String(n.indexOf(F) + 1)),
    pe("#of", I.tour?"":"/" + n.length),
    pe(
      "#lapw",
      I.tour ? guide28() : t == 0
        ? "\u041A\u0440\u0443\u0433 " +
            Math.min(I.laps, (F.lap || 0) + 1) +
            "/" +
            I.laps
        : Ys[t][0],
    ),
    pe(
      "#time",
      t == 2
        ? We(F.score)
        : t == 3
          ? "\u0412\u043E\u0440\u043E\u0442: " + I.gates
          : zi(Math.max(0.01, F.fin || I.t)),
    ),
    pe("#kmh", String(Math.round(Math.abs(F.vf) * 3.6))));
  pe("#gear", Pilot.label());
  {
    const a = F.aid || 0;
    a && ((I.aidN = a & 2 ? "ABS" : a & 1 ? "TCS" : "ESP"), (I.aidT = I.t + 0.35));
    pe("#aid", F.limit ? "↑" : I.t < (I.aidT || -9) ? I.aidN : "");
  }
  W("#tach").style.strokeDashoffset = (100 - 100 * Lt(F.rpm || 0.2, 0, 1)).toFixed(0);
  W("#sp").classList.toggle("red48", (F.rpm || 0) > 0.94 && Zt.gb === 1);
  {
    let r = n.indexOf(F),
      o = n[r - 1],
      a = n[r + 1],
      l = (c) => Math.max(0, Math.round(Math.abs(c.s - F.s)));
    pe(
      "#gap",
      t > 1 || F.fin || I.t < 2 || I.tour
        ? ""
        : o && !o.fin
          ? o.name +
            " \u0432\u043F\u0435\u0440\u0435\u0434\u0438: " +
            l(o) +
            " \u043C"
          : a
            ? a.name + " \u0441\u0437\u0430\u0434\u0438: " + l(a) + " \u043C"
            : "",
    );
  }
  {
    let r = Math.round(F.hp),
      o = W("#hpb");
    (pe("#hpb", r > 96 ? "" : "\u041A\u0443\u0437\u043E\u0432 " + r + "%"),
      o.classList.toggle("hot", r < 45));
  }
  (Ot &&
    (pe("#p2p", n.indexOf(Ot) + 1 + "/" + n.length),
    pe(
      "#p2l",
      t == 0
        ? "\u041A\u0440\u0443\u0433 " +
            Math.min(I.laps, Math.floor(Math.max(0, Ot.s) / ne.len) + 1) +
            "/" +
            I.laps
        : t == 2
          ? We(Ot.score)
          : Ys[t][0],
    ),
    pe("#p2k", String(Math.round(Math.abs(Ot.vf) * 3.6))),
    (W("#p2n").style.transform = `scaleX(${Ot.nitro.toFixed(3)})`)),
    (W("#nb").style.strokeDashoffset = (100 - 100 * Lt(F.nitro, 0, 1)).toFixed(0)),
    W("#nit").classList.toggle("rdy", F.nitro > 0.25),
    ti && W("#nit").style.setProperty("--n", Math.round(Lt(F.nitro, 0, 1) * 50) * 2 + "%"));
  let e = t == 1 ? I.kt : t ? I.left : 0,
    i = W("#mi");
  ((i.hidden = !t || !!F.fin || !I.go),
    t &&
      (pe(
        "#mt",
        Math.max(0, e)
          .toFixed(e < 10 ? 1 : 0)
          .replace(".", ","),
      ),
      pe(
        "#ml",
        t == 1
          ? n.filter((r) => !r.out).at(-1) === F
            ? "\u0442\u044B \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0439!"
            : "\u0434\u043E \u0432\u044B\u043B\u0435\u0442\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E"
          : "\u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C",
      ),
      i.classList.toggle(
        "hot",
        e < 6 || (t == 1 && n.filter((r) => !r.out).at(-1) === F),
      )));
  let s = I.chain * I.combo;
  (pe(
    "#dr",
    !F.fin && s > 60 && (t == 2 || s > 250)
      ? We(s) + "  \xD7" + I.combo.toFixed(1).replace(".", ",")
      : "",
  ),
    !I.tour && F.wrong > 1.2 &&
      $l <= 0 &&
      jn(
        "\u041D\u0435 \u0442\u0443\u0434\u0430! \u0420\u0430\u0437\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0439\u0441\u044F",
        1.2,
      ),
    (!ti || mapSkip++ % 3 == 0) && MM());
}
function UM() {
  ((W("#res").hidden = !1), (W("#hud").hidden = W("#h2").hidden = !0));
  let n = tr(),
    t = n.indexOf(F) + 1,
    e = I.gm,
    i = I.n < 2,
    s = EM(),
    r = I.cupR;
  ((W("#rt").textContent = r?.end
    ? r.pl < 4
      ? r.pl +
        "-\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u043A\u0443\u0431\u043A\u0435"
      : "\u041A\u0443\u0431\u043E\u043A \u043D\u0435 \u0432\u0437\u044F\u0442"
    : Ot
      ? n.indexOf(Ot) < n.indexOf(F)
        ? "\u041F\u043E\u0431\u0435\u0434\u0438\u043B \u0438\u0433\u0440\u043E\u043A 2"
        : "\u041F\u043E\u0431\u0435\u0434\u0438\u043B \u0438\u0433\u0440\u043E\u043A 1"
      : i
        ? e == 3
          ? "\u0412\u043E\u0440\u043E\u0442: " + I.gates
          : "\u0424\u0438\u043D\u0438\u0448"
        : t == 1
          ? "\u041F\u043E\u0431\u0435\u0434\u0430"
          : t + "-\u0435 \u043C\u0435\u0441\u0442\u043E"),
    (W("#rs").textContent = r
      ? r.end
        ? r.pl < 4
          ? "\u041F\u0440\u0438\u0437: " +
            rub51(r.prize) +
            "." +
            (r.map
              ? " \u041E\u0442\u043A\u0440\u044B\u0442\u0430 \u043A\u0430\u0440\u0442\u0430 \xAB" +
                r.map +
                "\xBB."
              : "")
          : "\u041D\u0443\u0436\u043D\u043E \u043C\u0435\u0441\u0442\u043E \u0432 \u043F\u0435\u0440\u0432\u043E\u0439 \u0442\u0440\u043E\u0439\u043A\u0435. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439 \u0435\u0449\u0451 \u0440\u0430\u0437."
        : "\u042D\u0442\u0430\u043F " +
          r.e +
          " \u0438\u0437 " +
          r.n +
          ". \u0412 \u043A\u0443\u0431\u043A\u0435 \u0442\u044B " +
          r.pl +
          "-\u0439, \u043E\u0447\u043A\u043E\u0432: " +
          r.my
      : (I.rec
          ? "\u041D\u043E\u0432\u044B\u0439 \u0440\u0435\u043A\u043E\u0440\u0434! "
          : "") +
        (e == 0
          ? "\u0412\u0440\u0435\u043C\u044F " + zi(F.fin)
          : e == 2
            ? "\u041E\u0447\u043A\u0438 \u0437\u0430 \u0437\u0430\u043D\u043E\u0441\u044B: " +
              We(F.score)
            : e == 3
              ? "\u041F\u0440\u043E\u0435\u0445\u0430\u043B " +
                We(Math.max(0, F.s)) +
                " \u043C"
              : "\u041F\u0440\u043E\u0434\u0435\u0440\u0436\u0430\u043B\u0441\u044F " +
                zi(F.fin)) +
        (I.gnew
          ? ". \u041F\u0440\u0438\u0437\u0440\u0430\u043A \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D"
          : "")),
    (W("#again").textContent = I.day
      ? "\u0422\u0430\u0431\u043B\u0438\u0446\u0430 \u0434\u043D\u044F"
      : r
        ? r.end
          ? "\u041A \u043A\u0430\u0440\u044C\u0435\u0440\u0435"
          : "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u044D\u0442\u0430\u043F"
        : I.online
          ? "\u0415\u0449\u0451 \u0437\u0430\u0435\u0437\u0434"
          : "\u0415\u0449\u0451 \u0440\u0430\u0437"));
  let o = W("#rw");
  o.replaceChildren();
  let a = (c, h, u) => {
    let d = ee("div", u);
    (d.append(ee("span", 0, c), ee("em", 0, h)), o.append(d));
  };
  for (let [c, h] of s.r) a(c, "+" + rub51(h));
  for (let c of I.tasks)
    a(
      "\u0417\u0430\u0434\u0430\u043D\u0438\u0435: " + c,
      "\u0433\u043E\u0442\u043E\u0432\u043E",
    );
  (F.hp < 95 &&
    a(
      "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043C\u0430\u0448\u0438\u043D\u044B",
      Math.round(F.hp) + "%",
    ),
    a(
      "Баланс: " +
        rub51(H.pts),
      "+" + rub51(s.sum),
      "tot",
    ));
  let l = W("#med");
  ((l.hidden = i || t > 3 || !!Ot),
    (l.className = "d m" + t),
    (l.textContent = t),
    (W("#rpy").hidden = !I.finBuf),
    Sm());
}
W("#rpy").onclick = gM;
W("#rpb").onclick = mm;
function CM() {
  let n = H.cup.cur;
  if (!n) return;
  let t = ro[n.c];
  (tr().forEach((a, l) => {
    let c = a === F ? "me" : a.name;
    n.p[c] = (n.p[c] || 0) + (O_[l] || 1);
  }),
    n.e++);
  let i = Object.entries(n.p).sort(
      (a, l) => l[1] - a[1] || (a[0] == "me" ? -1 : 1),
    ),
    s = i.findIndex((a) => a[0] == "me") + 1,
    r = n.e >= t.e.length,
    o = { e: n.e, n: t.e.length, pl: s, my: n.p.me, end: r };
  if (r) {
    let a = H.cup.done.includes(n.c);
    (s < 4 &&
      ((o.prize =
        Math.round((t.p * [1, 0.6, 0.35][s - 1] * (a ? 0.3 : 1)) / 10) * 10),
      (H.pts += o.prize),
      a || (H.cup.done.push(n.c), Fe[n.c + 2] && (o.map = Fe[n.c + 2].name))),
      (H.cup.cur = null));
  }
  I.cupR = o;
}
function ec() {
  let n = Zl().d,
    t = [...(n + "g")].reduce((e, i) => (e * 33 + i.charCodeAt(0)) >>> 0, 11);
  return { d: n, track: t % Fe.length, wx: (t >>> 5) % 4 };
}
H.pid = /^[A-Z0-9]{10}$/.test(H.pid || "") ? H.pid : Vs(10);
(!H.dd || typeof H.dd != "object") && (H.dd = {});
function HM() {
  let n = ec();
  (Ql(),
    Zt.st == 3 && na(),
    Qs({ track: n.track, gm: 0, laps: 1, wx: n.wx, sk: 1, cup: 0, day: n.d }));
}
var us = new Map();
function Wl() {
  let n = W("#lbl"),
    t = ec(),
    e = H.dd.d === t.d ? H.dd.b : 0,
    i = [...us.values()];
  (e && !us.has(H.pid) && i.push({ nm: xs(H.name), t: e, me: 1 }),
    i.sort((s, r) => s.t - r.t),
    n.replaceChildren(),
    i.slice(0, 15).forEach((s, r) => {
      let o = ee("li", s.me ? "me" : "");
      (o.append(
        ee("b", 0, r + 1),
        ee("span", 0, s.nm + (s.me ? " (\u0442\u044B)" : "")),
        ee("em", 0, zi(s.t)),
      ),
        n.append(o));
    }),
    pe(
      "#lbs",
      /claude/.test(location.hostname)
        ? "\u041E\u0431\u0449\u0430\u044F \u0442\u0430\u0431\u043B\u0438\u0446\u0430 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u0438\u0433\u0440\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u0438\u043B\u0438 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430. \u0417\u0434\u0435\u0441\u044C \u0432\u0438\u0434\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0442\u0432\u043E\u0451 \u0432\u0440\u0435\u043C\u044F."
        : ce.ok
          ? i.length
            ? ""
            : "\u0421\u0435\u0433\u043E\u0434\u043D\u044F \u0435\u0449\u0451 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u043F\u0440\u043E\u0435\u0445\u0430\u043B. \u0411\u0443\u0434\u044C \u043F\u0435\u0440\u0432\u044B\u043C!"
          : "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u044E\u0441\u044C \u043A \u0442\u0430\u0431\u043B\u0438\u0446\u0435\u2026",
    ),
    (W("#lbp").hidden = !e || !ce.ok || us.get(H.pid)?.t <= e),
    pe(
      "#lbi",
      Fe[t.track].name +
        ", 1 \u043A\u0440\u0443\u0433, \u043F\u043E\u0433\u043E\u0434\u0430: " +
        ql[t.wx].toLowerCase() +
        (e
          ? ". \u0422\u0432\u043E\u0451 \u0432\u0440\u0435\u043C\u044F " + zi(e)
          : ". \u041D\u0430\u0433\u0440\u0430\u0434\u0430 \u0437\u0430 \u043F\u0435\u0440\u0432\u044B\u0439 \u0437\u0430\u0435\u0437\u0434 400"),
    ));
}
function Mm() {
  us = new Map();
  let n = ec();
  (En("lbd"),
    Wl(),
    /claude/.test(location.hostname) ||
      ce.lbOpen(n.d, (t, e) => {
        if (
          !/^[A-Z0-9]{10}$/.test(t) ||
          !e ||
          typeof e.t != "number" ||
          !(e.t > 45 && e.t < 900) ||
          (us.size > 300 && !us.has(t))
        )
          return;
        let i = us.get(t);
        ((!i || e.t < i.t) &&
          us.set(t, { nm: xs(e.nm), t: e.t, me: t === H.pid }),
          W("#lbd").hidden || Wl());
      }));
}
W("#lbb").onclick = Mm;
W("#lbg").onclick = () => {
  ys(H.car) && HM();
};
W("#lbp").onclick = () => {
  (ce.lbSend(H.pid, { nm: xs(H.name), t: H.dd.b }), setTimeout(Wl, 400));
};
function bm() {
  let n = H.cup.cur;
  if (!n) return;
  let t = ro[n.c],
    [e, i, s, r] = t.e[n.e];
  (Ql(),
    Zt.st == 3 && na(),
    Qs({ track: e, gm: i, laps: s, wx: r, sk: t.d, cup: 1 }));
}
function Em() {
  let n = W("#cl");
  n.replaceChildren();
  let t = H.cup.cur;
  ro.forEach((i, s) => {
    let r = s <= H.cup.done.length,
      o = H.cup.done.includes(s),
      a = ee("div", "up"),
      l = ee("div", "mid"),
      c = t && t.c == s;
    l.append(
      ee("div", "d", i.n),
      ee(
        "p",
        0,
        r
          ? c
            ? "\u042D\u0442\u0430\u043F " +
              (t.e + 1) +
              " \u0438\u0437 " +
              i.e.length +
              ": " +
              Fe[i.e[t.e][0]].name +
              ", " +
              Ys[i.e[t.e][1]][0].toLowerCase() +
              (i.e[t.e][3] ? ", " + ql[i.e[t.e][3]].toLowerCase() : "") +
              ". \u041E\u0447\u043A\u043E\u0432: " +
              (t.p.me || 0)
            : "\u042D\u0442\u0430\u043F\u043E\u0432: " +
              i.e.length +
              ". \u041F\u0440\u0438\u0437 " +
              rub51(i.p) +
              (o
                ? ". \u0412\u0437\u044F\u0442"
                : qp(s + 2) && Fe[s + 2]
                  ? ". \u041E\u0442\u043A\u0440\u043E\u0435\u0442 \xAB" +
                    Fe[s + 2].name +
                    "\xBB"
                  : "")
          : "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u043E\u0437\u044C\u043C\u0438 \u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u043A\u0443\u0431\u043E\u043A",
      ),
    );
    let h = ee(
      "button",
      "buy",
      c
        ? "\u0414\u0430\u043B\u044C\u0448\u0435"
        : o
          ? "\u0415\u0449\u0451 \u0440\u0430\u0437"
          : "\u041D\u0430\u0447\u0430\u0442\u044C",
    );
    ((h.disabled = !r || !ys(H.car)),
      (h.onclick = () => {
        (c || (H.cup.cur = { c: s, e: 0, p: {} }), fe(), bm());
      }),
      a.append(l, h),
      n.append(a));
  });
  let e = W("#dl");
  e.replaceChildren();
  for (let i of Zl().t) {
    let s = ee("div", "up"),
      r = ee("div", "mid"),
      o = ee("div", "pip");
    r.append(ee("div", "d", Zr[i.k][1]), o);
    let a = ee("i", "f");
    ((a.style.cssText = `flex:none;width:${(i.p / i.g) * 100}%`),
      o.append(a),
      (o.style.background = "var(--line)"),
      (o.style.gap = 0),
      r.append(
        ee(
          "p",
          0,
          (i.ok
            ? "\u0413\u043E\u0442\u043E\u0432\u043E"
            : We(Math.floor(i.p)) + " \u0438\u0437 " + We(i.g)) +
            ". \u041D\u0430\u0433\u0440\u0430\u0434\u0430 " +
            i.r,
        ),
      ),
      s.append(r),
      e.append(s));
  }
}
function Sm() {
  let n = W("#rl"),
    t = I.gm;
  ((n.hidden = I.n < 2),
    n.replaceChildren(),
    tr().forEach((e, i) => {
      let s = ee("li", e === F ? "me" : ""),
        r = ee("i");
      ((r.style.background = e.color),
        s.append(
          ee("b", 0, i + 1),
          r,
          ee("span", 0, e.name),
          ee(
            "em",
            0,
            t == 2
              ? We(e.score)
              : t == 3
                ? We(Math.max(0, e.s)) + " \u043C"
                : t == 1
                  ? e.out
                    ? "\u0432\u044B\u043B\u0435\u0442\u0435\u043B " + zi(e.out)
                    : e.left
                      ? "\u0432\u044B\u0448\u0435\u043B"
                      : "\u0432 \u0438\u0433\u0440\u0435"
                  : e.fin
                    ? zi(e.fin)
                    : e.left
                      ? "\u0432\u044B\u0448\u0435\u043B"
                      : "\u0435\u0434\u0435\u0442",
          ),
        ),
        n.append(s));
    }));
}
function sa() {
  if (en != "race" || !I || !W("#res").hidden) return;
  let n = W("#pause").hidden;W("#wmo").hidden = !I.tour;
  ((W("#pause").hidden = !n),
    (fs = n && !I.online),
    cancelDrive59(),
    (W("#pn").textContent = I.online
      ? "\u041E\u043D\u043B\u0430\u0439\u043D-\u0433\u043E\u043D\u043A\u0430 \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0435\u0442\u0441\u044F, \u043F\u043E\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u043E \u043C\u0435\u043D\u044E."
      : ""),
    (W("#prs").hidden = I.online));
}
W("#pz").onclick = sa;
W("#pc").onclick = sa;
W("#prs").onclick = () => heavy(() => Qs(ju));
W("#px").onclick = W("#rx").onclick = () => {
  (ce.leave(), (Dt = null), Jl());
};
W("#again").onclick = () => {
  if (I.online) {
    let n = ff;
    (Ku(), n.pub ? Um(n.drag) : nc(n.code, n.owner));
  } else
    I.cup
      ? H.cup.cur
        ? bm()
        : (Jl(), Em(), En("car"))
      : I.day
        ? (Jl(), Mm())
        : heavy(() => Qs(ju));
};
function En(n) {
  if(n&&en==="race")cancelDrive59();
  n !== "garage" && document.body.classList.contains("spray") && Spray.show(0);
  if(n!=="garage"&&inspection29)inspect29(false);
  W("#showTools").hidden = W("#quickPaint").hidden = n !== "garage";
  W("#hub").hidden = W("#carbar").hidden = n !== "menu";
  if (en === "menu") document.body.classList.toggle("studio", n === "garage");
  ((W("#logo").hidden = n != "menu"),
    Ae(".scr").forEach((t) => (t.hidden = t.id !== n)),
    n && (W("#hud").hidden = !0));
}
function Jl() {
  let n = !!Ot;
  Foot.reset();
  (Ku(),
    n && (js(), yi()),
    qu(H.track) || (H.track = 0),
    (en = "menu"),
    (W("#res").hidden = !0),
    (W("#pause").hidden = !0),
    oo(H.track),
    Gi(),
    En("menu"),
    ln());
}
// карточка игрока в меню: имя, ступень карьеры, игровой номер
function me35() {
  const d = H.cup.done.length,
    nm = H.name || "Гонщик";
  pe("#av35", nm.slice(0, 1).toUpperCase());
  pe("#nm35", nm);
  pe("#lv35", "Ступень " + (d + 1) + " из " + ro.length);
  pe("#id35", "ID " + String(H.pid || "").slice(0, 6).toUpperCase());
  W("#xp35").style.width = Math.max(4, (d / ro.length) * 100) + "%";
  pe("#cp35", powerText(mine()));
}
const powerText = (C) => {
  const r = rating(C);
  return "класс " + classOf(r) + " " + r;
};
function ln() {
  Ae("#quickPaint button").forEach((b, i) =>
    b.setAttribute("aria-pressed", String(b.className === "any" ? !!H.pt?.[H.car]?.b : H.color === i - 1 && !H.pt?.[H.car]?.b)),
  );
  let n = mine();
  me35();
  (pe("#cn", n.name), pe("#cd", n.note), pe("#pk", Qe[H.car].perk + ". Привод " + DRIVES[DRIVE[H.car]]));
  {
    let i = ys(H.car),
      s = W("#go"),
      r = Qe[H.car].cost;
    ((s.textContent = i
      ? "Начать заезд"
      : H.pts >= r
        ? "\u041A\u0443\u043F\u0438\u0442\u044C \u0437\u0430 " + rub51(r)
        : "\u041D\u0443\u0436\u043D\u043E " + rub51(r)),
      (s.disabled = !i && H.pts < r),
      pe(
        "#cc",
        "" +
          (ORD.indexOf(H.car) + 1) +
          " \u0438\u0437 " +
          Qe.length +
          (i || H.pts >= r
            ? ""
            : ". Не хватает: " +
              rub51(r - H.pts)),
      ));
  }
  let t = [
    (n.top - 34) / 22,
    (n.acc * (1 + n.tu * 0.7) - 10) / 18,
    (n.grip - 6) / 5.4,
    (n.off - 0.5) / 0.5,
  ];
  (Ae(".pts").forEach((i) => (i.textContent = rub51(H.pts))),
    Ae("#mds button").forEach((i, s) =>
      i.setAttribute("aria-pressed", s == H.gm),
    ),
    (W("#laps").hidden = H.gm != 0),
    (W("#skl").hidden = H.gm == 3),
    Ae("#two button").forEach((i, s) =>
      i.setAttribute("aria-pressed", s == H.two),
    ),
    Ae("#wxs button").forEach((i, s) =>
      i.setAttribute("aria-pressed", s == H.wx),
    ),
    Ae("#trs button").forEach((i, s) => i.classList.toggle("lk", !qu(s))),
    pe(
      "#twn",
      H.two
        ? (ti
            ? "\u042D\u043A\u0440\u0430\u043D \u0434\u0435\u043B\u0438\u0442\u0441\u044F \u043F\u043E\u043F\u043E\u043B\u0430\u043C: \u043B\u0435\u0432\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u0442\u0432\u043E\u044F, \u043F\u0440\u0430\u0432\u0430\u044F \u0434\u0440\u0443\u0433\u0430."
            : "\u041F\u0435\u0440\u0432\u044B\u0439: WASD \u0438 \u043B\u0435\u0432\u044B\u0439 Shift. \u0412\u0442\u043E\u0440\u043E\u0439: \u0441\u0442\u0440\u0435\u043B\u043A\u0438 \u0438 Enter \u0438\u043B\u0438 \u0433\u0435\u0439\u043C\u043F\u0430\u0434.") +
            (H.gm == 3
              ? " \u0414\u043B\u044F \xAB\u0423\u0441\u043F\u0435\u0439\xBB \u0432\u0434\u0432\u043E\u0451\u043C \u0431\u0443\u0434\u0435\u0442 \u0433\u043E\u043D\u043A\u0430."
              : "")
        : "",
    ));
  {
    let i = Zl().t.filter((s) => s.ok).length;
    pe(
      "#crn",
      H.cup.done.length +
        " \u0438\u0437 " +
        ro.length +
        " \u043A\u0443\u0431\u043A\u043E\u0432, \u0437\u0430\u0434\u0430\u043D\u0438\u044F " +
        i +
        "/3",
    );
  }
  if (W("#sua").dataset.t !== String(H.track)) {
    W("#sua").dataset.t = H.track;
    W("#sua").innerHTML = trackArt(H.track);
  }
  W("#crb").style.width = (H.cup.done.length / ro.length) * 100 + "%";
  {
    const k = classOf(rating(n)),
      b = W("#cls");
    b.textContent = k + " " + rating(n);
    b.className = "d k" + k;
  }
  (pe("#mdn", Ys[H.gm][1]),
    pe(
      "#sum",
      Fe[H.track].name +
        " \xB7 " +
        Ys[H.gm][0].toLowerCase() +
        (H.gm == 0
          ? " \xB7 \u043A\u0440\u0443\u0433\u043E\u0432 " + H.laps
          : "") +
        (H.wx ? " \xB7 " + ql[H.wx].toLowerCase() : "") +
        (H.two ? " \xB7 \u0432\u0434\u0432\u043E\u0451\u043C" : ""),
    ),
    Tm(),
    Ae("#stats u").forEach(
      (i, s) => (i.style.transform = `scaleX(${Lt(t[s], 0.1, 1)})`),
    ),
    Ae("#cols button").forEach((i, s) =>
      i.setAttribute("aria-pressed", s == H.color),
    ),
    Ae("#trs button").forEach((i, s) =>
      i.setAttribute("aria-pressed", s == H.track),
    ),
    Ae("#laps button").forEach((i) =>
      i.setAttribute("aria-pressed", +i.dataset.v == H.laps),
    ),
    Ae("#skl button").forEach((i) =>
      i.setAttribute("aria-pressed", +i.dataset.v == H.skill),
    ));
  let e =
    H.best[H.gm ? ["", "k", "d", "t"][H.gm] + H.track : H.track + "-" + H.laps];
  pe(
    "#bst",
    Fe[H.track].note +
      (e
        ? ". \u0420\u0435\u043A\u043E\u0440\u0434: " +
          (H.gm == 0 ? zi(e) : We(e) + (H.gm == 3 ? " \u043C" : ""))
        : ""),
  );
}
Ys.forEach((n, t) => {
  let e = ee("button", 0, n[0]);
  e.prepend(icon(["flag", "out", "drift", "clock"][t]));
  ((e.onclick = () => {
    ((H.gm = t), fe(), ln());
  }),
    W("#mds").append(e));
});
// обновить после выбора детали: в гараже витрина, в поездке сама машина
const seen = (same) => (Tune.on ? Tune.draw(same) : (same || Gi(), ln()));
function PM(into) {
  const box = into || W("#gl"),
    own = ys(H.car),
    now = to(H.car),
    base = mine(H.car, now);
  box.replaceChildren();
  box.append(ee("p", "sub pw", "Сейчас: " + powerText(base)));
  Tp.forEach(([name, about], k) => {
    const lv = now[k],
      full = lv > 4,
      cost = full ? 0 : upCost(k, lv),
      locked = k === 4 && now[0] < 2,
      row = ee("div", "up"),
      mid = ee("div", "mid"),
      pips = ee("div", "pip");
    let gain = "";
    if (!full) {
      const next = now.slice();
      next[k]++;
      gain = " · +" + (rating(mine(H.car, next)) - rating(base));
    }
    mid.append(
      ee("div", "d", name),
      ee("p", 0, about),
      ee("p", "stg", STAGES[lv] + gain),
      pips,
    );
    for (let c = 0; c < 5; c++) pips.append(ee("i", c < lv ? "f" : ""));
    const b = ee("button", "buy", full ? "Макс" : locked ? "Мотор 2" : rub51(cost));
    b.disabled = !own || full || locked || H.pts < cost;
    b.setAttribute(
      "aria-label",
      full ? name + ": максимум" : "Улучшить: " + name + " за " + cost,
    );
    b.onclick = () => {
      const c = to(H.car);
      if (c[k] > 4 || H.pts < upCost(k, c[k])) return;
      H.pts -= upCost(k, c[k]);
      c[k]++;
      H.up[H.car] = c;
      (fe(), no(20), Tune.on ? Tune.draw() : ln());
    };
    row.append(picBox(partPic(k)), mid, b);
    box.append(row);
  });
}
// Примерка: деталь видно на машине до покупки.
let trying = null;
const wornLook = () => {
  const v = eo(H.car);
  trying && (v[trying.h] = trying.f);
  return v;
};
function dropTrying() {
  if (!trying) return;
  trying = null;
  Gi();
}
const LOOK_TABS = [
  [5, 6, 7, 8, 9, 17, 18, 19, 10, 15, 14, 2, 24],
  [4, 1, 16, 0, 13, 25, 20, 12, 23, 11, 3, 21, 22],
];
function shopRows(box, tab) {
  const own = ys(H.car),
    v = eo(H.car),
    bought = H.lk[H.car]?.o || {};
  box.replaceChildren();
  for (const h of LOOK_TABS[tab]) {
    const [name, items, cost] = Au[h];
    const studio = Hero.ready(H.car);
    if (!studio && H.car === 2 && (h === 17 || h === 18 || h === 19 || h === 24 || (h > 4 && h < 10) || h === 14 || h === 15)) continue;
    if (studio ? h === 2 || (h === 5 && Hero.sty(H.car).length < 2) || (h === 19 && Hero.body(H.car, v) === 6) : h === 5 && !bodyFits(H.car, 1)) continue;
    box.append(ee("h3", 0, name));
    const cards = studio && Hero.cards(H.car) && PIC51.has(h), seg = ee("div", cards ? "engs" : "seg");
    items.forEach((label, f) => {
      if (studio && h === 5 && !Hero.sty(H.car).includes(f)) return;
      const has = !f || bought[h + "_" + f],
        b = ee("button", cards ? "eng" : 0, cards ? "" : label);
      if (cards) b.append(lookPic(h, f, v), ee("b", 0, label), ee("span", has ? "have" : H.pts < cost ? "poor" : "cost", v[h] === f ? "Стоит" : has ? "Поставить" : rub51(cost)));
      else has || b.append(ee("small", 0, rub51(cost)));
      const dye = { 3: Ru, 16: STICK, 20: CALIP, 21: FLAMES, 22: SMOKE, 25: RIMGLOW }[h]?.[f];
      dye && (f || h > 16) && (b.style.boxShadow = "inset 0 -5px " + dye);
      const shown = trying?.h === h ? trying.f === f : v[h] === f;
      b.setAttribute("aria-pressed", String(shown));
      cards && shown && b.classList.add("on");
      b.disabled = !own;
      b.onclick = () => {
        if (has) {
          v[h] = f;
          H.lk[H.car] = { v, o: bought };
          trying = null;
          fe();
        } else trying = { h, f };
        const angle = Lu;
        Tune.on ? Tune.draw() : (Gi(), (Lu = angle), ln());
      };
      seg.append(b);
    });
    box.append(seg);
    if (trying?.h === h) {
      const b = ee(
        "button",
        "big y",
        H.pts >= cost
          ? "Купить «" + items[trying.f] + "» за " + rub51(cost)
          : "Не хватает: " + rub51(cost - H.pts),
      );
      b.style.flex = "none";
      b.disabled = H.pts < cost;
      b.onclick = () => {
        const t = trying;
        if (!t || H.pts < cost) return;
        H.pts -= cost;
        const look = eo(H.car);
        look[t.h] = t.f;
        H.lk[H.car] = { v: look, o: { ...bought, [t.h + "_" + t.f]: 1 } };
        trying = null;
        (fe(), no(30), seen(1));
      };
      box.append(b);
      setTimeout(() => b.scrollIntoView({ block: "nearest" }), 0);
    }
  }
}
for (let [n, t] of [
  ["#two", "two"],
  ["#wxs", "wx"],
])
  Ae(n + " button").forEach(
    (e, i) =>
      (e.onclick = () => {
        ((H[t] = i), fe(), ln());
      }),
  );
W("#crr").onclick = () => {
  (Em(), En("car"));
};
var uf = () => {
  (Ae("#vol button").forEach((n, t) =>
    n.setAttribute("aria-pressed", t == H.vol),
  ),
    Ae("#gho button").forEach((n, t) =>
      n.setAttribute("aria-pressed", t == H.ghon),
    ));
};
Ae("#vol button").forEach(
  (n, t) =>
    (n.onclick = () => {
      ((H.vol = ms.vol = t), fe(), t && ms.start(), uf());
    }),
);
Ae("#gho button").forEach(
  (n, t) =>
    (n.onclick = () => {
      ((H.ghon = t), fe(), uf());
    }),
);
uf();
var kl = 0;
Ae("#gtb button").forEach(
  (n, t) =>
    (n.onclick = () => {
      ((kl = t), dropTrying(), Tm());
    }),
);
function Tm() {
  let n = ys(H.car);
  (pe("#gn", Qe[H.car].name),
    (W("#gw").hidden = n),
    Ae("#gtb button").forEach((a, l) =>
      a.setAttribute("aria-pressed", l == kl),
    ),
    (W("#gl").hidden = kl != 0),
    (W("#vl").hidden = kl == 0),
    kl == 0 && !W("#garage").hidden && PM());
  W("#diag27").hidden=!n;
  pe("#body27","Кузов "+Math.round(Yo(H.car))+"% · "+We(horses(H.car,engNo(H.car)))+" л. с.");
  let t = Yo(H.car),
    e = Math.max(20, Math.round(((100 - t) * 3.5) / 10) * 10 * (Qe[H.car].id === 6 ? 0.5 : 1)),
    i = W("#rep");
  ((i.hidden = t > 95 || !n),
    (i.textContent =
      "\u041F\u043E\u0447\u0438\u043D\u0438\u0442\u044C \u0437\u0430 " +
      rub51(e) +
      " (\u043A\u0443\u0437\u043E\u0432 " +
      Math.round(t) +
      "%)"),
    (i.disabled = H.pts < e),
    (i.onclick = () => {
      H.pts < e ||
        ((H.pts -= e), (H.hpc[H.car] = 100), fe(), no(30), Gi(), ln());
    }));
  if (W("#garage").hidden) return;
  kl === 1 ? engineRows(W("#vl")) : kl && shopRows(W("#vl"), kl - 2);
}
W("#menu").addEventListener(
  "scroll",
  (n) => {
    W("#logo").style.visibility =
      n.target.scrollTop > 4 &&
      document.documentElement.classList.contains("wide")
        ? "hidden"
        : "";
  },
  { passive: !0 },
);
W("#su").onclick = () => {
  (ln(), En("setup"));
};
W("#try27").onclick=()=>{dropTrying();En("menu");W("#tour27").click()};
W("#traffic44").checked=H.traffic44!==false;
W("#traffic44").onchange=e=>{H.traffic44=e.target.checked;fe()};
function cityStart44(){
  Qs({tour:true,track:0,gm:0,laps:1});
  let s=ne.city44;if(!s)return;
  const x=s.x+Math.sin(s.a)*66,z=s.z+Math.cos(s.a)*66;
  Roam.begin({t:0,x,z,a:s.a+Math.PI,v:H.roam?.v,k:H.roam?.k});
}
{
 const more=W("#more45"), primary=["big48","ord46","su","gar","on"];
 function showExtras(open){
 for(const btn of W("#nav35").children)if(btn!==more)btn.hidden=primary.includes(btn.id)===open;
 more.querySelector("b").textContent=open?"Назад":"Ещё";more.setAttribute("aria-expanded",String(open));W("#nav35").scrollTop=0
 }
 more.onclick=()=>showExtras(more.getAttribute("aria-expanded")!=="true");
 W("#town45").onclick=()=>W("#city44").click();
 showExtras(false);
}
W("#city44").onclick=()=>{Ql();if(!ys(H.car)){H.car=H.own[0];fe()}heavy(cityStart44)};
W("#big48").onclick=W("#bigs48").onclick=()=>{Ql();if(!ys(H.car)){H.car=H.own[0];fe()}heavy(()=>{Qs({tour:true,track:-1,gm:0,laps:1});Roam.begin()})};
W("#tour27").onclick=()=>{Ql();if(!ys(H.car)){H.car=H.own[0];fe()}heavy(()=>{Qs({tour:true,gm:0,laps:1});Roam.begin()})};
W("#sgo").onclick = () => W("#go").onclick();
var wm = () =>
  Ae("#gq button").forEach((n, t) => n.setAttribute("aria-pressed", t == H.gq));
Ae("#gq button").forEach(
  (n, t) =>
    (n.onclick = () => {
      ((H.gq = t),
        t || delete H.aq,
        fe(),
        Bm(Qp()),
        wm(),
        df(),
        en == "menu" && (oo(H.track), Gi()));
    }),
);
wm();
H.fps = H.fps ? 1 : 0;
W("#fps").hidden = !H.fps;
var Am = () =>
  Ae("#fpb button").forEach((n, t) =>
    n.setAttribute("aria-pressed", t == H.fps),
  );
Ae("#fpb button").forEach(
  (n, t) =>
    (n.onclick = () => {
      ((H.fps = t), (W("#fps").hidden = !t), fe(), Am());
    }),
);
Am();
W("#dayb").onclick = () => W("#lbb").onclick();
let setTab = 0;
const showSet = () => {
  Ae("#stb button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === setTab)));
  Ae("#ctl .set").forEach((b, i) => (b.hidden = i !== setTab));
};
Ae("#stb button").forEach((b, i) => (b.onclick = () => ((setTab = i), showSet(), (W("#ctl").scrollTop = 0))));
showSet();
// Отклик на нажатия.
document.addEventListener("pointerdown", (ev) => {
  const b = ev.target.closest?.("button");
  b && !b.disabled && en === "menu" && ms.tap(b.matches("#go,#sgo,.y,.buy"));
});
W("#gar").onclick = () => {
  (En("garage"), ln());
};
W("#g1").onclick = () => W("#cp").onclick();
W("#g2").onclick = () => W("#cx").onclick();
Xr.forEach((n, t) => {
  let e = ee("button");
  (e.style.setProperty("--c", n),
    e.setAttribute("aria-label", "\u0426\u0432\u0435\u0442 " + (t + 1)),
    (e.onclick = () => {
      ((H.color = t), Spray.clear(H.car), fe(), Gi(), ln());
    }),
    W("#cols").append(e));
});
function icon(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  s.setAttribute("class", "ic");
  s.setAttribute("aria-hidden", "true");
  u.setAttribute("href", "#i-" + name);
  s.append(u);
  return s;
}
// Картинка трассы: её небо, земля, горы и настоящая форма круга.
function trackArt(n) {
  const T = Fe[n],
    rgb = (c, k = 1) => `rgb(${c.map((v) => (v * k) | 0).join()})`,
    P = T.pts.map(([x, y]) => [100 + x * 0.115, 52 + y * 0.115]),
    M = P.length,
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => v.toFixed(1));
  let d = "M" + mid(P[M - 1], P[0]);
  for (let i = 0; i < M; i++)
    d += "Q" + P[i].map((v) => v.toFixed(1)) + " " + mid(P[i], P[(i + 1) % M]);
  const rnd = Bn(T.seed);
  const ridge = (base, amp) => {
    let s = "M0 100";
    for (let x = 0; x <= 200; x += 12.5) s += "L" + x + " " + (base - rnd() * amp).toFixed(1);
    return s + "L200 100Z";
  };
  return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk${n}" x2="0" y2="1"><stop stop-color="${T.sky[0]}"/><stop offset=".75" stop-color="${T.sky[1]}"/></linearGradient></defs><path fill="url(#sk${n})" d="M0 0H200V100H0z"/><path fill="${rgb(T.rock, T.night ? 0.35 : 0.85)}" d="${ridge(58, 30)}"/><path fill="${rgb(T.low, T.night ? 0.4 : 0.9)}" d="${ridge(80, 16)}"/><path d="${d}Z" fill="none" stroke="#0009" stroke-width="8" stroke-linejoin="round"/><path d="${d}Z" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="5" fill="#ffc24d" stroke="#0008"/></svg>`;
}
Fe.forEach((n, t) => {
  let e = ee("button");
  e.innerHTML = trackArt(t);
  e.append(ee("span", 0, n.name));
  ((e.onclick = () => {
    if (!qu(t)) {
      pe(
        "#bst",
        "\xAB" +
          n.name +
          "\xBB \u043E\u0442\u043A\u0440\u043E\u0435\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u0432\u043E\u0437\u044C\u043C\u0451\u0448\u044C \xAB" +
          qp(t) +
          "\xBB \u0432 \u043A\u0430\u0440\u044C\u0435\u0440\u0435.",
      );
      return;
    }
    H.track != t &&
      ((H.track = t),
      fe(),
      ln(),
      e.classList.add("ld"),
      setTimeout(() => {
        (oo(t), Gi(), e.classList.remove("ld"));
      }, 30));
  }),
    W("#trs").append(e));
});
Ae("#laps button").forEach(
  (n) =>
    (n.onclick = () => {
      ((H.laps = +n.dataset.v), fe(), ln());
    }),
);
Ae("#skl button").forEach(
  (n) =>
    (n.onclick = () => {
      ((H.skill = +n.dataset.v), fe(), ln());
    }),
);
var Rm = (n) => () => {
  trying = null;
  ((H.car = ORD[(ORD.indexOf(H.car) + n + Qe.length) % Qe.length]), fe(), Gi(), ln());
};
W("#cp").onclick = Rm(-1);
W("#cx").onclick = Rm(1);
W("#go").onclick = () => {
  (Ql(), Zt.st == 3 && na());
  let n = Qe[H.car];
  if (ti && !H.steer23 && ys(H.car)) return void (W("#cst").hidden = !1);
  if (ys(H.car)) return heavy(Qs);
  buyCar();
};
function buyCar() {
  const c = Qe[H.car];
  !ys(H.car) && H.pts >= c.cost && ((H.pts -= c.cost), H.own.push(H.car), fe(), no(40), ln());
}
Ae("#cst [data-v]").forEach((b) => {
  b.onclick = () => {
    Zt.st = +b.dataset.v;
    H.steer23 = 1;
    (fe(), js(), lo());
    W("#cst").hidden = !0;
    Zt.st == 3 && na();
    en === "menu" && heavy(Qs);
  };
});
W("#pst").onclick = () => (W("#cst").hidden = !1);
W("#on").onclick = () => {
  (Ql(),
    Zt.st == 3 && na(),
    ys(H.car) || ((H.car = bestCar()), fe(), Gi(), ln()),
    En("online"),
    (W("#nm").value = H.name),
    (W("#oe").textContent = ""),
    Pals.open());
};
Ae(".back").forEach(
  (n) =>
    (n.onclick = () => {
      (ce.leave(), (Dt = null), dropTrying(), En("menu"), ln());
    }),
);
var ce = new Pl(),
  Dt = null,
  ff = null,
  xs = (n) =>
    String(n ?? "")
      .replace(/[^\p{L}\p{N} _.-]/gu, "")
      .trim()
      .slice(0, 14) || "\u0413\u043E\u043D\u0449\u0438\u043A";
W("#nm").oninput = (n) => {
  ((H.name =
    xs(n.target.value) == "\u0413\u043E\u043D\u0449\u0438\u043A"
      ? ""
      : xs(n.target.value)),
    fe());
};
var $i = () => ({
  nm: xs(H.name),
  c: H.car,
  k: H.color,
  lk: eo(H.car),
  u: to(H.car),
  g: soundOf(H.car, engNo(H.car)),
  b: Dt?.busy ? 1 : 0,
  ...(Dt && !Dt.pub ? { tr: Dt.track, l: Dt.laps, m: Dt.gm, w: Dt.wx, f: Dt.fair } : {}),
});
function nc(n, t, d) {
  ((ff = { code: n, owner: t, drag: d }),
    ce.join(n, t),
    (Dt = {
      code: n,
      p: new Map(),
      t0: performance.now(),
      track: d ? H.dplace : H.track,
      laps: d ? H.ddist + 1 : H.laps,
      gm: d ? 4 : H.gm,
      wx: H.wx,
      fair: H.fair === 0 ? 0 : 1,
      lt: 0,
    }),
    Cm());
}
function Um(d) {
  ((ff = { pub: 1, drag: d }),
    ce.join(d ? "STRIP1" : "OPEN2", !1),
    (Dt = { pub: 1, drag: d, p: new Map(), t0: performance.now(), lt: 0, q: 0 }),
    Cm());
}
function Cm() {
  (en != "menu" && Jl(),
    En("lobby"),
    ce.send("hi", $i()),
    (W("#lc").textContent = Dt.pub
      ? "\u041F\u043E\u0438\u0441\u043A \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u043E\u0432"
      : Dt.code),
    (W("#ls").textContent = Dt.pub
      ? "\u041A\u043E\u0434 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D"
      : "\u041A\u043E\u0434 \u0437\u0430\u0435\u0437\u0434\u0430. \u041E\u0442\u043F\u0440\u0430\u0432\u044C \u0435\u0433\u043E \u0434\u0440\u0443\u0437\u044C\u044F\u043C."),
    (W("#shr").hidden = !!Dt.pub),
    (W("#lb").hidden = !Dt.pub),
    Pals.draw(),
    vs());
}
W("#mk").onclick = () => nc(Vs(5), !0);
W("#rnd").onclick = () => Um();
W("#jn").onclick = () => {
  let n = W("#cdi")
    .value.toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (n.length != 5) {
    W("#oe").textContent =
      "\u0412 \u043A\u043E\u0434\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C 5 \u0431\u0443\u043A\u0432 \u0438 \u0446\u0438\u0444\u0440.";
    return;
  }
  nc(n, !1);
};
W("#lb").onclick = () => {
  const d = Dt?.drag;
  (ce.leave(), (Dt = null), heavy(d ? () => Drag.bots() : Qs));
};
W("#shr").onclick = async () => {
  let n = Upd.SITE
      ? (/\/play\/$/.test(location.pathname) ? new URL("../", location.href).href : location.origin + location.pathname) + "?r=" + Dt.code
      : ". Игра: https://lisan-arabic.github.io/lisan/pereval/?r=" + Dt.code,
    t =
      "\u0413\u043E \u0432 \u0433\u043E\u043D\u043A\u0443 \xAB\u041F\u0435\u0440\u0435\u0432\u0430\u043B\xBB! \u041A\u043E\u0434 " +
      Dt.code;
  try {
    if (window.PerevalAndroid) return PerevalAndroid.share(t + n);
    navigator.share && Upd.SITE
      ? await navigator.share({
          title: "\u041F\u0435\u0440\u0435\u0432\u0430\u043B",
          text: t,
          url: n,
        })
      : (await navigator.clipboard.writeText(t + " " + n),
        (W("#shr").textContent =
          "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E"));
  } catch (e) {
    e.name != "AbortError" &&
      (W("#ls").textContent =
        "\u041F\u0440\u043E\u0434\u0438\u043A\u0442\u0443\u0439 \u0434\u0440\u0443\u0437\u044C\u044F\u043C \u043A\u043E\u0434: " +
        Dt.code);
  }
  setTimeout(
    () =>
      (W("#shr").textContent =
        "\u041F\u043E\u0437\u0432\u0430\u0442\u044C \u0434\u0440\u0443\u0437\u0435\u0439"),
    1800,
  );
};
var io = () =>
    [...Dt.p].filter(([, n]) => performance.now() - n.t < 6500 && !n.b),
  Ju = () => [ce.id, ...io().map((n) => n[0])].sort()[0];
function vs() {
  if (!Dt || W("#lobby").hidden) return;
  let n = io(),
    t = Ju() === ce.id,
    e = W("#pl");
  e.replaceChildren();
  const host = t ? Dt : io().find(([c]) => c === Ju())?.[1],
    even = Dt.pub || (t ? Dt.fair : host?.f) !== 0;
  let i = (a, l) => {
    let c = ee("li", l ? "me" : ""),
      h = ee("i");
    ((h.style.background = Xr[a.k] || "#888"),
      c.append(
        h,
        ee("span", 0, a.nm + (l ? " (\u0442\u044B)" : "")),
        ee("em", 0, (Qe[a.c]?.name || "") + (even ? "" : ", " + powerText(wu(Qe[a.c], a.u)))),
      ),
      e.append(c));
  };
  (i($i(), 1), n.forEach(([, a]) => i(a)));
  let s = [...Dt.p.values()].some((a) => a.b && performance.now() - a.t < 6500),
    r = (performance.now() - Dt.t0) / 1e3,
    o;
  (ce.ok
    ? Dt.pub
      ? (o = n.length
          ? "\u0421\u043E\u043F\u0435\u0440\u043D\u0438\u043A \u043D\u0430\u0439\u0434\u0435\u043D, \u0441\u0442\u0430\u0440\u0442 \u0447\u0435\u0440\u0435\u0437 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0441\u0435\u043A\u0443\u043D\u0434"
          : r > 25
            ? "\u041F\u043E\u043A\u0430 \u043D\u0438\u043A\u043E\u0433\u043E \u043D\u0435\u0442. \u041C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u043E\u0436\u0434\u0430\u0442\u044C \u0438\u043B\u0438 \u043F\u043E\u0435\u0445\u0430\u0442\u044C \u0441 \u0431\u043E\u0442\u0430\u043C\u0438."
            : "\u0418\u0449\u0443, \u043A\u0442\u043E \u0441\u0435\u0439\u0447\u0430\u0441 \u0432 \u0441\u0435\u0442\u0438\u2026")
      : (o = n.length
          ? t
            ? "\u0412\u0441\u0435 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435? \u0416\u043C\u0438 \xAB\u0421\u0442\u0430\u0440\u0442\xBB."
            : "\u0416\u0434\u0451\u043C, \u043A\u043E\u0433\u0434\u0430 \u0445\u043E\u0437\u044F\u0438\u043D \u043D\u0430\u0447\u043D\u0451\u0442 \u0437\u0430\u0435\u0437\u0434."
          : s
            ? "\u0414\u0440\u0443\u0437\u044C\u044F \u0441\u0435\u0439\u0447\u0430\u0441 \u0435\u0434\u0443\u0442. \u0414\u043E\u0436\u0434\u0438\u0441\u044C \u043A\u043E\u043D\u0446\u0430 \u0437\u0430\u0435\u0437\u0434\u0430."
            : "\u0416\u0434\u0451\u043C \u0434\u0440\u0443\u0437\u0435\u0439\u2026")
    : (o = /claude/.test(location.hostname)
        ? "\u041D\u0430 \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \u043E\u043D\u043B\u0430\u0439\u043D \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041E\u043D \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u0438\u0433\u0440\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u0438\u043B\u0438 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430 Pereval.html."
        : r > 12
          ? "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C. \u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0438\u043B\u0438 VPN."
          : "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u044E\u0441\u044C\u2026"),
    (W("#li").textContent = o));
  {
    let a = t ? Dt : io().find(([c]) => c === Ju())?.[1],
      l = t ? [Dt.track, Dt.laps, Dt.gm, Dt.wx] : [a?.tr, a?.l, a?.m, a?.w];
    ((W("#lw").textContent = l[2] === 4 ? "Сменить длину" : "Сменить погоду"),
      (W("#lm").textContent = Dt.pub
      ? Dt.drag
        ? "Прямая \xB7 402 м \xB7 место случайное \xB7 машины равные"
        : "\u0413\u043E\u043D\u043A\u0430, 2 \u043A\u0440\u0443\u0433\u0430, \u0442\u0440\u0430\u0441\u0441\u0430 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u0430\u044F"
      : l[2] === 4
        ? "Прямая \xB7 " + PLACES[Lt(l[0], 0, 2)].n + " \xB7 " + distName(l[1] === 2 ? 1 : 0)
      : Fe[l[0]] && (l[0] >= 0 || l[2] === 5)
        ? Fe[l[0]].name +
          " \xB7 " +
          (l[2]===5?"Свободная поездка":Ys[l[2] || 0][0]) +
          (l[2] ? "" : " \xB7 \u043A\u0440\u0443\u0433\u043E\u0432: " + l[1]) +
          " \xB7 \u043F\u043E\u0433\u043E\u0434\u0430: " +
          ql[l[3] || 0].toLowerCase()
        : ""),
      (W("#lfn").textContent = even
        ? "Равные машины: у всех одинаковая мощность, решает только вождение."
        : "Свои машины: прокачка и умения действуют."),
      (W("#lf").textContent = even ? "Машины: равные" : "Машины: свои"),
      (W("#lch").hidden = !!Dt.pub || !t));
  }
  ((W("#st").hidden = !!Dt.pub || !t), (W("#st").disabled = !n.length));
}
W("#free43").onclick=()=>{Dt.gm=5;Dt.track=-1;ce.send("hi",$i());vs()};
W("#st").onclick = () => Hm(Dt.gm === 5 ? Dt.track : Math.max(0, Dt.track), Dt.laps, Dt.gm, Dt.wx);
W("#lt").onclick = () => {
  ((Dt.track = Dt.gm === 5 && Dt.track === Fe.length - 1 ? -1 : (Dt.track + 1) % (Dt.gm === 4 ? 3 : Fe.length)), fe(), ce.send("hi", $i()), vs());
};
W("#lf").onclick = () => {
  ((Dt.fair = H.fair = Dt.fair ? 0 : 1), fe(), ce.send("hi", $i()), vs());
};
W("#lw").onclick = () => {
  (Dt.gm === 4 ? (Dt.laps = Dt.laps === 2 ? 1 : 2) : (Dt.wx = H.wx = (Dt.wx + 1) % 7), fe(), ce.send("hi", $i()), vs());
};
W("#lg").onclick = () => {
  ((Dt.gm = (Dt.gm + 1) % 6), Dt.gm < 4 ? (H.gm = Dt.gm) : ((Dt.track %= 3), (Dt.laps = 1)), fe(), ce.send("hi", $i()), vs());
};
function Hm(n, t, e = 0, i = 0) {
  if (!Dt || Dt.busy) return;
  const f = Dt.pub ? 1 : Dt.fair;
  i == 4 && (i = Math.floor(Math.random() * 4));
  let s = [[ce.id, $i()], ...io()]
      .slice(0, e === 4 ? 8 : 6)
      .map(([c, h]) => ({ i: c, nm: h.nm, c: h.c, k: h.k, lk: h.lk, g: h.g })),
    r = Dt.pub ? Vs(8) : null,
    o = performance.now() + 4600,
    a = Vs(6),
    l = () =>
      ce.send("go", {
        rid: a,
        track: n,
        laps: t,
        m: e,
        w: i,
        f,
        pl: s,
        rm: r,
        ms: Math.round(o - performance.now()),
      });
  (l(),
    setTimeout(l, 250),
    setTimeout(() => {
      (l(),
        Pm({
          rid: a,
          track: n,
          laps: t,
          m: e,
          w: i,
          f,
          pl: s,
          rm: r,
          ms: o - performance.now(),
        }));
    }, 500));
}
var $p = "";
function Pm(n) {
  if (!Dt || n.rid === $p) return;
  let t = n.pl;
  if (!t.some((s) => s.i === ce.id)) return;
  $p = n.rid;
  let e = performance.now() + n.ms;
  Dt.busy = 1;
  let i = ce.id;
  (n.rm &&
    setTimeout(() => {
      if (I?.online || D9?.online) {
        let s = ce.id;
        (ce.leave(),
          (ce.room = n.rm),
          (ce.id = s),
          (ce.n += 1),
          ce.c.forEach((r) => r.sub(ce.tp("#"))));
      }
    }, 700),
    (W("#li").textContent =
      "\u0413\u043E\u0442\u043E\u0432\u043B\u044E \u0442\u0440\u0430\u0441\u0441\u0443\u2026"),
    setTimeout(() => {
      if (n.m === 4) return Drag.online(n, i, (e - performance.now()) / 1e3);
      sm(
        n.track,
        n.laps,
        Math.max(0.5, (e - performance.now()) / 1e3),
        t.map((s, r) => ({
          k: r,
          id: s.i,
          me: s.i === i,
          name: s.nm,
          car: s.c,
          color: s.k,
          look: Go(s.lk),
        })),
        !0,
        n.m===5?0:n.m || 0,
        n.w || 0,
        { tour:n.m===5, fair: n.f === 0 ? 0 : 1 },
      );
    }, 40));
}
function Im() {
  let n = F,
    t = (e, i) => Math.round(e * i) / i;
  ce.send("s", [
    Math.round(performance.now()),
    t(n.x, 100),
    t(n.y, 100),
    t(n.z, 100),
    t(n.yaw, 1e3),
    t(n.vf, 10),
    t(n.st, 10),
    t(n.s, 10),
    n.fin ? t(n.fin, 1e3) : 0,
    Math.round(n.score),
    n.out ? t(n.out, 1e3) : 0, n.boost?1:0,I.track,
  ]);
}
var Jn = (n, t) => Number.isInteger(n) && n >= 0 && n <= t;
ce.on = (n, t, e) => {
  if (t == "d") return void Drag.net(n, e);
  if (typeof t == "string" && /^v[hoatw]$/.test(t)) return void Talk.net(t, e);
  if (t == "o") return void Orders.Team.net(n, e);
  if (t == "s") {
    let i = Qn.get(n);
    if(i&&I?.online&&I.tour){
      if(!Array.isArray(e)||!(e[12]===-1||Jn(e[12],Fe.length-1)))return;
      if(e[12]!==i.zone43)i.buf.length=0;
      i.zone43=e[12];i.car.world=ne;
      if(i.zone43!==I.track){i.car.left=true;te.remove(i.car.mesh);i.last=performance.now();return}
    }
    i &&
      I?.online &&
      (i.push(e), i.car.left && ((i.car.left = !1), te.add(i.car.mesh)));
    return;
  }
  if (t == "bye") {
    Dt?.p.delete(n);
    let i = Qn.get(n);
    (i && !i.car.fin && !i.car.left && I?.online, vs());
    return;
  }
  if (!(!Dt || !e || typeof e != "object")) {
    if (t == "hi" && Jn(e.c, Qe.length - 1) && Jn(e.k, Xr.length - 1)) {
      let i = !Dt.p.has(n);
      if (i && Dt.p.size > 30) return;
      (Dt.p.set(n, {
        nm: xs(e.nm),
        c: e.c,
        k: e.k,
        lk: Go(e.lk),
        u: cleanUp(e.u),
        f: e.f === 0 ? 0 : 1,
        w: Jn(e.w, 6) ? e.w : 0,
        b: e.b ? 1 : 0,
        tr: Jn(e.tr, Fe.length - 1) ? e.tr : -1,
        l: Jn(e.l, 5) ? e.l : 2,
        m: Jn(e.m, 5) ? e.m : 0,
        g: Jn(e.g, 16) ? e.g : e.c,
        t: performance.now(),
      }),
        i && ce.send("hi", $i()),
        vs());
    }
    t == "go" &&
      en == "menu" &&
      (Jn(e.track, Fe.length - 1) || (e.track === -1 && e.m === 5)) &&
      (e.m == null || Jn(e.m, 5)) &&
      (e.w == null || Jn(e.w, 6)) &&
      Jn(e.laps, 5) &&
      e.laps > 0 &&
      Array.isArray(e.pl) &&
      e.pl.length <= (e.m === 4 ? 8 : 6) &&
      e.pl.every(
        (i) =>
          i && typeof i.i == "string" && Jn(i.c, Qe.length - 1) && Jn(i.k, Xr.length - 1),
      ) &&
      typeof e.rid == "string" &&
      e.ms > 0 &&
      e.ms < 9e3 &&
      (e.rm == null || /^[A-Z0-9]{8}$/.test(e.rm)) &&
      n === [n, ce.id, ...io().map((i) => i[0])].sort()[0] &&
      (e.pl.forEach((i) => (i.nm = xs(i.nm))), Pm(e));
  }
};
ce.st = (n) => {
  n && Pals.up();
  (W("#lbd").hidden || Wl(), n && Dt && ce.send("hi", $i()), vs());
};
setInterval(() => {
  if (
    Dt &&
    (ce.send("hi", $i()), vs(), Dt.pub && !Dt.busy && en == "menu" && ce.ok)
  ) {
    let n = io();
    n.length && Ju() === ce.id
      ? (Dt.q++,
        Dt.q > (n.length >= 5 ? 1 : Dt.drag ? 4 : 6) &&
          (Dt.drag
            ? Hm(Math.floor(Math.random() * 3), 1, 4, 0)
            : Hm(Math.floor(Math.random() * Fe.length), 2, 0, 4)))
      : (Dt.q = 0);
  }
}, 1e3);
// ---------- Друзья по нику.
// Почта игрока: u/<код>/<от кого>/<что>. Заявки хранятся на сервере, пока друг не зайдёт.
const Pals = (() => {
  const ROOT = "perevalgo/v5/",
    isPid = (x) => /^[A-Z0-9]{10}$/.test(x || ""),
    key = (n) => xs(n).normalize("NFKC").toLowerCase().replaceAll("ё", "е").replace(/\s+/g, "_"),
    named = () => !!H.name,
    tag = (pid) => "#" + pid.slice(0, 3),
    seen = new Map(),
    found = new Map();
  let asks = new Map(),
    looking = null,
    lookT = 0,
    note = "",
    ready = 0,
    invite = null,
    lastInvite = 0;
  H.pals = (Array.isArray(H.pals) ? H.pals : [])
    .filter((f) => f && isPid(f.i) && f.i !== H.pid)
    .slice(0, 50)
    .map((f) => ({ i: f.i, n: xs(f.n), ok: f.ok ? 1 : 0 }));
  H.find = H.find === 1 ? 1 : 0;
  const pal = (i) => H.pals.find((f) => f.i === i),
    mail = (to, what, body, keep) =>
      ce.post(ROOT + "u/" + to + "/" + H.pid + "/" + what, body, keep),
    clear = (from, what) => ce.post(ROOT + "u/" + H.pid + "/" + from + "/" + what, null, !0),
    me = () => ({ n: xs(H.name), c: H.car, r: Math.round(rating(mine())) }),
    busy = () => (en === "race" || en === "drag" ? 1 : 0),
    online = (i) => performance.now() - (seen.get(i)?.t ?? -1e9) < 22e3;
  const directory=new Map(), stream=ROOT+"drivers27/", pulse=ROOT+"pulse27/";
  let displayCount=10, lastDirectory="", announced="", lastSent=0;
  H.list27=H.list27===true;
  for(const pair of (Array.isArray(H.in27)?H.in27:[]).slice(0,20))
    if(Array.isArray(pair)&&isPid(pair[0])&&!pal(pair[0])) asks.set(pair[0],xs(pair[1]));
  function announce(force=false){
    if(!ce.ok)return;
    const visible=H.list27&&named()&&H.find;
    const sig=JSON.stringify([H.name,H.car,busy()]);
    if(!visible){
      if(H.was27){ce.post(stream+H.pid,null,true);ce.post(pulse+H.pid,null);H.was27=false;fe()}
      announced="";return;
    }
    if(document.hidden)return;
    const now=Date.now(), data={n:xs(H.name),c:H.car,b:busy(),at:now};
    if(force||sig!==announced||now-lastSent>300000){
      ce.post(stream+H.pid,data,true);lastSent=now;announced=sig;
      if(!H.was27){H.was27=true;fe()}
    }
    ce.post(pulse+H.pid,data);
  }
  let delay27;
  function receive27(i,e,live){
    if(!delay27)delay27=setTimeout(()=>{delay27=null;show27()},180);
    if(!isPid(i)||i===H.pid)return;
    if(!e){if(!live)directory.delete(i);else if(directory.has(i))directory.get(i).seen=0;return}
    if(typeof e.n!=="string"||!Number.isInteger(e.c)||!Qe[e.c]||!Number.isFinite(e.at)||Math.abs(Date.now()-e.at)>(live?60000:86400000))return;
    const old=directory.get(i);
    if(old&&old.at>e.at)return;
    if(!old&&directory.size>=200){
      if(!live)return;
      directory.delete(directory.keys().next().value);
    }
    directory.set(i,{n:xs(e.n),c:e.c,b:!!e.b,at:e.at,seen:live?Date.now():old?.seen||0});
  }
  function show27(){
    if(W("#online").hidden)return;
    const now=Date.now(),q=W("#filter27").value.trim().toLowerCase().replaceAll("ё","е");
    const all=[];
    for(const [i,f] of directory){
      if(now-f.at>86400000){directory.delete(i);continue}
      if(asks.has(i)||pal(i)||!f.n.toLowerCase().replaceAll("ё","е").includes(q))continue;
      all.push({...f,i,on:ce.ok&&now-f.seen<24000});
    }
    all.sort((a,b)=>b.on-a.on||a.n.localeCompare(b.n,'ru')||a.i.localeCompare(b.i));
    const shown=all.slice(0,displayCount),sig=JSON.stringify(shown.map(f=>[f.i,f.n,f.c,f.b,f.on]));
    if(lastDirectory!==sig){
      W("#dir27").replaceChildren(...shown.map(f=>row(f.n+" "+tag(f.i),Qe[f.c].name+" · "+(f.on?(f.b?"в гонке":"в сети"):"недавно в игре"),f.on?(f.b?"race":"on"):"",btn("Добавить",()=>{
        if(!named()){W("#nm").focus();pe("#state27","Сначала введи свой ник");return}
        if(!ce.ok){pe("#state27","Нет подключения");return}
        add(f.i,f.n);
      },"y"))));
      lastDirectory=sig;
    }
    W("#more27").hidden=all.length<=shown.length;
    pe("#state27",!ce.ok?"Нет связи с сервером":all.length?"В сети "+all.filter(f=>f.on).length+" · Найдено "+all.length:q?"Совпадений нет":"Пока нет новых открытых профилей");
    pe("#vis27",H.list27?"Скрыть меня из списка":"Показать меня в списке");
    W("#vis27").setAttribute("aria-pressed",String(H.list27));
  }
  W("#filter27").oninput=()=>{displayCount=10;show27()};
  W("#more27").onclick=()=>{displayCount+=10;show27()};
  W("#vis27").onclick=()=>{
    if(!H.list27&&!named()){W("#nm").focus();W("#nm").placeholder="Сначала введи ник";return}
    H.list27=!H.list27;H.find=H.list27?1:0;fe();card();announce(true);draw();
  };
  setInterval(()=>{if(ready&&ce.ok)announce()},8000);
  addEventListener("visibilitychange",()=>{if(!ready)return;if(!document.hidden)announce(true);else if(H.list27)ce.post(pulse+H.pid,null)});
  addEventListener("pagehide",()=>{if(ready&&H.list27)ce.post(pulse+H.pid,null)});

  let askKey = "";
  function card() {
    const k = named() && H.find ? key(H.name) : "";
    // Живой ответ тем, кто ищет ник прямо сейчас: не все серверы хранят карточки.
    if (askKey !== k) {
      askKey && ce.deaf(ROOT + "q/" + askKey + "/");
      askKey = k;
      k && ce.hear(ROOT + "q/" + k + "/", () => H.find && ce.post(ROOT + "n/" + k + "/" + H.pid, me(), !0));
    }
    if (H.nkey && H.nkey !== k) ce.post(ROOT + "n/" + H.nkey + "/" + H.pid, null, !0);
    k && ce.post(ROOT + "n/" + k + "/" + H.pid, me(), !0);
    H.nkey !== k && ce.ok && ((H.nkey = k), fe());
  }
  function letter(path, e) {
    const [from, what] = path.split("/");
    if (!isPid(from) || from === H.pid || !e || typeof e !== "object") return;
    const f = pal(from);
    if(what==="decline"){clear(from,"decline");if(f&&!f.ok)drop(from);return}
    if (what === "f") {
      clear(from, "f");
      if (f) ((f.ok = 1), (f.n = xs(e.n)), mail(from, "y", me(), !0));
      else if (asks.size < 20) asks.set(from, xs(e.n));
      (fe(), badge(), draw());
    } else if (what === "y") {
      clear(from, "y");
      f && ((f.ok = 1), (f.n = xs(e.n)), fe(), mail(from, "p", { t: 1 }), draw());
    } else if (!f || !f.ok) return;
    else if (what === "p") mail(from, "o", { ...me(), b: busy() });
    else if (what === "o") {
      seen.set(from, { t: performance.now(), b: e.b ? 1 : 0 });
      f.n = xs(e.n);
      draw();
    } else if (what === "i" && /^[A-Z0-9]{5}$/.test(e.code || "")) {
      if (en !== "menu" || (Dt && !Dt.pub) || performance.now() - lastInvite < 1500) return;
      lastInvite = performance.now();
      invite = e.code;
      W("#inw").textContent = f.n + " зовёт в гонку!";
      W("#inv").hidden = !1;
    }
  }
  function up() {
    if (!ready) return;
    (card(), ping(),announce(true));
  }
  function start() {
    if (ready) return;
    ready = 1;
    ce.hear(stream,(i,e)=>receive27(i,e,false));ce.hear(pulse,(i,e)=>receive27(i,e,true));
    ce.hear(ROOT + "u/" + H.pid + "/", letter);
    ce.ok && up();
  }
  const ping = () => H.pals.forEach((f) => f.ok ? mail(f.i, "p", { t: 1 }) : mail(f.i, "f", me(), !0));
  const showing = () => !W("#online").hidden || (!W("#lobby").hidden && Dt && !Dt.pub);
  let beat = 0;
  setInterval(() => {
    if (!ready || document.hidden || !showing()) return;
    if (beat++ % 4 == 0) ping();
    draw();
  }, 2000);
  function add(i, n) {
    if(!named()||!isPid(i)||i===H.pid)return;
    if(asks.has(i))return accept(i);
    if (!pal(i)) {
      if (H.pals.length >= 50) return void ((note = "В списке уже 50 друзей."), draw());
      H.pals.push({ i, n, ok: 0 });
    }
    mail(i, "f", me(), !0);
    (fe(), draw());
  }
  function accept(i) {
    if(!pal(i)&&H.pals.length>=50)return void ((note="В списке уже 50 друзей."),draw());
    const n = asks.get(i);
    asks.delete(i);
    const f = pal(i);
    f ? (f.ok = 1) : H.pals.push({ i, n, ok: 1 });
    (mail(i, "y", me(), !0), mail(i, "p", { t: 1 }), fe(), badge(), draw());
  }
  function drop(i) {
    H.pals = H.pals.filter((f) => f.i !== i);
    (ce.post(ROOT + "u/" + i + "/" + H.pid + "/f", null, !0), fe(), draw());
  }
  function call(i, button) {
    if (!Dt || Dt.pub) nc(Vs(5), !0);
    const code = Dt.code,
      send = () => Dt?.code === code && mail(i, "i", { code });
    (send(), setTimeout(send, 2500));
    called.set(i, performance.now());
    draw();
  }
  const called = new Map();
  function search() {
    const q = W("#fnq").value.trim();
    if (!named()) return void ((note = "Сначала впиши свой ник выше, чтобы друг понял, кто его зовёт."), draw());
    if (q.length < 2) return void ((note = "Впиши ник друга, хотя бы 2 буквы."), draw());
    looking && ce.deaf(looking);
    found.clear();
    note = "Ищу…";
    looking = ROOT + "n/" + key(q) + "/";
    ce.hear(looking, (i, e) => {
      if (!isPid(i) || i === H.pid || !e || typeof e !== "object" || found.size > 11) return;
      found.set(i, { n: xs(e.n), c: Jn(e.c, Qe.length - 1) ? e.c : 0 });
      note = "";
      draw();
    });
    const ask = ROOT + "q/" + key(q) + "/" + H.pid;
    for (const ms of [300, 1800]) setTimeout(() => ce.post(ask, { t: 1 }), ms);
    clearTimeout(lookT);
    lookT = setTimeout(() => {
      found.size ||
        ((note = ce.ok
          ? "Такого ника нет. Друг должен один раз зайти в раздел «Онлайн» и вписать этот ник."
          : "Нет связи с сервером. Проверь интернет или VPN."),
        draw());
    }, 5000);
    draw();
  }
  const row = (name, sub, dot, ...buttons) => {
    const li = ee("li"),
      t = ee("span", "who", name);
    t.append(ee("small", 0, sub));
    li.append(ee("i", dot), t, ...buttons);
    return li;
  };
  const btn = (text, f, cls = "") => {
    const b = ee("button", cls, text);
    b.onclick = f;
    return b;
  };
  let last = "";
  function draw() {
    const rows = [],
      sig = [];
    const push = (id, make) => (sig.push(id), rows.push(make));
    const lobby = !W("#lobby").hidden;
    if (!lobby)
      for (const [i, n] of asks)
        push("a" + i + n, () =>
          row(n, "хочет дружить " + tag(i), "ask", btn("Принять", () => accept(i), "y"), btn("Нет", () => (asks.delete(i), mail(i,"decline",{t:1},true),badge(), draw()))),
        );
    const list = [...H.pals].sort((a, b) => online(b.i) - online(a.i) || b.ok - a.ok);
    for (const f of list) {
      const on = online(f.i),
        b = seen.get(f.i)?.b,
        inRoom = performance.now() - (called.get(f.i) ?? -1e9) < 8000;
      if (lobby && !on) continue;
      const sub = !f.ok ? "заявка отправлена" : on ? (b ? "сейчас в гонке" : "в сети") : "не в сети";
      push([f.i, f.n, sub, inRoom].join(), () =>
        row(f.n, sub, on ? (b ? "race" : "on") : "",
          ...(f.ok && on && !b ? [btn(inRoom ? "Позвал" : "Позвать", () => call(f.i), inRoom ? "" : "y")] : []),
          ...(lobby ? [] : [btn("×", (e) => {
            const t = e.currentTarget;
            t.dataset.sure ? drop(f.i) : ((t.dataset.sure = 1), (t.textContent = "Удалить?"));
          }, "x")]),
        ),
      );
    }
    const s = sig.join("|") + lobby;
    if (s !== last) {
      last = s;
      W(lobby ? "#lfr" : "#frl").replaceChildren(...rows.map((f) => f()));
    }
    W("#lfh").hidden = !(lobby && rows.length);
    lobby && !Dt?.pub ? 0 : W("#lfr").replaceChildren();
    show27();W("#frh").hidden = !!(H.pals.length || asks.size);
    pe("#fnn", note);
    const fs2 = [...found].map(([i, f]) => i + f.n + (pal(i) ? 1 : 0)).join("|");
    if (fs2 !== lastFound) {
      lastFound = fs2;
      W("#fnl").replaceChildren(
        ...[...found].map(([i, f]) =>
          row(f.n, Qe[f.c].name + " " + tag(i), "", pal(i) ? ee("em", 0, pal(i).ok?"в друзьях":"заявка отправлена") : btn("Добавить", () => add(i, f.n), "y")),
        ),
      );
    }
    W("#fvis").textContent = H.find ? "Меня можно найти по нику: да" : "Меня можно найти по нику: нет";
  }
  let lastFound = "";
  const badge = () => {H.in27=[...asks];fe();W("#on").classList.toggle("dot", asks.size > 0)};badge();
  W("#fnb").onclick = search;
  W("#fnq").onkeydown = (e) => e.key === "Enter" && search();
  W("#nm").addEventListener("change", () => (card(),announce(true),draw()));
  W("#fvis").onclick = () => ((H.find = H.find ? 0 : 1), H.find||(H.list27=false),fe(), card(),announce(true), draw());
  W("#iny").onclick = () => {
    W("#inv").hidden = !0;
    const code = invite;
    if (!code || en !== "menu") return;
    (Ql(), ys(H.car) || ((H.car = bestCar()), fe(), Gi(), ln()));
    nc(code, !1);
  };
  W("#inn").onclick = () => (W("#inv").hidden = !0);
  // Есть ник и друзья: тихо подключаемся из меню, чтобы приглашения доходили.
  setTimeout(() => named() && (H.pals.length||H.list27||H.was27||asks.size) && start(), 3000);
  return {
    up,
    draw,
    open() {
      (start(), (last = ""), (lastFound = "?"), draw(), ping());
    },
    get asks() {
      return asks;
    },
  };
})();
window.__pals = Pals;
addEventListener("pagehide", () => {
  Dt && ce.send("bye");
});
var so = () =>
    Math.min(
      devicePixelRatio || 1,
      2,
      Math.sqrt(
        [2400000, 2700000, 3800000][Ee] / Math.max(1, innerWidth * innerHeight),
      ),
    ),
  ui = Math.min(so(), Ee > 1 ? 2 : Lt(+H.px || 1.5, 1.3, 2)),
  Fu = 0,
  Il = 0,
  Ll = 0,
  Nu = 0,
  Yr = 60,
  Xp = 0;
// В меню и гараже одна машина, поэтому там полная чёткость экрана.
let pxNow = 0,
  menuCut = 1,
  menuSlow = 0,
  halfN = 0,
  half = 0;
function pvRatio(){
 const a=Math.max(fn,Ve,1), b=Math.max(1,Math.min(fn,Ve));
 return Math.min(3840/a,2160/b,he.capabilities.maxTextureSize/a,H.pvscale===2160?Infinity:(devicePixelRatio||1)*H.pvscale/100);
}
const wantPx = () => H.pvscale && en!=="menu" ? pvRatio() :
  en !== "menu"
    ? ui
    : Math.max(
        Math.min(devicePixelRatio || 1, 1.3),
        Math.min(
          devicePixelRatio || 1,
          3,
          Math.sqrt((Ee ? 4200000 : 1900000) / Math.max(1, innerWidth * innerHeight)),
        ) * menuCut,
      );
function yi() {
  (ti && document.activeElement?.tagName == "INPUT") ||
    (Zp(),
    he.setPixelRatio((pxNow = wantPx())),
    he.setSize(fn, Ve, !1),
    (Xt.aspect = zl()),
    Xt.updateProjectionMatrix(),
    (Qu.uniforms.k.value = Ve * pxNow * 0.75));
}
addEventListener("resize", yi);
addEventListener("resize",()=>{if(gs.size||on||window.__foot?.input?.move!=null||window.__foot?.input?.look!=null)cancelDrive59();});
addEventListener("orientationchange", () => setTimeout(yi, 250));
document.addEventListener("focusout", () => setTimeout(yi, 350));
function Lm() {
  if (!te.fog) return;
  let n = Math.min(ne?.T.far || 1500, te.fog.far + 40);
  ((Xt.far = Bi.far = n),
    qs.scale.setScalar((n * 0.96) / 1300),
    Xt.updateProjectionMatrix());
}
let shadeTier = Ee;
function Dm() {
  (Lm(), (be.tier = Ee), (be.q.value = Ee ? 1 : 0), (an.castShadow = pvShadow()>0));
  if (shadeTier !== Ee) {
    shadeTier = Ee;
    const seen = new Set();
    for (const s of [te, showroom])
      s.traverse((o) => {
        for (const m of [].concat(o.material || [], o.customDepthMaterial || []))
          seen.has(m) || (seen.add(m), (m.needsUpdate = !0));
      });
  }
  let n = Math.max(512,pvShadow());
  (an.shadow.mapSize.x !== n &&
    (an.shadow.mapSize.setScalar(n),
    an.shadow.map?.dispose(),
    (an.shadow.map = null)),
    (he.shadowMap.autoUpdate = pvShadow()>0 && Ee !== 1),
    (he.shadowMap.needsUpdate = !0),
    (zu = Ee > 1),
    zu ||
      (F && (F.mesh.userData.own.k.value = 0),
      Nn && (Nn.userData.own.k.value = 0)),
    (ao.instanceCount = [450, 800, Kl][Ee]),
    ui > so() && ((ui = so()), yi()));
}
function Bm(n, t) {
  ((Ee = Lt(n, 0, 2)),
    t && ((H.aq = Ee), fe()),
    (ui = Math.min(so(), Ee > 1 ? 2 : Lt(+H.px || 1.5, 1.3, 2))),
    Dm(),
    yi());
}
function IM(n) {
  if (
    (Fu++,
    (Il += n),
    !(
      Il < 0.5 ||
      ((Yr = Fu / Il),
      (Fu = Il = 0),
      W("#fps").hidden ||
        pe(
          "#fps",
          Math.round(Yr) + " \u043A/\u0441 \xB7 " + he.domElement.width+"×"+he.domElement.height + (half ? "\xBD" : ""),
        ),
      en !== "menu" ||
        document.hidden ||
        window.__noadapt ||
        (Yr < 26
          ? ++menuSlow > 3 && menuCut > 0.6 && ((menuCut -= 0.1), (menuSlow = 0))
          : (menuSlow = 0)),
      W("#ctl").hidden || df(),
      en == "menu" || fs || document.hidden || window.__noadapt || (I ? I.t < 0.5 : D9?.pause || D9?.t < 0.5))
    ))
  )
    if (half || H.pvscale || H.pvcap===30) return;
    else if (Yr < 50) {
      if (((Nu = 0), Ll++, Ll < 2)) return;
      Ll = 0;
      let e = Math.min(so(), 1.3);
      ui > e + 0.05
        ? ((ui = Math.max(e, ui - (Yr < 32 ? 0.35 : 0.15))), (H.px = ui), fe(), yi())
        : !H.gq && Ee > 0 && ((H.nq = 1), (H.aq = Ee - 1), fe(), Yr < 30 && Bm(Ee - 1)),
        // Лучше ровные 30 кадров, чем рваные 40 или мутная картинка.
        ui <= e + 0.05 && Yr < 42 && !H.pvcap && ++halfN > 3 && (half = 1);
    } else
      ((Ll = 0),
        Yr <= 57 && (Nu = 0),
        Yr > 57 && ++Nu > 60 && !H.gq && !Ee && !H.aq && !H.nq && ui > so() - 0.05 &&
          ((H.aq = 1), fe()),
        Yr > 57 &&
          Nu > 16 &&
          ui < so() - 0.05 &&
          ((Nu = 0), (ui = Math.min(so(), ui + 0.1)), (H.px = ui), fe(), yi()));
}
function df() {
 const ratio=H.pvscale?pvRatio():ui;
 W('#pvnote').textContent='Заезд · '+Math.floor(fn*ratio)+' × '+Math.floor(Ve*ratio)+'  /  Тени · '+(pvShadow()>0?pvShadow():'выкл.')+(H.pvscale===2160||H.pvsh===4096?'  /  Высокая нагрузка на телефон':'');

  pe(
    "#gfx",
    (Zu
      ? "\u0412\u043D\u0438\u043C\u0430\u043D\u0438\u0435: \u0431\u0440\u0430\u0443\u0437\u0435\u0440 \u0440\u0438\u0441\u0443\u0435\u0442 \u0431\u0435\u0437 \u0432\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u044B, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0438\u0433\u0440\u0430 \u0442\u043E\u0440\u043C\u043E\u0437\u0438\u0442. \u0412\u043A\u043B\u044E\u0447\u0438 \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043D\u043E\u0435 \u0443\u0441\u043A\u043E\u0440\u0435\u043D\u0438\u0435 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430. "
      : "") +
      "\u0421\u0435\u0439\u0447\u0430\u0441 " +
      Math.round(Yr) +
      " \u043A\u0430\u0434\u0440\u043E\u0432 \u0432 \u0441\u0435\u043A\u0443\u043D\u0434\u0443, \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430: " +
      [
        "производительность",
        "баланс",
        "высокое качество",
      ][Ee] +
      (ku
        ? ". \u0412\u0438\u0434\u0435\u043E\u043A\u0430\u0440\u0442\u0430: " +
          ku.replace(/^ANGLE \(|\)$/g, "").slice(0, 70)
        : ""),
  );
}
var Wp = 0;
function Fm(n) {
  requestAnimationFrame(Fm);
  if (document.hidden && !I?.online && !D9?.online) {
    Wp = 0;
    return;
  }
  if (warming) {
    Wp = 0;
    return;
  }
  // Экран на 120 Гц: рисуем каждый второй кадр, телефон меньше греется.
  if (Wp && en !== "menu" && n-Wp < (H.pvcap ? 1000/H.pvcap-1.5 : ti ? (half?28:9.5) : 0)) return;
  if (
    Wp &&
    en === "menu" &&
    n - Wp < (orbitDrag ? 14 : 31)
  )
    return;
  if (Wp && fs && n - Wp < 64) return;
  pxNow !== wantPx() && yi();
  let t = Wp ? Math.max(0, Math.min(0.25, (n - Wp) / 1e3)) : 1 / 60;
  Wp = n;
  let e = Math.min(t, 0.125);
  (Nm(e), IM(t));
}
function Nm(n) {
  Hero.tick(n);
  if (en === "drag") return void Drag.step(n);
  if (en !== "race" && Nn) {
    vM(n);
    ms.frame(false, { vf: 0, inp: {} }, [], Zn);
    j_();
    return;
  }
  (en == "race" ? (Xt.view && Xt.clearViewOffset(), fs || (SM(n), Cabin.signals(n))) : vM(n),
    Y_(fs ? 0 : n),
    en == "race" && ne.lod(Xt.position, Ot ? Bi.position : null),
    fs || (be.t.value += n),
    bn.uniforms.v.value.set(
      F && en == "race" ? F.vx : 0,
      0,
      F && en == "race" ? F.vz : 0,
    ),
    $_(n));
  let t = en == "race",
    e = t ? Me() : Nn?.position,
    i = t ? F?.mesh : Nn;
  if (
    (e && Jp(e, i),
    ms.frame(
      t && !fs && !document.hidden && W("#res").hidden && !(Foot.on && !Foot.cab),
      F || { vf: 0, inp: {} },
      t ? LM() : [],
      Zn,
    ),
    t &&
      i &&
      (i !== Yp
        ? ((Yp = i), Cp(i, e.x, e.y, e.z, !0))
        : (Yu = (Yu + 1) % 2) == 0 && Cp(i, e.x, e.y, e.z)),
    Ee == 1 && (Xp = (Xp + 1) % 2) == 0 && (he.shadowMap.needsUpdate = !0),
    (natureSky(), qs.position.copy(Xt.position)),
    t && Ot)
  ) {
    let s = fn / 2;
    (he.setScissorTest(!0),
      he.setViewport(0, 0, s, Ve),
      he.setScissor(0, 0, s - 1, Ve),
      Oi().forEach((car) => faceLamps(car.mesh, Xt)),
      he.render(te, Xt),
      Jp(Ot, Ot.mesh),
      qs.position.copy(Bi.position),
      bn.uniforms.v.value.set(Ot.vx, 0, Ot.vz),
      he.setViewport(s, 0, s, Ve),
      he.setScissor(s + 1, 0, s - 1, Ve),
      Oi().forEach((car) => faceLamps(car.mesh, Bi)),
      he.render(te, Bi),
      he.setScissorTest(!1),
      he.setViewport(0, 0, fn, Ve));
  } else {
    Cabin.frame(fs ? 0 : n);
    j_();
  }
}
var LM = () => {
  let others = Fi.slice();
  for (let remote of Qn.values()) others.push(remote.car);
  return others;
};
function Jp(n, t) {
  const texel = 96 / an.shadow.mapSize.x,
    ahead = 16,
    sx = n.x + Math.sin(n.yaw || 0) * ahead,
    sz = n.z + Math.cos(n.yaw || 0) * ahead,
    snap = (v) => Math.round(v / (texel * 8)) * texel * 8;
  Dl.set(snap(sx), snap(n.y), snap(sz));
  (an.position.copy(Dl).addScaledVector(hi.uniforms.d.value, 150),
    an.target.position.copy(Dl),
    kn.visible &&
      (Dl.set(0, 1.1, 2.1).applyQuaternion(t.quaternion),
      kn.position.copy(t.position).add(Dl),
      Dl.set(0, -1.6, 24).applyQuaternion(t.quaternion),
      kn.target.position.copy(t.position).add(Dl)));
}
function faceLamps(car, cam) {
  let group = car.userData.body;
  group.updateWorldMatrix(true, false);
  let z = group.matrixWorld.elements;
  const ahead =
    (cam.position.x - z[12]) * z[8] +
    (cam.position.y - z[13]) * z[9] +
    (cam.position.z - z[14]) * z[10];
  for (let lamp of group.children)
    if (lamp.userData.facing)
      lamp.visible = lamp.userData.facing * ahead > 0.45;
}
var Dl = new D(),
  Yp = null,
  Yu = 0;
document.addEventListener("visibilitychange", () => {
  ((Wp = 0),
    document.hidden &&
      en == "race" &&
      !I.online &&
      W("#pause").hidden &&
      W("#res").hidden &&
      sa());
});
navigator.standalone === !1 &&
  /iPhone|iPad/.test(navigator.userAgent) &&
  (W("#ios").hidden = !1);
// ---------- обновления игры
H.upa = H.upa === 0 ? 0 : 1;
let upNew = null,
  upBusy = false,
  upAt = 0;
const upText = (t) => pe("#upt", t);
function upUI() {
  pe("#upv", "Версия " + Upd.VER);
  Ae("#upa button").forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i == H.upa)),
  );
  const b = W("#upb"),
    c = W("#upc"),
    label = upNew
      ? upBusy
        ? "Обновляю…"
        : "Обновить до версии " + upNew.v
      : "Проверить обновление";
  b.hidden = !upNew;
  b.textContent = c.textContent = label;
  b.disabled = c.disabled = upBusy;
  upNew &&
    !upBusy &&
    upText("Что нового: " + (upNew.notes.join(". ") || "исправления") + ".");
}
async function upCheck(hand) {
  if (upBusy) return;
  if (!hand && ((!H.upa && upNew) || (upAt && performance.now() - upAt < 6e4)))
    return;
  upAt = performance.now();
  hand && upText("Проверяю…");
  const r = await Upd.check();
  if (r.st == "new") upNew = r;
  else if (hand)
    upText(
      r.st == "same"
        ? "У тебя самая новая версия."
        : r.st == "claude"
          ? "На этой странице игра всегда новая: просто открой её заново."
          : "Не получилось проверить. Нужен интернет, или обновления ещё не выложены.",
    );
  upUI();
  upAuto();
}
// Само обновляется только в главном меню, посреди заезда никогда.
function upAuto() {
  upNew &&
    !upNew.bad &&
    H.upa &&
    !upBusy &&
    en == "menu" &&
    !Dt &&
    !W("#menu").hidden &&
    upGo();
}
async function upGo() {
  if (!upNew || upBusy || en != "menu") return;
  upBusy = true;
  upUI();
  try {
    fe();
    await Upd.apply(upNew, (k) => { const t = "Скачиваю версию " + upNew.v + (k ? ": " + k.toFixed(1).replace(".", ",") + " МБ" : "…"); upText(t); W("#upb").textContent = t; });
  } catch (e) {
    upBusy = false;
    upNew.bad = 1;
    upUI();
    upText(
      "Не получилось обновить: " +
        (/abort/i.test(e.name + e.message) ? "связь слишком медленная, попробуй по Wi-Fi" : e.message || "нет связи") +
        ". Игра работает как раньше.",
    );
  }
}
W("#upb").onclick = upGo;
W("#upc").onclick = () => (upNew ? upGo() : upCheck(true));
Ae("#upa button").forEach(
  (b, i) =>
    (b.onclick = () => {
      H.upa = i;
      fe();
      upUI();
    }),
);
W("#nwk").onclick = () => {
  W("#news").hidden = true;
};
function upStart() {
  Upd.booted();
  if (H.ver && H.ver < Upd.VER) {
    for (const n of Upd.NOTES) W("#nwl").append(ee("li", 0, n));
    pe("#nwt", "Игра обновлена, версия " + Upd.VER);
    W("#news").hidden = false;
  }
  H.ver = Upd.VER;
  fe();
  upUI();
  setTimeout(() => upCheck(), window.__UPD ? 300 : 3500);
  setInterval(() => upCheck(), 18e5);
}
// Кнопка «назад» на телефоне: закрывает экран, в гонке ставит паузу.
window.__back = () => {
  if (!W("#rpb").hidden) return (W("#rpb").click(), !0);
  if (Orders.open) return (Orders.show(0), !0);
  if (!W("#jend").hidden) return (Orders.shut(), !0);
  if (!W("#ctl").hidden) return (W("#cbk").click(), !0);
  if (en === "race") {
    if (!W("#res").hidden) W("#rx").click();
    else (W("#pause").hidden ? W("#pz") : W("#pc")).click();
    return !0;
  }
  if (!W("#news").hidden) return (W("#nwk").click(), !0);
  const back = Ae(".scr:not([hidden]) .back")[0];
  return back ? (back.click(), !0) : !1;
};
window.__g = {
  get car() {
    return Nn;
  },
  day: () => ec().d,
  get p2() {
    return Ot;
  },
  get ghost() {
    return vn;
  },
  cam2: Bi,
  wxSet: Vl,
  keys2: ia,
  snd: ms,
  junk: ki,
  CUPS: ro,
  S: H,
  get me() {
    return F;
  },
  get bots() {
    return Fi;
  },
  get race() {
    return I;
  },
  get rem() {
    return Qn;
  },
  get lob() {
    return Dt;
  },
  net: ce,
  step: Nm,
  keys: Ks,
  offline: Qs,
  get world() {
    return ne;
  },
  R: he,
  // Диагностика действий: тесты читают, но не записывают реальные жесты.
  get input(){return {steer:Vi,steerPointer:on?.id??null,touches:[...gs.values()]};},
  load: oo,
};
(async () => {
  try {
    await Promise.race([
      document.fonts.load('20px "Russo One"', "\u0421\u0442\u0430A1"),
      new Promise((n) => setTimeout(n, 1500)),
    ]);
  } catch {}
  try {
    await decodeMountain();
    // старый телефон без распаковщика просто оставит прежнюю машину
    await Man.load().catch((e) => console.log(e));
    await Hero.load().catch(() => {});
    (yi(),
      js(),
      oo(H.track),
      Gi(),
      En("menu"),
      ln());
    window.__noadapt ||
      (await Promise.race([
        he.compileAsync(showroom, Xt).catch(() => {}),
        new Promise((n) => setTimeout(n, 4000)),
      ]));
    (W("#boot").remove(),
      requestAnimationFrame(Fm),
      upStart());
    let n = new URLSearchParams(location.search).get("r");
    n &&
      /^[A-Z0-9]{5}$/i.test(n) &&
      (history.replaceState(0, "", location.pathname), nc(n.toUpperCase(), !1));
  } catch (n) {
    W("#boot span").textContent =
      "\u0418\u0433\u0440\u0430 \u043D\u0435 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u043B\u0430\u0441\u044C: " +
      n.message;
  }
  "serviceWorker" in navigator &&
    !/claude/.test(location.hostname) &&
    Upd.SITE &&
    navigator.serviceWorker.register("sw.js").catch(() => {});
})();
/*! Bundled license information:

three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2024 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
