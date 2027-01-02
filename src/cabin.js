// ---------- Салон и сигналы: зеркало, руки водителя, дворники, капли на стекле, поворотники и аварийка.
const Cabin = (() => {
  const V = () => new D(),
    a1 = V(), a2 = V(), a3 = V(),
    up = new D(0, 1, 0),
    q1 = new wn();
  let owner = null,
    set = null,
    shiftAt = 0,
    tick = 0,
    rt = null,
    cam = null;

  // Пальцы в перчатке охватывают обод; сам обод проходит через начало координат вдоль оси y.
  const GLOVE = () => {
    const a = [new Xn(0.031, 14, 10).scale(1, 1.3, 0.72).translate(0, 0, -0.03)];
    for (let i = 0; i < 4; i++) {
      const y = -0.03 + i * 0.02;
      a.push(new Oe(0.026, 0.0105, 7, 12, 3.9).rotateX(Math.PI / 2).rotateY(0.6).translate(0, y, 0));
    }
    a.push($t([0.012, -0.03, -0.035], [0.022, 0.04, -0.024], 0.011), new Xn(0.0115, 8, 6).translate(0.022, 0.042, -0.024));
    return $e(a.map(Li));
  };
  const WIPE = 2.15;
  const glassMat = () =>
    new hn({
      transparent: !0,
      depthWrite: !1,
      side: Ge,
      uniforms: { t: be.t, v: { value: 0 }, on: { value: 0 }, sn: { value: 0 }, wp: { value: 0 }, asp: { value: 2.4 }, li: { value: 1 } },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 u;uniform float t,v,on,sn,wp,asp,li;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
const float PI=3.14159265,T=1.45,W=${WIPE.toFixed(3)};
// сколько секунд назад щётка прошла по этой точке
float since(vec2 p,vec2 c,float r0,float r1){vec2 d=p-c;float r=length(d),a=atan(d.y,-d.x)-.18;if(r<r0||r>r1||a<0.||a>W)return 9.;
 float k=acos(clamp(1.-2.*a/W,-1.,1.))/(2.*PI),c0=fract(wp/T);float s=min(fract(c0-k),fract(c0-1.+k));return s*T;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){vec2 p=vec2(u.x*asp,u.y);vec2 A=vec2(asp*.40,-.03),B=vec2(asp*.86,-.03);
 float w=min(since(p,A,.10,.86),since(p,B,.10,.86));if(wp<=0.)w=9.;
 vec4 o=vec4(0.);
 if(on>.01)for(int i=0;i<3;i++){float f=i==0?11.:i==1?19.:31.;vec2 g=p*f;g.y-=t*(i==0?-.35:-.12)*min(v*.07,2.4);vec2 c=floor(g),q=fract(g)-.5;float h=h1(c+float(i)*17.);
  float life=fract(t*(.16+.2*h)+h*9.);vec2 j=(vec2(h1(c+3.1),h1(c+7.7))-.5)*.5;q-=j;q.y*=sn>.5?1.:1.-.25*min(v*.03,1.);
  float R=(.11+.2*h1(c+1.3))*smoothstep(0.,.12,life)*(1.-smoothstep(.8,1.,life));
  float show=step(1.-on*.55*smoothstep(.05,1.25,w),h);float d=length(q);float m=smoothstep(R,R*.72,d)*show;
  if(sn>.5){o=max(o,vec4(vec3(.93,.96,1.)*li,m*.72));}
  else{float e=smoothstep(R*.35,R,d),s=smoothstep(.10,0.,length(q-vec2(-.3,.34)*R))*.9,l=clamp(-q.y/max(R,.01)*.5+.5,0.,1.);
   o=max(o,vec4((mix(vec3(.16,.2,.22),vec3(.72,.8,.85),l)+s)*li,m*(.13+.3*e+s*.55)));}}
 // тонкая плёнка воды там, где щётка давно не проходила
 o=max(o,vec4(vec3(.62,.7,.74)*li,on*.07*smoothstep(.2,1.3,w)));
 float a=.18+W*(.5-.5*cos(wp/T*2.*PI));if(wp<=0.)a=.1;
 vec2 dir=vec2(-cos(a),sin(a));float bl=min(seg(p,A+dir*.16,A+dir*.86),seg(p,B+dir*.16,B+dir*.86)),arm=min(seg(p,A,A+dir*.5),seg(p,B,B+dir*.5));
 float k=max(smoothstep(.011,.007,bl),smoothstep(.008,.005,arm));o=mix(o,vec4(.012,.014,.016,1.),k);
 if(o.a<.01)discard;gl_FragColor=o;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    });

  function build(car) {
    drop();
    owner = car;
    const ud = car.mesh.userData,
      cab = ud.cab,
      wheel = cab.userData.st,
      eye = ud.eye;
    if (!wheel?.children.length) return;
    const g = new qe(),
      leather = new ye({ color: 0x17191b, roughness: 0.62 }),
      cloth = new ye({ color: 0x20262b, roughness: 0.9 }),
      glove = GLOVE(),
      R = cab.userData.R ?? trims29[ud.modelIndex][2] * 0.91,
      tilt = cab.userData.tilt ?? 0.38,
      hands = (ud.man ? [] : [1, -1]).map((side) => {
        const h = new qt(glove, leather),
          arm = new qt(new Jt(0.03, 0.044, 1, 14), cloth),
          cuff = new qt(new Jt(0.036, 0.036, 0.05, 12), leather);
        g.add(h, arm, cuff);
        return { side, h, arm, cuff };
      });
    // зеркало
    const mw = 0.27, mh = 0.077,
      frame = new qt(
        $e([
          new Ze(mw + 0.018, mh + 0.018, 0.022).translate(0, 0, 0.014),
          new Jt(0.007, 0.007, 0.12, 8).translate(0, 0.09, 0.02),
        ].map(Li)),
        new ye({ color: 0x0b0d0f, roughness: 0.5 }),
      ),
      geo = new Ke(mw, mh).rotateY(Math.PI),
      uv = geo.attributes.uv;
    // настоящее зеркало меняет лево и право
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const face = new qt(geo, new Mn({ color: 0xffffff, fog: !1 })),
      mirror = new qe();
    mirror.add(frame, face);
    mirror.position.set(eye[0] - 0.11, eye[1] + 0.175, eye[2] + 0.6);
    mirror.rotation.y = -0.14;
    mirror.rotation.x = 0.1;
    g.add(mirror);
    // стекло
    const w = 1.62, hgt = 0.68,
      glass = new qt(new Ke(w, hgt).rotateY(Math.PI), glassMat());
    glass.material.uniforms.asp.value = w / hgt;
    glass.position.set(eye[0] * 0.35, eye[1] + 0.03, eye[2] + 0.86);
    glass.rotation.x = -0.42;
    glass.renderOrder = 7;
    g.add(glass);
    cab.add(g);
    set = { g, cab, wheel, R, tilt, hands, mirror, face, glass, eye, turn: 0, move: 0, lever: new D(0, wheel.position.y + 0.02, wheel.position.z - 0.09) };
  }
  function drop() {
    set && (set.cab.remove(set.g), set.g.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose())));
    set = owner = null;
  }
  // цилиндр между двумя точками
  function link(m, a, b) {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    a3.copy(b).sub(a);
    m.scale.y = a3.length();
    m.quaternion.setFromUnitVectors(up, a3.normalize());
  }
  function hold(dt) {
    const s = set,
      th = Lt(-F.st * 1.9, -0.9, 0.9);
    s.turn += (th - s.turn) * Math.min(1, dt * 16);
    // рука уходит на рычаг, когда меняется передача
    if (F.gear !== s.gear) (s.gear != null && F.vf > 1 && (shiftAt = I.t), (s.gear = F.gear));
    const k = (I.t - shiftAt) / 0.5,
      go = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0;
    s.move += (Math.min(1, go * 1.5) - s.move) * Math.min(1, dt * 22);
    for (const h of s.hands) {
      const at = (h.side > 0 ? 0.62 : Math.PI - 0.62) - 0 + s.turn * 1;
      a1.set(Math.cos(at) * s.R, Math.sin(at) * s.R, 0).applyEuler(new s.wheel.rotation.constructor(s.tilt, 0, 0)).add(s.wheel.position);
      q1.setFromEuler(new s.wheel.rotation.constructor(s.tilt, 0, at, "XYZ"));
      if (h.side < 0 && s.move > 0.01) {
        a2.copy(s.lever);
        a1.lerp(a2, s.move);
      }
      h.h.position.copy(a1);
      h.h.quaternion.copy(q1);
      h.h.scale.x = 1;
      // запястье чуть ближе к водителю, локоть внизу сбоку
      a2.set(a1.x + h.side * 0.012, a1.y - 0.03, a1.z - 0.06);
      link(h.cuff, a1.clone().lerp(a2, 0.7), a1.clone().lerp(a2, 1.5));
      h.cuff.scale.y = 1;
      link(h.arm, new D(s.eye[0] + h.side * 0.3, s.eye[1] - 0.5, s.eye[2] + 0.06), a2.clone());
    }
  }
  const quality = () => (Ot || H.view !== 1 ? 0 : Zt.mi);
  function look() {
    // камера стоит за кормой: так своя машина не закрывает дорогу
    const m = F.mesh,
      u = m.userData,
      q = quality();
    if (!rt || rt.q !== q) {
      rt?.dispose();
      rt = new ai(q > 1 ? 560 : 320, q > 1 ? 160 : 92, { type: os, samples: q > 1 ? 4 : 0 });
      rt.q = q;
      set.face.material.map = rt.texture;
      set.face.material.needsUpdate = !0;
    }
    if (set.face.material.map !== rt.texture) ((set.face.material.map = rt.texture), (set.face.material.needsUpdate = !0));
    cam ||= new Xt.constructor(23, 3.49, 0.3, 900);
    a1.set(0, u.eye[1] + (F.C.lift || 0) + 0.05, -F.C.wb - 1.15).applyQuaternion(m.quaternion).add(m.position);
    a2.set(0, u.eye[1] + (F.C.lift || 0) - 0.25, -F.C.wb - 13).applyQuaternion(m.quaternion).add(m.position);
    cam.position.copy(a1);
    cam.up.set(0, 1, 0).applyQuaternion(m.quaternion);
    cam.lookAt(a2);
    const sh = he.shadowMap.autoUpdate, nu = he.shadowMap.needsUpdate,
      sky = qs.position.clone(), dir = be.dir.value, old = he.getRenderTarget();
    he.shadowMap.autoUpdate = he.shadowMap.needsUpdate = !1;
    m.visible = !1;
    be.dir.value = 0;
    qs.position.copy(a1);
    for (const c of Oi()) faceLamps(c.mesh, cam);
    he.setRenderTarget(rt);
    he.render(te, cam);
    he.setRenderTarget(old);
    m.visible = !0;
    qs.position.copy(sky);
    be.dir.value = dir;
    he.shadowMap.autoUpdate = sh;
    he.shadowMap.needsUpdate = nu;
  }
  // до кадра гонки
  function frame(dt) {
    const on = en === "race" && F && H.view === 1 && !F.fin && !Ot && !F.mesh.userData.cab.parent?.isScene;
    document.body.classList.toggle("incab", !!on);
    if (!on) return void (set && (set.g.visible = !1));
    owner !== F && build(F);
    if (!set) return;
    set.g.visible = !0;
    dt && hold(dt);
    const u = set.glass.material.uniforms,
      wet = Zn === 1 || Zn === 2,
      snow = wet && !!ne.T.snow;
    u.on.value += ((wet ? 1 : 0) * (Qe[F.id].k === 2 ? 0.55 : 1) - u.on.value) * Math.min(1, (dt || 0) * 2);
    u.sn.value = snow ? 1 : 0;
    u.v.value = Math.max(0, F.vf);
    u.li.value = Wt(0.85, 0.3, Math.max(ne.T.night ? 1 : 0, nightK));
    u.wp.value = wet ? u.wp.value + dt * Lt(0.85 + F.vf / 60, 0.85, 1.35) : u.wp.value % 1.45 > 0.04 ? u.wp.value + dt : 0;
    set.glass.visible = u.on.value > 0.01;
    const q = quality();
    set.mirror.visible = q > 0;
    if (q && (tick = (tick + 1) % (q > 1 && Ee > 1 ? 2 : 3)) === 0) look();
  }

  // ---------- поворотники и аварийка у всех машин
  const amber = { on: null };
  function signals(dt) {
    if (en !== "race") return;
    const blink = (performance.now() / 380) % 2 < 1;
    for (const c of Oi()) {
      const u = c.mesh.userData;
      if (Math.abs((u.lampK ?? -1) - lampK) > 0.01) {
        u.lampK = lampK;
        u.night = lampK > 0.5;
        for (const p of u.beams) (p.scale.setScalar(Wt(0.29, 0.89, lampK)), (p.material.opacity = Wt(0.14, 0.68, lampK)));
      }
      const s = u.sig;
      if (!s) continue;
      const still = I.go && !c.fin && !c.out && Math.abs(c.vf) < 0.7;
      c.still = still ? (c.still || 0) + dt : 0;
      const turn = I.tour && Math.abs(c.st) > 0.4 && Math.abs(c.vf) < 19;
      c.turnT = turn ? Math.min(1.2, (c.turnT || 0) + dt * 2) : Math.max(0, (c.turnT || 0) - dt);
      turn && (c.turnD = c.st > 0 ? 1 : -1);
      const haz = (c === F && H.haz) || (c.still > 3 && !(c === F && Foot.on)) || c.hp < 25;
      const L = blink && (haz || (c.turnT > 0.5 && c.turnD > 0)),
        R = blink && (haz || (c.turnT > 0.5 && c.turnD < 0));
      s[0].visible = L;
      s[1].visible = R;
    }
  }
  return { frame, signals, drop, get set() { return set; }, get rt() { return rt; } };
})();
window.__cabin = Cabin;
