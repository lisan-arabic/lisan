// ---------- Природа эталонного участка (у трассы поле real): эрозия рельефа, скалы в трёх проекциях,
// деревья-спрайты из настоящей геометрии, дальний хребет. Картинки готовят tools/nature/*.py.
// Рельеф: гребни вдали от дороги, промоины от воды, осыпи. Полосу у дороги не трогаем.
function natureRelief(T, n2) {
  const u = An + 1, H = T.H, D0 = T.D, t = T.T, rng = Bn(t.seed + 91), K = new Float32Array(u * u);
  const ridge = (x, y) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < 5; i++) { let q = 1 - Math.abs(n2(x, y)); ((q *= q * w), (w = Math.min(1, q * 1.5)), (s += q * a), (a *= 0.5)); const X = x * 1.72 - y * 1.05 + 3.1; ((y = x * 1.05 + y * 1.72 + 1.7), (x = X)); } return s; };
  for (let m = 0; m < u; m++) for (let p = 0; p < u; p++) {
    const c = m * u + p, x = p * Dn - Be, z = m * Dn - Be;
    let k = un(20, 95, D0[c]) * un(95, 150, Math.hypot(x - T.br.x, z - T.br.z));
    if (T.sites) for (const q of T.sites) k *= un(q.r + 12, q.r + 50, Math.hypot(x - q.x, z - q.z));
    if (T.roam) k *= 1 - un(330, 380, Math.abs(x));
    K[c] = k;
    if (k > 0) { const r = ridge(x / 190 + 5, z / 190), low = un(t.water - 2, t.water + 14, H[c]); H[c] += k * low * (r * 62 - 21 + n2(x / 21, z / 21) * 2.2); }
  }
  // капли: размывают склон, внизу оставляют наносы
  for (let d = 0; d < 42000; d++) {
    let x = 2 + rng() * (u - 5), y = 2 + rng() * (u - 5), vx = 0, vy = 0, s = 0, sp = 1, w = 1;
    for (let i = 0; i < 34; i++) {
      const a = x | 0, b = y | 0, c = b * u + a, fx = x - a, fy = y - b, h00 = H[c], h10 = H[c + 1], h01 = H[c + u], h11 = H[c + u + 1],
        gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy, gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx, h0 = h00 * (1 - fx) * (1 - fy) + h10 * fx * (1 - fy) + h01 * (1 - fx) * fy + h11 * fx * fy;
      ((vx = vx * 0.3 - gx * 0.7), (vy = vy * 0.3 - gy * 0.7));
      const l = Math.hypot(vx, vy); if (l < 1e-4) break;
      ((vx /= l), (vy /= l), (x += vx), (y += vy));
      if (x < 2 || y < 2 || x > u - 3 || y > u - 3) break;
      const a2 = x | 0, b2 = y | 0, c2 = b2 * u + a2, dh = H[c2] * (1 - x + a2) * (1 - y + b2) + H[c2 + 1] * (x - a2) * (1 - y + b2) + H[c2 + u] * (1 - x + a2) * (y - b2) + H[c2 + u + 1] * (x - a2) * (y - b2) - h0, cap = Math.max(-dh, 0.05) * sp * w * 1.6;
      let e = s > cap || dh > 0 ? -(dh > 0 ? Math.min(dh, s) : (s - cap) * 0.3) : Math.min((cap - s) * 0.28, -dh);
      e *= K[c];
      ((s += e), (H[c] -= e * (1 - fx) * (1 - fy)), (H[c + 1] -= e * fx * (1 - fy)), (H[c + u] -= e * (1 - fx) * fy), (H[c + u + 1] -= e * fx * fy));
      ((sp = Math.sqrt(Math.max(0.05, sp * sp - dh * 0.5))), (w *= 0.975));
    }
  }
  // осыпание: круче 62 градусов склон не стоит
  for (let i = 0; i < 9; i++) for (let m = 1; m < u - 1; m++) for (let p = 1; p < u - 1; p++) {
    const c = m * u + p;
    if (!K[c]) continue;
    for (const o of [1, u]) { const d = H[c] - H[c + o], lim = 1.9 * Dn; if (Math.abs(d) > lim) { const e = (d - Math.sign(d) * lim) * 0.25; ((H[c] -= e * K[c]), (H[c + o] += e * K[c + o])); } }
  }
}
// Земля: цвет дороги из карты трассы, вокруг луг, лесная подстилка, щебень и скала. Один расчёт для всех режимов.
const NAT_ROCK = `
vec4 natRock(vec3 p,vec3 n,out vec3 bump){vec2 w=abs(n.xz)+.0001;w=pow(w,vec2(4.));w/=w.x+w.y;
 vec2 a=vec2(p.z,p.y)*.092,b=vec2(p.x,p.y)*.092;vec3 na=texture2D(rockN,a).rgb,nb=texture2D(rockN,b).rgb;
 vec3 c=texture2D(rockT,a).rgb*w.x+texture2D(rockT,b).rgb*w.y;vec3 big=texture2D(rockT,(w.x>w.y?a:b).yx*.17+.3).rgb;
 bump=vec3(nb.x*2.-1.,0.,0.)*w.y+vec3(0.,0.,na.x*2.-1.)*w.x+vec3(0.,(na.y*w.x+nb.y*w.y)*2.-1.,0.);
 c*=c;c*=.55+1.3*dot(big*big,vec3(.5));return vec4(c,na.z*w.x+nb.z*w.y);}
`;
function natureGround(w, e) {
  const lite = be.tier < 1, pick = (full, fast) => (lite ? fast : full);
  w.uniforms.rockT = { value: mountainMaps.natRock };
  w.uniforms.rockN = { value: mountainMaps.natRockN };
  w.vertexShader = "varying vec3 vGn;\n" + w.vertexShader.replace("vRoad=roadDist;", "vRoad=roadDist;vGn=normal;");
  w.fragmentShader = w.fragmentShader
    .replace("#include <common>", `#include <common>
varying float vRoad;varying vec3 vGn;uniform sampler2D turfTex,gravelTex,roadNormals,dt,rockT,rockN;uniform float uWet,uQ;vec3 natB;${pick(NAT_ROCK, `
vec4 natRock(vec3 p,vec3 n,out vec3 bump){vec3 c=texture2D(rockT,vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y)*.075).rgb;bump=vec3(0.);return vec4(c*c*1.12,c.g);}
`)}`)
    .replace("#include <map_fragment>", `#include <map_fragment>
{vec3 er=texture2D(dt,vFW.xz*.054).rgb,ag=texture2D(dt,vFW.xz*.41).rgb,ma=texture2D(dt,vFW.xz*.0093).rgb;natB=vec3(0.);
 vec3 gn=normalize(vGn);float near=1.-smoothstep(14.,70.,vFogDepth);
 float lane=vRoad+(er.b-.5)*.56+(er.g-.5)*.22,path=1.-smoothstep(7.3,9.2,lane+(ag.g-.5)*.9+(er.r-.5)*1.1);
 vec3 gv=texture2D(gravelTex,vFW.xz*.24).rgb,tf=texture2D(turfTex,vFW.xz*.113).rgb;
 float ao=clamp(dot(diffuseColor.rgb,vec3(5.,7.,1.)),.38,1.);
 float wheel=(1.-smoothstep(.08,.54,min(abs(lane-2.14),abs(lane-4.03))))*path;
 vec3 dirt=mix(vec3(dot(diffuseColor.rgb,vec3(.33,.52,.15))),diffuseColor.rgb,.50)*vec3(.92,.90,.90);
 vec3 road=dirt*mix(vec3(1.),clamp(gv*1.95,.32,1.6),.95)*(.68+.34*ag.r+.34*er.g)*(1.+near*((ag.g-.5)*.5+(ag.r-.5)*.4-wheel*(.14+.22*er.r)));
 // луг: сочный в низинах, жухлый на буграх; под деревьями подстилка; у обочины и под скалами щебень
 vec3 grass=mix(vec3(.050,.082,.020),vec3(.155,.150,.055),clamp(.15+ma.r*.9+(er.r-.5)*.5+(vFW.y-20.)*.006,0.,1.))*clamp(tf*tf*7.5,.28,2.1)*(.72+.5*er.g+.22*ag.r);
 vec3 litter=vec3(.072,.050,.030)*(.45+1.1*ag.g)*(.6+.8*er.r);grass=mix(grass,litter,smoothstep(.50,.66,ma.g*.62+er.b*.38)*.72);
 vec3 stone=gv*gv*vec3(.66,.63,.58)*(.55+.8*ag.r);
 float verge=(1.-smoothstep(9.,15.,lane+(er.r-.5)*6.))*.62,scree=smoothstep(.90,.78,gn.y+(er.g-.5)*.22)*.85;
 vec3 land=mix(grass,stone,clamp(max(verge,scree)*smoothstep(.25,.62,ag.b*.5+er.b*.5+.18),0.,1.));
 float rk=smoothstep(.86,.70,gn.y+(er.g-.5)*.26+(ma.b-.5)*.16);
 if(rk>.01){vec3 bp;vec4 rc=natRock(vFW,gn,bp);float q=smoothstep(.30,.62,rk*.9+(rc.a-.5)*.55+(gn.y<.6?.3:0.));
  float ly=vFW.y*.21+er.b*.9+ma.r*2.;vec3 tone=mix(vec3(1.10,1.,.88),vec3(.90,.88,.86),smoothstep(.3,.7,abs(fract(ly*.5)-.5)*2.))*(.78+.5*ma.g);
  vec3 r2=rc.rgb*tone;r2=mix(r2,grass*.9,smoothstep(.62,.9,gn.y)*smoothstep(.5,.8,er.r+.25*ag.g)*.7);r2*=mix(1.,.72,uWet);land=mix(land,r2,q);natB=bp*q*(1.-smoothstep(120.,420.,vFogDepth));}
 land*=ao*mix(1.,.72,uWet);
 diffuseColor.rgb=mix(land,road*mix(1.,.6,uWet),path);
${pick(` diffuseColor.rgb*=mix(.74,1.05,smoothstep(.20,.66,texture2D(dt,vFW.xz*.0017+vec2(.00092,.00038)*uT).b));`, "")}
 float pu=uWet*path*smoothstep(.55,.72,er.b*.7+ag.b*.3+.09*wheel)*(1.-smoothstep(25.,80.,vFogDepth));gPu=pu;
${pick(` vec3 b=texture2D(roadNormals,vFW.xz*.24).rgb*2.-1.;natB+=vec3(b.x,0.,-b.y)*(.10+.40*path*(1.-pu))*near+vec3(ag.r-.5,0.,ag.g-.5)*.5*near*(1.-path);}`, "}")}
`)
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + pick("normal=normalize(normal+mat3(viewMatrix)*natB*.95);", ""));
}
// Валуны той же породы, что и скалы
function natureStone(rn) {
  return rn(new ye({ color: "#ffffff", roughness: 0.95 }), (w) => {
    w.uniforms.rockT = { value: mountainMaps.natRock };
    w.uniforms.rockN = { value: mountainMaps.natRockN };
    w.fragmentShader = w.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D rockT,rockN;" + Or + NAT_ROCK).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec3 wn=inverseTransformDirection(normal,viewMatrix),bp;vec4 rc=natRock(vFW*2.6,wn,bp);float ms=smoothstep(.35,.8,wn.y)*smoothstep(.40,.60,vN(vFW*1.7));diffuseColor.rgb*=mix(rc.rgb*(.62+.5*vN(vFW*.6)),vec3(.055,.080,.022)*(.6+.8*rc.a),ms*.85)*smoothstep(-.9,.3,wn.y);normal=normalize(normal+mat3(viewMatrix)*bp*.9);}`);
  }, "natstone");
}
// Деревья: три плоскости, порода выбирается по месту, картинка берётся из общего листа 4x2
const NAT_H = [15, 13, 11, 15, 12.1, 10.8, 12, 2.7];
function natureTree(rn, kind) {
  const g = hp((be.tier ? [0, 1, 2] : [0, 1.5]).map((j) => new Ke(1, 1).translate(0, 0.5, 0).rotateY((j * Math.PI) / 3)));
  const m = rn(new ye({ map: mountainMaps.natTrees, alphaTest: 0.42, side: Ge, roughness: 1, color: kind ? "#ffffff" : "#ffffff" }), (w) => {
    w.vertexShader = "uniform float uT;varying vec2 vTu;varying float vTs;\n" + w.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
{vec2 q=instanceMatrix[3].xz;float a=fract(sin(dot(q,vec2(.51,.72)))*813.2),c=fract(sin(dot(q,vec2(1.37,.29)))*431.7),gr=sin(q.x*.021+1.3)*sin(q.y*.019+.4);
 float k=${kind === 2 ? "c<.62?4.:5." : kind ? "7." : "a<.34?0.:a<.60?1.:a<.80?2.:a<.965?3.:6.;if(gr>.28&&c<.72)k=c<.44?4.:5."};
 float hh=k<.5?15.:k<1.5?13.:k<2.5?11.:k<3.5?15.:k<4.5?12.1:k<5.5?10.8:k<6.5?12.:2.7;
 vTu=(vec2(mod(k,4.),k<3.5?1.:0.)+vec2(uv.x*.988+.006,uv.y*.988+.006))*vec2(.25,.5);vTs=.80+.42*c;
 transformed*=hh*.86;transformed.xz*=.86+.3*c;transformed.x+=(a-.5)*.10*position.y*hh*.5;
 float sw=position.y*position.y*hh*.012;transformed.x+=sw*sin(uT*1.1+q.x*.13);transformed.z+=sw*.7*sin(uT*1.4+q.y*.11);}`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal=normalize(vec3(position.x*1.6,.75,position.z*1.6));");
    w.fragmentShader = w.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vTu;varying float vTs;").replace("#include <map_fragment>", "{vec4 q=texture2D(map,vTu);q.a*=1.+min(vFogDepth*.012,1.4);diffuseColor.a*=q.a;diffuseColor.rgb*=pow(q.rgb,vec3(2.2))*1.55*vTs*mix(vec3(1.22,1.02,.72),vec3(1.0,.98,.82),fract(vTs*7.3));}").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
  }, "nattree" + (kind | 0));
  return [g, m];
}
// Хребет вокруг: лента панорамы внутри небесной сферы, цвет дымки берёт от погоды
const natRange = (() => {
  const lo = 3, hi2 = 24, r = (Math.PI / 180), m = new qt(new Xn(1240, 96, 6, 0, Math.PI * 2, (90 - hi2) * r, (hi2 + lo) * r), new hn({
    side: gn, transparent: !0, depthWrite: !1, fog: !1, uniforms: { m: { value: null }, f: { value: new Bt() } },
    vertexShader: "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform sampler2D m;uniform vec3 f;void main(){float la=degrees(atan(v.y,length(v.xz)));vec2 u=vec2(.5+atan(v.x,-v.z)/6.283185,(la+3.)/27.);vec4 c=texture2D(m,u);c.rgb*=c.rgb;
 float k=clamp(dot(f,vec3(.333))/.66,.02,1.25);c.rgb*=k*1.25;c.rgb=mix(c.rgb,f,.10+.80*smoothstep(4.5,-.5,la));gl_FragColor=vec4(c.rgb,c.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 10;
  m.frustumCulled = !1;
  m.visible = !1;
  return m;
})();
function natureSky() {
  natRange.parent || qs.add(natRange);
  const on = !!ne?.T.real && !!te.fog;
  natRange.visible = on;
  on && ((natRange.material.uniforms.m.value = mountainMaps.natRange), natRange.material.uniforms.f.value.copy(te.fog.color));
}
