import sys; sys.path.insert(0,'tools')
from p import P
p=P()
p.r('w*.7);float ru=smoothstep(.62,.72,vN(vO*4.+9.))*(1.-smoothstep(.45,1.,vO.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.075,.025),ru*.75);mr+=ru*.35;','w*.22);float ru=smoothstep(.6,.86,vN(vO*6.+9.)*.62+vN(vO*27.)*.38)*(1.-smoothstep(.3,.75,vO.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.075,.045),ru*.6);mr+=ru*.3+.06;')
p.r('{ color: "#1d2124", roughness: 0.5, metalness: 0.65 }','{ color: "#17191b", roughness: 0.56, metalness: 0.25 }')
p.r('vec3(.22,.17,.13),w*.55);mr+=w*.25;','vec3(.3,.27,.24),w*.35);mr+=w*.2;')
p.r('emissive: "#ffeec2",\n        emissiveIntensity: 0.9,','emissive: "#ffeec2",\n        emissiveIntensity: 0.75,')
# лента-отражение: регулируется, в гараже есть настоящее окружение
p.r('      k: { value: 0 },\n      c: { value: Uu.none },','      k: { value: 0 },\n      rb: { value: 1 },\n      c: { value: Uu.none },')
p.r('(B.uniforms.uCk = N.k),','(B.uniforms.uCk = N.k),\n        (B.uniforms.uRb = N.rb),')
p.r('uniform samplerCube uC;uniform float uCk;','uniform samplerCube uC;uniform float uCk,uRb;')
p.r('*.24)*(.12+fr);','*.24)*(.12+fr)*uRb;')
p.r('  Nn.userData.own.k.value = 0;\n  showroom.add','  Nn.userData.own.k.value = 0;\n  Nn.userData.own.rb.value = 0;\n  showroom.add')
p.r('''        roughness: 0.275,
        metalness: 0.41,
        clearcoat: 0.96,
        clearcoatRoughness: 0.095,''','''        roughness: 0.34,
        metalness: 0.46,
        clearcoat: 1,
        clearcoatRoughness: 0.045,''')
# крыша, зеркала, запаска, круглые фары
p.r('    box(d, 0, roof, z, capW * 2 + 0.046, 0.078, 0.055);','    rod(d, [-capW, roof, z], [capW, roof, z], 0.045);')
p.cut('''      box(
        f,
        side * (beam + 0.124),
        belt + 0.146,''','''      box(
        v,
        side * (beam + 0.124),''','''      f.push(
        new Xn(1, s ? 8 : 18, s ? 6 : 12)
          .scale(0.108, 0.072, 0.07)
          .translate(side * (beam + 0.124), belt + 0.146, anchor[2]),
      );
''')
p.r('''        anchor[2] - 0.065,
        0.146,
        0.085,
        0.012,''','''        anchor[2] - 0.058,
        0.142,
        0.078,
        0.012,''')
p.cut('''    T.push(
      new Jt(0.413, 0.413, 0.229, 36)''','  if (open) {\n    box(f, 0, roof + 0.103','''  }
''')
p.r('''    pilot.add(new qt($e(list.map(Li)), mat));
    h.add(pilot);
  }''','''    pilot.add(new qt($e(list.map(Li)), mat));
    h.add(pilot);
  }
  if (n === 0) {
    const spare = new qt(s ? k_(l.wr, r[0]) : H_(l.wr, r[0]), u.wheel);
    spare.name = "spare";
    spare.rotation.y = -Math.PI / 2;
    spare.scale.set(0.72, 0.9, 0.9);
    spare.position.set(0, 1.12, tail - 0.13);
    spare.castShadow = true;
    h.add(spare);
  }''')
p.r('''        new Oe(R, 0.015, 7, 32).translate(X, head, nose + 0.096),
        new Jt(R * 0.54, R * 0.54, 0.024, 24)
          .rotateX(Math.PI / 2)
          .translate(X, head, nose + 0.092),
      );''','''        new Oe(R * 0.93, 0.011, 7, 32).translate(X, head, nose + 0.096),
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
      );''')
p.r('for (let [P, Q] of [\n      [d, G],\n      [g, q],','for (let [P, Q] of [\n      [d, G],\n      [v, u.chrome],\n      [g, q],')
# фон гаража без шва
p.r('showroom.background = new Bt("#182f42");','''{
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
}''')
p.save()
