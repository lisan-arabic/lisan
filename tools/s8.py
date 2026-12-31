import sys; sys.path.insert(0,'tools')
from p import P
p=P()
# скалы: без ряби
p.r('if(rk>.01){vec2 rq=','if(rk>.01){float foot=1.-smoothstep(.05,.42,length(fwidth(vFW.xyz)));vec2 rq=')
p.r('diffuseColor.rgb*=mix(1.,(.62+.75*a)*(1.-.5*cr),rk*fr);','diffuseColor.rgb*=mix(1.,(.7+.6*a)*(1.-.42*cr*foot),rk*fr);')
p.r('normalize(abs(dd)*normal-g2*3.4*fr),rk)','normalize(abs(dd)*normal-g2*2.1*fr*foot),rk)')
# трава: гуще у дороги, цвет гуляет
p.r('l < e.gr[2] * [0.48, 0.78, 1.16][be.tier]','l < e.gr[2] * [0.9, 2, 3.4][be.tier]')
p.r('u = 9.2 + t() * t() * 17,','u = 9.1 + t() * t() * 19,')
p.r('for (let l = 0; l < 15; l++) {\n        let c = l * 2.399,\n          h = 0.026,\n          u = 0.24 + (l % 5) * 0.088,\n          d = Math.cos(c) * 0.16,\n          f = Math.sin(c) * 0.16,','for (let l = 0; l < 17; l++) {\n        let c = l * 2.399,\n          far = 0.06 + 0.3 * Math.sqrt(l / 17),\n          h = 0.021 + (l % 3) * 0.006,\n          u = 0.2 + ((l * 7) % 5) * 0.075,\n          d = Math.cos(c) * far,\n          f = Math.sin(c) * far,')
# кусты
p.r('''            op(18, 1.45).translate(0, -1.7, 0),
            rn(
              new ye({
                color: 0x639541,
                map: rp(),
                side: Ge,
                alphaTest: 0.38,
                roughness: 1,
              }),
            ),''','''            bush(e.id === 1),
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
                    "#include <normal_fragment_begin>\\n normal=normalize(vNormal);",
                  )
                  .replace(
                    "#include <map_fragment>",
                    "#include <map_fragment>\\n diffuseColor.a*=1.+min(vFogDepth*.03,1.5);",
                  );
              },
              "bush18",
            ),''')
p.r('function ap(n, t) {','''function bush(dry) {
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
function ap(n, t) {''')
p.r('color: snow ? 0xffffff : 0x849278,','color: snow ? 0xffffff : 0xb9c7a4,')
# вода: рябь теперь работает, блеск зависит от угла
i=p.t.index('          rn(\n            new ye(\n              {\n                color: e.wat[0],'); j=p.t.index('        ((w.rotation.x = -Math.PI / 2), (w.position.y = e.water), r.add(w));\n      }\n      let d = Bn',i)
p.t=p.t[:i]+'''          rn(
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
                  "#include <common>\\nuniform sampler2D dt;",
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
'''+p.t[j:]
# дальние хребты в небе
p.r(' if(n>.5&&q.y>0.){vec3 g=q*170.;',''' {vec2 m=normalize(q.xz+1e-4);for(int i=0;i<2;i++){float f=float(i),r=1.-abs(2.*nz(m*(2.6+f*1.9)+vec2(3.1,7.7)*(f+1.))-1.),H=.045+(.105-.03*f)*(r*.62+.27*nz(m*9.+f*5.)+.11*nz(m*27.+f));
 float in_=1.-smoothstep(H-.0025,H+.0025,q.y);vec3 rc=mix(b,a*.5+b*.12,.5-.2*f);rc=mix(rc,b*1.02+.06*(1.-n),smoothstep(.6,.95,q.y/H)*step(.075,H)*.45*nz(m*60.+q.y*90.));
 rc=mix(b,rc,smoothstep(-.01,H*.9,q.y));c=mix(c,rc,in_*(f<.5?1.:.0)+in_*(f<.5?0.:.9)*step(.0,H));}}
 if(n>.5&&q.y>0.){vec3 g=q*170.;''')
# тень движется по сетке пикселей и смотрит вперёд
p.r('''  (an.position.set(n.x, n.y, n.z).addScaledVector(hi.uniforms.d.value, 150),
    an.target.position.set(n.x, n.y, n.z),''','''  const texel = 96 / an.shadow.mapSize.x,
    ahead = 16,
    sx = n.x + Math.sin(n.yaw || 0) * ahead,
    sz = n.z + Math.cos(n.yaw || 0) * ahead,
    snap = (v) => Math.round(v / (texel * 8)) * texel * 8;
  Dl.set(snap(sx), snap(n.y), snap(sz));
  (an.position.copy(Dl).addScaledVector(hi.uniforms.d.value, 150),
    an.target.position.copy(Dl),''')
# тени не чёрные
p.r('(te.environmentIntensity = t.night ? 0.5 : 0.6),','(te.environmentIntensity = t.night ? 0.75 : 0.95),')
p.r('    (an.intensity = t.sunI),\n','    (an.intensity = t.sunI),\n')
p.r('he.toneMappingExposure = 1.035;','he.toneMappingExposure = 1.07;')
# деревянный забор вдоль прямых
p.r('      this.signsRaw = C;','''      if (e.tree === "pine" || e.tree === "leaf" || e.tree === "snowpine") {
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
              new Jt(0.075, 0.09, 1.35, 7).translate(0, 0.5, 0),
              new Ze(0.05, 0.13, 1).translate(0.05, 0.95, 0.5),
              new Ze(0.05, 0.13, 1).translate(0.05, 0.52, 0.5),
            ].map(Li),
          ),
          mat = Sl(rn, !1, e.snow),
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
      this.signsRaw = C;''')
p.save()
