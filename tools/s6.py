import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('ne.len / 8 / 23','ne.len / 8 / 21.6',2)
p.r('    hd: { value: 0 },\n  },\n  wl = ie;','    hd: { value: 0 },\n    dir: { value: 1 },\n  },\n  wl = ie;')
# --- стекло: тонировка пропускает фон, отражение кладётся сверху и не гаснет
i=p.t.index('    q = Fn(\n      new ye({\n        color: "#233640",'); j=p.t.index('    G = Fn(\n      new dl({\n        color: t,',i)
p.t=p.t[:i]+'''    q = Fn(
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
varying vec3 vO,vNO;uniform float uHp,uCk,uRb,uDir,uWet;uniform vec4 uTop;uniform samplerCube uC;float gCrack,gDust,gDrop;` +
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
 vec3 mir=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*1.6;
 // Земля и склоны отражаются темнее неба.
 float hill=.05+.11*vN(vec3(rr.xz*6.,1.));mir*=mix(1.,mix(.3,1.,smoothstep(hill-.03,hill+.05,rr.y)),uRb);
 if(uCk>0.)mir=mix(mir,min(textureCube(uC,rr).rgb,vec3(5.))*fr*1.35,min(1.,uCk*1.35));
 float side=abs(vNO.x),priv=step(.6,side)*step(vO.z,uTop.z)+step(vNO.z,-.3)*step(side,.6);
 float T=mix(.66,.3,priv)*uTop.w;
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
              `if(uDir>.5){float l=dot(gl_FragColor.rgb,vec3(.3,.6,.1));gl_FragColor.rgb*=mix(.45,1.,smoothstep(.1,.75,l));gl_FragColor.a=1.-pow(max(0.,1.-gl_FragColor.a),.4545);}`,
            )));
      },
      "glass18" + (s ? "l" : ""),
    ),
'''+p.t[j:]
# салон: мягкие сиденья, обивка, потолок
p.r('''    box(_, side * 0.349, belt - 0.28, -0.22, 0.428, 0.138, 0.47);
    _.push(mt(0.434, 0.57, 0.116, side * 0.349, belt + 0.025, -0.429, -0.13));
    box(_, side * 0.349, belt + 0.37, -0.463, 0.246, 0.149, 0.106);''','''    pad(side * 0.349, belt - 0.27, -0.2, 0.44, 0.17, 0.5);
    pad(side * 0.349, belt + 0.02, -0.42, 0.44, 0.6, 0.15, -0.15);
    pad(side * 0.349, belt + 0.37, -0.475, 0.25, 0.15, 0.1, -0.1);
    for (const e of [-1, 1])
      pad(side * 0.349 + e * 0.19, belt + 0.02, -0.375, 0.08, 0.5, 0.15, -0.15);
    if (!open) {
      box(_, side * (cabW - 0.03), belt - 0.2, (back + screen) / 2, 0.03, 0.44, (screen - back) * 0.97);
      if (n === 0 || n === 3)
        pad(side * 0.33, belt - 0.02, back + 0.5, 0.62, 0.5, 0.14, -0.2);
    }''')
p.r('  const cuts = (len) =>','''  const pad = (X, Y, Z, w, h, len, tilt = 0) => {
    const k = s ? 2 : 6,
      g = new Ze(1, 1, 1, k, k, k),
      P = g.attributes.position,
      N = g.attributes.normal,
      R = Math.min(w, h, len) * 0.46;
    for (let i = 0; i < P.count; i++) {
      const v = [P.getX(i) * w, P.getY(i) * h, P.getZ(i) * len],
        c = [w, h, len].map((a, j) => clamp((v[j] / (a / 2 - R) + 1) / 2) * 2 - 1),
        q = [w, h, len].map((a, j) => c[j] * (a / 2 - R)),
        d = v.map((a, j) => a - q[j]),
        L = Math.hypot(...d) || 1;
      P.setXYZ(i, ...q.map((a, j) => a + (d[j] / L) * R));
      N.setXYZ(i, d[0] / L, d[1] / L, d[2] / L);
    }
    _.push(g.rotateX(tilt).translate(X, Y, Z));
  };
  const cuts = (len) =>''')
p.r('  if (!open) {\n    for (let side of [-1, 1]) {\n      rod(\n        f,\n        [side * 0.45, belt + 0.066','''  if (!open) {
    // Потолок, чёрная кромка стёкол и нити обогрева.
    box(_, 0, roof - 0.005, (rback + rfront) / 2, capW * 1.96, 0.02, rfront - rback);
    for (const sign of [1, -1]) {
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
      strip(T, 0, 0.055);
      strip(T, 0.945, 1);
      if (sign < 0 && !s)
        for (let k = 1; k < 9; k++) strip(f, 0.1 + k * 0.088, 0.106 + k * 0.088, 0.9);
    }
    for (let side of [-1, 1]) {
      rod(
        f,
        [side * 0.45, belt + 0.066''')
# режим смешивания
p.r('    he.render(showroom, Xt);\n    return;','    be.dir.value = 1;\n    he.render(showroom, Xt);\n    return;')
p.r('  if (Ee < 2 || (Zu && !window.__post)) {','  be.dir.value = Ee < 2 || (Zu && !window.__post) || Ot ? 1 : 0;\n  if (Ee < 2 || (Zu && !window.__post)) {')
p.save()
