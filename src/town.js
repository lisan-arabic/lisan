// ---------- Образцовый район Каменграда: 16 кварталов между улицами сети. Дома собираются из корпусов с настоящими
// пролётами: окна утоплены в стену, под ними балконы, карнизы, входы. Дворы (асфальт, плитка, площадки) это карта
// расстояний, её читают и земля, и физика.
const TOWN_ST = [ // этаж, первый этаж, шаг окон, полуширина окна, подоконник, верх окна, глубина, скругление
  [2.9, 2.9, 3.0, 0.74, 0.85, 2.35, 0.16, 0], // 0 панель
  [3.3, 4.0, 2.7, 0.56, 0.75, 2.6, 0.3, 1], // 1 кирпич, старый город
  [3.4, 4.2, 2.9, 0.6, 0.7, 2.65, 0.26, 0], // 2 штукатурка с лепниной
  [3.6, 4.8, 1.5, 0.7, 0.05, 3.52, 0.07, 0], // 3 стеклянный деловой
  [3.1, 4.2, 3.4, 1.0, 0.45, 2.6, 0.22, 0], // 4 современный жилой
  [4.5, 5.2, 6.0, 2.5, 1.5, 3.4, 0.2, 0], // 5 торговый
];
const townCols = (st, W) => Math.max(1, Math.floor(W / TOWN_ST[st][2] + 0.3)), townH = (st, n) => TOWN_ST[st][1] + (n - 1) * TOWN_ST[st][0] + (st === 3 ? 1.1 : 1.3);
// чей сейчас зелёный: 0 вдоль z, 1 вдоль x. Время общее для всех игроков
const townLight = (j, axis, t = Date.now() / 1000) => { const q = (t + j * 7.3 + (axis ? 13 : 0)) % 26; return q < 10.4 ? 2 : q < 13 ? 1 : 0; };
function townMats(rn, noiseT, night, plain) {
  const f = (v) => v.toFixed(3), P = (a, b, c, d) => `vec4[6](${TOWN_ST.map((s) => `vec4(${[a, b, c, d].map((i) => f(s[i])).join()})`).join()})`;
  const facade = (w, inst) => {
    puddle(w);
    w.uniforms.uNight = night;
    w.uniforms.dt = { value: noiseT };
    w.uniforms.uWet = be.wet;
    w.vertexShader = inst
      ? "attribute vec3 of;attribute float pt;attribute vec2 hs;varying vec4 vF,vG;varying vec3 vBn;\n" + w.vertexShader.replace("#include <begin_vertex>", `vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vec3 transformed=position+of/sz,q3=transformed*sz;float sd3=step(.5,abs(normal.x));vBn=normalize(mat3(instanceMatrix)*(normal/sz));
vF=vec4(sd3>.5?-sign(normal.x)*q3.z:(normal.z<0.?-q3.x:q3.x),q3.y,sd3>.5?sz.z:sz.x,sz.y);vG=vec4(normal.y>.5?9.:pt>.5?8.:hs.x,hs.y,step(.5,normal.z),0.);`)
      : "attribute vec4 fa,fb;varying vec4 vF,vG;varying vec3 vBn;\n" + w.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=fa;vG=fb;vBn=normal;");
    w.fragmentShader = w.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec4 vF,vG;varying vec3 vBn;uniform float uNight,uWet;uniform sampler2D dt;float gGl=0.,gFr=0.,gSk=1.,gHt=0.,gDay=0.;vec3 gLit=vec3(0.),gR=vec3(0.,1.,0.);
float bh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4581.3);}
const vec4 S1[6]=${P(0, 1, 2, 3)};const vec4 S2[6]=${P(4, 5, 6, 7)};`)
      .replace("#include <map_fragment>", `{float st=floor(vG.x+.5),sd=floor(vG.y+.5),u=vF.x,y=vF.y,W=vF.z,H=vF.w;vec3 c=diffuseColor.rgb;
 float aa=max(fwidth(u),fwidth(y))+.006,nr=1.-smoothstep(30.,95.,vFogDepth),md=1.-smoothstep(120.,380.,vFogDepth);
 vec3 t2=texture2D(dt,vec2(u+sd*3.,y)*.027).rgb,t1=vFogDepth<${[90, 160, 400][be.tier]}.?texture2D(dt,vec2(u+sd,y)*.23).rgb:t2;
 if(st>7.5){ // крыши и парапеты
  if(st<8.5)c*=.8+.3*t2.g;
  else if(st<9.5)c=vec3(.19,.185,.18)*(.65+.5*texture2D(dt,vFW.xz*.09).g+.3*t1.r*nr);
  else{float s=fract(u/.55);c*=(.8+.35*t2.g)*(1.-.35*nr*smoothstep(.1,.03,s)+.2*nr*smoothstep(.1,.16,s)*smoothstep(.3,.16,s));}
 }else{
 vec3 N=normalize(vBn),V=normalize(cameraPosition-vFW),T=vec3(N.z,0.,-N.x);float nv=max(dot(V,N),.07);vec2 sl=vec2(dot(V,T),V.y)/nv;sl*=min(1.,6./(length(sl)+.001));
 int si=int(st);vec4 A=S1[si],B=S2[si];float shop=step(.5,vG.z),cols=max(1.,floor(W/A.z+.3)),cw=W/cols,uu=(u+W*.5)/cw,i=floor(uu),fx=(fract(uu)-.5)*cw;
 float gr=1.-step(A.y,y),j=gr>.5?0.:1.+floor((y-A.y)/A.x),fy=gr>.5?y:y-A.y-(j-1.)*A.x,h1=bh(vec2(i,j)+sd*1.7),h2=bh(vec2(j,i)+sd*.37+3.);
 float bm=floor(vG.w+.5),per=floor(bm/16.),ph=bm-per*16.,bal=per>.5&&gr<.5?1.-step(.5,abs(mod(i,per)-ph)):0.;
 // стена
 if(st<.5){float e=max(smoothstep(cw*.5-.03-aa,cw*.5-.02,abs(fx)),1.-smoothstep(.02,.03+aa,fy));c*=(.93+.1*bh(vec2(i,j)+sd))*(1.-.4*e*md);}
 else if(st<1.5){float ro=floor(y/.078),bx=u/.26+mod(ro,2.)*.5,mo=max(1.-smoothstep(.1,.1+aa/.078,fract(y/.078)),1.-smoothstep(.04,.04+aa/.26,fract(bx)));float bn=1.-smoothstep(9.,34.,vFogDepth);c*=mix(1.,.74+.5*bh(vec2(floor(bx),ro)),bn)*(.86+.28*t1.g);c=mix(c,vec3(.43,.40,.36),mo*bn*.75);gHt=-mo*bn*.008;
  if(gr>.5)c=mix(c,vec3(.34,.32,.29)*(.8+.3*t1.r),step(y,.9));}
 else if(st<2.5){if(gr>.5){float g=1.-smoothstep(.04,.05+aa,fract(y/.52)*.52);c*=(.90+.08*t1.r)*(1.-.45*g*md);gHt=-g*nr*.02;}gHt+=t1.r*nr*.003;}
 else if(st<3.5){c=mix(c,vec3(.07,.085,.095),.5);}
 else if(st<4.5){float k=bh(vec2(floor(i*.5),sd));if(k>.80){float pl=u/.16;c=vec3(.23,.135,.075)*(.7+.5*bh(vec2(floor(pl),sd)))*(1.-.5*nr*(1.-smoothstep(.06,.12,fract(pl))));}else if(k>.60)c=vec3(.15,.155,.165)*(.9+.2*t1.r);}
 else{vec2 pn=vec2(u/1.5,y/.9);vec2 q=fract(pn);float e=max(1.-smoothstep(.015,.02+aa/1.5,q.x),1.-smoothstep(.02,.03+aa/.9,q.y));c*=(.94+.08*bh(floor(pn)+sd))*(1.-.4*e*md);}
 c*=.84+.24*t2.g+.07*(t1.r-.5);c*=1.-.10*smoothstep(.45,.9,texture2D(dt,vec2(u*.11+sd,y*.03)).g)*smoothstep(H,H-3.,y);c*=mix(.70,1.,smoothstep(0.,2.2,y));c*=mix(1.,.84,uWet);
 // проём: всё, что глубже плоскости стены, сдвигается по взгляду
 float hw=A.w+bal*.28,lo=mix(B.x,.06,bal),hi=B.y,dp=B.z;vec2 f=vec2(fx,fy);float on=step(y,H-1.15);
 if(gr>.5){if(shop>.5){hw=cw*.5-(st<2.5&&st>.5?.42:.2);lo=.42;hi=st>4.5?4.4:3.2;dp=.34;if(abs(mod(i,3.)-1.)<.5)lo=.04;}else if(st>2.5&&st<3.5){hi=4.5;}else{lo=max(lo,1.1);hi=min(hi+.3,A.y-.5);}}
 else if(st>4.5)on*=step(.45,bh(vec2(floor(i*.5),sd+2.)));
 float ar=B.w*(1.-shop*gr)*.5*hw;
 #define HOLE(q,m) (smoothstep(-aa,0.,hw-(m)-abs(q.x))*smoothstep(-aa,0.,q.y-lo-(m))*smoothstep(-aa,0.,hi-(m)-ar*q.x*q.x/(hw*hw)-q.y))
 float o=on*HOLE(f,0.);
 if(st>.5&&st<2.5&&gr*shop<.5){float s=on*step(abs(fx),hw+.17)*step(lo-.17,fy)*step(fy,hi+.2)*(1.-o);c=mix(c,vec3(.50,.48,.43)*(.85+.25*t1.g),s*.85*md);}
 if(st>.5&&st<4.5&&!(st>2.5&&st<3.5)&&gr<.5)c=mix(c,c*.62,(1.-smoothstep(.06,.07+aa,abs(fy-lo+.10)))*step(abs(fx),hw+.2)*on*nr*(1.-bal)); // тень под отливом
 if(o>.001){vec2 g=vFogDepth<${[120, 220, 600][be.tier]}.?f-sl*dp:f;float gi=HOLE(g,0.);
  vec3 side=c*(g.y>hi-ar*g.x*g.x/(hw*hw)?.34:g.y<lo?1.02:.58);
  float fm=st>2.5&&st<3.5?.03:.065,pane=HOLE(g,fm),mu=st>2.5&&st<3.5?0.:gr*shop>.5?1.-smoothstep(.03,.03+aa,abs(abs(g.x)-hw*.36)):max(1.-smoothstep(.028,.028+aa,abs(g.x+(bal>.5?hw*.3:0.))),(st<1.5&&bal<.5)?(1.-smoothstep(.022,.022+aa,abs(g.y-(lo+(hi-lo)*.7))))*.9:0.);
  if(gr*shop>.5)mu=max(mu,1.-smoothstep(.03,.03+aa,abs(g.y-hi+.62)));
  if(gr*shop>.5&&lo<.1)mu=max(1.-smoothstep(.035,.035+aa,abs(abs(g.x)-.62)),max(1.-smoothstep(.02,.02+aa,abs(g.x)),max(step(g.y,.16),1.-smoothstep(.03,.03+aa,abs(g.y-2.2)))));
  pane*=1.-mu*mix(1.,.5,1.-md);vec3 fc=gr*shop>.5?mix(vec3(.05,.054,.058),vec3(.085,.06,.045),step(.6,bh(vec2(sd,3.)))):st<.5||(st>1.5&&st<2.5)?vec3(.52,.51,.48):st>2.5?vec3(.055,.06,.065):vec3(.20,.13,.085);vec3 gc;float lit;
  if(gr*shop>.5){ // витрина с глубиной
   vec2 b=f-sl*2.6;float flr=step(b.y,.25),cl=step(3.0,b.y);vec2 it=vec2(floor(b.x*3.4+sd),floor(b.y*2.4));vec3 wl=mix(vec3(.36,.29,.21),vec3(.26,.28,.30),bh(vec2(sd,i*.0+5.)));
   vec3 gd=mix(vec3(.08+.34*bh(it+3.)),.10+.40*vec3(bh(it),bh(it+7.),bh(it+13.)),.38)*(.8+.4*t1.b);float sf=step(.16,fract(b.y*2.4))*step(fract(b.y*2.4),.55+.45*bh(it+5.))*step(.12,fract(b.x*3.4+sd))*step(b.y,2.2)*step(.3,h1)*step(.18,bh(it+21.));gc=mix(wl,gd,sf*.85*nr);gc=mix(gc,vec3(.20,.17,.14),flr);gc=mix(gc,vec3(.55,.53,.48),cl);gDay=1.;
   gc*=.82;lit=step(.22,h2)*1.15;gLit=mix(vec3(1.,.80,.55),vec3(.92,.95,1.),step(.6,bh(vec2(sd,9.))))*(gc*1.5+.10);
  }else{float cu=step(.5,h1)*smoothstep(-.01,.02,abs(g.x)-hw*(.25+.55*h2)),bl=st>2.5&&st<3.5?step(hi-(hi-lo)*h2*.7,g.y)*step(.45,h1):0.;
   vec3 rm=vec3(.030,.036,.042),rl=vec3(1.);
   if(vFogDepth<${[42, 70, 95][be.tier]}.&&cu<.5){ // комната: луч за стеклом доходит до стены, пола или потолка
    float bx=cw*.5-.05,tp=(gr>.5?A.y:A.x)-.22,tx=(sl.x>0.?g.x+bx:bx-g.x)/max(abs(sl.x),.001),ty=(sl.y>0.?g.y:tp-g.y)/max(abs(sl.y),.001),t=min(3.3,min(tx,ty));vec2 q=g-sl*t;
    vec3 wl=h1<.33?vec3(.52,.44,.33):h1<.62?vec3(.42,.47,.46):vec3(.55,.52,.47);wl=mix(wl,vec3(.50,.52,.54),st>2.5&&st<3.5?1.:0.);
    if(t>3.29){float f1=step(abs(q.x-(h2-.5)*.9),.75)*step(q.y,.55+.5*h1),f2=step(abs(q.x+(h2-.5)*1.1),.3)*step(abs(q.y-1.7),.24);wl=mix(wl,mix(vec3(.16,.10,.07),vec3(.12,.19,.24),h2),f1);wl=mix(wl,vec3(.10,.12,.10)+.3*t1,f2);}
    else if(ty<tx)wl=sl.y>0.?vec3(.25,.16,.09)*(.8+.3*t1.r):vec3(.66,.65,.62);else{float cb=step(h2,.5)*step(1.6,t)*step(q.y,2.05);wl=mix(wl*.82,vec3(.22,.15,.10),cb);}
    rl=wl*exp(-t*.10)*2.1;rm=mix(rm,wl*exp(-t*.42)*.42,nr);}
   gc=mix(rm,vec3(.33,.30,.25)*(.7+.4*h2)*(.85+.15*sin(g.x*38.)*nr),max(cu,0.));gc=mix(gc,vec3(.24,.25,.25),bl);if(st>2.5&&st<3.5&&fy<.75)gc=vec3(.030,.038,.045);
   lit=step(st>2.5&&st<3.5?.62:.50,bh(vec2(i*1.7+j,j*3.1+sd)));gLit=(h2<.7?vec3(1.,.72,.42):vec3(.85,.90,1.))*(.28+.55*h1)*(cu>.5?vec3(.8):rl)*(st>2.5&&st<3.5&&fy<.75?0.:1.)*(.75+.5*smoothstep(lo,hi,g.y));}
  vec3 gl=mix(fc*(.8+.2*t1.g),gc,pane);c=mix(c,mix(side,gl,gi),o);gGl=o*gi*pane;gLit*=gGl*lit;
  float k=st>2.5&&st<3.5?1.:0.;vec3 Ng=normalize(N+(T*(h1-.5)+vec3(0.,h2-.5,0.))*.035*(1.+k));gR=reflect(-V,Ng);gFr=gGl*mix(.07+.34*k,1.,pow(1.-clamp(dot(V,Ng),0.,1.),4.));
  gSk=smoothstep(-.03,.03,gR.y-texture2D(dt,vec2(atan(gR.x,gR.z)*.41,.13)).g*.42+.04);}
 }diffuseColor.rgb=c;}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,gGl);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + (be.tier ? "if(gHt!=0.&&gGl<.1){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float de=dot(px,r1);normal=normalize(abs(de)*normal-sign(de)*(dFdx(gHt)*r1+dFdy(gHt)*r2)*1.6);}" : ""))
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gLit*(uNight*1.25+.07*gDay);")
      .replace("#include <opaque_fragment>", "if(gFr>.004){vec3 sk=textureCube(uSky,vec3(gR.x,abs(gR.y)+.02,gR.z)).rgb;outgoingLight=mix(outgoingLight,mix(sk*vec3(.36,.35,.33)*(.7+.6*texture2D(dt,vec2(atan(gR.x,gR.z)*1.7,gR.y*.9)).b),sk,gSk),min(gFr,.9));}\n#include <opaque_fragment>");
  };
  if (plain) return rn(new ye({ color: 0xffffff, roughness: 0.88 }), (w) => facade(w, 1), "townplain");
  const house = rn(new ye({ vertexColors: !0, roughness: 0.88 }), (w) => facade(w), "townhouse");
  const part = rn(new ye({ vertexColors: !0, roughness: 0.72 }), (w) => {
    w.uniforms.dt = { value: noiseT };
    w.fragmentShader = w.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D dt;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.82+.34*texture2D(dt,(vFW.xz+vFW.y*.7)*.31).g;");
  }, "townpart");
  const sign = rn(new ye({ vertexColors: !0, roughness: 0.6, map: townSigns(), alphaTest: 0.45 }), (w) => {
    w.uniforms.uNight = night;
    w.fragmentShader = w.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.10+1.25*uNight);");
  }, "townsign");
  const car = rn(new ye({ vertexColors: !0, roughness: 0.35, metalness: 0.1 }), null, "towncar");
  const lens = rn(new Mn({ color: 0xffffff }), (w) => {
    w.uniforms.uL = { value: 0 };
    lens.userData.t = w.uniforms.uL;
    w.vertexShader = "attribute vec3 sg;uniform float uL;varying vec3 vL;\n" + w.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat q=mod(uL+sg.x*7.3+sg.y*13.,26.),s=q<10.4?2.:q<13.?1.:0.;vL=(sg.z<.5?vec3(1.,.09,.05):sg.z<1.5?vec3(1.,.55,.03):vec3(.08,1.,.42))*(abs(s-sg.z)<.5?1.:.07);");
    w.fragmentShader = "varying vec3 vL;\n" + w.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=vL;");
  }, "townlens");
  const bus = rn(new ye({ vertexColors: !0, roughness: 0.4 }), null, "towncar");
  return { house, part, sign, car, lens, bus };
}
// накопитель треугольников
class TownBuf {
  constructor(pic) { this.pic = pic; this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.uv = []; this.ix = []; }
  quad(A, B, C, D2, N, col, a, b) { const e = this.p.length / 3; this.p.push(...A, ...B, ...C, ...D2); for (let k = 0; k < 4; k++) { this.n.push(...N); this.c.push(...col); } if (a) for (const q of a) { this.a.push(...q); this.b.push(...b); } if (this.pic) for (let k = 0; k < 4; k++) this.uv.push(0.985, 0.015); this.ix.push(e, e + 1, e + 2, e, e + 2, e + 3); }
  // прямоугольник с картинкой из листа вывесок
  face(A, B, C, D2, N, col, u0, v0, u1, v1) { this.quad(A, B, C, D2, N, col); const l = this.uv.length; [u0, v0, u1, v0, u1, v1, u0, v1].forEach((q, i) => (this.uv[l - 8 + i] = q)); }
  tri(A, B, C, N, col, a, b) { const e = this.p.length / 3; this.p.push(...A, ...B, ...C); for (let k = 0; k < 3; k++) { this.n.push(...N); this.c.push(...col); } if (a) for (const q of a) { this.a.push(...q); this.b.push(...b); } if (this.pic) for (let k = 0; k < 3; k++) this.uv.push(0.985, 0.015); this.ix.push(e, e + 1, e + 2); }
  mesh(mat, x, z) {
    if (!this.ix.length) return null;
    const g = new Ce(), f = (a, n) => new De(new Float32Array(a), n);
    g.setAttribute("position", f(this.p, 3));
    g.setAttribute("normal", new De(new Int8Array(this.n.map((v) => Math.round(v * 127))), 3, !0));
    g.setAttribute("color", new De(new Uint8Array(this.c.map((v) => Lt(Math.round(v * 255), 0, 255))), 3, !0));
    if (this.a.length) { g.setAttribute("fa", f(this.a, 4)); g.setAttribute("fb", f(this.b, 4)); }
    if (this.uv.length) g.setAttribute("uv", f(this.uv, 2));
    g.setIndex(this.ix);
    g.computeBoundingSphere();
    const m = new qt(g, mat);
    m.position.set(x, 0, z);
    return m;
  }
}
const townHex = (() => { const m = new Map(); return (h) => m.get(h) || m.set(h, new Bt(h).toArray()).get(h); })();
// Система координат дома: u вдоль фасада, v к улице, y от земли
class TownFrame {
  constructor(buf, x, y, z, a) { Object.assign(this, { buf, x, y, z, s: Math.sin(a), k: Math.cos(a) }); }
  P(u, y, v) { return [this.x + this.k * u + this.s * v, this.y + y, this.z - this.s * u + this.k * v]; }
  N(u, y, v) { return [this.k * u + this.s * v, y, -this.s * u + this.k * v]; }
  // ящик: центр (u, v), низ y, размеры; faces: f b l r t n (низ)
  box(u, y, v, su, sy, sv, hex, faces = "fblrt") {
    const c = townHex(hex), q = (A, B, C, D2, N) => this.buf.quad(this.P(...A), this.P(...B), this.P(...C), this.P(...D2), this.N(...N), c), a = u - su / 2, b = u + su / 2, d = v - sv / 2, e = v + sv / 2, h = y + sy;
    faces.includes("f") && q([a, y, e], [b, y, e], [b, h, e], [a, h, e], [0, 0, 1]);
    faces.includes("b") && q([b, y, d], [a, y, d], [a, h, d], [b, h, d], [0, 0, -1]);
    faces.includes("r") && q([b, y, e], [b, y, d], [b, h, d], [b, h, e], [1, 0, 0]);
    faces.includes("l") && q([a, y, d], [a, y, e], [a, h, e], [a, h, d], [-1, 0, 0]);
    faces.includes("t") && q([a, h, e], [b, h, e], [b, h, d], [a, h, d], [0, 1, 0]);
    faces.includes("n") && q([a, y, d], [b, y, d], [b, y, e], [a, y, e], [0, -1, 0]);
  }
  // стойка с n гранями
  pole(u, y, v, r0, r1, h, hex, n = 6, cap = 1) {
    const c = townHex(hex);
    for (let i = 0; i < n; i++) {
      const A = (i / n) * 6.2832, B = ((i + 1) / n) * 6.2832, M = (A + B) / 2, p = (t, r, Y) => this.P(u + Math.cos(t) * r, Y, v - Math.sin(t) * r);
      this.buf.quad(p(A, r0, y), p(B, r0, y), p(B, r1, y + h), p(A, r1, y + h), this.N(Math.cos(M), 0, -Math.sin(M)), c);
      cap && this.buf.tri(p(A, r1, y + h), p(B, r1, y + h), this.P(u, y + h, v), [0, 1, 0], c);
    }
  }
  // маркиза или козырёк со скатом
  awn(u, y, v, su, sv, drop, hex) { const c = townHex(hex).map((q) => q * 0.62 + 0.012), a = u - su / 2, b = u + su / 2, l = Math.hypot(sv, drop), P = this.P.bind(this); this.buf.quad(P(a, y - drop, v + sv), P(b, y - drop, v + sv), P(b, y, v), P(a, y, v), this.N(0, sv / l, drop / l), c); this.buf.quad(P(a, y - drop - 0.22, v + sv), P(b, y - drop - 0.22, v + sv), P(b, y - drop, v + sv), P(a, y - drop, v + sv), this.N(0, 0, 1), c.map((q) => q * 0.8)); this.buf.quad(P(b, y - drop, v + sv - 0.01), P(a, y - drop, v + sv - 0.01), P(a, y - 0.03, v), P(b, y - 0.03, v), this.N(0, -sv / l, -drop / l), c.map((q) => q * 0.45)); }
}
// вывески: слово, фон (пусто: отдельные буквы на фасаде), цвет букв, шрифт, значок
const TOWN_SIGNS = [
  ["КОФЕ", "#5b3524", "#f6e7cf", 1, "cup"], ["Пекарня", "#e8d3a6", "#6a3b1c", 2, "loaf"], ["АПТЕКА", "#f2f5f2", "#1d8a4b", 0, "cross"], ["Цветы", "#3f6b46", "#fbeef0", 2, "flower"], ["Книги", "#27384f", "#f1e6cf", 2, "book"], ["ПРОДУКТЫ", "#c4352b", "#ffffff", 0, "cart"], ["ОБУВЬ", "#22262a", "#f2f2ee", 1, ""], ["БАРБЕР", "#1b1e22", "#e9c98a", 1, "pole"],
  ["ОПТИКА", "#e9eef0", "#1f5f86", 0, "glasses"], ["Чайная", "#6d2b2b", "#f2dcae", 2, "cup"], ["СПОРТ", "#1f6fb0", "#ffffff", 3, ""], ["Игрушки", "#f2b632", "#7c2352", 2, "star"], ["ОТЕЛЬ", "", "#fff4dc", 1, ""], ["БАНК", "", "#e9f1f4", 0, ""], ["ГАЛЕРЕЯ", "", "#ffffff", 1, ""], ["РЫНОК", "", "#ffe2a8", 0, ""],
  ["АВТОЗАПЧАСТИ", "", "#ffffff", 3, ""], ["ШКОЛА", "", "#fff6e2", 0, ""], ["БИЗНЕС-ЦЕНТР", "", "#eef4f6", 1, ""], ["КИНО", "", "#ffb9a6", 3, ""], ["МОЙКА", "", "#ffffff", 3, ""], ["АВТОСАЛОН", "", "#ffffff", 3, ""], ["АВТОВОКЗАЛ", "", "#ffffff", 0, ""], ["СТАДИОН", "", "#ffffff", 3, ""],
  ["КАМЕНГРАД-СИТИ", "", "#f4f8fa", 1, ""], ["МЕБЕЛЬ", "#8a6b4a", "#fff6e6", 0, ""], ["РЕМОНТ ЧАСОВ", "#23393c", "#e8dcb8", 1, "clock"], ["Пицца", "#b3321f", "#fff0d2", 2, "slice"], ["ЭЛЕКТРОНИКА", "#12324a", "#8fe0ff", 0, ""], ["ХИМЧИСТКА", "#e6f0f4", "#2b6fa3", 0, "drop"], ["Столовая", "#d9742b", "#fff6e6", 2, ""],
], TOWN_SHOPS = [0, 1, 5, 2, 3, 7, 4, 8, 27, 9, 6, 30, 10, 29, 11, 28, 25, 26];
// доля длины клетки под слово (клетка 8 × 1)
const townSignW = (n) => Math.min(8, TOWN_SIGNS[n][0].length * 0.64 + (TOWN_SIGNS[n][4] ? 1.15 : 0) + (TOWN_SIGNS[n][1] ? 0.75 : 0.2));
let townSignTex = null;
function townSigns() {
  if (townSignTex) return townSignTex;
  const c = document.createElement("canvas"), q = (c.width = c.height = 1024, c.getContext("2d")), t = (townSignTex = new Ln(c));
  const icon = (k, x, y, r, col, bg) => {
    q.save(); q.translate(x, y); q.scale(r, r); q.fillStyle = q.strokeStyle = col; q.lineWidth = 0.2; q.lineCap = q.lineJoin = "round";
    const P = (...a) => { q.beginPath(); a.forEach(([u, v], i) => q[i ? "lineTo" : "moveTo"](u, v)); }, O = (u, v, e, a = 0, b = 7) => { q.beginPath(); q.arc(u, v, e, a, b); };
    if (k === "cup") { P([-0.7, -0.2], [0.45, -0.2], [0.3, 0.75], [-0.55, 0.75]); q.fill(); O(0.5, 0.15, 0.28, -1.5, 1.6); q.stroke(); for (const u of [-0.35, 0.1]) { P([u, -0.45], [u + 0.12, -0.65], [u, -0.9]); q.lineWidth = 0.12; q.stroke(); } }
    else if (k === "cross") { q.fillRect(-0.26, -0.85, 0.52, 1.7); q.fillRect(-0.85, -0.26, 1.7, 0.52); }
    else if (k === "loaf") { O(0, 0.1, 0.8, Math.PI, 0); q.lineTo(0.8, 0.55); q.lineTo(-0.8, 0.55); q.fill(); q.strokeStyle = bg; q.lineWidth = 0.12; for (const u of [-0.35, 0, 0.35]) { P([u - 0.1, 0.1], [u + 0.1, -0.35]); q.stroke(); } }
    else if (k === "flower") { for (let i = 0; i < 6; i++) { O(Math.cos(i * 1.047) * 0.5, Math.sin(i * 1.047) * 0.5, 0.34); q.fill(); } q.fillStyle = "#f2c23a"; O(0, 0, 0.28); q.fill(); }
    else if (k === "book") { P([0, -0.5], [-0.9, -0.7], [-0.9, 0.55], [0, 0.75], [0.9, 0.55], [0.9, -0.7]); q.fill(); q.strokeStyle = bg; q.lineWidth = 0.1; P([0, -0.5], [0, 0.75]); q.stroke(); }
    else if (k === "cart") { P([-0.95, -0.65], [-0.6, -0.65], [-0.35, 0.35], [0.65, 0.35], [0.85, -0.35], [-0.5, -0.35]); q.stroke(); for (const u of [-0.2, 0.5]) { O(u, 0.7, 0.16); q.fill(); } }
    else if (k === "pole") { q.fillStyle = "#f2f2ee"; q.fillRect(-0.3, -0.9, 0.6, 1.8); q.save(); q.beginPath(); q.rect(-0.3, -0.9, 0.6, 1.8); q.clip(); q.lineWidth = 0.22; for (let i = -3; i < 4; i++) { q.strokeStyle = i & 1 ? "#c4352b" : "#2b5fa3"; P([-0.5, i * 0.42 + 0.3], [0.5, i * 0.42 - 0.3]); q.stroke(); } q.restore(); }
    else if (k === "glasses") { for (const u of [-0.5, 0.5]) { O(u, 0.1, 0.38); q.stroke(); } P([-0.12, 0.05], [0.12, 0.05]); q.stroke(); }
    else if (k === "star") { P(...Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283 - 1.571, e = i & 1 ? 0.42 : 0.95; return [Math.cos(a) * e, Math.sin(a) * e]; })); q.fill(); }
    else if (k === "clock") { O(0, 0, 0.78); q.stroke(); P([0, -0.5], [0, 0], [0.35, 0.2]); q.stroke(); }
    else if (k === "slice") { P([-0.8, -0.6], [0.8, -0.6], [0, 0.95]); q.fill(); q.fillStyle = bg; for (const [u, v] of [[-0.25, -0.2], [0.3, -0.3], [0, 0.3]]) { O(u, v, 0.16); q.fill(); } }
    else if (k === "drop") { P([0, -0.9], [0.55, 0.15]); q.arc(0, 0.25, 0.56, -0.2, 3.34); q.closePath(); q.fill(); }
    q.restore();
  };
  const draw = () => {
    q.clearRect(0, 0, 1024, 1024);
    TOWN_SIGNS.forEach(([t0, bg, fg, f, ic], n) => {
      const x = (n & 1) * 512, y = (n >> 1) * 64, w = townSignW(n) * 64;
      q.save(); q.beginPath(); q.rect(x, y, 512, 64); q.clip();
      if (bg) { q.fillStyle = bg; q.fillRect(x, y, w, 64); q.strokeStyle = fg; q.globalAlpha = 0.55; q.lineWidth = 2; q.strokeRect(x + 5, y + 5, w - 10, 54); q.globalAlpha = 1; }
      else { q.fillStyle = fg; q.globalAlpha = 0.004; q.fillRect(x, y, 512, 64); q.globalAlpha = 1; }
      const o = ic ? 62 : bg ? 22 : 5;
      ic && icon(ic, x + 38, y + 32, 17, fg, bg);
      q.fillStyle = fg; q.textBaseline = "middle"; q.textAlign = "center";
      q.font = [`700 ${bg ? 38 : 56}px M42, sans-serif`, `500 ${bg ? 36 : 54}px M42, sans-serif`, `italic 700 ${bg ? 42 : 56}px Georgia, "Times New Roman", serif`, `800 ${bg ? 40 : 58}px M42, sans-serif`][f];
      q.fillText(t0, x + o + (w - o - (bg ? 20 : 5)) / 2, y + 34, w - o - (bg ? 20 : 5));
      q.restore();
    });
    q.fillStyle = "#fff"; q.fillRect(960, 960, 64, 64);
    t.needsUpdate = !0;
  };
  t.colorSpace = Ye; t.anisotropy = AF;
  draw();
  document.fonts?.load?.("700 40px M42", "Кофе").then(draw, () => {});
  return t;
}
// Районы: границы кварталов по улицам, что в каждом квартале, где остановки. Прямоугольники и улицы задаёт tools/world/gen.py
const TOWN_PLAN = [
  { seed: 4801, xs: [2438, 2150, 1860, 1490, 1126], zs: [-4374, -4600, -4748, -4960, -5184],
    make: ["perim", "square", "office", "office", "service", "perim", "market", "hotel", "panel", "green", "mall", "panel", "panel", "modern", "school", "modern"],
    stops: [[1700, -4374], [2300, -4748], [1300, -4748], [1700, -5184], [1126, -4860], [2438, -4860], [1990, -4960]] },
  { seed: 5203, xs: [1125, 844, 600, 340, 75], zs: [-4125, -4360, -4600, -4765, -4960, -5188], mid: [562, 566, 618, 672, 688],
    make: ["office", "city", "modern", "perim", "perim", "cinema", "perim", "office", "salon", "perim", "perim", "panel", "modern", "green", "school", "perim", "station", "panel", "arena", "panel"],
    stops: [[980, -4125], [450, -4125], [980, -4600], [420, -4600], [980, -4762], [300, -4960], [1125, -4300], [960, -5188]] },
];
// Набор районов. Карта дворов общая: один лист на весь прямоугольник, каждый район заполняет свою часть
class Towns {
  constructor(w) {
    const r = (this.r = w.c.info.town), W = (this.mw = Math.ceil((r.x1 - r.x0) / 1.28 / 8) * 8), H2 = (this.mh = Math.ceil((r.z1 - r.z0) / 1.28 / 8) * 8);
    this.w = w; this.pix = new Uint8Array(W * H2 * 4); this.tex = new Po(this.pix, W, H2);
    Object.assign(this.tex, { magFilter: Vn, minFilter: Vn, needsUpdate: !0 });
    this.u = { map: { value: this.tex }, box: { value: new Le(r.x0, r.z0, 1 / (r.x1 - r.x0), 1 / (r.z1 - r.z0)) } };
    this.list = w.c.info.towns.map((q, k) => new Town(w, this, q, TOWN_PLAN[k], k));
  }
  get serves() { return this.list.flatMap((t) => t.serves); }
  get mat() { return this.list[0].mat; }
  inside(x, z) { return this.list.some((t) => t.inside(x, z)); }
  paved(x, z) {
    const t = this.list.find((q) => q.on && q.inside(x, z));
    if (!t) return !1;
    const r = this.r, i = Math.min(this.mw - 1, Math.floor(((x - r.x0) / (r.x1 - r.x0)) * this.mw)), j = Math.min(this.mh - 1, Math.floor(((z - r.z0) / (r.z1 - r.z0)) * this.mh)), e = (j * this.mw + i) * 4;
    return this.pix[e] > 128 || this.pix[e + 1] > 128;
  }
  kit() { const w = this.w; this.mats ||= townMats(rn, c_(), w.mat.night); this.greens ||= new CityGreens(w, rn); return this.mats; }
  step(eyes, hurry) {
    // ближний район строится первым; вдвоём за кадр не строятся
    const l = this.list.map((t) => [Math.min(...eyes.map((p) => t.dist(p[0], p[1]))), t]).sort((a, b) => a[0] - b[0]);
    let busy = 0;
    for (const [d, t] of l) { t.step(eyes, hurry, d, busy); t.todo && (busy = 1); }
    this.greens?.step(eyes[0][0], eyes[0][1], hurry);
  }
  plan() { for (const t of this.list) t.plan(); }
  // перекрёсток на границе принадлежит первому району, который до него дотягивается
  owner(x, z) { return this.list.find((t) => t.dist(x, z) <= 30); }
  serve(x, z) { for (const t of this.list) { const q = t.serve(x, z); if (q) return q; } return null; }
  turn(t, on) { for (const q of this.list) q.turn(t, on); }
  stop(id, left, tx, tz) { for (const t of this.list) if (t.on && t.signal?.has(id)) return t.stop(id, left, tx, tz); return Infinity; }
  clear(all) { for (const t of this.list) t.clear(); if (all) { this.greens?.dispose(); for (const m of Object.values(this.mats || {})) m.dispose(); this.tex.dispose(); this.carGeo?.dispose(); this.busGeo?.dispose(); } }
}
class Town {
  constructor(w, set, r, cfg, key) { Object.assign(this, { w, set, r, cfg, key, xs: cfg.xs, zs: cfg.zs, todo: null, on: 0, solid: [], cells: [], parts: [], serves: [] }); }
  inside(x, z) { const r = this.r; return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; }
  dist(x, z) { const r = this.r; return Math.hypot(Math.max(0, r.x0 - x, x - r.x1), Math.max(0, r.z0 - z, z - r.z1)); }
  step(eyes, hurry, d, busy) {
    if (d < 800 && !this.on && !this.todo) this.todo = this.build();
    if (this.todo && (!busy || hurry)) { const all = hurry || d < 60; do { if (this.todo.next().done) { this.todo = null; this.on = 1; } } while (all && this.todo); }
    if (d > 1150 && (this.on || this.todo)) this.clear();
    if (!this.on) return;
    const t = this.mat.lens.userData.t;
    t && (t.value = (Date.now() / 1000) % 15600);
    if (this.w.frame % 10 && !hurry) return;
    const near = [34, 58, 110][be.tier];
    for (const q of this.parts) { let e = 1e9; for (const p of eyes.slice(0, 2)) e = Math.min(e, Math.hypot(Math.max(0, Math.abs(p[0] - q.x) - q.hx), Math.max(0, Math.abs(p[1] - q.z) - q.hz))); q.m.visible = e < near * q.far; }
  }
  clear() {
    for (const e of this.cells) this.set.greens?.cells.delete(e.trees);
    for (const o of this.solid) this.w.unput(o);
    this.solid = []; this.todo = null; this.on = 0; this.cells = [];
    if (!this.group) return;
    this.w.group.remove(this.group);
    this.spin?.geometry.dispose(); this.lensMesh?.geometry.dispose(); this.water?.material.dispose(); this.spin = this.water = this.lensMesh = null;
    this.group.traverse((o) => { o.isInstancedMesh ? (o.dispose(), o.geometry.attributes.tk && o.geometry.dispose()) : o.isMesh && o.geometry.dispose(); });
    this.group = null; this.parts = [];
  }
  // ---------- сборка района частями
  plan() {
    this.dry = 1; this.rnd = Bn(1); this.shapes = { a: [], p: [], s: [], l: [] }; this.serves = [];
    for (const _ of this.blocks()) ;
    this.dry = 0; this.cells = [];
  }
  *blocks() {
    const nx = this.xs.length - 1, mid = this.cfg.mid;
    for (let j = 0; j < this.zs.length - 1; j++) for (let i = 0; i < nx; i++) {
      const X = (k) => (mid && k === 2 ? mid[j] : this.xs[k]), R = ((this.rects ||= [])[j * nx + i] ||= this.rect((X(i) + X(i + 1)) / 2, (this.zs[j] + this.zs[j + 1]) / 2)), cell = { i, j, R, cx: (R.x0 + R.x1) / 2, cz: (R.z0 + R.z1) / 2, shell: new TownBuf(), det: [0, 1, 2, 3].map(() => new TownBuf()), sg: new TownBuf(1), mark: new TownBuf(), trees: [], bush: [], cars: [], buses: [], boxes: [] };
      this.cells.push(cell); this.cell = cell;
      const make = this.cfg.make[j * nx + i];
      for (const _ of this[make](R, cell)) yield;
      yield;
    }
  }
  // клинья между кварталом и изогнутой улицей: сквер с деревьями
  *gaps() {
    const r = this.r, c = this.w.c, rnd = this.rnd;
    let n = 0;
    for (let z = r.z0 + 6; z < r.z1 - 5; z += 9) { for (let x = r.x0 + 6; x < r.x1 - 5; x += 9) {
      const X = x + (rnd() - 0.5) * 6, Z = z + (rnd() - 0.5) * 6, q = rnd();
      if (q > 0.72 || this.cells.some((e) => X > e.R.x0 - 2.5 && X < e.R.x1 + 2.5 && Z > e.R.z0 - 2.5 && Z < e.R.z1 + 2.5)) continue;
      const w = c.road(X, Z);
      if (Math.min(w.d, w.bd) < 5.5 || this.busy(X, Z, 3)) continue;
      this.cell = this.cells.reduce((m, e) => (Math.hypot(e.cx - X, e.cz - Z) < Math.hypot(m.cx - X, m.cz - Z) ? e : m));
      q < 0.5 ? this.tree(X, Z, 0.45 + 0.4 * rnd()) : this.bush(X, Z, 0.5);
    } if (++n % 12 === 0) yield; }
  }
  *build() {
    const w = this.w, c = w.c, r = this.r, g = (this.group = new qe());
    this.mat = this.set.kit();
    this.parts = []; this.cells = []; this.shapes = { a: [], p: [], s: [], l: [] }; this.serves = [];
    this.rnd = Bn(this.cfg.seed);
    for (const _ of this.blocks()) yield;
    for (const _ of this.gaps()) yield;
    // дорожку могли провести после посадки: такие деревья убираем вместе со стволом
    for (const e of this.cells) { e.trees = e.trees.filter((t) => { if (!this.onAsph(t[0], t[2], 0.3)) return !0; const k = this.solid.findIndex((o) => o.r && o.x === t[0] && o.z === t[2]); k >= 0 && this.w.unput(this.solid.splice(k, 1)[0]); return !1; }); yield; }
    this.streets();
    yield;
    for (const _ of this.raster()) yield;
    for (const e of this.cells) for (const _ of this.finish(e)) yield;
    for (const _ of this.lights()) yield;
    this.brush && this.brushes();
    yield;
    g.updateMatrixWorld(!0);
    g.traverse((o) => (o.matrixAutoUpdate = !1));
    w.group.add(g);
  }
  // прямоугольник квартала: от центра до тротуаров
  rect(x, z) {
    const c = this.w.c, R = { x0: x - 24, x1: x + 24, z0: z - 24, z1: z + 24 }, ok = (X, Z) => { const q = c.road(X, Z); return Math.min(q.d, q.bd) > 4; }, go = { x0: 1, x1: 1, z0: 1, z1: 1 }, b = this.r;
    for (let n = 0, q = 8; n < 400; n++) {
      if (q === 8 && !(go.x0 + go.x1 + go.z0 + go.z1)) { q = 1; for (const k in go) go[k] = 1; }
      for (const k in go) {
        if (!go[k]) continue;
        const s = k[1] === "1" ? q : -q, v = R[k] + s;
        let free = k[0] === "x" ? v > b.x0 + 8 && v < b.x1 - 8 : v > b.z0 + 8 && v < b.z1 - 8;
        for (let e = 0; e <= 10 && free; e++) free = k[0] === "x" ? ok(v, Wt(R.z0, R.z1, e / 10)) : ok(Wt(R.x0, R.x1, e / 10), v);
        free ? (R[k] = v) : (go[k] = 0);
      }
    }
    return R;
  }
  gy(x, z) { return this.w.c.ground(x, z); }
  det(x, z) { const e = this.cell; return e.det[(x > e.cx ? 1 : 0) + (z > e.cz ? 2 : 0)]; }
  frame(x, z, a, buf) { return new TownFrame(buf || this.det(x, z), x, this.gy(x, z), z, a); }
  box(x, z, hx, hz, a, top, mat = "wall") { if (this.dry) return; const y = this.gy(x, z); this.solid.push(Solid.box(this.w, x, z, hx, hz, a, mat, y - 3, y + top)); }
  peg(x, z, r0, top, mat = "post") { if (this.dry) return; const y = this.gy(x, z); this.solid.push(Solid.round(this.w, x, z, r0, mat, y - 2, y + top)); }
  asph(x0, z0, x1, z1, r = 0.6) { this.shapes.a.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, r]); }
  pave(x0, z0, x1, z1, r = 0.3) { this.shapes.p.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, r]); }
  sand(x0, z0, x1, z1, r = 1) { this.shapes.s.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, r]); }
  spot(x, z, r, k = "p") { this.shapes[k].push([x, z, r, r, r]); }
  // заезд с улицы: бордюр опускается
  entry(x, z) { this.w.cutCurb(x, z, 5); }
  tree(x, z, s = 0.55, k) { if (this.dry) return; const e = this.rnd(); k ??= e < 0.4 ? 0 : e < 0.68 ? 1 : e < 0.94 ? 2 : 3; this.cell.trees.push([x, this.gy(x, z) - 0.05, z, (0.36 + s * 0.68) * (0.88 + 0.26 * this.rnd()), this.rnd(), k]); this.peg(x, z, 0.2, 5, "tree"); }
  bush(x, z, s = 0.45) { if (this.dry) return; this.cell.bush.push([x, this.gy(x, z), z, s * (0.8 + 0.5 * this.rnd()), this.rnd()]); }
  hedge(x0, z0, x1, z1, st = 1.1) { if (this.dry) return; const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / st)); for (let i = 0; i <= n; i++) this.bush(Wt(x0, x1, i / n), Wt(z0, z1, i / n), 0.36); }
  car(x, z, a) { if (this.dry) return; const t = ["#c9ced2", "#1f2326", "#5d666d", "#7a211c", "#1d3552", "#e9e6dd", "#39463c", "#8d7a5a"][Math.floor(this.rnd() * 7.99)]; this.cell.cars.push([x, this.gy(x, z) + 0.01, z, a, t]); this.box(x, z, 0.9, 2.15, a, 1.35); }
  // ряд стоянки: n мест, машины носом вдоль dir
  park(x, z, n, along, dir, fill = 0.6) {
    if (this.dry) return;
    const f = this.frame(x, z, 0), W = 2.6, L = 5.2, ax = along === "x";
    ax ? this.asph(x, z - L / 2 - 0.3, x + n * W, z + L / 2 + 0.3) : this.asph(x - L / 2 - 0.3, z, x + L / 2 + 0.3, z + n * W);
    for (let i = 0; i <= n; i++) { const X = ax ? x + i * W : x, Z = ax ? z : z + i * W, y = this.gy(X, Z); f.buf.quad(...(ax ? [[X - 0.05, y + 0.03, Z + L / 2], [X + 0.05, y + 0.03, Z + L / 2], [X + 0.05, y + 0.03, Z - L / 2], [X - 0.05, y + 0.03, Z - L / 2]] : [[X - L / 2, y + 0.03, Z + 0.05], [X + L / 2, y + 0.03, Z + 0.05], [X + L / 2, y + 0.03, Z - 0.05], [X - L / 2, y + 0.03, Z - 0.05]]), [0, 1, 0], [0.55, 0.55, 0.52]); }
    for (let i = 0; i < n; i++) if (this.rnd() < fill) { const o = (i + 0.5) * W, e = (this.rnd() - 0.5) * 0.3; ax ? this.car(x + o + e, z + e, dir > 0 ? 0 : Math.PI) : this.car(x + e, z + o + e, dir > 0 ? Math.PI / 2 : -Math.PI / 2); }
  }
  // ---------- уличная мебель
  bench(x, z, a) { if (this.dry) return; const f = this.frame(x, z, a); for (const u of [-0.75, 0.75]) f.box(u, 0, 0, 0.08, 0.44, 0.42, "#2d3236", "fblr"); f.box(0, 0.42, 0.05, 1.9, 0.07, 0.46, "#7a5232"); f.box(0, 0.58, -0.22, 1.9, 0.34, 0.06, "#7a5232"); this.box(x, z, 0.9, 0.25, a, 0.9, "post"); }
  bin(x, z) { if (this.dry) return; const f = this.frame(x, z, 0); f.pole(0, 0, 0, 0.2, 0.24, 0.8, "#37424a", 8); }
  lampost(x, z) { if (this.dry) return; const f = this.frame(x, z, 0); f.pole(0, 0, 0, 0.09, 0.05, 3.9, "#2b3136", 6, 0); f.box(0, 3.9, 0, 0.34, 0.06, 0.34, "#2b3136"); const s = this.frame(x, z, 0, this.cell.sg); s.pole(0, 3.55, 0, 0.13, 0.17, 0.34, "#ffe3b0", 8); this.peg(x, z, 0.1, 4); }
  sign(f, u, y, v, h, n) {
    if (this.dry) return;
    const g = new TownFrame(this.cell.sg, f.x, f.y, f.z, 0), bg = TOWN_SIGNS[n][1], q = h * (bg ? 1.55 : 1.45), w = townSignW(n) * q, y0 = y - (q - h) / 2, z = v + (bg ? 0.16 : 0.1);
    g.s = f.s; g.k = f.k;
    bg && f.box(u, y0, v + 0.07, w, q, 0.16, "#2a2d30", "lrtn");
    this.face(g, u, y0, z, w, q, n, 0);
    return w;
  }
  face(g, u, y0, z, w, q, n, side) {
    const u0 = (n & 1) * 0.5, v1 = 1 - (n >> 1) / 16, e = 0.0012, W1 = (townSignW(n) * 64) / 1024, P = side ? (a, b) => g.P(u, y0 + b * q, z + side * (0.5 - a) * w) : (a, b) => g.P(u + (a - 0.5) * w, y0 + b * q, z);
    this.cell.sg.face(P(0, 0), P(1, 0), P(1, 1), P(0, 1), side ? g.N(side, 0, 0) : g.N(0, 0, 1), [1, 1, 1], u0 + e, v1 - 0.0625 + e, u0 + W1 - e, v1 - e);
  }
  // маленький короб поперёк тротуара, виден вдоль улицы
  blade(f, u, y, v, n) {
    if (this.dry) return;
    const g = new TownFrame(this.cell.sg, f.x, f.y, f.z, 0), q = 0.42, w = Math.min(1.9, townSignW(n) * q), h = (w / townSignW(n)); g.s = f.s; g.k = f.k;
    f.box(u, y - 0.03, v + w / 2 + 0.2, 0.12, h + 0.06, w + 0.06, "#2a2d30", "fbtn"); f.box(u, y + h + 0.05, v + w / 2 + 0.1, 0.03, 0.03, w + 0.25, "#2a2d30", "fblrtn");
    for (const s of [-1, 1]) this.face(g, u + s * 0.07, y, v + w / 2 + 0.2, w, h, n, s);
  }
  // ---------- дом. o: x, z, a (куда смотрит фасад), w, d, n этажей, st, tone, shop, roof, balc [шаг, сдвиг], wings
  house(o) {
    if (this.dry) return;
    const { x, z, a, w: W, d: Dp, n, st } = o, rnd = this.rnd, seed = Math.floor(rnd() * 240), cell = this.cell, S = TOWN_ST[st], tone = townHex(o.tone), H = townH(st, n);
    const lo = Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([e, k]) => this.gy(x + Math.cos(a) * e * W * 0.5 + Math.sin(a) * k * Dp * 0.5, z - Math.sin(a) * e * W * 0.5 + Math.cos(a) * k * Dp * 0.5)));
    const f = new TownFrame(cell.shell, x, lo - 0.02, z, a), d = new TownFrame(this.det(x, z), x, lo - 0.02, z, a), cols = townCols(st, W), cw = W / cols, bal = o.balc ? o.balc[0] * 16 + o.balc[1] : 0;
    const walls = (u, v, sw, sd, y0, y1, H1, shop, blc, sid = seed) => {
      const side = (A, B, N, L, front) => { const P = (q, y) => f.P(Wt(A[0], B[0], q), y, Wt(A[1], B[1], q)), b = [st, sid, (shop & front) ? 1 : 0, front < 3 ? blc : 0]; cell.shell.quad(P(0, y0), P(1, y0), P(1, y1), P(0, y1), f.N(...N), tone, [[-L / 2, y0, L, H1], [L / 2, y0, L, H1], [L / 2, y1, L, H1], [-L / 2, y1, L, H1]], b); };
      const a0 = u - sw / 2, b0 = u + sw / 2, e0 = v - sd / 2, e1 = v + sd / 2;
      side([a0, e1], [b0, e1], [0, 0, 1], sw, 1); side([b0, e0], [a0, e0], [0, 0, -1], sw, 2); side([b0, e1], [b0, e0], [1, 0, 0], sd, 4); side([a0, e0], [a0, e1], [-1, 0, 0], sd, 4);
    };
    const flat = (u, v, sw, sd, y) => { const a0 = u - sw / 2, b0 = u + sw / 2, e0 = v - sd / 2, e1 = v + sd / 2, t = 0.28, zero = [0, 0, 1, 1], q = [[a0 + t, e1 - t], [b0 - t, e1 - t], [b0 - t, e0 + t], [a0 + t, e0 + t]], k = [[a0, e1], [b0, e1], [b0, e0], [a0, e0]], cap = tone.map((m) => m * 0.5 + 0.2);
      cell.shell.quad(...q.map(([X, Z]) => f.P(X, y - 0.75, Z)), [0, 1, 0], [1, 1, 1], [zero, zero, zero, zero], [9, 0, 0, 0]);
      for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], C = k[i], E = k[(i + 1) % 4], N = [[0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0]][i]; cell.shell.quad(f.P(B[0], y - 0.75, B[1]), f.P(A[0], y - 0.75, A[1]), f.P(A[0], y, A[1]), f.P(B[0], y, B[1]), f.N(...N), tone.map((m) => m * 0.7), [zero, zero, zero, zero], [8, 0, 0, 0]); cell.shell.quad(f.P(C[0], y, C[1]), f.P(E[0], y, E[1]), f.P(B[0], y, B[1]), f.P(A[0], y, A[1]), [0, 1, 0], cap, [zero, zero, zero, zero], [8, 0, 0, 0]); } };
    const hip = (u, v, sw, sd, y, rh, hex) => { const o2 = 0.55, a0 = u - sw / 2 - o2, b0 = u + sw / 2 + o2, e0 = v - sd / 2 - o2, e1 = v + sd / 2 + o2, c = townHex(hex), lx = sw > sd, m = Math.min(sw, sd) / 2 + o2, r0 = lx ? [a0 + m, v] : [u, e0 + m], r1 = lx ? [b0 - m, v] : [u, e1 - m], l = Math.hypot(m, rh), ny = m / l, nh = rh / l, uv = (L) => [[-L / 2, 0, 1, 1], [L / 2, 0, 1, 1], [L / 2, 1, 1, 1], [-L / 2, 1, 1, 1]], B = [10, seed, 0, 0], P = (X, Y, Z) => f.P(X, Y, Z), lw = lx ? b0 - a0 : e1 - e0;
      if (lx) { const q = lw / 2, k = q - m; cell.shell.quad(P(a0, y, e1), P(b0, y, e1), P(r1[0], y + rh, v), P(r0[0], y + rh, v), f.N(0, ny, nh), c, [[-q, 0, 1, 1], [q, 0, 1, 1], [k, 1, 1, 1], [-k, 1, 1, 1]], B); cell.shell.quad(P(b0, y, e0), P(a0, y, e0), P(r0[0], y + rh, v), P(r1[0], y + rh, v), f.N(0, ny, -nh), c, [[-q, 0, 1, 1], [q, 0, 1, 1], [k, 1, 1, 1], [-k, 1, 1, 1]], B); cell.shell.tri(P(b0, y, e1), P(b0, y, e0), P(r1[0], y + rh, v), f.N(nh, ny, 0), c, [[-m, 0, 1, 1], [m, 0, 1, 1], [0, 1, 1, 1]], B); cell.shell.tri(P(a0, y, e0), P(a0, y, e1), P(r0[0], y + rh, v), f.N(-nh, ny, 0), c, [[-m, 0, 1, 1], [m, 0, 1, 1], [0, 1, 1, 1]], B); }
      else { const q = lw / 2, k = q - m; cell.shell.quad(P(b0, y, e1), P(b0, y, e0), P(u, y + rh, r0[1]), P(u, y + rh, r1[1]), f.N(nh, ny, 0), c, [[-q, 0, 1, 1], [q, 0, 1, 1], [k, 1, 1, 1], [-k, 1, 1, 1]], B); cell.shell.quad(P(a0, y, e0), P(a0, y, e1), P(u, y + rh, r1[1]), P(u, y + rh, r0[1]), f.N(-nh, ny, 0), c, [[-q, 0, 1, 1], [q, 0, 1, 1], [k, 1, 1, 1], [-k, 1, 1, 1]], B); cell.shell.tri(P(a0, y, e1), P(b0, y, e1), P(u, y + rh, r1[1]), f.N(0, ny, nh), c, [[-m, 0, 1, 1], [m, 0, 1, 1], [0, 1, 1, 1]], B); cell.shell.tri(P(b0, y, e0), P(a0, y, e0), P(u, y + rh, r0[1]), f.N(0, ny, -nh), c, [[-m, 0, 1, 1], [m, 0, 1, 1], [0, 1, 1, 1]], B); }
      // свес снизу
      const zr = [0, 0, 1, 1]; cell.shell.quad(P(a0, y, e0), P(b0, y, e0), P(b0, y, e1), P(a0, y, e1), [0, -1, 0], [0.3, 0.28, 0.26], [zr, zr, zr, zr], [8, 0, 0, 0]); };
    walls(0, 0, W, Dp, -2.5, o.roof ? H - 0.9 : H, o.roof ? H + 0.3 : H, o.shop || 0, bal);
    o.roof ? hip(0, 0, W, Dp, H - 0.9, Math.min(W, Dp) * (st === 1 ? 0.34 : 0.27), o.roof) : flat(0, 0, W, Dp, H);
    this.box(x, z, W / 2, Dp / 2, a, H);
    { const e = Math.abs(Math.cos(a)), k = Math.abs(Math.sin(a)); cell.boxes.push([x, z, (W * e + Dp * k) / 2, (W * k + Dp * e) / 2]); }
    const stone = st === 1 ? "#b9ac97" : st === 2 ? "#d9d2c4" : "#9a9c9c", top = o.roof ? H - 0.9 : H, v1 = Dp / 2;
    for (const [u, v, sw, sd, m, s2] of o.wings || []) { const h = townH(st, m); walls(u, v, sw, sd, H - 0.8, h, h, 0, 0, seed + (s2 || 1)); flat(u, v, sw, sd, h); d.box(u, h - 0.75, v, sw * 0.35, 2.6, sd * 0.35, "#6a7074"); }
    // карнизы и пояса
    if (st === 1 || st === 2) {
      for (const [y, e, h] of [[top - 0.34, 0.42, 0.34], [S[1] - 0.28, 0.2, 0.24]]) { d.box(0, y, v1 + e / 2, W + e * 2, h, e, stone, "flrtn"); d.box(0, y, -v1 - e / 2, W + e * 2, h, e, stone, "blrtn"); d.box(W / 2 + e / 2, y, 0, e, h, Dp, stone, "rtn"); d.box(-W / 2 - e / 2, y, 0, e, h, Dp, stone, "ltn"); }
      if (st === 2) for (let i = 0; i <= cols; i += Math.max(2, Math.round(cols / 4))) { const u = Lt(i * cw - W / 2, -W / 2 + 0.28, W / 2 - 0.28); d.box(u, S[1], v1 + 0.07, 0.5, top - S[1] - 0.34, 0.14, stone, "flr"); d.box(u, top - 0.75, v1 + 0.12, 0.66, 0.4, 0.24, stone, "flrn"); }
    } else if (st !== 3) d.box(0, H - 0.02, v1, W + 0.1, 0.1, 0.5, "#7b7f80", "fbtlrn");
    if (st === 3) { for (let i = 0; i <= cols; i += 2) { const u = i * cw - W / 2; d.box(u, S[1], v1 + 0.08, 0.09, H - S[1], 0.16, "#8b9398", "flr"); d.box(u, S[1], -v1 - 0.08, 0.09, H - S[1], 0.16, "#8b9398", "blr"); } d.box(0, S[1] - 0.25, v1 + 1.1, Math.min(W * 0.5, 13), 0.28, 2.2, "#d4d8da", "fblrtn"); }
    // балконы: плита, ограждение, иногда остекление
    if (bal) for (let i = 0; i < cols; i++) if (i % o.balc[0] === o.balc[1]) for (let k = 1; k < n; k++) for (const s of st === 0 || st === 4 ? [1, -1] : [1]) {
      const u = (s > 0 ? i + 0.5 : cols - i - 0.5) * cw - W / 2, y = S[1] + (k - 1) * S[0], e = st === 0 ? 1.15 : st === 4 ? 1.4 : 0.85, bw = Math.min(cw - 0.15, st === 4 ? 3.1 : 2.6), v = s * (v1 + e / 2), fb = s > 0 ? "f" : "b", glass = st === 0 && ((i * 7 + k * 5 + seed) % 5 < 2), rail = st === 0 ? (glass ? "#b9bdbb" : o.acc || "#a7a295") : st === 4 ? "#5f7078" : "#23282c";
      d.box(u, y - 0.08, v, bw, 0.16, e, "#a9a7a1", fb + "lrtn");
      if (st === 1 || st === 2) { for (let m = 0; m <= 7; m++) d.box(u - bw / 2 + (m * bw) / 7, y + 0.08, s * (v1 + e - 0.04), 0.045, 0.86, 0.045, rail, fb + "lr"); for (const m of [-1, 1]) d.box(u + (m * bw) / 2, y + 0.5, v, 0.04, 0.06, e, rail, "lrt"); d.box(u, y + 0.92, s * (v1 + e - 0.04), bw + 0.05, 0.06, 0.08, rail, fb + "lrtn"); d.box(u - bw * 0.36, y - 0.42, s * (v1 + 0.28), 0.18, 0.34, 0.5, stone, fb + "lrn"); d.box(u + bw * 0.36, y - 0.42, s * (v1 + 0.28), 0.18, 0.34, 0.5, stone, fb + "lrn"); }
      else { d.box(u, y + 0.08, s * (v1 + e - 0.04), bw, 0.95, 0.07, rail, "fbt"); for (const m of [-1, 1]) d.box(u + m * (bw / 2 - 0.03), y + 0.08, v, 0.06, 0.95, e - 0.05, rail, "lrt"); if (glass) { d.box(u, y + 1.03, s * (v1 + e - 0.05), bw, 1.5, 0.05, "#46555e", fb); for (const m of [-1, 0, 1]) d.box(u + m * (bw / 2 - 0.04), y + 1.03, s * (v1 + e - 0.03), 0.07, 1.5, 0.07, "#e4e5e1", fb + "lr"); for (const m of [-1, 1]) d.box(u + m * (bw / 2 - 0.02), y + 1.03, v, 0.05, 1.5, e - 0.05, "#46555e", m > 0 ? "r" : "l"); d.box(u, y + 2.5, v, bw + 0.06, 0.1, e, "#e4e5e1", fb + "lrt"); } }
    }
    // входы: подъезды со двора или с улицы
    const doors = o.doors ?? (st === 3 ? 1 : Math.max(1, Math.round(W / 24))), ds = o.back ? -1 : 1;
    for (let i = 0; i < doors; i++) {
      const u = (Math.floor(((i + 0.5) / doors) * cols) + (st === 3 ? 0 : 0.5)) * cw - W / 2, v = ds * v1, fb = ds > 0 ? "f" : "b", wd = st === 3 ? 3.4 : st === 5 ? 5 : 1.9, h = st === 3 || st === 5 ? 3 : 2.45;
      d.box(u, 0, v + ds * 0.06, wd + 0.36, h + 0.2, 0.16, st === 0 ? "#8d8f8d" : stone, fb + "lrt"); d.box(u, 0.1, v + ds * 0.13, wd, h, 0.06, st === 3 || st === 5 ? "#22303a" : st === 0 ? "#4b3a33" : "#3a2a20", fb); d.box(u, 0.1, v + ds * 0.17, 0.06, h, 0.03, "#8f9498", fb);
      d.box(u, 0, v + ds * 0.8, wd + 1, 0.14, 1.5, "#8f8b84", fb + "lrt"); if (st !== 5) d.box(u, h + 0.25, v + ds * 0.75, wd + 0.9, 0.14, 1.5, st === 0 ? "#6f7679" : "#4a5054", fb + "lrtn");
    }
    if (st === 1 || st === 2) {
      const g = new TownFrame(cell.sg, x, d.y, z, a), fl = ["#c2452f", "#e0b13a", "#d9d2e6", "#b3477d"];
      for (let i = 0; i < doors; i++) for (const e of [-1, 1]) g.box((Math.floor(((i + 0.5) / doors) * cols) + 0.5) * cw - W / 2 + e * 1.35, 2.15, ds * (v1 + 0.16), 0.16, 0.3, 0.16, "#ffdca0", "fblr");
      for (let i = 0; i < cols; i++) { if (rnd() > 0.22 || (bal && i % o.balc[0] === o.balc[1])) continue; const u = (i + 0.5) * cw - W / 2, y = S[1] + Math.floor(rnd() * Math.min(2, n - 1)) * S[0] + S[4] - 0.2; d.box(u, y, v1 + 0.16, 1.15, 0.2, 0.24, "#5b4030", "flrt"); for (let q = 0; q < 4; q++) d.box(u - 0.42 + q * 0.28, y + 0.18, v1 + 0.16 + (q % 2) * 0.05, 0.24, 0.2 + 0.08 * (q % 2), 0.22, q % 3 ? "#49702e" : fl[(i + q) % 4], "flrt"); }
    }
    // магазины: вывески и маркизы
    if (o.shop && !(st === 5 && o.title !== undefined)) { let k = Math.floor(rnd() * 18); for (let i = 0; i + 2 <= cols; i += st === 5 ? 99 : 3) { const u = (i + 1.5) * cw - W / 2; if (rnd() < 0.18 || u + cw * 1.4 > W / 2) continue; const n2 = TOWN_SHOPS[k++ % TOWN_SHOPS.length], hex = TOWN_SIGNS[n2][1], hx = townHex(hex)[1] > 0.5 ? TOWN_SIGNS[n2][2] : hex; st !== 5 && rnd() < 0.5 ? d.awn(u, 3.3, v1 + 0.02, cw * 2.5, 1.25, 0.55, hx) : 0; this.sign(d, u, 3.44, v1, Math.min(0.46, (cw * 2.6) / townSignW(n2) / 1.55), n2); st !== 3 && rnd() < 0.3 && this.blade(d, u + cw * 1.45, 2.9, v1, n2); } }
    if (o.title !== undefined) this.sign(d, 0, o.ty ?? H - 1.6, v1 + (st === 5 ? 0.3 : 0.2), o.th || 1.1, o.title);
    // кондиционеры, трубы, крыша
    if (st < 3) for (let i = 0; i < W / 5; i++) { const q = Math.floor(rnd() * cols), k = 1 + Math.floor(rnd() * (n - 1)), s = rnd() < 0.7 ? -1 : 1; if (n < 2 || (bal && Math.abs((q % o.balc[0]) - o.balc[1]) < 1)) continue; d.box((s > 0 ? q + 1 : cols - q - 1) * cw - W / 2 + (q + 1 >= cols ? -0.6 * s : 0), S[1] + (k - 1) * S[0] + 0.5, s * (v1 + 0.17), 0.78, 0.55, 0.32, "#d5d6d2", (s > 0 ? "f" : "b") + "lrtn"); }
    for (const e of [-1, 1]) st !== 3 && st !== 5 && d.box(e * (W / 2 - 0.2), 0.2, v1 + 0.08, 0.12, top - 0.5, 0.12, st === 1 ? "#5b5f60" : "#8d9294", "flr");
    if (!o.roof) { for (let i = 0; i < Math.max(1, W / 16); i++) d.box((rnd() - 0.5) * (W - 5), H - 0.75, (rnd() - 0.5) * (Dp - 5), 1.2 + rnd() * 2, 1.1 + rnd() * 1.2, 1.2 + rnd() * 1.5, rnd() < 0.5 ? "#8c9193" : "#6a6f72"); if (n > 5) { d.box(W * 0.2, H - 0.75, -Dp * 0.1, 3.4, 2.9, 3.6, o.tone); d.pole(-W * 0.3, H - 0.7, 0, 0.05, 0.02, 5, "#777c7f", 4, 0); } }
    else for (const e of [-0.28, 0.25]) d.box(W * e, top + 0.4, -Dp * 0.16, 0.8, Math.min(W, Dp) * 0.3 + 0.7, 0.6, st === 1 ? "#7c4332" : "#a59c8c");
    return H;
  }
  // ---------- кварталы
  // застройка по периметру: дома вплотную, арки-проезды, внутри двор со стоянкой и деревьями
  *perimeter(R, o) {
    const rnd = this.rnd, D2 = o.d, L = (a, b) => { const n = Math.max(1, Math.round((b - a) / o.w)), q = []; let p = a; for (let i = 0; i < n; i++) { const e = i === n - 1 ? b : a + ((b - a) * (i + 1)) / n + (rnd() - 0.5) * 5; q.push([p, e]); p = e; } return q; };
    const m = o.m, x0 = R.x0 + m, x1 = R.x1 - m, z0 = R.z0 + m, z1 = R.z1 - m, gap = 7.5;
    let k = Math.floor(rnd() * 9);
    const one = (x, z, a, w, free) => { if (this.busy(x, z, w / 2 + 4)) return; const st = o.st[k % o.st.length], n = o.n[0] + Math.floor(rnd() * (o.n[1] - o.n[0] + 1)); this.house({ x, z, a, w, d: D2, n, st, tone: o.tones[k % o.tones.length], shop: free ? 0 : o.shop, roof: o.roofs && o.roofs[k % o.roofs.length], balc: w > 14 && (k % 3 || st === 4) ? [st === 4 ? 2 : 3, 1] : null, back: 1, acc: o.acc }); k++; };
    for (const [z, a] of [[z1 - D2 / 2, 0], [z0 + D2 / 2, Math.PI]]) { const mid = o.gate && !a ? o.gate : (x0 + x1) / 2 + (a ? 24 : -18); for (const [p, e] of [...L(x0, mid - gap / 2), ...L(mid + gap / 2, x1)]) { one((p + e) / 2, z, a, e - p); yield; } const zz = a ? [R.z0 - 2.5, z0 + D2 + 9] : [z1 - D2 - 9, R.z1 + 2.5]; this.asph(mid - 2.9, zz[0], mid + 2.9, zz[1]); this.entry(mid, a ? R.z0 : R.z1); }
    for (const [x, a] of [[x1 - D2 / 2, Math.PI / 2], [x0 + D2 / 2, -Math.PI / 2]]) for (const [p, e] of L(z0 + D2 + 9, z1 - D2 - 9)) { one(x, (p + e) / 2, a, e - p); yield; }
    // двор
    const a0 = x0 + D2 + 5, a1 = x1 - D2 - 5, b0 = z0 + D2 + 5, b1 = z1 - D2 - 5;
    if (o.open) { this.front(R, m); return; }
    this.asph(a0, b0, a1, b1, 4);
    const i0 = a0 + 6.5, i1 = a1 - 6.5, j0 = b0 + 6.5, j1 = b1 - 6.5;
    if (o.tower && j1 - j0 > 90) {
      const L = i1 - i0, nT = L > 190 ? 3 : 2;
      for (let i = 0; i < nT; i++) { this.house({ x: Wt(i0, i1, (i + 0.5) / nT), z: Wt(j0, j1, i % 2 ? 0.27 : 0.73), a: 0, w: 24, d: 20, n: 12 + 2 * ((i + k) % 3), st: 4, tone: o.tones[(i + 1) % o.tones.length], balc: [2, 1], doors: 1 }); yield; }
    }
    this.yard(i0, j0, i1, j1);
    for (let n = 0; n * 2.6 * 7 < a1 - a0 - 30; n++) this.park(a0 + 8 + n * 20, b1 - 2.2, 6, "x", -1, 0.62);
    this.front(R, m);
  }
  // островок двора: лужайка поверх асфальта, площадка, лавки, деревья
  yard(x0, z0, x1, z1) {
    if (x1 - x0 < 12 || z1 - z0 < 12) return;
    const rnd = this.rnd, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.shapes.a.push([cx, cz, (x1 - x0) / 2, (z1 - z0) / 2, 3, -1]);
    this.pave(x0 + 3, cz - 1.2, x1 - 3, cz + 1.2);
    this.pave(cx - 1.2, z0 + 1, cx + 1.2, z1 - 1);
    this.playground(cx + (x1 - x0) * 0.24, cz + (z1 - z0) * 0.25);
    for (let i = 0; i < ((x1 - x0) * (z1 - z0)) / 150; i++) { const x = Wt(x0 + 2, x1 - 2, rnd()), z = Wt(z0 + 2, z1 - 2, rnd()); if (this.cell.boxes.some((q) => Math.abs(x - q[0]) < q[2] + 3 && Math.abs(z - q[1]) < q[3] + 3) || Math.abs(z - cz) < 2.6 || Math.abs(x - cx) < 2.6 || Math.hypot(x - cx - (x1 - x0) * 0.24, z - cz - (z1 - z0) * 0.25) < 9) continue; rnd() < 0.62 ? this.tree(x, z, 0.5 + 0.25 * rnd()) : this.bush(x, z, 0.5); }
    for (const e of [-0.3, -0.12, 0.12]) { this.bench(cx + (x1 - x0) * e, cz + 1.9, Math.PI); this.bin(cx + (x1 - x0) * e + 1.5, cz + 1.9); }
    for (const e of [-0.36, 0.36]) this.lampost(cx + (x1 - x0) * e, cz - 1.8);
    this.hedge(x0 + 1, z0 + 1, cx - 2, z0 + 1); this.hedge(cx + 2, z1 - 1, x1 - 1, z1 - 1);
  }
  playground(x, z) {
    if (this.dry) return;
    if (this.busy(x, z, 8)) return;
    this.sand(x - 6.5, z - 5, x + 6.5, z + 5, 2);
    const f = this.frame(x, z, 0.1);
    for (const u of [-5, -1.6]) { f.pole(u, 0, -0.7, 0.05, 0.05, 2.5, "#c8452f", 5, 0); f.pole(u, 0, 0.7, 0.05, 0.05, 2.5, "#c8452f", 5, 0); f.box(u, 2.4, 0, 0.1, 0.1, 1.5, "#c8452f"); }
    f.box(-3.3, 2.42, 0, 3.5, 0.08, 0.08, "#c8452f");
    for (const u of [-4.1, -2.5]) { for (const e of [-0.22, 0.22]) f.box(u + e, 0.55, 0, 0.02, 1.9, 0.02, "#555b5e", "flbr"); f.box(u, 0.5, 0, 0.5, 0.05, 0.24, "#2b3034", "fblrtn"); }
    f.box(3, 1.35, 1, 1.5, 0.1, 1.5, "#3a6f96", "fblrtn"); for (const [a, b] of [[2.3, 0.3], [3.7, 0.3], [2.3, 1.7], [3.7, 1.7]]) f.pole(a, 0, b, 0.06, 0.06, 2.9, "#dfa52f", 5, 0);
    f.awn(3, 3.5, 1, 1.9, 0.95, 0.6, "#3a6f96"); { const g = new TownFrame(f.buf, f.x, f.y, f.z, 0.1 + Math.PI), c = f.P(3, 0, 1); g.x = c[0]; g.z = c[2]; g.awn(0, 3.5, 0, 1.9, 0.95, 0.6, "#3a6f96"); }
    { const P = f.P.bind(f), t = townHex("#d8412f"); f.buf.quad(P(2.65, 0.12, -2.6), P(2.65, 1.45, 0.25), P(3.35, 1.45, 0.25), P(3.35, 0.12, -2.6), f.N(0, 0.9, -0.43), t); for (const u of [2.63, 3.37]) { f.buf.quad(P(u, 0.12, -2.6), P(u, 0.36, -2.6), P(u, 1.7, 0.25), P(u, 1.45, 0.25), f.N(1, 0, 0), t); f.buf.quad(P(u, 1.45, 0.25), P(u, 1.7, 0.25), P(u, 0.36, -2.6), P(u, 0.12, -2.6), f.N(-1, 0, 0), t); } }
    this.box(x + 3, z + 1, 0.9, 0.9, 0.1, 3, "post"); for (const u of [-5, -1.6]) this.peg(...[0, 2].map((i) => f.P(u, 0, 0)[i]), 0.5, 2.4);
  }
  // полоса между тротуаром и домами: деревья, кусты, клумбы
  front(R, m, st = 13) {
    const e = 0.4;
    let row = Math.floor(this.rnd() * 4);
    for (const [x0, z0, x1, z1] of [[R.x0 + 5, R.z1 - e, R.x1 - 5, R.z1 - e], [R.x0 + 5, R.z0 + e, R.x1 - 5, R.z0 + e], [R.x0 + e, R.z0 + 5, R.x0 + e, R.z1 - 5], [R.x1 - e, R.z0 + 5, R.x1 - e, R.z1 - 5]]) {
      const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / st), kind = [0, 2, 1, 0, 3][row++ % 5];
      for (let i = 0; i <= n; i++) { const x = Wt(x0, x1, i / n), z = Wt(z0, z1, i / n); if (this.onAsph(x, z, 2) || this.busy(x, z, 6)) continue; this.shapes.l.push([x, z, 1.35, 1.35, 0.3]); this.tree(x, z, m > 1.5 ? 0.3 : 0.5, kind);
        if (m > 1.5 && i < n && !this.dry) { const X = Wt(x0, x1, (i + 0.5) / n), Z = Wt(z0, z1, (i + 0.5) / n); if (!this.onAsph(X, Z, 2) && !this.busy(X, Z, 5)) this.dress(X, Z, Math.abs(x1 - x0) > Math.abs(z1 - z0) ? (z0 > (R.z0 + R.z1) / 2 ? 0 : Math.PI) : x0 > (R.x0 + R.x1) / 2 ? Math.PI / 2 : -Math.PI / 2, i); } }
    }
    if (m > 1.5) { this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z0 + m, 0); this.pave(R.x0 - 2.5, R.z1 - m, R.x1 + 2.5, R.z1 + 2.5, 0); this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x0 + m, R.z1 + 2.5, 0); this.pave(R.x1 - m, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0); }
  }
  // что стоит у тротуара: лавка с урной, клумба, велосипеды, тумба, часы
  dress(x, z, a, i) {
    const f = this.frame(x, z, a), k = i % 6, rnd = this.rnd;
    if (k === 0 || k === 3) { this.bench(x, z, a); this.bin(x + Math.cos(a) * 1.5, z - Math.sin(a) * 1.5); }
    else if (k === 1 || k === 4) { f.pole(0, 0, 0, 0.72, 0.85, 0.55, "#b5ada0", 8, 0); f.pole(0, 0.5, 0, 0.78, 0.78, 0.02, "#3a2c22", 8); this.cell.bush.push([x + 0.2, f.y + 0.42, z, 0.27, rnd()], [x - 0.25, f.y + 0.42, z + 0.15, 0.24, rnd()]); for (let q = 0; q < 12; q++) { const t = q * 2.4, e = 0.2 + 0.5 * Math.sqrt(q / 12); f.pole(Math.cos(t) * e, 0.5, Math.sin(t) * e, 0.012, 0.012, 0.14 + 0.16 * rnd(), "#4d7a33", 3, 0); f.pole(Math.cos(t) * e, 0.62 + 0.14 * rnd(), Math.sin(t) * e, 0.02, 0.055, 0.05, ["#c8452f", "#e2b33c", "#e6dff0", "#c05a8a"][(q + i) % 4], 5); } this.peg(x, z, 0.85, 0.7, "wall"); }
    else if (k === 2) { for (let q = 0; q < 4; q++) { const u = -1.5 + q; f.box(u, 0, -0.35, 0.05, 0.8, 0.05, "#8b9297", "fblr"); f.box(u, 0, 0.35, 0.05, 0.8, 0.05, "#8b9297", "fblr"); f.box(u, 0.78, 0, 0.05, 0.05, 0.75, "#8b9297", "fblrt"); if (q % 2) continue; const c = ["#b3372a", "#2f5f86", "#3b3f42"][(q + i) % 3]; for (const v of [-0.52, 0.5]) for (let w = 0; w < 10; w++) { const A = (w / 10) * 6.283, B = ((w + 1) / 10) * 6.283, P = (t, e) => f.P(u + 0.16, 0.34 + Math.sin(t) * e, v + Math.cos(t) * e); f.buf.quad(P(A, 0.34), P(B, 0.34), P(B, 0.29), P(A, 0.29), f.N(1, 0, 0), townHex("#15181a")); f.buf.quad(P(A, 0.29), P(B, 0.29), P(B, 0.34), P(A, 0.34), f.N(-1, 0, 0), townHex("#15181a")); } f.box(u + 0.16, 0.62, 0, 0.04, 0.05, 0.8, c); f.box(u + 0.16, 0.34, -0.3, 0.04, 0.5, 0.05, c); f.box(u + 0.16, 0.34, 0.42, 0.04, 0.62, 0.05, c); f.box(u + 0.16, 0.84, -0.32, 0.12, 0.05, 0.24, "#1b1d1f"); f.box(u + 0.16, 0.94, 0.42, 0.46, 0.04, 0.05, "#1b1d1f"); } this.box(x, z, 1.7, 0.3, a, 0.9, "post"); }
    else { f.pole(0, 0, 0, 0.62, 0.62, 0.35, "#4a5054", 12, 0); f.pole(0, 0.35, 0, 0.56, 0.56, 2.3, "#d8d2c2", 12, 0); for (let q = 0; q < 3; q++) { const t = new TownFrame(f.buf, f.x, f.y, f.z, a + q * 2.09); t.box(0, 0.6, 0.57, 0.7, 1.7, 0.04, ["#a8452f", "#2f6272", "#c49a3c"][(q + i) % 3], "flrt"); t.box(0, 1.6, 0.6, 0.5, 0.35, 0.03, "#f1ead8", "f"); } f.pole(0, 2.65, 0, 0.72, 0.6, 0.18, "#4a5054", 12); f.pole(0, 2.83, 0, 0.5, 0.05, 0.4, "#4a5054", 12, 0); this.peg(x, z, 0.62, 3, "wall"); }
  }
  onAsph(x, z, m = 0) { let on = !1; for (const [a, b, hx, hz, , cut] of this.shapes.a) if (Math.abs(x - a) < hx + m && Math.abs(z - b) < hz + m) on = !cut; return on; }
  // занято площадкой места (заправка, мастерская, старый квартал)
  busy(x, z, r) { return this.w.sites.some((s) => !s.city && Math.hypot(x - s.x, z - s.z) < s.r + 3 + r); }
  *perim(R, cell) {
    yield* this.perimeter(R, { m: 3.4, d: 12.5, w: 25, st: [1, 2, 1, 2, 2], n: [3, 5], tones: ["#a5735d", "#d8c49c", "#ad7a62", "#b7c0bd", "#d9b38c", "#95685a", "#c9d0c0"], roofs: ["#6b3a2e", "#47525a", "#5a3a30", "#3f5a52"], shop: 1 });
  }
  *modern(R, cell) {
    yield* this.perimeter(R, { m: 3.4, d: 14, w: 38, st: [4], n: [5, 9], tones: ["#d9d6cf", "#c7c9c6", "#dcd2c2"], shop: 1, tower: 1 });
  }
  // панельные дома рядами, между ними дворы
  *panel(R, cell) {
    const rnd = this.rnd, w = R.x1 - R.x0, rows = R.z1 - R.z0 > 190 ? 3 : 2, acc = ["#b5653c", "#4f7d8c", "#8c9a4e"][Math.floor(rnd() * 3)], tones = ["#cfcabf", "#d8d0bd", "#c3c8ca"];
    for (let r = 0; r < rows; r++) {
      const z = Wt(R.z1 - 12, R.z0 + 12, r / (rows - 1)), a = r === rows - 1 ? Math.PI : 0, L = w > 300 ? 3 : 2, seg = (w - 20 - (L - 1) * 16) / L;
      for (let i = 0; i < L; i++) {
        const x = R.x0 + 10 + seg / 2 + i * (seg + 16);
        if (this.busy(x, z, seg / 2)) continue;
        this.house({ x, z, a, w: Math.round(seg / 3) * 3, d: 12.6, n: [9, 12, 9, 5][(r + i + cell.i) % 4], st: 0, tone: tones[(i + r) % 3], acc, balc: [4, 1 + ((i + r) % 2)], back: r === 1 ? 0 : 1, doors: Math.round(seg / 21), shop: r === 0 && i === 0 ? 1 : 0 });
        yield;
      }
      if (r) { const zc = (Wt(R.z1 - 12, R.z0 + 12, (r - 1) / (rows - 1)) + z) / 2, hz = (R.z1 - R.z0 - 24) / (rows - 1) / 2 - 8.6; this.asph(R.x0 + 8, zc + hz - 5.4, R.x1 - 8, zc + hz, 2); for (let n = 0; n < 3; n++) this.park(R.x0 + 24 + n * (w / 3.1), zc + hz - 8, 9, "x", 1, 0.7); this.asph(R.x0 + 8, zc - hz, R.x1 - 8, zc - hz + 5, 2); for (const x of [R.x0 + 5, R.x1 - 5]) this.asph(x - 2.8, zc - hz, x + 2.8, zc + hz, 2); this.yardIn(R.x0 + 12, zc - hz + 6.5, R.x1 - 12, zc + hz - 12); }
    }
    for (const [x, s] of [[R.x0, -1], [R.x1, 1]]) { const z = (R.z0 + R.z1) / 2 + 20; this.asph(x - 6, z - 3, x + 6, z + 3); this.entry(x, z); }
    for (const x of [R.x0 + 5, R.x1 - 5]) this.asph(x - 2.8, R.z0 + 20, x + 2.8, R.z1 - 20, 2);
    this.front(R, 0, 15);
  }
  // двор между домами на траве
  yardIn(x0, z0, x1, z1) {
    const rnd = this.rnd, cz = (z0 + z1) / 2;
    if (z1 - z0 < 8) return;
    this.pave(x0, cz - 1.1, x1, cz + 1.1);
    for (const e of [0.2, 0.5, 0.8]) { const x = Wt(x0, x1, e); this.pave(x - 1.1, z0 - 3, x + 1.1, z1 + 12); }
    this.playground(Wt(x0, x1, 0.35), cz - Math.min(9, (z1 - z0) / 4 + 2));
    // спортивная площадка
    { const x = Wt(x0, x1, 0.66), z = cz + (z1 - z0) / 4 + 1; this.sand(x - 9, z - 5, x + 9, z + 5, 0.5); const f = this.frame(x, z, 0); for (const u of [-8, 8]) { f.pole(u, 0, 0, 0.08, 0.06, 3.4, "#4b5358", 6); f.box(u - Math.sign(u) * 0.7, 2.7, 0, 0.06, 1, 1.5, "#e8e8e4"); f.box(u - Math.sign(u) * 0.35, 3.1, 0, 0.7, 0.07, 0.07, "#4b5358"); this.peg(...[f.P(u, 0, 0)[0], f.P(u, 0, 0)[2]], 0.15, 3); } }
    for (let i = 0; i < ((x1 - x0) * (z1 - z0)) / 190; i++) { const x = Wt(x0, x1, rnd()), z = Wt(z0, z1, rnd()); if (Math.abs(z - cz) < 2.4 || this.onSand(x, z, 2.5) || [0.2, 0.5, 0.8].some((e) => Math.abs(x - Wt(x0, x1, e)) < 2.4)) continue; rnd() < 0.68 ? this.tree(x, z, 0.5 + rnd() * 0.3) : this.bush(x, z, 0.55); }
    for (const e of [0.12, 0.3, 0.44, 0.58, 0.74, 0.9]) { const x = Wt(x0, x1, e); this.bench(x, cz - 1.7, 0); this.bin(x + 1.5, cz - 1.7); }
    for (const e of [0.06, 0.26, 0.48, 0.7, 0.94]) this.lampost(Wt(x0, x1, e), cz + 1.7);
  }
  free(x, z, m) { const hit = ([a, b, hx, hz]) => Math.abs(x - a) < hx + m && Math.abs(z - b) < hz + m; return !this.onAsph(x, z, m) && !this.cell.boxes.some((q) => Math.abs(x - q[0]) < q[2] + m + 1.5 && Math.abs(z - q[1]) < q[3] + m + 1.5) && !this.shapes.p.some(hit) && !this.onSand(x, z, m) && !this.busy(x, z, m); }
  // деревья и кусты по газону: рощицами, мимо дорожек и стен
  scatter(R, step = 11, big = 0.55) {
    if (this.dry) return;
    const rnd = this.rnd;
    for (let z = R.z0 + 3; z < R.z1 - 2; z += step) for (let x = R.x0 + 3; x < R.x1 - 2; x += step) { const X = x + (rnd() - 0.5) * step * 0.8, Z = z + (rnd() - 0.5) * step * 0.8, q = rnd(); if (q > 0.8 || !this.free(X, Z, 1.4)) continue; q < 0.55 ? this.tree(X, Z, big + 0.3 * rnd()) : this.bush(X, Z, 0.5); }
  }
  // тротуары по краям квартала и дорожки к домам; между ними газон
  plaza(R, k = 7) {
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z0 + k, 0); this.pave(R.x0 - 2.5, R.z1 - k, R.x1 + 2.5, R.z1 + 2.5, 0); this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x0 + k, R.z1 + 2.5, 0); this.pave(R.x1 - k, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0);
    for (const [x, z, hx, hz] of this.cell.boxes) this.pave(x - hx - 5, z - hz - 5, x + hx + 5, z + hz + 5, 1);
  }
  onSand(x, z, m) { return this.shapes.s.some(([a, b, hx, hz]) => Math.abs(x - a) < hx + m && Math.abs(z - b) < hz + m); }
  *office(R, cell) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = cell.cx, cz = cell.cz, tones = ["#8fa3ad", "#6f8791", "#a39a8a", "#5f7480"];
    // вдоль улиц башни на подиумах и дома пониже, внутри сквер и стоянка
    const P = cell.i === 2
      ? [[-0.37, 1, 42, 24, 11, 0], [-0.13, 1, 30, 26, 17, 0], [0.13, 1, 44, 22, 8, 0], [0.37, 1, 36, 26, 13, 0], [-0.36, -1, 40, 24, 9, 1], [-0.1, -1, 52, 20, 6, 1], [0.16, -1, 30, 28, 20, 1], [0.38, -1, 38, 22, 10, 1]]
      : [[-0.38, 1, 30, 28, 15, 0], [-0.14, 1, 52, 22, 8, 0], [0.13, 1, 40, 24, 11, 0], [0.38, 1, 34, 26, 7, 0], [-0.37, -1, 48, 22, 7, 1], [-0.11, -1, 28, 28, 18, 1], [0.13, -1, 46, 22, 9, 1], [0.38, -1, 36, 26, 12, 1]];
    let k = cell.i;
    for (const [u, v, W, D2, n, a] of P) {
      const x = cx + u * w, dd = D2 + 8, z = v > 0 ? R.z1 - 9 - dd / 2 : R.z0 + 9 + dd / 2, low = n < 9;
      this.house({ x, z, a: a ? Math.PI : 0, w: W + 9, d: dd, n: low ? n : 2, st: low && k % 2 ? 4 : 3, tone: tones[k % 4], shop: 1, doors: 2, balc: low && k % 2 ? [2, 1] : null, wings: low ? [] : [[0, 0, W, D2, n], ...(n > 12 ? [[W * 0.1, 0, W * 0.55, D2 * 0.6, n + 3]] : [])], title: k % 3 === 0 ? 18 : k % 3 === 1 && !low ? 13 : undefined, ty: low ? undefined : 9.3, th: 0.9 });
      k++;
      yield;
    }
    this.plaza(R, 8);
    const fx = cx + 0.1 * w, fz = cz;
    this.spot(fx, fz, 19); this.pave(R.x0, fz - 2.2, R.x1, fz + 2.2); this.pave(fx - 2.2, R.z0, fx + 2.2, R.z1);
    this.fountain(fx, fz);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, X = fx + Math.cos(a) * 15.5, Z = fz + Math.sin(a) * 15.5; i % 3 === 2 ? this.lampost(X, Z) : this.bench(X, Z, Math.atan2(fx - X, fz - Z)); }
    const px = R.x0 + 9, n = Math.floor((fx - 26 - px - 10) / 2.6);
    this.asph(px, cz - 21, px + n * 2.6 + 6, cz - 5, 2); this.asph(R.x0 - 3, cz - 16.2, px + 4, cz - 10); this.entry(R.x0, cz - 13); this.park(px + 3, cz - 18.6, n, "x", 1, 0.7); this.park(px + 3, cz - 7.4, n, "x", -1, 0.6);
    for (let i = 0; i < 7; i++) this.lampost(Wt(R.x0 + 16, R.x1 - 16, i / 6), fz + 2.8);
    this.front(R, 0, 14);
    this.scatter(R, 10);
  }
  fountain(x, z) {
    if (this.dry) return;
    const f = this.frame(x, z, 0);
    f.pole(0, 0, 0, 5.2, 5.2, 0.55, "#b9b3a6", 20, 0); f.pole(0, 0.42, 0, 4.8, 4.8, 0.02, "#4d7f92", 20); f.pole(0, 0.4, 0, 1.1, 0.7, 1.1, "#c6c0b3", 10); f.pole(0, 1.5, 0, 0.5, 1.9, 0.35, "#c6c0b3", 14); f.pole(0, 1.84, 0, 1.75, 1.75, 0.02, "#5d90a3", 14); f.pole(0, 1.8, 0, 0.16, 0.05, 1.3, "#d8ecf2", 6);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; f.pole(Math.cos(a) * 2.6, 0.43, Math.sin(a) * 2.6, 0.09, 0.03, 1.1, "#cfe6ee", 5); }
    this.peg(x, z, 5.2, 1, "wall");
  }
  // старый город вокруг площади с часовой башней; с проспекта на площадь ведёт проезд
  *square(R, cell) {
    const t = this.w.sites.find((q) => q.city), g = Lt(t.x, R.x0 + 40, R.x1 - 40);
    yield* this.perimeter(R, { m: 3.4, d: 13, w: 26, st: [2, 1, 2, 2, 1], n: [3, 5], tones: ["#cdb994", "#a87560", "#c3c8c2", "#d3b795", "#b18269", "#c9c0ab"], roofs: ["#5d3b32", "#47525a", "#50584f"], shop: 1, gate: g, open: 1 });
    const cx = cell.cx + 20, cz = cell.cz;
    this.pave(R.x0 + 22, R.z0 + 22, R.x1 - 22, R.z1 - 22, 3);
    // башня: ярусы, часы, шатёр
    if (!this.dry) {
      const f = this.frame(cx, cz, 0, cell.mark), a = "#cbbfa9", b = "#a99a80";
      for (let k = 0; k < 3; k++) f.pole(0, k * 0.18, 0, 7.4 - k * 0.6, 7.4 - k * 0.6, 0.18, "#a8a094", 24);
      f.box(0, 0.5, 0, 7, 7.2, 7, a); for (const s of [-1, 1]) for (const e of [-1, 1]) f.box(s * 3.45, 0.5, e * 3.45, 0.7, 7.2, 0.7, b); f.box(0, 7.7, 0, 7.8, 0.45, 7.8, b, "fblrtn");
      f.box(0, 8.1, 0, 5.4, 12, 5.4, a); for (const s of [-1, 1]) for (const e of [-1, 1]) f.box(s * 2.6, 8.1, e * 2.6, 0.5, 12, 0.5, b); f.box(0, 20.1, 0, 6.4, 0.5, 6.4, b, "fblrtn");
      f.box(0, 20.6, 0, 4.9, 4.6, 4.9, a); f.box(0, 25.2, 0, 5.7, 0.4, 5.7, b, "fblrtn"); f.pole(0, 25.6, 0, 3.6, 0.12, 6.5, "#4c5a5e", 4, 0); f.pole(0, 32, 0, 0.07, 0.03, 2, "#c9a24a", 5);
      const l = new TownFrame(cell.sg, f.x, f.y, f.z, 0);
      for (let q = 0; q < 4; q++) { const h = new TownFrame(f.buf, f.x, f.y, f.z, (q * Math.PI) / 2), n = new TownFrame(cell.sg, f.x, f.y, f.z, (q * Math.PI) / 2); for (const u of [-1.5, 1.5]) for (const y of [10, 14]) { h.box(u, y, 2.72, 0.95, 2.4, 0.08, "#20282d", "f"); h.box(u, y - 0.2, 2.8, 1.25, 0.18, 0.3, b, "flrt"); } h.box(0, 0.5, 3.52, 2.6, 4.2, 0.1, "#3a2a20", "flrt"); h.box(0, 4.7, 3.6, 3.2, 0.35, 0.4, b, "fblrtn"); const c = townHex("#f3ead2"), d = townHex("#22282c"); for (let m = 0; m < 16; m++) { const A = (m / 16) * 6.283, B = ((m + 1) / 16) * 6.283; n.buf.tri(n.P(0, 22.9, 2.5), n.P(Math.cos(A) * 1.6, 22.9 + Math.sin(A) * 1.6, 2.5), n.P(Math.cos(B) * 1.6, 22.9 + Math.sin(B) * 1.6, 2.5), n.N(0, 0, 1), c); } for (const [A, L] of [[1.1, 1.3], [2.5, 0.9]]) { const ux = Math.cos(A), uy = Math.sin(A); n.buf.quad(n.P(-uy * 0.07, 22.9 + ux * 0.07, 2.53), n.P(uy * 0.07, 22.9 - ux * 0.07, 2.53), n.P(ux * L + uy * 0.04, 22.9 + uy * L - ux * 0.04, 2.53), n.P(ux * L - uy * 0.04, 22.9 + uy * L + ux * 0.04, 2.53), n.N(0, 0, 1), d); } }
    }
    this.box(cx, cz, 3.6, 3.6, 0, 30);
    yield;
    this.fountain(cx + 52, cz);
    // летние кафе под зонтами, деревья, лавки
    for (let i = 0; i < 14; i++) { const x = cx - 76 + (i % 7) * 23, z = cz + (i < 7 ? -47 : 47); if (Math.hypot(x - t.x, z - t.z) < 14 || Math.abs(x - g) < 8 || x < R.x0 + 26 || x > R.x1 - 26) continue; const f = this.dry ? null : this.frame(x, z, 0); if (f) { f.pole(0, 0, 0, 0.05, 0.04, 2.5, "#dcd8cc", 5, 0); f.pole(0, 2.2, 0, 1.9, 0.05, 0.6, ["#b23a2c", "#e6e0cf", "#2f5f59"][i % 3], 8, 0); f.pole(0, 0.72, 0, 0.55, 0.55, 0.05, "#e9e5da", 8); for (const a of [0, 2.1, 4.2]) { f.box(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1, 0.42, 0.45, 0.42, "#6b4a32"); } } this.peg(x, z, 0.7, 2.4); }
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const x = cx - 76 + i * 23 + 11, z = cz + e * 36; if (Math.hypot(x - t.x, z - t.z) < 12 || Math.abs(x - g) < 8 || x > R.x1 - 28 || x < R.x0 + 28) continue; this.shapes.l.push([x, z, 2.2, 2.2, 0.6]); this.tree(x, z, 0.55); this.bench(x + 4.5, z, e > 0 ? Math.PI : 0); i % 2 && this.lampost(x + 8, z); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const k of [0, 1]) { const x = cx + sx * (34 + k * 44), z = cz + sz * 62, hx = 18, hz = 9; if (x - hx < R.x0 + 24 || x + hx > R.x1 - 24 || (sz > 0 && Math.abs(x - g) < hx + 6)) continue; this.shapes.l.push([x, z, hx, hz, 2]); this.hedge(x - hx + 1, z - sz * (hz - 1), x + hx - 1, z - sz * (hz - 1), 1.6); for (let i = 0; i < 7; i++) this.tree(x - hx + 3 + i * 5, z + (i % 2 ? 2.5 : -2.5) + sz * 2, 0.6); this.bench(x, z - sz * (hz + 1.4), sz > 0 ? Math.PI : 0); }
    this.front(R, 0, 14);
  }
  // мойка тоннелем: въезд и выезд насквозь, щётки крутятся, когда машина внутри
  wash(x, z) {
    if (this.dry) return;
    const f = this.frame(x, z, 0), L = 18, W = 3.1, g = new TownFrame(this.cell.sg, f.x, f.y, f.z, 0);
    for (const s of [-1, 1]) {
      f.box(s * (W + 0.25), 0, 0, 0.5, 0.9, L, "#3d5f78"); f.box(s * (W + 0.25), 0.9, 0, 0.16, 2.6, L, "#9cc3cf", "lr"); f.box(s * (W + 0.25), 3.5, 0, 0.5, 0.7, L, "#e8ebe9", "fblrtn");
      for (let k = 0; k <= 6; k++) f.box(s * (W + 0.25), 0.9, -L / 2 + 0.15 + (k * (L - 0.3)) / 6, 0.34, 2.6, 0.24, "#e8ebe9", "fblr");
      this.box(x + s * (W + 0.25), z, 0.25, L / 2, 0, 4.2);
      for (const e of [-1, 1]) { f.box(s * (W + 0.25), 0, e * (L / 2 + 0.1), 0.7, 4.2, 0.5, "#2b6f95", "fblrt"); f.pole(s * (W - 0.15), 0, e * (L / 2 + 1.2), 0.09, 0.09, 1, "#e6b93a", 6); }
    }
    f.box(0, 4.2, 0, 2 * W + 1, 0.3, L, "#dfe3e1", "fblrtn");
    for (const e of [-1, 1]) { f.box(0, 3.5, e * (L / 2 + 0.1), 2 * W, 1.5, 0.5, "#2b6f95", "fbtn"); const t = new TownFrame(f.buf, f.x, f.y, f.z, e > 0 ? 0 : Math.PI); this.sign(t, 0, 3.85, L / 2 + 0.3, 0.75, 20); }
    for (let k = 0; k < 5; k++) { g.box(0, 4.1, -L / 2 + 2 + k * 3.5, 3, 0.06, 0.3, "#eaf6ff", "fblrn"); f.box(0, 0.015, -L / 2 + 2 + k * 3.5, 1.2, 0.03, 2, "#23292d", "t"); }
    for (const [k, u] of [[-3, 1], [3, 1]]) { f.box(0, 3.1, k * 1.4, 2 * W, 0.16, 0.16, "#7d878c", "fblrtn"); for (const s of [-1, 1]) f.box(s * (W - 0.2), 0, k * 1.4, 0.16, 3.2, 0.16, "#7d878c", "fblr"); }
    this.brush = [x, f.y, z, W];
  }
  *service(R, cell) {
    const w = this.w, near = w.sites.filter((s) => !s.city && this.inside(s.x, s.z));
    // асфальт вокруг заправки и мастерской до проспекта
    for (const s of near) { this.asph(s.x - 13, s.z - 15, R.x1 + 2.5, s.z + 15, 1.5); this.entry(R.x1, s.z - 6); this.entry(R.x1, s.z); this.entry(R.x1, s.z + 6); }
    const zs = near.map((s) => s.z), xk = Math.min(...near.map((s) => s.x)) - 20;
    // ряд боксов автосервиса, магазин запчастей, стоянка
    this.house({ x: R.x0 + 44, z: R.z0 + 15, a: 0, w: 72, d: 17, n: 1, st: 5, tone: "#a8b2b6", shop: 0, doors: 0, title: 16, ty: 4.9, th: 0.85 });
    { const f = this.frame(R.x0 + 44, R.z0 + 15, 0); for (let i = 0; i < 9; i++) { const u = (i - 4) * 7.4; f.box(u, 0, 8.56, 4.9, 4.25, 0.14, "#dfe2e0", "flr"); f.box(u, 0.05, 8.66, 4.4, 4, 0.06, i % 3 === 1 ? "#15191c" : "#c9502c", "f"); if (i % 3 !== 1) for (let k = 1; k < 5; k++) f.box(u, k * 0.82, 8.7, 4.4, 0.05, 0.04, "#8e3a20", "f"); } }
    yield;
    this.asph(R.x0 + 4, R.z0 + 25, xk + 10, R.z0 + 50, 2); this.asph(xk - 2, R.z0 + 25, xk + 22, R.z1 - 30, 2);
    this.park(R.x0 + 12, R.z0 + 47, 22, "x", -1, 0.7); this.asph(R.x0 - 3, R.z0 + 34, R.x0 + 8, R.z0 + 41); this.entry(R.x0, R.z0 + 37.5);
    // сторона улицы: дом, проезд, автомагазин со стоянкой, мойка насквозь, дом
    const zf = R.z1, X = R.x0;
    this.house({ x: X + 23, z: zf - 10, a: 0, w: 40, d: 13, n: 4, st: 2, tone: "#d8c49c", shop: 1, roof: "#47525a", balc: [3, 1], back: 1 });
    yield;
    this.house({ x: X + 80, z: zf - 30, a: 0, w: 46, d: 20, n: 2, st: 5, tone: "#c4c8c8", shop: 1, doors: 0, title: 16, ty: 6.6, th: 1.15 });
    yield;
    this.asph(X + 46, zf - 20, X + 139, zf - 3.6, 1.5); this.asph(X + 46, zf - 48, X + 53, zf - 4, 1.5); this.asph(X + 46, zf - 48, X + 139, zf - 41.5, 1.5); this.asph(X + 124, zf - 48, X + 134, zf - 4, 1.5);
    for (const u of [51, 129]) { this.asph(X + u - 3.6, zf - 6, X + u + 3.6, zf + 2.5, 0.5); this.entry(X + u, zf); }
    this.park(X + 60, zf - 16.6, 7, "x", 1, 0.55); this.park(X + 84, zf - 16.6, 7, "x", 1, 0.7);
    this.pave(X + 55, zf - 20.4, X + 105, zf - 19); this.wash(X + 129, zf - 29);
    this.serves.push({ kind: "s", x: X + 80.5, z: zf - 9, r: 7, code: "shop", label: "Автомагазин", n: "Автомагазин" }, { kind: "w", x: X + 129, z: zf - 29, r: 5, code: "wash", label: "Мойка · 50 ₽", price: 50, n: "Мойка" });
    if (!this.dry) for (let q = 0; q < 6; q++) { const f = this.frame(X + 62 + q * 7.4, zf - 5.2, 0); f.pole(0, 0, 0, 0.5, 0.58, 0.5, "#b5ada0", 8, 0); this.cell.bush.push([X + 62 + q * 7.4, f.y + 0.35, zf - 5.2, 0.3, 0.3 + q * 0.1]); }
    this.house({ x: X + 172, z: zf - 11, a: 0, w: 58, d: 14, n: 5, st: 4, tone: "#d4d1c9", shop: 1, balc: [2, 1], back: 1 });
    yield;
    this.house({ x: X + 222, z: zf - 10, a: 0, w: 34, d: 13, n: 3, st: 1, tone: "#a5735d", shop: 1, roof: "#47525a", balc: [3, 1], back: 1 });
    yield;
    this.front(R, 3.4, 13);
    this.yard(R.x0 + 12, R.z0 + 56, xk - 6, R.z1 - 52);
    this.scatter(R, 12);
  }
  // рынок: павильоны и ряды под навесами, вокруг невысокие дома
  *market(R, cell) {
    const rnd = this.rnd, cx = cell.cx, cz = cell.cz;
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0);
    for (const [u, W, n, st] of [[0.11, 52, 3, 2], [0.33, 54, 2, 1], [0.72, 56, 3, 1], [0.91, 40, 4, 2]]) { this.house({ x: Wt(R.x0, R.x1, u), z: R.z0 + 10, a: Math.PI, w: Math.min(W, 0.19 * (R.x1 - R.x0)), d: 13, n, st, tone: ["#c9a77a", "#a87560", "#a7bdb5", "#d6c6a2"][n + st - 3], shop: 1, roof: "#6b3a2e", balc: [3, 1], back: 0 }); yield; }
    for (const [u, W, n, st] of [[0.14, 50, 4, 1], [0.36, 46, 3, 2], [0.64, 46, 5, 4], [0.86, 50, 3, 1]]) { this.house({ x: Wt(R.x0, R.x1, u), z: R.z1 - 10, a: 0, w: Math.min(W, 0.17 * (R.x1 - R.x0)), d: 13, n, st, tone: st === 4 ? "#d4d1c9" : ["#a5735d", "#d8c49c"][st - 1], shop: 1, roof: st === 4 ? null : "#47525a", balc: [st === 4 ? 2 : 3, 1], back: 1 }); yield; }
    this.house({ x: cx - 50, z: cz + 14, a: 0, w: 72, d: 30, n: 2, st: 5, tone: "#b9a98c", shop: 1, doors: 2, title: 15, ty: 7.2, th: 1.5 });
    yield;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = cx + 14 + i * 9, z = cz - 8 + r * 15, f = this.frame(x, z, 0), hex = ["#a33b2c", "#d9d4c4", "#2f6b62", "#c98a2c"][(i + r) % 4]; if (x > R.x1 - 8) continue; for (const [a, b] of [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]]) f.pole(a, 0, b, 0.04, 0.04, 2.5, "#565d61", 4, 0); f.awn(0, 2.9, 0, 4.1, 1.7, 0.5, hex); { const g = new TownFrame(f.buf, f.x, f.y, f.z, Math.PI); g.awn(0, 2.9, 0, 4.1, 1.7, 0.5, hex); } f.box(0, 0, 0.5, 3.3, 0.85, 1.1, "#7d5b3c"); for (let k = 0; k < 5; k++) f.box(-1.3 + k * 0.65, 0.85, 0.5, 0.55, 0.16, 0.8, ["#b5472c", "#d8a22e", "#5c8a35", "#c96a2b", "#7a3550"][(k + i) % 5]); this.box(x, z, 1.9, 1.2, 0, 2.5, "post"); }
    for (let i = 0; i < 9; i++) { const x = Wt(R.x0 + 12, R.x1 - 12, i / 8), z = R.z0 + 29; this.spot(x, z, 1.8, "l"); this.tree(x, z, 0.5); i % 2 && this.bench(x + 4, z, Math.PI); }
    for (const x of [R.x0 + 24, R.x1 - 24]) { this.shapes.l.push([x, cz + 6, 14, 18, 3]); for (let i = 0; i < 9; i++) this.tree(x + (this.rnd() - 0.5) * 22, cz + 6 + (this.rnd() - 0.5) * 28, 0.55); }
    for (let i = 0; i < 20; i++) { const x = Wt(R.x0 + 14, R.x1 - 14, i / 19), z = R.z1 - 25; if (cell.boxes.some((q) => Math.abs(x - q[0]) < q[2] + 3 && Math.abs(z - q[1]) < q[3] + 3)) continue; this.shapes.l.push([x, z, 1.5, 1.5, 0.3]); this.tree(x, z, 0.5); i % 3 === 1 && this.bench(x + 6, z, Math.PI); }
    for (let i = 0; i < 6; i++) this.lampost(Wt(R.x0 + 20, R.x1 - 20, i / 5), cz - 16);
    this.front(R, 0, 15);
  }
  *hotel(R, cell) {
    const w = R.x1 - R.x0, cx = cell.cx, cz = cell.cz;
    this.house({ x: cx + w * 0.1, z: cz - 6, a: 0, w: 74, d: 20, n: 10, st: 4, tone: "#dcd6c8", shop: 1, balc: [2, 0], doors: 1, title: 12, ty: 29.4, th: 2.2 });
    yield;
    this.house({ x: R.x0 + 30, z: R.z1 - 14, a: 0, w: 46, d: 20, n: 3, st: 5, tone: "#4b4f58", shop: 1, doors: 2, title: 19, ty: 9.3, th: 2 });
    yield;
    this.house({ x: R.x0 + 32, z: R.z0 + 14, a: Math.PI, w: 50, d: 18, n: 6, st: 3, tone: "#7f949e", shop: 1, doors: 1 });
    this.house({ x: R.x1 - 30, z: R.z0 + 12, a: Math.PI, w: 48, d: 14, n: 5, st: 2, tone: "#d9c6a0", shop: 1, roof: "#47525a", balc: [3, 1], back: 1 });
    yield;
    this.house({ x: cx - w * 0.08, z: R.z0 + 12, a: Math.PI, w: 56, d: 14, n: 4, st: 1, tone: "#a5735d", shop: 1, roof: "#6b3a2e", balc: [3, 1], back: 1 }); this.house({ x: cx + w * 0.16, z: R.z0 + 12, a: Math.PI, w: 52, d: 14, n: 6, st: 4, tone: "#d4d1c9", shop: 1, balc: [2, 1], back: 1 });
    yield;
    this.plaza(R, 7); this.pave(cx - w * 0.16, cz + 4, cx + w * 0.34, cz + 26);
    this.asph(cx - w * 0.16, cz + 10, cx + w * 0.34, cz + 17, 3); for (const e of [-0.13, 0.31]) { this.asph(cx + w * e - 3, cz + 12, cx + w * e + 3, R.z1 + 2); this.entry(cx + w * e, R.z1); }
    this.spot(cx + w * 0.09, cz + 32, 9, "l"); for (let i = 0; i < 6; i++) this.tree(cx + w * 0.09 + Math.cos(i) * 6, cz + 32 + Math.sin(i) * 6, 0.55);
    this.park(cx + w * 0.16, cz + 20.5, 14, "x", -1, 0.6);
    for (let i = 0; i < 5; i++) this.lampost(cx - w * 0.1 + i * 24, cz + 23.6);
    this.front(R, 0, 14);
    this.scatter(R, 10);
  }
  *mall(R, cell) {
    const w = R.x1 - R.x0, cx = cell.cx, cz = cell.cz;
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0);
    this.house({ x: cx + w * 0.02, z: R.z1 - 48, a: Math.PI, w: w * 0.72, d: 72, n: 3, st: 5, tone: "#c2c6c6", shop: 1, doors: 3, title: 14, ty: 10.2, th: 2.6, wings: [[0, -6, w * 0.3, 40, 4]] });
    yield;
    this.house({ x: R.x0 + w * 0.07, z: R.z1 - 30, a: 0, w: 26, d: 26, n: 8, st: 3, tone: "#7a8f99", shop: 1, doors: 1 });
    yield;
    // большая стоянка
    const z0 = R.z0 + 8, z1 = R.z1 - 92;
    this.asph(R.x0 + 12, z0, R.x1 - 12, z1, 3);
    for (const z of [z0 + 4, z0 + 20, z0 + 25.4, z1 - 20, z1 - 14.6]) if (z < z1 - 12) for (let k = 0; k < 3; k++) this.park(R.x0 + 22 + k * (w / 3.15), z, 30, "x", z === z0 + 4 || z === z0 + 25.4 ? 1 : -1, 0.5);
    for (const e of [0.2, 0.8]) { const x = Wt(R.x0, R.x1, e); this.asph(x - 3.2, R.z0 - 3, x + 3.2, z0 + 4); this.entry(x, R.z0); }
    for (let i = 0; i < 8; i++) { const x = Wt(R.x0 + 26, R.x1 - 26, i / 7), z = z1 + 5; this.spot(x, z, 2, "l"); this.tree(x, z, 0.55); this.lampost(x + 9, z); this.bench(x + 5, z + 2, Math.PI); }
    this.front(R, 0, 15);
  }
  // парк: дорожки, пруд с берегом, фонтан, беседка, поляны
  *green(R, cell) {
    const rnd = this.rnd, w = R.x1 - R.x0, d = R.z1 - R.z0, cx = cell.cx, cz = cell.cz, way = [];
    const line = (x0, z0, x1, z1, hw) => { way.push([x0, z0, x1, z1, hw]); const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2.4); for (let i = 0; i <= n; i++) this.spot(Wt(x0, x1, i / n), Wt(z0, z1, i / n), hw); };
    this.pave(cx - 4, R.z0 - 2.5, cx + 4, R.z1 + 1); this.pave(R.x0 - 2.5, cz - 3, R.x1 + 2.5, cz + 3); way.push([cx, R.z0, cx, R.z1, 4], [R.x0, cz, R.x1, cz, 3]);
    this.spot(cx, cz, 17); way.push([cx, cz, cx, cz + 0.1, 17]);
    line(R.x0 + 4, R.z0 + 4, cx - 10, cz - 10, 1.7); line(R.x1 - 4, R.z1 - 4, cx + 10, cz + 10, 1.7); line(R.x1 - 4, R.z0 + 4, cx + 10, cz - 10, 1.7); line(R.x0 + 4, R.z1 - 4, cx - 10, cz + 10, 1.7);
    yield;
    this.fountain(cx, cz);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, X = cx + Math.cos(a) * 14, Z = cz + Math.sin(a) * 14; i % 3 === 2 ? this.lampost(X, Z) : this.bench(X, Z, Math.atan2(cx - X, cz - Z)); }
    for (const [u, v] of [[-0.3, 0.27], [0.3, -0.25]]) { const x = cx + u * w, z = cz + v * d; this.spot(x, z, 6); way.push([x, z, x + 0.1, z, 7]); const f = this.frame(x, z, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; f.pole(Math.cos(a) * 3, 0, Math.sin(a) * 3, 0.1, 0.09, 2.7, "#e6e1d5", 6, 0); this.peg(x + Math.cos(a) * 3, z + Math.sin(a) * 3, 0.14, 3); } f.pole(0, 2.7, 0, 3.7, 3.5, 0.25, "#e6e1d5", 6, 0); f.pole(0, 2.95, 0, 3.8, 0.15, 1.5, "#4d6a5a", 6, 0); f.pole(0, 0.02, 0, 2.2, 2.2, 0.12, "#8f8a80", 6); }
    this.playground(cx + 0.3 * w, cz + 0.28 * d); this.playground(cx - 0.3 * w, cz - 0.3 * d);
    const clear = (x, z, m) => way.every(([a, b, e, f, hw]) => { const L = (e - a) ** 2 + (f - b) ** 2, t = Lt(((x - a) * (e - a) + (z - b) * (f - b)) / (L || 1), 0, 1); return Math.hypot(x - a - t * (e - a), z - b - t * (f - b)) > hw + m; }) && !this.onSand(x, z, 2);
    let n = 0;
    for (let i = 0; i < 620 && n < 190; i++) { const x = Wt(R.x0 + 1, R.x1 - 1, rnd()), z = Wt(R.z0 + 1, R.z1 - 1, rnd()), k = this.w.c.noise(x / 46, z / 46, 12); if (!clear(x, z, 1.3) || k < -0.12 || cell.trees.some((t) => Math.hypot(t[0] - x, t[2] - z) < 4.6)) continue; n++; this.tree(x, z, 0.6 + 0.35 * rnd()); }
    yield;
    for (let i = 0; i < 90; i++) { const x = Wt(R.x0 + 1, R.x1 - 1, rnd()), z = Wt(R.z0 + 1, R.z1 - 1, rnd()); clear(x, z, 0.8) && this.bush(x, z, 0.5); }
    for (const e of [-0.42, -0.28, -0.16, 0.16, 0.28, 0.42]) { this.lampost(cx + e * w, cz + 3.5); this.bench(cx + e * w + 6, cz - 3.5, 0); this.bin(cx + e * w + 7.6, cz - 3.5); this.lampost(cx + 4.5, cz + e * d); }
  }
  *school(R, cell) {
    const rnd = this.rnd, w = R.x1 - R.x0, cx = cell.cx, cz = cell.cz;
    this.house({ x: cx + 30, z: cz + 30, a: Math.PI, w: 84, d: 17, n: 4, st: 2, tone: "#d7b98c", roof: "#5a3a30", doors: 2, title: 17, ty: 12.6, th: 1.3 });
    yield;
    this.house({ x: cx + 30 + 46, z: cz - 2, a: Math.PI / 2, w: 44, d: 15, n: 3, st: 2, tone: "#d7b98c", roof: "#5a3a30", doors: 1 });
    yield;
    // стадион: дорожка, поле, ворота
    const sx = R.x0 + w * 0.24, sz = cz - 8;
    this.sand(sx - 62, sz - 38, sx + 62, sz + 38, 37); this.shapes.s.push([sx, sz, 54, 30, 29, -1]);
    { const f = this.frame(sx, sz, 0); for (const s of [-1, 1]) { for (const v of [-3.6, 3.6]) { f.pole(s * 46, 0, v, 0.06, 0.06, 2.4, "#eceeea", 5); this.peg(f.P(s * 46, 0, v)[0], f.P(0, 0, v)[2], 0.1, 2.4); } f.box(s * 46, 2.36, 0, 0.12, 0.12, 7.3, "#eceeea"); } for (let r = 0; r < 4; r++) f.box(0, r * 0.45, -41 - r * 0.9, 60, 0.45, 0.9, r % 2 ? "#3a6a8c" : "#8f9493"); this.box(sx, sz - 42.5, 30, 1.9, 0, 2); }
    this.pave(cx - 20, cz + 2, cx + 66, cz + 20, 0.5); this.pave(cx + 27, R.z0 - 2, cx + 33, cz + 4); this.playground(cx + 100, cz + 30);
    this.house({ x: R.x0 + 34, z: R.z1 - 11, a: 0, w: 50, d: 13, n: 5, st: 1, tone: "#a5735d", shop: 1, roof: "#47525a", balc: [3, 1], back: 1 }); this.house({ x: R.x0 + 92, z: R.z1 - 11, a: 0, w: 48, d: 13, n: 4, st: 2, tone: "#cfc2a6", shop: 1, roof: "#6b3a2e", balc: [3, 1], back: 1 });
    yield;
    for (let i = 0; i < 46; i++) { const x = Wt(R.x0 + 4, R.x1 - 4, rnd()), z = Wt(R.z0 + 4, R.z1 - 24, rnd()); if (this.onSand(x, z, 4) || Math.hypot(Math.max(0, Math.abs(x - sx) - 62), Math.max(0, Math.abs(z - sz) - 42)) < 3 || (Math.abs(x - cx - 30) < 60 && z > cz - 30) || Math.abs(x - cx - 30) < 6) continue; this.tree(x, z, 0.5 + rnd() * 0.35); }
    for (let i = 0; i < 4; i++) { this.bench(cx - 8 + i * 20, cz + 4, 0); this.lampost(cx - 16 + i * 24, cz + 3); }
    this.asph(R.x1 - 30, R.z0 + 10, R.x1 - 12, R.z0 + 46, 2); this.park(R.x1 - 14, R.z0 + 14, 11, "z", -1, 0.6); this.asph(R.x1 - 24, R.z0 - 3, R.x1 - 18, R.z0 + 14); this.entry(R.x1 - 21, R.z0);
    this.front(R, 0, 14);
  }
  bus(x, z, a, hex) { if (this.dry) return; this.cell.buses.push([x, this.gy(x, z) + 0.01, z, a, hex]); this.box(x, z, 1.27, 5.8, a, 3.1); }
  // круглая башня: те же окна, что и у прямых домов, обёрнуты вокруг
  drum(x, z, r, n, st, tone, seed = 7) {
    if (this.dry) return;
    const f = new TownFrame(this.cell.shell, x, this.gy(x, z) - 0.02, z, 0), H = townH(st, n), t = townHex(tone), m = 20, L = 6.2832 * r, b = [st, seed, 1, 0], zr = [0, 0, 1, 1], P = (a, y, k = r) => f.P(Math.sin(a) * k, y, Math.cos(a) * k);
    for (let i = 0; i < m; i++) { const A = (i / m) * 6.2832, B = ((i + 1) / m) * 6.2832, M = (A + B) / 2, u0 = (i / m - 0.5) * L, u1 = ((i + 1) / m - 0.5) * L; f.buf.quad(P(A, -2), P(B, -2), P(B, H), P(A, H), f.N(Math.sin(M), 0, Math.cos(M)), t, [[u0, -2, L, H], [u1, -2, L, H], [u1, H, L, H], [u0, H, L, H]], b); f.buf.tri(P(0, H - 0.4, 0), P(A, H - 0.4), P(B, H - 0.4), [0, 1, 0], [1, 1, 1], [zr, zr, zr], [9, 0, 0, 0]); }
    const d = this.frame(x, z, 0); d.pole(0, 4.5, 0, r + 1.5, r + 1.5, 0.35, "#d4d8da", 20); d.pole(0, H - 0.4, 0, r * 0.45, r * 0.45, 3.2, "#7c8488", 12); d.pole(0, H + 2.8, 0, 0.16, 0.05, 11, "#a7adb0", 5);
    this.box(x, z, r * 0.86, r * 0.86, 0, H); this.box(x, z, r * 0.7, r * 0.7, Math.PI / 4, H); this.cell.boxes.push([x, z, r, r]);
  }
  // деловой квартал: три башни на подиумах вокруг площади, аллея, фонтан
  *city(R, cell) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = cell.cx, cz = cell.cz;
    this.house({ x: cx - w * 0.27, z: cz + d * 0.22, a: 0, w: 58, d: 46, n: 2, st: 3, tone: "#6f8791", shop: 1, doors: 2, title: 24, ty: 6.9, th: 1.25, wings: [[0, 0, 34, 32, 29], [0, 0, 24, 22, 33]] });
    yield;
    this.drum(cx + w * 0.25, cz + d * 0.2, 17, 23, 3, "#8fa3ad", 31);
    yield;
    this.house({ x: cx + w * 0.02, z: cz - d * 0.3, a: Math.PI, w: 64, d: 34, n: 2, st: 3, tone: "#a39a8a", shop: 1, doors: 2, title: 18, ty: 6.9, th: 1.1, wings: [[-6, 0, 30, 26, 20], [14, 0, 18, 22, 15]] });
    yield;
    this.house({ x: R.x0 + 26, z: R.z0 + 14, a: Math.PI, w: 46, d: 18, n: 7, st: 4, tone: "#d4d1c9", shop: 1, balc: [2, 1], back: 1 });
    this.house({ x: R.x1 - 28, z: R.z0 + 14, a: Math.PI, w: 48, d: 18, n: 6, st: 2, tone: "#d8c49c", roof: "#47525a", shop: 1, balc: [3, 1], back: 1 });
    yield;
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0);
    this.fountain(cx, cz + d * 0.12);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, X = cx + Math.sin(a) * 13, Z = cz + d * 0.12 + Math.cos(a) * 13; i % 3 ? this.bench(X, Z, a + Math.PI) : this.lampost(X, Z); }
    const clr = (x, z, a, b) => cell.boxes.every((q) => Math.abs(x - q[0]) > q[2] + a + 1.5 || Math.abs(z - q[1]) > q[3] + b + 1.5) && Math.hypot(x - cx, z - cz - d * 0.12) > 15 + Math.max(a, b);
    for (let gz = R.z0 + 34; gz < R.z1 - 6; gz += 19) for (let gx = R.x0 + 14; gx < R.x1 - 8; gx += 27) {
      if (!clr(gx, gz, 9, 5)) continue;
      const k = Math.round(gx * 3 + gz) & 3;
      this.shapes.l.push([gx, gz, 9, 5, 1.6]);
      for (let i = 0; i < 4; i++) this.tree(gx - 6.6 + i * 4.4, gz + (i & 1 ? 1.6 : -1.6), 0.42, [3, 0, 2, 0][k]);
      this.hedge(gx - 8, gz - 4.3, gx + 8, gz - 4.3, 1.3); this.bench(gx - 3, gz + 6.2, 0); this.bench(gx + 3, gz + 6.2, 0); k & 1 ? this.lampost(gx + 11.5, gz) : this.dress(gx + 12, gz, Math.PI / 2, k + 1); this.bin(gx, gz + 6.2);
    }
    this.front(R, 0, 14);
  }
  // кинотеатр: площадь перед входом, козырёк с афишами, за ним стоянка и дома
  *cinema(R, cell) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = cell.cx, cz = cell.cz, z0 = R.z0;
    this.house({ x: cx, z: z0 + 56, a: Math.PI, w: 78, d: 42, n: 3, st: 5, tone: "#8c4a3d", shop: 1, doors: 3, title: 19, ty: 9.6, th: 2.8 });
    if (!this.dry) { const f = this.frame(cx, z0 + 35, Math.PI), g = new TownFrame(this.cell.sg, f.x, f.y, f.z, Math.PI); f.box(0, 5, 2.6, 40, 0.7, 5.6, "#2a2d30", "fblrtn"); for (let i = 0; i < 20; i++) g.box(-19 + i * 2, 5.1, 5.42, 1.1, 0.5, 0.06, i % 2 ? "#ffd98a" : "#ffb25e", "f"); for (const u of [-18, -6, 6, 18]) { f.pole(u, 0, 5, 0.22, 0.22, 5, "#c9c4b8", 8, 0); } for (let i = 0; i < 6; i++) { const u = -15 + i * 6; f.box(u, 1, 0.1, 2.2, 3.1, 0.14, "#1d2124", "flrt"); f.box(u, 1.15, 0.18, 1.9, 2.8, 0.03, ["#2f6272", "#a8452f", "#c49a3c", "#3d5a36", "#5a2b4a", "#24405f"][i], "f"); f.box(u, 1.5 + (i % 3) * 0.5, 0.2, 1.3, 0.5, 0.02, "#f1ead8", "f"); } }
    yield;
    for (const [s, n, st, t] of [[-1, 5, 4, "#dcd2c2"], [1, 4, 1, "#a5735d"]]) { this.house({ x: cx + s * (w / 2 - 27), z: z0 + 10.5, a: Math.PI, w: 47, d: 14, n, st, tone: t, roof: st === 1 ? "#47525a" : null, shop: 1, balc: [st === 4 ? 2 : 3, 1], back: 1 }); yield; this.house({ x: cx + s * (w / 2 - 10.5), z: z0 + 56, a: s * Math.PI / 2, w: 50, d: 14, n: n - 1, st: 2, tone: s < 0 ? "#b7c0bd" : "#d9b38c", roof: "#5a3a30", shop: 1, balc: [3, 1], back: 1 }); yield; }
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4; this.house({ x: Wt(R.x0 + 4, R.x1 - 4, u), z: R.z1 - 10.5, a: 0, w: (w - 30) / 4, d: 14, n: [6, 4, 5, 7][i], st: [4, 2, 1, 4][i], tone: ["#d4d1c9", "#d8c49c", "#95685a", "#c7c9c6"][i], roof: [null, "#47525a", "#6b3a2e", null][i], shop: 1, balc: [i % 3 ? 3 : 2, 1], back: 1 }); yield; }
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z0 + 84, 0); this.pave(R.x0 - 2.5, R.z1 - 4, R.x1 + 2.5, R.z1 + 2.5, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = cx + s * (26 + (i & 1) * 9), z = z0 + 5 + i * 7; if (Math.abs(x - cx) > w / 2 - 54) continue; this.shapes.l.push([x, z, 1.8, 1.8, 0.4]); this.tree(x, z, 0.5, 1); this.bench(x - s * 4.5, z, -s * Math.PI / 2); }
    this.fountain(cx, z0 + 17); for (const s of [-1, 1]) this.lampost(cx + s * 10, z0 + 17);
    const a0 = z0 + 88, a1 = R.z1 - 24;
    if (a1 - a0 > 24) { this.asph(R.x0 + 14, a0, R.x1 - 14, a1, 2); for (let k = 0; k < 2; k++) { this.park(R.x0 + 20 + k * (w / 2 - 12), a0 + 4, Math.floor((w / 2 - 34) / 2.6), "x", 1, 0.6); this.park(R.x0 + 20 + k * (w / 2 - 12), a1 - 4, Math.floor((w / 2 - 34) / 2.6), "x", -1, 0.55); } for (const x of [R.x0, R.x1]) { this.asph(x - 16, a0 + 9, x + 16, a0 + 15); this.entry(x, a0 + 12); } }
    this.front(R, 3.4, 13);
  }
  // автосалон: стеклянный зал у проспекта, новые машины на подиумах, магазин деталей, склад машин во дворе
  *salon(R, cell) {
    const w = R.x1 - R.x0, cx = cell.cx, cz = cell.cz, zf = R.z1;
    this.house({ x: cx - 6, z: zf - 40, a: 0, w: 96, d: 26, n: 2, st: 3, tone: "#b9c2c6", shop: 0, doors: 2, title: 21, ty: 6.6, th: 1.9 });
    yield;
    this.house({ x: R.x0 + 27, z: zf - 11, a: 0, w: 46, d: 14, n: 5, st: 4, tone: "#dcd2c2", shop: 1, balc: [2, 1], back: 1 });
    yield;
    this.house({ x: R.x1 - 27, z: zf - 11, a: 0, w: 46, d: 14, n: 4, st: 2, tone: "#c9d0c0", roof: "#47525a", shop: 1, balc: [3, 1], back: 1 });
    yield;
    this.house({ x: R.x1 - 30, z: R.z0 + 13, a: Math.PI, w: 50, d: 18, n: 1, st: 5, tone: "#a8b2b6", shop: 0, doors: 2, title: 16, ty: 4.6, th: 0.95 });
    yield;
    const x0 = cx - 72, x1 = cx + 62;
    this.asph(x0, zf - 26, x1, zf - 4, 2); for (const x of [x0 + 8, x1 - 8]) { this.asph(x - 3.4, zf - 8, x + 3.4, zf + 2.5); this.entry(x, zf); }
    this.pave(x0 + 2, zf - 29, x1 - 2, zf - 25.6);
    if (!this.dry) {
      for (let i = 0; i < 6; i++) { const x = cx - 42 + i * 14, z = zf - 22.5, f = this.frame(x, z, 0); f.pole(0, 0, 0, 2.9, 2.75, 0.34, "#d9dcdb", 20); f.pole(0, 0.34, 0, 2.5, 2.5, 0.02, "#9aa1a3", 20); this.cell.cars.push([x, f.y + 0.36, z, 0.5 + i * 0.25, ["#b3281e", "#e9e6dd", "#1d3552", "#d99a1e", "#23272b", "#3f6b46"][i]]); this.peg(x, z, 2.8, 1.8, "wall"); f.pole(2.7, 0, 1.6, 0.05, 0.05, 1.1, "#3b4349", 5, 0); f.box(2.7, 1.1, 1.6, 0.7, 0.45, 0.05, "#f1ead8", "fbt"); }
      for (let i = 0; i < 7; i++) { const x = cx - 48 + i * 16, f = this.frame(x, zf - 2.6, 0), h = ["#b3281e", "#f1ead8", "#24405f"][i % 3]; f.pole(0, 0, 0, 0.06, 0.04, 7, "#c9cdcf", 5); for (let k = 0; k < 3; k++) { const a = Math.sin(k * 1.3 + i) * 0.14, b = Math.sin((k + 1) * 1.3 + i) * 0.14, P = f.P.bind(f), c = townHex(h); f.buf.quad(P(0.05 + k * 0.45, 4.6, a), P(0.5 + k * 0.45, 4.6, b), P(0.5 + k * 0.45, 6.8, b), P(0.05 + k * 0.45, 6.8, a), f.N(0, 0, 1), c); f.buf.quad(P(0.5 + k * 0.45, 4.6, b), P(0.05 + k * 0.45, 4.6, a), P(0.05 + k * 0.45, 6.8, a), P(0.5 + k * 0.45, 6.8, b), f.N(0, 0, -1), c); } this.peg(x, zf - 2.6, 0.1, 6); }
    }
    this.serves.push({ kind: "s", x: cx + 6, z: zf - 12, r: 7, code: "shop", label: "Автосалон: детали", n: "Автосалон" });
    // склад новых машин во дворе
    this.asph(R.x0 + 8, R.z0 + 8, R.x1 - 62, zf - 58, 2); this.asph(R.x0 - 3, R.z0 + 14, R.x0 + 12, R.z0 + 20); this.entry(R.x0, R.z0 + 17);
    for (let k = 0; k < 2; k++) for (let m = 0; m < 2; m++) this.park(R.x0 + 14 + m * 82, R.z0 + 13 + k * 18, 28, "x", k ? -1 : 1, 0.8);
    this.front(R, 3.4, 13); this.scatter(R, 12);
  }
  // автовокзал: зал, платформы под навесами, автобусы
  *station(R, cell) {
    const w = R.x1 - R.x0, cx = cell.cx, zf = R.z1;
    this.house({ x: cx, z: zf - 30, a: 0, w: 92, d: 24, n: 2, st: 5, tone: "#c9c4b6", shop: 1, doors: 3, title: 22, ty: 7.4, th: 1.7 });
    yield;
    for (const [s, n, st, t] of [[-1, 4, 2, "#d8c49c"], [1, 5, 4, "#c7c9c6"]]) { this.house({ x: cx + s * (w / 2 - 27), z: zf - 11, a: 0, w: 46, d: 14, n, st, tone: t, roof: st === 2 ? "#5a3a30" : null, shop: 1, balc: [st === 4 ? 2 : 3, 1], back: 1 }); yield; }
    this.pave(R.x0 - 2.5, zf - 18, R.x1 + 2.5, zf + 2.5, 0); this.pave(cx - 50, zf - 48, cx + 50, zf - 14, 0);
    const z1 = zf - 48, z0 = z1 - 74;
    this.asph(R.x0 + 22, z0, R.x1 - 22, z1, 4); for (const x of [cx - 60, cx + 60]) { this.asph(x - 4.5, R.z0 - 3, x + 4.5, z0 + 6); this.entry(x, R.z0); }
    // отстой автобусов: места с разметкой
    if (!this.dry) { const f = this.frame(cx, z0 + 9, 0), P = f.P.bind(f); for (let i = 0; i <= 14; i++) { const u = -49 + i * 7; if (Math.abs(Math.abs(u) - 60) < 8) continue; f.buf.quad(P(u - 0.07, 0.04, 7), P(u + 0.07, 0.04, 7), P(u + 0.07, 0.04, -6), P(u - 0.07, 0.04, -6), [0, 1, 0], [0.6, 0.6, 0.57]); } for (const v of [20, 36]) for (let i = 0; i < 24; i++) { const u = -84 + i * 7; f.buf.quad(P(u, 0.04, v + 0.07), P(u + 3.2, 0.04, v + 0.07), P(u + 3.2, 0.04, v - 0.07), P(u, 0.04, v - 0.07), [0, 1, 0], [0.6, 0.6, 0.57]); } }
    for (const [i, h] of [[0, "#d9dcd8"], [1, "#2f6f8f"], [3, "#c4352b"], [6, "#d9dcd8"], [7, "#e0b13a"], [10, "#2f6f8f"], [13, "#d9dcd8"]]) this.bus(cx - 45.5 + i * 7, z0 + 9.5, 0, h);
    for (let i = 0; i < 9; i++) { const x = Wt(R.x0 + 30, R.x1 - 30, i / 8); Math.abs(Math.abs(x - cx) - 60) > 8 && this.lampost(x, z0 - 3); }
    // к проспекту: сквер и стоянка для машин
    { const a = R.z0 + 12, n = Math.floor(96 / 2.6); this.asph(cx - 52, a, cx + 52, a + 17, 2); this.asph(cx - 62, a + 5.5, cx - 48, a + 11.5); this.asph(cx + 48, a + 5.5, cx + 62, a + 11.5); this.park(cx - 47, a + 3, n, "x", 1, 0.6); this.park(cx - 47, a + 14, n, "x", -1, 0.5); }
    for (const s of [-1, 1]) { const x = cx + s * (w / 2 - 34), z = (R.z0 + z0) / 2; this.spot(x, z, 8); this.pave(x - 1.6, R.z0 - 2, x + 1.6, z0 - 2); for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.5; this.bench(x + Math.cos(a) * 6.4, z + Math.sin(a) * 6.4, Math.atan2(-Math.cos(a), -Math.sin(a))); } this.lampost(x + 2.4, z + 9); }
    for (let i = 0; i < 7; i++) {
      const x = cx - 72 + i * 24, z = z1 - 14;
      this.pave(x - 2, z - 12, x + 2, z + 14, 1); this.shapes.a.push([x, z + 1, 2, 13, 1, -1]);
      if (!this.dry) { const f = this.frame(x, z, 0); for (const v of [-9, 0, 9]) { f.pole(0, 0, v, 0.1, 0.1, 3.5, "#3b4349", 6, 0); this.peg(x, z + v, 0.14, 3.5); } f.box(0, 3.5, 0, 4.4, 0.16, 23, "#dfe3e1", "fblrtn"); f.box(0, 3.42, 0, 0.3, 0.1, 21, "#3b4349", "lrn"); f.box(0, 2.7, 9.2, 0.7, 0.5, 0.1, "#1e63a8", "fblrt"); this.bench(x, z - 4, Math.PI / 2); this.bench(x, z + 5, Math.PI / 2); }
      if (i < 6 && [1, 0, 1, 1, 0, 1][i]) this.bus(x + 5.6, z, i & 1 ? 0 : Math.PI, ["#d9dcd8", "#c4352b", "#2f6f8f", "#e0b13a"][i % 4]);
      yield;
    }
    for (let i = 0; i < 6; i++) { const x = Wt(cx - 44, cx + 44, i / 5); this.shapes.l.push([x, zf - 9, 1.6, 1.6, 0.4]); this.tree(x, zf - 9, 0.45, 0); i < 5 && this.bench(x + 8, zf - 8, 0); }
    this.front(R, 0, 15); this.scatter(R, 11);
  }
  // стадион: поле с разметкой, трибуны со всех сторон, козырёк, мачты света
  *arena(R, cell) {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, X = cell.cx + 8, Z = cell.cz, hx = 54, hz = 36;
    this.pave(R.x0 - 2.5, R.z0 - 2.5, R.x1 + 2.5, R.z1 + 2.5, 0);
    this.shapes.l.push([X, Z, hx, hz, 1]);
    if (!this.dry) {
      const f = this.frame(X, Z, 0), P = f.P.bind(f), W = [0.72, 0.74, 0.7], ln = (a, b, c, e) => f.buf.quad(P(a, 0.05, e), P(c, 0.05, e), P(c, 0.05, b), P(a, 0.05, b), [0, 1, 0], W);
      for (const v of [-33, 33]) ln(-50, v - 0.07, 50, v + 0.07); for (const u of [-50, 0, 50]) ln(u - 0.07, -33, u + 0.07, 33);
      for (const s of [-1, 1]) { for (const v of [-16, 16]) ln(Math.min(s * 50, s * 35), v - 0.07, Math.max(s * 50, s * 35), v + 0.07); ln(s * 35 - 0.07, -16, s * 35 + 0.07, 16); for (const v of [-3.66, 3.66]) { f.pole(s * 50, 0, v, 0.07, 0.07, 2.44, "#f2f2ee", 6); } f.box(s * 50, 2.4, 0, 0.14, 0.12, 7.4, "#f2f2ee"); }
      for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, b = ((i + 1) / 28) * 6.2832; f.buf.quad(P(Math.cos(a) * 9.07, 0.05, -Math.sin(a) * 9.07), P(Math.cos(b) * 9.07, 0.05, -Math.sin(b) * 9.07), P(Math.cos(b) * 8.93, 0.05, -Math.sin(b) * 8.93), P(Math.cos(a) * 8.93, 0.05, -Math.sin(a) * 8.93), [0, 1, 0], W); }
      const sh = new TownFrame(this.cell.mark, f.x, f.y, f.z, 0), seat = ["#2f5f86", "#b9402f", "#d9dcd8"];
      for (const [a, L, e] of [[0, 104, hz + 1.5], [Math.PI, 104, hz + 1.5], [Math.PI / 2, 66, hx + 1.5], [-Math.PI / 2, 66, hx + 1.5]]) {
        const big = L > 90 ? 11 : 7, t = new TownFrame(this.cell.mark, f.x, f.y, f.z, a);
        for (let k = 0; k < big; k++) { t.box(0, 0, e + 0.45 + k * 0.9, L, 0.7 + k * 0.55, 0.9, "#a5a8a6", "blrt"); for (let m = 0; m < 6; m++) { const l = L / 6 - 1.2; t.box((m - 2.5) * (L / 6), 0.7 + k * 0.55, e + 0.5 + k * 0.9, l, 0.34, 0.42, seat[(m + k * (m & 1)) % 3], "fbt"); } }
        const back = e + big * 0.9, top = 0.7 + big * 0.55;
        t.box(0, 0, back + 0.2, L + 1, top + 1.3, 0.4, "#c9c4b6", "fblrt"); for (let m = 0; m <= 12; m++) t.box((m / 12 - 0.5) * L, 0, back + 0.6, 0.5, top + 1.3, 0.5, "#8f8a80", "flrt");
        if (big > 9) { for (let m = 0; m <= 8; m++) { t.pole((m / 8 - 0.5) * L, top, back, 0.14, 0.12, 6, "#e4e5e1", 6, 0); } t.box(0, top + 6, back - 5, L + 2, 0.3, 11, "#e4e7e6", "fblrtn"); }
        const c = t.P(0, 0, e + big * 0.45); this.box(c[0], c[2], L / 2, big * 0.45 + 0.5, a, top + 1);
      }
      const ent = new TownFrame(this.det(X, Z + 60), f.x, f.y, f.z, 0); this.sign(ent, 0, 9.4, hz + 1.5 + 11 * 0.9 + 0.5, 2.2, 23); ent.box(0, 8.6, hz + 12.2, 30, 3.9, 0.5, "#24405f", "blrtn");
      for (const s of [-1, 1]) for (const v of [-1, 1]) { const u = s * 66, q = v * 50, g = this.frame(X + u, Z + q, Math.atan2(-u, -q)); g.pole(0, 0, 0, 0.5, 0.25, 32, "#9aa1a3", 8, 0); g.box(0, 31, 0.3, 6, 3.6, 0.4, "#4a5156", "fblrt"); const l = new TownFrame(this.cell.sg, g.x, g.y, g.z, 0); l.s = g.s; l.k = g.k; for (let k = 0; k < 12; k++) l.box(-2.2 + (k % 4) * 1.5, 31.4 + Math.floor(k / 4) * 1.1, 0.53, 1, 0.7, 0.06, "#fff6de", "f"); this.peg(X + u, Z + q, 0.5, 30); }
    }
    this.cell.boxes.push([X, Z, hx + 9, hz + 13]);
    yield;
    for (const [s, n, st, t] of [[0, 5, 1, "#a5735d"], [1, 7, 4, "#d9d6cf"]]) { this.house({ x: R.x0 + 12, z: Wt(R.z0 + 40, R.z1 - 40, s), a: -Math.PI / 2, w: 52, d: 14, n, st, tone: t, roof: st === 1 ? "#6b3a2e" : null, shop: 1, balc: [st === 4 ? 2 : 3, 1], back: 1 }); yield; }
    this.asph(R.x1 - 54, R.z0 + 8, R.x1 - 8, R.z1 - 8, 3); for (const z of [R.z0 + 16, R.z1 - 16]) { this.asph(R.x1 - 12, z - 3.2, R.x1 + 3, z + 3.2); this.entry(R.x1, z); }
    for (const x of [R.x1 - 50, R.x1 - 30, R.x1 - 24.6]) this.park(x, R.z0 + 24, Math.floor((d - 50) / 2.6), "z", x === R.x1 - 30 ? -1 : 1, 0.55);
    for (let i = 0; i < 9; i++) for (const z of [R.z0 + 8, R.z1 - 8]) { const x = Wt(R.x0 + 30, R.x1 - 64, i / 8); this.shapes.l.push([x, z, 1.7, 1.7, 0.4]); this.tree(x, z, 0.5, i % 3 ? 0 : 1); i & 1 && this.bench(x + 6, z, z > Z ? Math.PI : 0); i % 4 === 2 && this.lampost(x + 9, z); }
    this.front(R, 0, 14);
  }
  // ---------- улицы: остановки, столбики, киоски
  streets() {
    const c = this.w.c;
    this.cell = this.cells[0];
    for (const [x, z] of this.cfg.stops) {
      const q = c.road(x, z), i = q.i;
      if (i < 0) continue;
      const hw = c.HW[c.pk[i]], tx = c.tx[i], tz = c.tz[i], s = this.inside(x - tz * 20, z + tx * 20) ? 1 : -1, X = c.px[i] - tz * s * (hw + 2.35), Z = c.pz[i] + tx * s * (hw + 2.35), a = Math.atan2(c.px[i] - X, c.pz[i] - Z);
      this.cell = this.cells.reduce((m, e) => (Math.hypot(e.cx - X, e.cz - Z) < Math.hypot(m.cx - X, m.cz - Z) ? e : m));
      const f = this.frame(X, Z, a);
      f.y += 0.13;
      for (const u of [-1.9, 1.9]) f.box(u, 0, -0.55, 0.08, 2.4, 0.08, "#3b4349", "fblr");
      f.box(0, 2.4, -0.1, 4.3, 0.1, 1.5, "#3b4349", "fblrtn"); f.box(0, 0.3, -0.6, 3.7, 1.9, 0.03, "#7f99a3", "fb"); f.box(0, 0.42, -0.25, 2.9, 0.07, 0.4, "#7a5232", "fblrtn"); for (const u of [-1.1, 1.1]) f.box(u, 0, -0.25, 0.07, 0.42, 0.34, "#3b4349", "fblr"); f.box(1.92, 0.5, 0.05, 0.1, 1.6, 1, "#e7e3d5", "fblrt"); f.box(2.9, 0, 0.3, 0.06, 2.9, 0.06, "#555c60", "fblr"); f.box(2.9, 2.4, 0.3, 0.5, 0.5, 0.05, "#1e63a8", "fblr");
      this.box(X - Math.sin(a) * 0.55, Z - Math.cos(a) * 0.55, 1.95, 0.12, a, 2.5, "post");
    }
  }
  // ---------- карта двора: расстояния до асфальта, плитки и площадок
  *raster() {
    if (this.done) return;
    const S = this.set, A = S.r, sx = (A.x1 - A.x0) / S.mw, sz = (A.z1 - A.z0) / S.mh, I = Math.max(0, Math.floor((this.r.x0 - A.x0) / sx)), J = Math.max(0, Math.floor((this.r.z0 - A.z0) / sz)), w = Math.min(S.mw, Math.ceil((this.r.x1 - A.x0) / sx)) - I, h = Math.min(S.mh, Math.ceil((this.r.z1 - A.z0) / sz)) - J, r = { x0: A.x0 + I * sx, z0: A.z0 + J * sz }, px = S.pix, F0 = [];
    for (let k = 0; k < 4; k++) { F0.push(new Float32Array(w * h).fill(-8)); yield; }
    let n = 0;
    const put = function* (F1, [X, Z, hx, hz, ro, cut]) {
      const i0 = Math.max(0, Math.floor((X - hx - 8 - r.x0) / sx)), i1 = Math.min(w - 1, Math.ceil((X + hx + 8 - r.x0) / sx)), j0 = Math.max(0, Math.floor((Z - hz - 8 - r.z0) / sz)), j1 = Math.min(h - 1, Math.ceil((Z + hz + 8 - r.z0) / sz));
      ro = Math.min(ro, hx, hz);
      for (let j = j0; j <= j1; j++) { const dz = Math.abs(r.z0 + (j + 0.5) * sz - Z) - hz + ro; for (let i = i0; i <= i1; i++) { const dx = Math.abs(r.x0 + (i + 0.5) * sx - X) - hx + ro, d = ro - Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) - Math.min(0, Math.max(dx, dz)), e = j * w + i; cut ? d > -8 && -d < F1[e] && (F1[e] = -d) : d > F1[e] && (F1[e] = d); } if (i1 - i0 > 60 && (j - j0) % 50 === 49) yield; }
    };
    for (const [k, key] of ["a", "p", "s"].entries()) for (const s of this.shapes[key]) { yield* put(F0[k], s); if (++n % 3 === 0) yield; }
    for (const e of this.cells) { for (const q of e.boxes) yield* put(F0[3], [...q, 0]); yield; }
    for (const s of this.shapes.l || []) { yield* put(F0[1], [...s.slice(0, 5), -1]); if (++n % 12 === 0) yield; }
    yield;
    for (let j = 0; j < h; j++) { let o = ((J + j) * S.mw + I) * 4; for (let e = j * w; e < (j + 1) * w; e++) for (let k = 0; k < 4; k++) px[o++] = Lt(F0[k][e] * 15.94 + 128, 0, 255); if (j % 40 === 39) yield; }
    S.tex.needsUpdate = !0;
    this.done = 1;
  }
  // ---------- готовые сетки квартала
  *finish(e) {
    const g = this.group, add = (buf, mat, far, sh) => { if (!buf.ix.length) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < buf.p.length; i += 3) { x0 = Math.min(x0, buf.p[i]); x1 = Math.max(x1, buf.p[i]); z0 = Math.min(z0, buf.p[i + 2]); z1 = Math.max(z1, buf.p[i + 2]); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < buf.p.length; i += 3) { buf.p[i] -= cx; buf.p[i + 2] -= cz; } const m = buf.mesh(mat, cx, cz); m.castShadow = !!sh; m.receiveShadow = !0; g.add(m); far && this.parts.push({ m, x: cx, z: cz, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, far }); return m; };
    add(e.shell, this.mat.house, 0, 1);
    yield;
    for (const d of e.det) { add(d, this.mat.part, 1, 0); yield; }
    add(e.mark, this.mat.part, 0, 1);
    add(e.sg, this.mat.sign, 1.9, 0);
    yield;
    const o = new ze(), col = new Bt(), inst = (G, M, l, far, sh, set) => { if (!l.length) return; const f = new Fr(G, M, l.length); l.forEach((q, i) => { set(q); o.position.set(q[0] - e.cx, q[1], q[2] - e.cz); o.updateMatrix(); f.setMatrixAt(i, o.matrix); f.setColorAt(i, col); }); f.computeBoundingSphere(); f.position.set(e.cx, 0, e.cz); f.castShadow = sh; f.receiveShadow = !1; g.add(f); far && this.parts.push({ m: f, x: e.cx, z: e.cz, hx: (e.R.x1 - e.R.x0) / 2, hz: (e.R.z1 - e.R.z0) / 2, far }); };
    const green = (q) => { o.rotation.set(0, q[4] * 6.3, 0); o.scale.set(q[3], q[3] * (0.95 + q[4] * 0.3), q[3]); col.setScalar(0.8 + q[4] * 0.35); };
    if (e.trees.length) { const m = this.set.greens.cell(e.trees, e.cx, e.cz); g.add(m); this.parts.push({ m, x: e.cx, z: e.cz, hx: (e.R.x1 - e.R.x0) / 2, hz: (e.R.z1 - e.R.z0) / 2, far: 9 }); }
    inst(...this.w.mat.bush, e.bush, 1.2, !1, green);
    inst((this.set.carGeo ||= townCar()), this.mat.car, e.cars, 1.3, !1, (q) => { o.rotation.set(0, q[3], 0); o.scale.setScalar(1); col.set(q[4]); });
    inst((this.set.busGeo ||= e.buses.length ? townBus() : null), this.mat.bus, e.buses, 2.4, !1, (q) => { o.rotation.set(0, q[3], 0); o.scale.setScalar(1); col.set(q[4]); });
    e.shell = e.det = e.sg = e.mark = null;
  }
  // ---------- светофоры на перекрёстках, где сходятся четыре улицы
  *lights() {
    const w = this.w, c = w.c, J = new Map();
    for (const r of c.roads) for (const [id, i, dir] of [[r.ja, r.i0, 1], [r.jb, r.i0 + r.n - 1, -1]]) if (id >= 0) (J.get(id) || J.set(id, []).get(id)).push([r, i, dir]);
    const list = [], buf = new TownBuf();
    this.signal = new Map();
    for (const [id, l] of J) {
      const x = c.px[l[0][1]], z = c.pz[l[0][1]];
      if (l.length < 4 || this.set.owner(x, z) !== this) continue;
      this.signal.set(id, 1);
      yield;
      const jw = w.jhw[id];
      for (const [r, i, dir] of l) {
        const hw = c.HW[r.k];
        // точка линии «стоп» на подъезде: машина едет к перекрёстку против dir
        let e = i; while (Math.abs(c.ps[e] - c.ps[i]) < jw + 7 && e + dir >= r.i0 && e + dir < r.i0 + r.n) e += dir;
        // косой перекрёсток: отступаем, пока столб не сойдёт с соседней улицы
        for (let k = 0; k < 8 && e + dir >= r.i0 && e + dir < r.i0 + r.n && c.road(c.px[e] + c.tz[e] * dir * (hw + 0.55), c.pz[e] - c.tx[e] * dir * (hw + 0.55)).d < 0.4; k++) e += dir;
        const tx = -c.tx[e] * dir, tz = -c.tz[e] * dir, X = c.px[e] - tz * (hw + 0.55), Z = c.pz[e] + tx * (hw + 0.55), a = Math.atan2(-tx, -tz), axis = Math.abs(tx) > Math.abs(tz) ? 1 : 0, f = new TownFrame(buf, X, c.ground(X, Z) + 0.1, Z, a), big = hw > 6;
        { const Q = (o, k) => [c.px[e] - tz * o - tx * k, c.py[e] + 0.075, c.pz[e] + tx * o - tz * k]; buf.quad(Q(0.25, 0.2), Q(hw - 0.5, 0.2), Q(hw - 0.5, -0.2), Q(0.25, -0.2), [0, 1, 0], [0.5, 0.5, 0.48]); buf.quad(Q(0.25, -0.2), Q(hw - 0.5, -0.2), Q(hw - 0.5, 0.2), Q(0.25, 0.2), [0, 1, 0], [0.5, 0.5, 0.48]); }
        f.pole(0, 0, 0, 0.1, 0.07, big ? 5.6 : 3.1, "#3c444a", 6);
        const heads = [[0, 2.5]];
        if (big) { f.box(hw * 0.35, 5.45, 0, hw * 0.7, 0.1, 0.1, "#3c444a", "fblrtn"); heads.push([hw * 0.62, 4.75]); }
        for (const [u, y] of heads) { f.box(u, y, 0.16, 0.34, 1.0, 0.24, "#171b1e", "fblrtn"); for (let k = 0; k < 3; k++) { const p = f.P(u, y + 0.82 - k * 0.32, 0.29); list.push([p[0], p[1], p[2], a, id, axis, k]); f.box(u, y + 0.95 - k * 0.32, 0.36, 0.28, 0.03, 0.16, "#171b1e", "flrtn"); } }
        this.peg(X, Z, 0.14, 5);
      }
    }
    const cx = (this.r.x0 + this.r.x1) / 2, cz = (this.r.z0 + this.r.z1) / 2;
    for (let i = 0; i < buf.p.length; i += 3) { buf.p[i] -= cx; buf.p[i + 2] -= cz; }
    const m = buf.mesh(this.mat.part, cx, cz);
    m && this.group.add(m);
    const geo = new ul(0.13, 6), f = new Fr(geo, this.mat.lens, list.length), o = new ze(), sg = new Float32Array(list.length * 3);
    list.forEach((q, i) => { o.position.set(q[0] - cx, q[1], q[2] - cz); o.rotation.set(0, q[3], 0); o.updateMatrix(); f.setMatrixAt(i, o.matrix); sg.set([q[4], q[5], q[6]], i * 3); });
    geo.setAttribute("sg", new Ds(sg, 3));
    f.position.set(cx, 0, cz); f.frustumCulled = !1;
    this.group.add((this.lensMesh = f));
  }
  brushes() {
    const [x, y, z, W] = this.brush, b = new TownBuf(), f = new TownFrame(b, 0, 0, 0, 0), n = 14;
    for (let i = 0; i < n; i++) { const A = (i / n) * 6.283, k = A + 0.19, c = townHex(i % 2 ? "#2f86b8" : "#d8e6ea"), P = (t, r, Y) => [Math.cos(t) * r, Y, Math.sin(t) * r]; for (const [p, q] of [[A, k], [k, A + 0.05]]) b.quad(P(p, 0.12, 0.15), P(q, 0.62, 0.15), P(q, 0.62, 2.9), P(p, 0.12, 2.9), [Math.sin(A), 0, -Math.cos(A)], c), b.quad(P(q, 0.62, 0.15), P(p, 0.12, 0.15), P(p, 0.12, 2.9), P(q, 0.62, 2.9), [-Math.sin(A), 0, Math.cos(A)], c); }
    f.pole(0, 0.05, 0, 0.12, 0.12, 3, "#8b9297", 6);
    const geo = b.mesh(null, 0, 0).geometry, m = (this.spin = new Fr(geo, this.mat.part, 4));
    m.position.set(x, y, z); m.frustumCulled = !1;
    this.group.add(m);
    const w = (this.water = new qt(new Ke(2 * W, 3.1), new hn({ transparent: !0, depthWrite: !1, side: Ge, uniforms: { t: be.t, k: { value: 0 } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 u;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4581.3);}void main(){float c=floor(u.x*64.),s=fract(u.y*2.2+t*(2.6+h(vec2(c,1.)))+h(vec2(c,2.)));float a=smoothstep(.0,.25,s)*smoothstep(.75,.3,s)*step(.35,h(vec2(c,floor(t*3.))));gl_FragColor=vec4(.90,.96,.99,(a*.75+.16)*k);}" })));
    w.position.set(x, y + 1.6, z); w.visible = !1;
    this.group.add(w);
    this.turn(0, 0);
  }
  turn(t, on) {
    if (!this.spin) return;
    const o = new ze(), W = this.brush[3], d = on ? 1.55 : 0.55;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => { o.position.set(a * (W - d), 0, b * 4.2); o.rotation.set(0, on ? t * 7 * a : 0, 0); o.updateMatrix(); this.spin.setMatrixAt(i, o.matrix); });
    this.spin.instanceMatrix.needsUpdate = !0;
    this.water.visible = !!on; this.water.material.uniforms.k.value = on || 0;
  }
  // ближайшее обслуживание: мойка или магазин
  serve(x, z) { return this.on ? this.serves.find((q) => Math.hypot(q.x - x, q.z - z) < q.r) : null; }
  // красный или жёлтый впереди: расстояние до линии «стоп», иначе Infinity
  stop(id, left, tx, tz) { if (!this.on || !this.signal?.has(id)) return Infinity; return townLight(id, Math.abs(tx) > Math.abs(tz) ? 1 : 0) === 2 ? Infinity : left - this.w.jhw[id] - 8.5; }
}
// Автобус: 11,5 м, окна лентой, двери справа
function townBus() {
  const b = new TownBuf(), f = new TownFrame(b, 0, 0, 0, 0), W = "#ffffff", G = "#121a20", K = "#0b0c0d", L = 11.5;
  f.box(0, 0.32, 0, 2.5, 0.95, L, W, "fblr"); f.box(0, 1.27, 0, 2.44, 1.3, L - 0.1, G, "fblr"); f.box(0, 2.57, 0, 2.5, 0.42, L, W, "fblr"); f.box(0, 2.99, 0, 2.3, 0.1, L - 0.3, "#d5d8d6", "fblrt"); f.box(0, 2.97, 0, 2.5, 0.02, L, W, "t"); f.box(0, 0.3, 0, 2.4, 0.02, L, K, "n");
  for (const s of [-1, 1]) { for (const v of [-5.6, -3.9, -2.2, -0.5, 1.2, 2.9, 4.6]) f.box(s * 1.235, 1.27, v, 0.03, 1.3, 0.14, W, s > 0 ? "r" : "l"); for (const v of [-3.3, 3.5]) { for (let i = 0; i < 10; i++) { const A = (i / 10) * 6.2832, B = ((i + 1) / 10) * 6.2832, P = (t, r, x) => [s * x, 0.48 + Math.sin(t) * r, v + Math.cos(t) * r], q = [[s * 1.27, 0.48, v], P(A, 0.48, 1.27), P(B, 0.48, 1.27)], m = [[s * 1.28, 0.48, v], P(A, 0.27, 1.28), P(B, 0.27, 1.28)]; if (s > 0) { q.reverse(); m.reverse(); } b.tri(...q, [s, 0, 0], townHex(K)); b.tri(...m, [s, 0, 0], townHex("#8b9195")); } } f.box(s * 0.95, 0.62, L / 2, 0.36, 0.22, 0.05, "#e6ebee", "f"); f.box(s * 1.05, 0.75, -L / 2, 0.24, 0.4, 0.05, "#8c130e", "b"); f.box(s * 1.45, 1.75, L / 2 - 0.1, 0.1, 0.5, 0.22, K); }
  for (const v of [-0.4, 4.9]) { f.box(1.255, 0.42, v, 0.04, 2.1, 1.25, G, "r"); f.box(1.28, 0.42, v, 0.02, 2.1, 0.05, W, "r"); }
  f.box(0, 2.6, L / 2, 1.7, 0.3, 0.06, "#1b1206", "f"); f.box(0, 2.67, L / 2 + 0.03, 0.9, 0.16, 0.02, "#f2a93a", "f");
  return b.mesh(null, 0, 0).geometry;
}
// Припаркованная машина: обводы по сечениям, стёкла, колёса, фары. Цвет кузова задаётся на экземпляр
function townCar() {
  const b = new TownBuf(), f = new TownFrame(b, 0, 0, 0, 0), W = "#ffffff", G = "#10171c", K = "#08090a", sg = [6, 8, 12][be.tier];
  // сечения: v вдоль, полуширина низа, верха борта, высота борта
  const S = [[-2.12, 0.74, 0.7, 0.42, 0.78], [-1.95, 0.84, 0.8, 0.3, 0.92], [-1.2, 0.88, 0.84, 0.28, 0.96], [0.9, 0.88, 0.84, 0.28, 0.9], [1.75, 0.85, 0.79, 0.28, 0.76], [2.12, 0.72, 0.68, 0.36, 0.62]], c = townHex(W);
  for (let i = 0; i < S.length - 1; i++) { const A = S[i], B = S[i + 1]; for (const s of [-1, 1]) { const P = (q, t) => [s * (t ? q[2] : q[1]), t ? q[4] : q[3], q[0]]; const quad = [P(A, 0), P(B, 0), P(B, 1), P(A, 1)]; s > 0 && quad.reverse(); b.quad(...quad, [s * 0.98, 0.15, 0], c); } const T = [[-A[2], A[4], A[0]], [-B[2], B[4], B[0]], [B[2], B[4], B[0]], [A[2], A[4], A[0]]]; b.quad(...T, [0, 0.98, i < 2 ? -0.1 : 0.15], c); }
  for (const [q, n] of [[S[0], -1], [S[5], 1]]) { const Q = [[-q[1], q[3], q[0]], [q[1], q[3], q[0]], [q[2], q[4], q[0]], [-q[2], q[4], q[0]]]; n < 0 && Q.reverse(); b.quad(...Q, [0, 0, n], c); }
  // салон
  const C = [[-1.75, 0.92, 0.76], [-1.05, 1.42, 0.62], [0.1, 1.45, 0.62], [0.95, 0.9, 0.76]], g = townHex(G);
  for (let i = 0; i < 3; i++) { const A = C[i], B = C[i + 1], t = [[-A[2], A[1], A[0]], [-B[2], B[1], B[0]], [B[2], B[1], B[0]], [A[2], A[1], A[0]]], n = [[0, 0.8, -0.6], [0, 1, 0], [0, 0.85, 0.52]][i]; b.quad(...t, n, i === 1 ? c : g); }
  for (const s of [-1, 1]) { const q = [[s * 0.78, 0.93, -1.7], [s * 0.78, 0.89, 0.92], [s * 0.63, 1.43, 0.1], [s * 0.63, 1.41, -1.05]]; s > 0 && q.reverse(); b.quad(...q, [s * 0.95, 0.3, 0], g); f.box(s * 0.74, 0.92, -0.42, 0.07, 0.5, 0.09, W, "flbr"); }
  for (const s of [-1, 1]) for (const v of [-1.3, 1.32]) { const k = townHex(K), m = townHex("#8b9195"); for (let i = 0; i < sg; i++) { const A = (i / sg) * 6.2832, B = ((i + 1) / sg) * 6.2832, P = (t, r, x) => [s * x, 0.33 + Math.sin(t) * r, v + Math.cos(t) * r], tri = (r, x, col) => { const q = [[s * x, 0.33, v], P(A, r, x), P(B, r, x)]; s > 0 && q.reverse(); b.tri(...q, [s, 0, 0], col); }; tri(0.34, 0.895, k); tri(0.21, 0.905, m); const q = [P(A, 0.33, 0.7), P(B, 0.33, 0.7), P(B, 0.33, 0.895), P(A, 0.33, 0.895)]; s > 0 && q.reverse(); b.quad(...q, [0, Math.sin(A), Math.cos(A)], k); } }
  for (const s of [-1, 1]) { f.box(s * 0.5, 0.5, 2.12, 0.34, 0.12, 0.05, "#dfe6ea", "ft"); f.box(s * 0.54, 0.62, -2.12, 0.3, 0.12, 0.05, "#7a0f0c", "bt"); f.box(s * 0.9, 0.9, 0.62, 0.16, 0.12, 0.1, W); }
  f.box(0, 0.4, 2.12, 0.9, 0.1, 0.03, "#15191c", "f"); f.box(0, 0.3, 0, 1.5, 0.06, 3.9, K, "fblrn");
  const m = b.mesh(null, 0, 0); return m.geometry;
}
// ---------- Прохожие: без черт лица, идут по тротуарам городских улиц рядом с игроком, от машины отходят
function folkGeo(n) {
  const p = [], nn = [], at = [], ix = [];
  // труба по кольцам [y, cx, cz, rx, rz]; limb: 0 тело, 1 и 2 ноги, 3 и 4 руки; part: 0 кожа, 1 верх, 2 низ, 3 волосы, 4 обувь
  const tube = (R, limb, part, cap = 1) => { const b = p.length / 3; R.forEach(([y, cx, cz, rx, rz], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.3, c = Math.cos(a), s = Math.sin(a), q = R[Math.min(k + 1, R.length - 1)], m = R[Math.max(k - 1, 0)], sl = (m[3] - q[3]) / (q[0] - m[0] || 1); p.push(cx + c * rx, y, cz + s * rz); const l = Math.hypot(c / rx, s / rz), N = [c / rx / l, sl, s / rz / l], L = Math.hypot(...N); nn.push(N[0] / L, N[1] / L, N[2] / L); at.push(limb, part); } }); for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const A = b + k * n + i, B = b + k * n + ((i + 1) % n), up = R[k + 1][0] > R[k][0]; up ? ix.push(A, A + n, B, B, A + n, B + n) : ix.push(A, B, A + n, B, B + n, A + n); } if (cap) { const t = b + (R.length - 1) * n, up = R[R.length - 1][0] > R[0][0]; for (let i = 1; i < n - 1; i++) up ? ix.push(t, t + i + 1, t + i) : ix.push(t, t + i, t + i + 1); } };
  // part: 5 длинный низ пальто, 6 рюкзак, 7 длинные волосы, 8 шапка: есть не у всех, лишнее прячет шейдер
  tube([[0.83, 0, 0, 0.176, 0.158], [0.9, 0, 0, 0.173, 0.142], [1.02, 0, 0, 0.16, 0.118], [1.12, 0, 0.002, 0.156, 0.116], [1.25, 0, 0.008, 0.178, 0.13], [1.34, 0, 0.004, 0.2, 0.126], [1.4, 0, -0.004, 0.19, 0.108], [1.445, 0, -0.01, 0.14, 0.088], [1.49, 0, -0.012, 0.07, 0.068]], 0, 1);
  tube([[1.45, 0, -0.01, 0.08, 0.075], [1.5, 0, -0.014, 0.078, 0.076], [1.525, 0, -0.016, 0.066, 0.066]], 0, 1, 0);
  tube([[1.47, 0, -0.004, 0.052, 0.054], [1.545, 0, 0.002, 0.05, 0.056], [1.565, 0, 0.02, 0.052, 0.07], [1.6, 0, 0.018, 0.067, 0.086], [1.655, 0, 0.012, 0.076, 0.095], [1.71, 0, 0.006, 0.078, 0.096], [1.76, 0, 0.0, 0.064, 0.08], [1.785, 0, -0.002, 0.03, 0.04]], 0, 0);
  tube([[1.575, 0, -0.05, 0.062, 0.045], [1.62, 0, -0.036, 0.078, 0.066], [1.68, 0, -0.018, 0.086, 0.088], [1.735, 0, -0.006, 0.086, 0.1], [1.775, 0, -0.004, 0.07, 0.085], [1.805, 0, -0.006, 0.034, 0.042]], 0, 3);
  tube([[1.38, 0, -0.1, 0.085, 0.03], [1.48, 0, -0.085, 0.095, 0.045], [1.6, 0, -0.045, 0.093, 0.07], [1.72, 0, -0.02, 0.092, 0.095], [1.79, 0, -0.01, 0.06, 0.07]], 0, 7);
  tube([[1.68, 0, 0.0, 0.092, 0.108], [1.72, 0, 0.0, 0.094, 0.11], [1.78, 0, -0.004, 0.076, 0.09], [1.825, 0, -0.008, 0.03, 0.036]], 0, 8);
  tube([[0.52, 0, 0.004, 0.205, 0.178], [0.7, 0, 0.002, 0.196, 0.165], [0.86, 0, 0, 0.186, 0.148], [0.95, 0, -0.002, 0.172, 0.128]], 0, 5, 0);
  tube([[0.98, 0, -0.16, 0.12, 0.05], [1.02, 0, -0.18, 0.135, 0.085], [1.25, 0, -0.18, 0.132, 0.09], [1.38, 0, -0.155, 0.11, 0.06], [1.42, 0, -0.13, 0.07, 0.03]], 0, 6);
  for (const s of [-1, 1]) {
    const l = s < 0 ? 1 : 2, a = s < 0 ? 3 : 4, x = s * 0.086, X = s * 0.226;
    tube([[0.94, x * 0.9, -0.004, 0.078, 0.1], [0.8, x * 0.95, 0, 0.08, 0.094], [0.64, x, 0.004, 0.07, 0.08], [0.5, x, 0.008, 0.061, 0.069], [0.34, x, -0.006, 0.06, 0.07], [0.18, x, -0.004, 0.052, 0.058], [0.07, x, 0, 0.055, 0.062]], l, 2, 0);
    tube([[0.13, x, -0.005, 0.046, 0.055], [0.085, x, 0.02, 0.05, 0.09], [0.05, x, 0.04, 0.05, 0.128], [0.0, x, 0.042, 0.052, 0.134]], l, 4);
    tube([[1.415, s * 0.178, -0.004, 0.03, 0.045], [1.385, s * 0.197, -0.004, 0.047, 0.058], [1.32, s * 0.212, -0.004, 0.053, 0.06], [1.2, X + s * 0.01, -0.008, 0.052, 0.056], [1.06, X + s * 0.014, 0, 0.046, 0.05], [0.9, X + s * 0.016, 0.01, 0.043, 0.046], [0.875, X + s * 0.016, 0.01, 0.036, 0.04]], a, 1, 0);
    tube([[0.89, X + s * 0.016, 0.01, 0.026, 0.031], [0.84, X + s * 0.014, 0.014, 0.026, 0.042], [0.78, X + s * 0.008, 0.02, 0.022, 0.04], [0.735, X, 0.022, 0.014, 0.026]], a, 0);
  }
  const g = new Ce();
  g.setAttribute("position", new se(p, 3)); g.setAttribute("normal", new se(nn, 3)); g.setAttribute("lb", new se(at, 2)); g.setIndex(ix);
  return g;
}
class Walkers {
  constructor(w) {
    this.w = w;
    const n = (this.n = [10, 16, 24][be.tier]);
    this.geo = folkGeo([7, 10, 14][be.tier]);
    this.pa = new Ds(new Float32Array(n * 3), 3);
    this.geo.setAttribute("pa", this.pa);
    this.mat = rn(new ye({ color: 0xffffff, roughness: 0.9 }), (m) => {
      m.vertexShader = "attribute vec2 lb;attribute vec3 pa;varying vec3 vC;\nfloat fh(float k){return fract(sin(pa.z*12.989+k*78.23)*43758.5);}\nvec2 rt(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}\n" + m.vertexShader
        .replace("#include <beginnormal_vertex>", `vec3 objectNormal=normal;float lm=lb.x,sd=(lm<1.5||lm>3.5)?0.:3.14159,ph=pa.x+sd,am=pa.y,a1=0.,a2=0.;
 if(lm>.5&&lm<2.5){a1=-sin(ph)*.50*am;a2=am*(.12+.85*max(0.,cos(ph)));}else if(lm>2.5){a1=-sin(ph)*.42*am-.04;a2=-.22-.22*am;}`)
        .replace("#include <begin_vertex>", `vec3 transformed=position;
 if(lm>.5){bool lg=lm<2.5;float jy=lg?.5:1.15,hy=lg?.93:1.42,k=smoothstep(jy+.05,jy-.05,position.y);vec2 q=vec2(transformed.y-jy,transformed.z);q=mix(q,rt(q,-a2),k);transformed.y=q.x+jy;transformed.z=q.y;q=vec2(transformed.y-hy,transformed.z);q=rt(q,-a1);transformed.y=q.x+hy;transformed.z=q.y;}
 else{transformed.x*=.94+.12*fh(5.);transformed.z+=(position.y-.9)*.03*am;}
 transformed.y+=abs(cos(pa.x))*.028*am-.012*am;float pt=lb.y,wm=step(.55,fh(8.)),ct=step(.62,fh(9.)),bg=step(.66,fh(10.)),cp=step(.74,fh(12.))*(1.-wm);
 if(lm<.5){if(pt>.5&&pt<1.5)transformed.x*=mix(1.,position.y>1.2?.90:position.y>.98?.93:1.03,wm);if(pt>4.5&&pt<5.5)transformed.z*=1.+1.1*am*(.95-position.y);}else if(lm>2.5)transformed.x*=mix(1.,.93,wm);
 if((pt>4.5&&pt<5.5&&ct<.5)||(pt>5.5&&pt<6.5&&bg<.5)||(pt>6.5&&pt<7.5&&wm<.5)||(pt>7.5&&cp<.5)||(pt>2.5&&pt<3.5&&cp>.5&&position.y>1.7))transformed=vec3(0.,1.2,0.);
 vec3 up=fh(1.)<.2?vec3(.52,.50,.45):fh(1.)<.4?vec3(.07,.10,.16):fh(1.)<.55?vec3(.30,.07,.06):fh(1.)<.7?vec3(.10,.16,.11):fh(1.)<.85?vec3(.05,.05,.055):vec3(.36,.24,.11);
 vec3 dn=fh(2.)<.45?vec3(.045,.06,.10):fh(2.)<.75?vec3(.05,.05,.052):vec3(.22,.18,.13);
 float oc=(lm>.5&&lm<2.5?mix(.62,1.,smoothstep(.95,.55,position.y)):lm>2.5?mix(.72,1.,smoothstep(1.0,1.4,position.y)):pt>.5&&pt<1.5?mix(.80,1.,smoothstep(.84,1.0,position.y)):1.);
 vC=pt>7.5?up.bgr*.7+.01:pt>6.5?mix(vec3(.02,.015,.012),vec3(.17,.09,.04),fh(4.)):pt>5.5?mix(vec3(.05),vec3(.10,.13,.20),fh(13.)):pt>4.5?up*(.8+.5*fh(7.))*.94:pt<.5?mix(vec3(.62,.38,.26),vec3(.28,.15,.09),fh(3.)*.8):pt<1.5?up*(.8+.5*fh(7.)):pt<2.5?dn:pt<3.5?mix(vec3(.02,.015,.012),vec3(.14,.075,.035),fh(4.)):vec3(.03)+.25*step(.7,fh(6.));vC*=oc;`);
      m.fragmentShader = "varying vec3 vC;\n" + m.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=vC;");
    }, "folk54");
    const m = (this.mesh = new Fr(this.geo, this.mat, n));
    m.frustumCulled = !1; m.castShadow = be.tier > 0; m.receiveShadow = !1;
    this.list = Array.from({ length: n }, (_, k) => ({ on: 0, k, seed: (k * 0.617) % 1, h: 0.93 + ((k * 0.377) % 1) * 0.14 }));
    w.group.add(m);
    this.o = new ze();
  }
  born(a, p, far) {
    const w = this.w, c = w.c, runs = [];
    for (const s of w.sectors.values()) for (const q of s.runs || []) if (w.isTown[c.pr[q[1]]] && q[2] - q[1] > 6) runs.push(q);
    a.on = 0;
    for (let n = 0; n < 16 && runs.length; n++) {
      const [r, i0, i1] = runs[Math.floor(Math.random() * runs.length)], i = i0 + Math.floor(Math.random() * (i1 - i0)), d = Math.hypot(c.px[i] - p.x, c.pz[i] - p.z), sd = Math.random() < 0.5 ? 1 : 0;
      if (d > (n < 11 ? 80 : 125) || d < far || w.curb[sd][i] < 0.9) continue;
      Object.assign(a, { birth53:(a.birth53||0)+1, ai53:null, wait53:0, on: 1, r, s: c.ps[i], i, sd, d: Math.random() < 0.5 ? 1 : -1, off: 1 + Math.random() * 1.7, push: 0, v: 1.1 + Math.random() * 0.5, still: Math.random() < 0.16 ? 1 : 0, ph: Math.random() * 6, seed: Math.random(), turn: Math.random() * 6 });
      return;
    }
  }
  step(dt, p) {
    const w = this.w, c = w.c, o = this.o, city = c.info.city.some((t) => Math.abs(p.x - t.x) < t.w + 200 && Math.abs(p.z - t.z) < t.h + 200);
    this.mesh.visible = city;
    if (this.patrol) this.patrol.mesh.visible=false;
    if (city && !this.requested && typeof DecompressionStream!=="undefined") {
      this.requested=true;
      patrol50().then(obj=>{
        const m=obj.mesh;
        if(this.closed){m.geometry.dispose();m.material.dispose();return;}
        m.visible=false; w.group.add(m); this.patrol=obj;
      }).catch(err=>console.warn("Патруль",err));
    }
    if (!city) return;
    if(this.patrol && (!this.officer?.on || Math.hypot(this.officer.x-p.x,this.officer.z-p.z)>55)){
      this.officer=null;
      let best=45;
      for(const q of this.list)if(q.on&&!q.still){
        const d=Math.hypot(q.x-p.x,q.z-p.z);
        if(d<best){best=d;this.officer=q;}
      }
    }
    const act = this.n * (1 - 0.45 * Lt(lampK, 0, 1)) * (1 - 0.4 * be.wet.value);
    for (const a of this.list) {
      if (a.k >= act) a.on = 0;
      else if (!a.on || Math.hypot(a.x - p.x, a.z - p.z) > 130) this.born(a, p, this.warm > 90 ? 45 : 8);
      if (!a.on) { o.position.set(0, -500, 0); o.scale.setScalar(0.001); o.updateMatrix(); this.mesh.setMatrixAt(a.k, o.matrix); continue; }
      const r = a.r, hw = c.HW[r.k], sg = a.sd ? 1 : -1;
      const waiting53=Mind53.hold(a,p);
      a.still || waiting53 || (a.s += a.d * a.v * dt);
      while (a.i < r.i0 + r.n - 2 && c.ps[a.i + 1] < a.s) a.i++;
      while (a.i > r.i0 && c.ps[a.i] > a.s) a.i--;
      if (w.jz[a.i] < 8 || w.curb[a.sd][a.i] < 0.5) { const q = a.i + (w.jz[Math.min(a.i + 1, r.i0 + r.n - 1)] > w.jz[a.i] || a.d < 0 ? 1 : -1); if (!a.back) { a.d = -a.d; a.back = 1; } } else a.back = 0;
      const f = Lt((a.s - c.ps[a.i]) / (c.ps[a.i + 1] - c.ps[a.i] || 1), 0, 1), X0 = Wt(c.px[a.i], c.px[a.i + 1], f), Z0 = Wt(c.pz[a.i], c.pz[a.i + 1], f), tx = c.tx[a.i], tz = c.tz[a.i], k = (hw + a.off + a.push) * sg;
      a.x = X0 - tz * k; a.z = Z0 + tx * k;
      // машина рядом: отходит к домам; вплотную не остаётся
      const dx = a.x - p.x, dz = a.z - p.z, near = Math.hypot(dx, dz), fast = Math.hypot(p.vx || 0, p.vz || 0);
      if (near < 7 + fast * 0.25 && w.c.road(p.x, p.z).d > -1.6) { a.push = Math.min(3.4 - a.off + 1.2, a.push + dt * 4.5); a.run = 1; } else { a.push = Math.max(0, a.push - dt * 0.6); a.run = 0; }
      if (near < 2.3) { a.on = 0; continue; }
      const sp = waiting53 || a.still && !a.run ? 0 : a.v * (a.run ? 1.6 : 1), yaw = waiting53 ? Math.atan2(-dx,-dz) : a.still ? a.turn : Math.atan2(tx * a.d, tz * a.d);
      a.ph += (sp * dt * 6.2832) / 1.45;
      this.pa.setXYZ(a.k, a.ph % 628.32, sp ? 1 : 0, a.seed);
      if (!a.y || (w.frame + a.k) % 3 === 0) a.y = w.h(a.x, a.z);
      o.position.set(a.x, a.y, a.z); o.rotation.set(0, yaw, 0); o.scale.setScalar(a.h); o.updateMatrix();
      if(a===this.officer && !a.still && near<=55){
        const m=this.patrol.mesh;
        m.visible=true; m.position.copy(o.position); m.rotation.y=yaw;
        this.distance=(this.distance||0)+sp*dt;
        this.patrol.step(this.distance);
        o.position.y=-500; o.updateMatrix();
      }
      this.mesh.setMatrixAt(a.k, o.matrix);
    }
    const actor=w.cab51?.walk;
    if(actor){
      const k=this.officer?.k===this.n-1?this.n-2:this.n-1;
      o.position.set(actor.x,actor.y,actor.z);o.rotation.set(0,actor.yaw,0);o.scale.setScalar(1);o.updateMatrix();
      this.mesh.setMatrixAt(k,o.matrix);this.pa.setXYZ(k,actor.ph,+actor.move,.49);
    }
    this.warm = (this.warm || 0) + 1;
    this.mesh.instanceMatrix.needsUpdate = this.pa.needsUpdate = !0;
  }
  dispose() {
    this.closed=true;
    if(this.patrol){const m=this.patrol.mesh;this.w.group.remove(m);m.geometry.dispose();m.material.dispose();}
    this.w.group.remove(this.mesh); this.mesh.dispose(); this.geo.dispose(); this.mat.dispose();
  }
}
