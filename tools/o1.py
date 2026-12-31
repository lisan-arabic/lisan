import sys,re; sys.path.insert(0,'tools')
from p import P
p=P()
# ---------- общий дымок: для телефона без волн
p.r('wl.fog_fragment = `#ifdef USE_FOG\n{vec3 dv','''wl.common =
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
{vec3 dv''')
p.r('gl_FragColor.rgb=mix(gl_FragColor.rgb,c,f);}\n#endif`;','''gl_FragColor.rgb=mix(gl_FragColor.rgb,c,f);}
#endif
#endif`;
// Мягкая тень за четыре выборки вместо девяти со сглаживанием.
wl.shadowmap_pars_fragment = wl.shadowmap_pars_fragment.replace(
  "#if defined( SHADOWMAP_TYPE_PCF )",
  `#if QT < 2
 { vec2 ts = .75 / shadowMapSize;
 shadow = ( texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( -1., -.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( .4, -1. ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( 1., .4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + ts * vec2( -.4, 1. ), shadowCoord.z ) ) * .25; }
 #elif defined( SHADOWMAP_TYPE_PCF )`,
);''')
# ---------- шум: одна выборка текстуры вместо восьми синусов
i=p.t.index('var Or = `float hN('); j=p.t.index('  rn = (n, t, e) => (',i)
old=p.t[i:j]; body=old[old.index('`')+1:old.rindex('`')]
k=body.index('float vN(')
p.t=p.t[:i]+'var Or = `'+body[:k]+'\n#if QT < 2\nuniform sampler2D uN;float vN(vec3 p){return texture2D(uN,(p.xz+p.y*vec2(.73,.41))*.0333).g;}\n#else\n'+body[k:].strip()+'\n#endif\n`,\n'+p.t[j:]
i=p.t.index('  rn = (n, t, e) => ('); j=p.t.index('  Be = 480,',i)
p.t=p.t[:i]+'''  // Для телефона у мира простой свет: солнце и небо без зеркальных бликов.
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
      i.fragmentShader = "#define QT " + be.tier + "\\n" + i.fragmentShader;
    }),
    (n.customProgramCacheKey = () =>
      (e || (t ? t.toString() : "std")) +
      (world ? "w" : "c") +
      be.tier),
    n
  ),
  rn = (n, t, e) => shade(n, t, e, 1),
  Fn = (n, t, e) => shade(n, t, e, 0),
'''+p.t[j:]
p.r('    dir: { value: 1 },','    dir: { value: 1 },\n    amb: { value: new Bt() },')
i=p.t.index('bare;float hN(vec3 p){')+5; j=p.t.index('`,',i)
p.t=p.t[:i]+'` + Or,'+p.t[j+2:]
p.r('material.clearcoat*=(1.-dirt)*(1.-max(scr,bare));','#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=(1.-dirt)*(1.-max(scr,bare));\n#endif')
# ---------- земля
p.r('''            (w.uniforms.uQ = be.q),
            (w.fragmentShader = w.fragmentShader''','''            (w.uniforms.uQ = be.q));
          if (be.tier < 2) {
            w.vertexShader = "varying float vNy;\\n" + w.vertexShader.replace(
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
 vec3 k=mix(clamp(tf*2.52,.42,1.7),mix(vec3(1.),clamp(gv*1.95,.32,1.6),${e.snow ? ".19" : ".95"}),path);
 k=mix(k,clamp(cl*2.2,.37,1.65)*(.72+.6*er.g),rk);
 float near=1.-smoothstep(14.,70.,vFogDepth),wheel=(1.-smoothstep(.08,.54,min(abs(lane-2.14),abs(lane-4.03))))*path;
 diffuseColor.rgb*=k*(.68+.34*ag.r+.34*er.g)*(1.+near*((ag.g-.5)*.5+(ag.r-.5)*.4*path-wheel*(.14+.22*er.r)));
 float pu=uWet*path*smoothstep(.55,.72,er.b*.7+ag.b*.3+.09*wheel)*(1.-smoothstep(25.,80.,vFogDepth));
 diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.6,uWet),fogColor*.42,pu*.62);pathK=path*(1.-pu)*(1.-smoothstep(30.,90.,vFogDepth));}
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
          (w.fragmentShader = w.fragmentShader''')
p.r('''e.snow ? ".72" : ".98",
                ),
              )));''','''e.snow ? ".72" : ".98",
                ),
              ));''')
# ---------- небо рисуем один раз
p.r('  qs = new qt(new Xn(1300, 24, 16), hi);\n','''  skyRT = new Ir(V_ ? 640 : 1024, { type: os }),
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
''') if '  qs = new qt(new Xn(1300, 24, 16), hi);\n' in p.t else None
p.r('    (te.environment = Kr.texture),\n    (Ou = 0));\n}','''    (te.environment = Kr.texture),
    (Ou = 0));
  bakeSky(6);
}''')
p.r('  Qo = n;\n  let o = t.night;','  Qo = n;\n  n > 0 && bakeSky(2);\n  let o = t.night;')
p.r('    (te.environmentIntensity = r.ei * (1 - i * 0.15)),','''    (te.environmentIntensity = r.ei * (1 - i * 0.15)),
    be.amb.value
      .copy(s.a.value)
      .lerp(s.b.value, 0.55)
      .multiplyScalar(te.environmentIntensity * AMB),''')
p.r('function Vu(n) {','const AMB = 1.7;\nfunction Vu(n) {')
p.save()
