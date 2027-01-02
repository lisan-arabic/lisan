// ---------- Техцентр: детали, окраска, мотор и прокачка прямо в поездке.
// Стык для карты: в place.serve(x, z) вернуть { code: "tune", label: "Техцентр" }, остальное делает Tune.
// Работает и в каждой «Мастерской» (kind "g"), и в «Автомагазине» (code "shop").
const Tune = (() => {
  const el = ee("section"), go = ee("button", "", "Тюнинг"), head = ee("div", "h"), pts = ee("span"), x = ee("button", "x", "×"), nav = ee("div", "seg"), box = ee("div");
  el.id = "tune51"; go.id = "tune51b"; box.id = "tbox51";
  el.hidden = go.hidden = !0;
  el.setAttribute("aria-label", "Тюнинг");
  x.setAttribute("aria-label", "Закрыть");
  const name = ee("b");
  head.append(name, pts, x);
  el.append(head, nav, box);
  W("#srv43").after(go, el);
  const TABS = [["Детали", (b) => shopRows(b, 0)], ["Окраска", (b) => shopRows(b, 1)], ["Мотор", engineRows], ["Прокачка", PM]];
  let tab = 0, turn = 0.7, want = null, auto = 0, near = !1;
  TABS.forEach(([n], i) => { const b = ee("button", 0, n); b.onclick = () => { trying && ((trying = null), refit()); tab = i; draw(); box.scrollTop = 0; }; nav.append(b); });
  const T = {
    on: !1,
    // каждый кадр поездки: рядом ли место, где меняют детали
    near(v) {
      near = !!v;
      if (T.on) {
        if (!near) return shut();
        F.vx = F.vz = 0; F.inp.g = 0; // пока выбирают детали, машина стоит, даже если газ автоматический
        return;
      }
      go.hidden = !near;
      const t = Math.abs(F?.vf || 0) < 2 ? "Тюнинг" : "Тюнинг · остановись";
      near && go.textContent !== t && (go.textContent = t);
    },
    off() { T.on && shut(); go.hidden || (go.hidden = !0); },
    // после выбора или покупки: same = машина не изменилась
    draw(same) { same || refit(); draw(); },
    // камера обходит машину
    cam(n) {
      if (!T.on) return !1;
      auto > 0 ? (auto -= n) : (turn += n * 0.22);
      const u = F.mesh.userData, wide = innerWidth > innerHeight, p = F.mesh.position, a = F.yaw + turn, L = 2 * F.C.wb + 1.9, R = Solid.sight(ne, F.x, F.z, a + Math.PI, wide ? 1.5 + L * 0.92 : 2.6 + L * 1.15);
      u.pilot.visible = !0; u.man?.head(!0);
      const cx = p.x + Math.sin(a) * R, cz = p.z + Math.cos(a) * R, cy = Math.max(p.y + 1.5, ne.h(cx, cz, p.y + 1) + 0.6);
      Xt.position.set(cx, cy, cz);
      // панель справа или снизу: машину сдвигаем в свободную часть экрана
      const s = wide ? L * 0.27 : 0;
      Xt.up.set(0, 1, 0);
      Xt.lookAt(p.x + Math.cos(a) * s, p.y + (wide ? 0.6 : -L * 0.26), p.z - Math.sin(a) * s);
      Xt.fov = 42;
      Xt.near !== 0.3 && (Xt.near = 0.3);
      Xt.updateProjectionMatrix();
      return !0;
    },
  };
  function draw() {
    pe("#tune51 .h b", Qe[F.id].name);
    pts.textContent = We(H.pts) + " очков";
    [...nav.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === tab)));
    const y = box.scrollTop;
    TABS[tab][1](box);
    box.scrollTop = y;
  }
  // собрать машину заново с новыми деталями и поставить на то же место
  function refit() {
    const old = F.mesh, look = wornLook();
    F.look = look;
    const m = Cu(F.id, F.color, ne.T.id, look, Ee ? 0 : 1);
    trying || Spray.apply(m, F.id);
    m.userData.cab.parent || m.userData.body.add(m.userData.cab);
    m.position.copy(old.position);
    m.quaternion.copy(old.quaternion);
    F.mesh = m;
    F.setHp(F.hp);
    te.add(m);
    te.remove(old);
    releaseVehicle(old);
    F.C = withEngine(wu(Qe[F.id], to(F.id)), engNo(F.id));
    const s = soundOf(F.id, engNo(F.id));
    s !== F.eng && ((F.eng = s), ms.ready4([s, ...LM().map((c) => c.eng ?? c.id)]));
  }
  function open() {
    if (T.on || !near || Math.abs(F.vf) > 2) return;
    T.on = !0; go.hidden = !0; el.hidden = !1; turn = 0.7; auto = 0; trying = null;
    document.documentElement.classList.add("tuning");
    draw();
  }
  function shut() {
    if (!T.on) return;
    T.on = !1; el.hidden = !0;
    document.documentElement.classList.remove("tuning");
    if (trying) { trying = null; F && refit(); }
    Dt && ce?.ok && ce.send("hi", $i());
  }
  go.onclick = open;
  x.onclick = shut;
  // повернуть машину пальцем
  let drag = null;
  addEventListener("pointerdown", (e) => { if (T.on && !el.contains(e.target)) { drag = [e.pointerId, e.clientX]; e.stopPropagation(); } }, !0);
  addEventListener("pointermove", (e) => { if (drag && T.on && e.pointerId === drag[0]) { turn += (drag[1] - e.clientX) * 0.008; drag[1] = e.clientX; auto = 4; } }, !0);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => { drag = null; }, !0);
  T.open = open; T.shut = shut;
  return T;
})();
